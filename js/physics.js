/* PhysLab 3D — таза физика (DOM-сыз). Браузерде PL.Phys, Node-та require() арқылы тексеріледі. */
(function (root, factory) {
  const P = factory();
  if (typeof module === 'object' && module.exports) module.exports = P;
  else { root.PL = root.PL || {}; root.PL.Phys = P; }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const D2R = Math.PI / 180;

  /* Планеталар: g (м/с²), ρ — жер бетіндегі атмосфера тығыздығы (кг/м³) */
  const PLANETS = {
    earth: { name: 'Жер', g: 9.81, rho: 1.225 },
    moon: { name: 'Ай', g: 1.62, rho: 0 },
    mars: { name: 'Марс', g: 3.71, rho: 0.02 },
  };

  /* ---------- RK4 ---------- */
  function rk4(s, dt, f) {
    const n = s.length, add = (a, b, h) => a.map((v, i) => v + b[i] * h);
    const k1 = f(s), k2 = f(add(s, k1, dt / 2)), k3 = f(add(s, k2, dt / 2)), k4 = f(add(s, k3, dt));
    return s.map((v, i) => v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
  }

  /* ---------- Лақтырылған дене ---------- */
  function projAnalytic(v0, angDeg, h0, g) {
    const a = angDeg * D2R, vx = v0 * Math.cos(a), vy = v0 * Math.sin(a);
    const T = (vy + Math.sqrt(vy * vy + 2 * g * h0)) / g;
    return {
      vx, vy, T, tH: Math.max(vy, 0) / g, H: h0 + (vy > 0 ? (vy * vy) / (2 * g) : 0), R: vx * T,
      at: (t) => ({ x: vx * t, y: h0 + vy * t - 0.5 * g * t * t, vx, vy: vy - g * t }),
    };
  }
  /* k = ½ρ·Cd·A/m  (1/м). Күш: -m·k·|v|·v */
  function dragK(rho, Cd, r, m) { return (0.5 * rho * Cd * Math.PI * r * r) / m; }
  function projDeriv(p) { return (s) => { const sp = Math.hypot(s[2], s[3]); return [s[2], s[3], -p.k * sp * s[2], -p.g - p.k * sp * s[3]]; }; }
  /* Жерге түскенше толық симуляция; нүктелер тізімі мен нәтижелер */
  function projSimulate(v0, angDeg, h0, p, dt = 1 / 480, tMax = 600) {
    const a = angDeg * D2R; let s = [0, h0, v0 * Math.cos(a), v0 * Math.sin(a)], t = 0;
    /* pts: [x, y, t, vx, vy] */
    const f = projDeriv(p), pts = [[0, h0, 0, s[2], s[3]]]; let H = h0, tH = 0;
    while (t < tMax) {
      const n = rk4(s, dt, f);
      if (n[1] <= 0) {
        const fr = s[1] / (s[1] - n[1]), x = s[0] + (n[0] - s[0]) * fr, tt = t + dt * fr;
        const vxL = s[2] + (n[2] - s[2]) * fr, vyL = s[3] + (n[3] - s[3]) * fr;
        pts.push([x, 0, tt, vxL, vyL]);
        return { pts, T: tt, R: x, H, tH, vImpact: Math.hypot(vxL, vyL) };
      }
      s = n; t += dt; if (s[1] > H) { H = s[1]; tH = t; }
      if (Math.round(t / dt) % 8 === 0) pts.push([s[0], s[1], t, s[2], s[3]]);
    }
    return { pts, T: t, R: s[0], H, tH, vImpact: Math.hypot(s[2], s[3]) };
  }

  /* ---------- Көлбеу жазықтық ---------- */
  function inclineForces(m, theta, mu, g, moving) {
    const W = m * g, N = W * Math.cos(theta), Wpar = W * Math.sin(theta), Fmax = mu * N;
    const slides = moving || Wpar > Fmax + 1e-12;
    const Fr = slides ? Fmax : Wpar; // қозғалмай тұрса — статикалық үйкеліс mg·sinθ
    const a = slides ? (Wpar - Fmax) / m : 0;
    return { W, N, Wpar, Fr, a, static: !slides };
  }
  /* Күй: фаза 'ramp'|'floor'|'rest'. s — еңіс бойымен жүрген жол (жоғарғы нүктеден), x — еденде жүрген жол. */
  function inclineInit(v0 = 0) { return { phase: 'ramp', s: 0, x: 0, v: v0, t: 0, tBottom: null, vBottom: null }; }
  function inclineStep(st, P, dt) {
    // P: {theta, mu, g, L}. Тұрақты үдеумен нақты интеграция.
    let rem = dt;
    while (rem > 1e-15) {
      if (st.phase === 'rest') { st.t += rem; return st; }
      if (st.phase === 'ramp') {
        const sinT = Math.sin(P.theta), cosT = Math.cos(P.theta);
        let a = P.g * (sinT - P.mu * cosT);
        if (st.v <= 1e-12 && a <= 0) { st.v = 0; st.phase = 'rest'; continue; } // статикалық үйкеліс ұстап тұр
        if (a < 0 && st.v + a * rem < 0) { // тоқтау
          const ts = -st.v / a; st.s += st.v * ts + 0.5 * a * ts * ts; st.v = 0; st.t += ts; rem -= ts; st.phase = 'rest'; continue;
        }
        const sNew = st.s + st.v * rem + 0.5 * a * rem * rem;
        if (sNew >= P.L) { // түбіне жетті
          const need = P.L - st.s; let tau;
          if (Math.abs(a) < 1e-12) tau = need / st.v; else tau = (-st.v + Math.sqrt(st.v * st.v + 2 * a * need)) / a;
          st.v += a * tau; st.s = P.L; st.t += tau; rem -= tau;
          st.tBottom = st.t; st.vBottom = st.v;
          st.v *= cosT; // бұрыштағы серпімсіз өту: нормаль құраушысы жұтылады
          st.phase = 'floor'; continue;
        }
        st.s = sNew; st.v += a * rem; st.t += rem; rem = 0; continue;
      }
      if (st.phase === 'floor') {
        const a = -P.mu * P.g;
        if (st.v <= 0) { st.v = 0; st.phase = 'rest'; continue; }
        const ts = -st.v / a;
        if (ts <= rem) { st.x += st.v * ts + 0.5 * a * ts * ts; st.v = 0; st.t += ts; rem -= ts; st.phase = 'rest'; continue; }
        st.x += st.v * rem + 0.5 * a * rem * rem; st.v += a * rem; st.t += rem; rem = 0;
      }
    }
    return st;
  }

  /* Еңіс + еден есебінің аналитикалық шешімі (теория бағанасы үшін). v0 — еңіс бойымен төмен бастапқы жылдамдық */
  function inclineAnalytic(P, v0 = 0) {
    const sinT = Math.sin(P.theta), cosT = Math.cos(P.theta), a = P.g * (sinT - P.mu * cosT);
    const out = { a, slides: a > 1e-12 || v0 > 0, reaches: false, tBottom: null, vBottom: null, vFloor: null, xStop: null, sStop: null, tStop: null };
    if (!(a > 1e-12 || v0 > 0)) { out.sStop = 0; return out; }
    if (a >= 0) { out.reaches = true; const d = v0 * v0 + 2 * a * P.L; out.vBottom = Math.sqrt(d); out.tBottom = Math.abs(a) < 1e-12 ? P.L / v0 : (out.vBottom - v0) / a; }
    else { // тежеледі: жолда тоқтауы мүмкін
      const sS = (v0 * v0) / (2 * -a);
      if (sS < P.L) { out.sStop = sS; out.tStop = v0 / -a; return out; }
      out.reaches = true; out.vBottom = Math.sqrt(v0 * v0 + 2 * a * P.L); out.tBottom = (out.vBottom - v0) / a;
    }
    out.vFloor = out.vBottom * cosT; // бұрыштағы серпімсіз өту
    out.xStop = P.mu > 1e-12 ? (out.vFloor * out.vFloor) / (2 * P.mu * P.g) : Infinity;
    out.tStop = out.tBottom + (P.mu > 1e-12 ? out.vFloor / (P.mu * P.g) : Infinity);
    return out;
  }

  /* ---------- Тербеліс ---------- */
  /* Серіппелі маятник: x'' = -(k/m)x - (c/m)x'. x — тепе-теңдіктен ығысу */
  function springDeriv(p) { return (s) => [s[1], -(p.k / p.m) * s[0] - (p.c / p.m) * s[1]]; }
  function springPeriod(m, k) { return 2 * Math.PI * Math.sqrt(m / k); }
  function springAnalytic(A, m, k, c, t) { // x(0)=A, v(0)=0, әлсіз өшу
    const w0 = Math.sqrt(k / m), gam = c / (2 * m), wd = Math.sqrt(Math.max(w0 * w0 - gam * gam, 1e-12));
    return Math.exp(-gam * t) * A * (Math.cos(wd * t) + (gam / wd) * Math.sin(wd * t));
  }
  /* Математикалық маятник: θ'' = -(g/L) sinθ - b θ' */
  function pendDeriv(p) { return (s) => [s[1], -(p.g / p.L) * Math.sin(s[0]) - p.b * s[1]]; }
  function agm(a, b) { for (let i = 0; i < 40; i++) { const an = (a + b) / 2; b = Math.sqrt(a * b); a = an; } return a; }
  /* Дәл кезең: T = 4√(L/g)·K(sin(θ0/2)), K = π/(2·AGM(1,cos(θ0/2)))  =>  T = 2π√(L/g)/AGM(1,cos(θ0/2)) */
  function pendPeriodExact(L, g, theta0) { return (2 * Math.PI * Math.sqrt(L / g)) / agm(1, Math.cos(theta0 / 2)); }
  function pendPeriodSmall(L, g) { return 2 * Math.PI * Math.sqrt(L / g); }

  /* Теріс→оң нөлден өтуді интерполяциямен ұстап, кезеңді өлшейтін құрал */
  function periodMeter() {
    return { last: null, T: null, prev: null, n: 0,
      feed(t, x) {
        if (this.prev !== null && this.prev < 0 && x >= 0) {
          const tc = this.pt + (t - this.pt) * (-this.prev / (x - this.prev));
          if (this.last !== null) { this.T = tc - this.last; this.n++; }
          this.last = tc;
        }
        this.prev = x; this.pt = t;
      } };
  }

  return { D2R, PLANETS, rk4, projAnalytic, dragK, projSimulate, projDeriv, inclineForces, inclineInit, inclineStep, inclineAnalytic,
    springDeriv, springPeriod, springAnalytic, pendDeriv, pendPeriodExact, pendPeriodSmall, periodMeter };
});
