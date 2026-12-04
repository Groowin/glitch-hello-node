/* Түзусызықты қозғалыс: таза физика (DOM-сыз). Браузерде PL.X_kinematics, Node-та require() */
(function (root, factory) {
  const X = factory();
  if (typeof module === 'object' && module.exports) module.exports = X;
  else { root.PL = root.PL || {}; root.PL.X_kinematics = X; }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  /* Тұрақты үдеумен қозғалыс: x = x0 + v0·t + a·t²/2, v = v0 + a·t */
  function uam(p, t) { return { x: p.x0 + p.v0 * t + 0.5 * p.a * t * t, v: p.v0 + p.a * t }; }

  /* Көлік алға ғана жүреді: тежегенде (a<0) v=0 болғанда тоқтайды, артқа кетпейді (v0 ≥ 0) */
  function carStop(p) { return p.a < 0 ? { t: p.v0 / -p.a, s: (p.v0 * p.v0) / (2 * -p.a) } : null; }
  function car(p, t) {
    const st = carStop(p);
    if (st && t >= st.t) return { x: p.x0 + st.s, v: 0, a: 0, stopped: true };
    const s = uam(p, t); return { x: s.x, v: s.v, a: p.a, stopped: false };
  }

  /* Сандық қадам (жылдамдық-Верле: тұрақты a үшін нақты). s = {x, v}; көлік тоқтау логикасымен */
  function step(s, a, dt, forwardOnly) {
    if (forwardOnly && a < 0 && s.v + a * dt < 0) {
      const ts = s.v / -a; s.x += s.v * ts + 0.5 * a * ts * ts; s.v = 0; return s;
    }
    if (forwardOnly && s.v === 0 && a <= 0) return s;
    s.x += s.v * dt + 0.5 * a * dt * dt; s.v += a * dt; return s;
  }

  /* Жүгіруші (x = d + vr·t) мен көлік (x = v0·t + a·t²/2) қашан кездеседі: ½a t² + (v0 − vr) t − d = 0. Оң түбірлер өсу ретімен */
  function meet(car0, runner) {
    const A = 0.5 * car0.a, B = car0.v0 - runner.v, C = car0.x0 - runner.x0, out = [];
    if (Math.abs(A) < 1e-12) { if (Math.abs(B) > 1e-12) { const t = -C / B; if (t >= 0) out.push(t); } return out; }
    const D = B * B - 4 * A * C; if (D < 0) return out;
    const r = Math.sqrt(D); [(-B - r) / (2 * A), (-B + r) / (2 * A)].sort((p, q) => p - q).forEach((t) => { if (t >= -1e-12) out.push(Math.max(0, t)); });
    return out;
  }
  /* Арақашықтық ең үлкен болатын сәт: жылдамдықтар теңескенде v_көлік = v_жүгіруші */
  function maxGapTime(car0, runner) { return car0.a !== 0 ? (runner.v - car0.v0) / car0.a : null; }

  /* Еркін түсу: y — биіктік (жоғары оң), v0 жоғары қарай оң */
  function fall(h, v0, g) {
    const D = Math.sqrt(v0 * v0 + 2 * g * h);
    return { tHit: (v0 + D) / g, vHit: D, tApex: v0 > 0 ? v0 / g : 0, Hmax: h + (v0 > 0 ? (v0 * v0) / (2 * g) : 0),
      at: (t) => ({ y: h + v0 * t - 0.5 * g * t * t, v: v0 - g * t }) };
  }
  /* Тыныштықтан түскен дененің тең τ аралықтарда өтетін жолдары: s_k = g·τ²·(2k−1)/2 → 1:3:5:7… */
  function fallStrips(g, tau, n) { const o = []; for (let k = 1; k <= n; k++) o.push((g * tau * tau * (2 * k - 1)) / 2); return o; }

  /* Галилей түрлендіруі (1D): x = x' + V·t,  v = v' + V,  a = a' */
  const addVel = (vFrame, vRel) => vFrame + vRel;
  const relVel = (vA, vB) => vB - vA; // B-ның A-ға қатысты жылдамдығы

  return { uam, car, carStop, step, meet, maxGapTime, fall, fallStrips, addVel, relVel };
});
