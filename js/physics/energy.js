/* Жұмыс, қуат және энергия: таза физика (DOM-сыз). Браузерде PL.X_energy, Node-та require() */
(function (root, factory) {
  const X = factory();
  if (typeof module === 'object' && module.exports) module.exports = X;
  else { root.PL = root.PL || {}; root.PL.X_energy = X; }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const G0 = 9.81;

  /* ---------- 1) Үйкелісті көлбеу жазықтық + көлденең жол ----------
     p = {h (бастапқы биіктік), alpha (рад), mu, m, g}. Дене тыныштықтан басталады.
     Бұрыш доға арқылы тегістелген: жылдамдықтың шамасы сақталады. s — жол бойынша қашықтық. */
  function slideGeom(p) { const L = p.h / Math.sin(p.alpha); return { L, xBottom: L * Math.cos(p.alpha) }; }
  function slideSlides(p) { return Math.tan(p.alpha) > p.mu; }
  function slideAnalytic(p) {
    const g = p.g || G0, { L, xBottom } = slideGeom(p);
    if (!slideSlides(p)) return { slides: false, L, xBottom, a1: 0, tSlope: 0, vB: 0, sFlat: 0, tFlat: 0, tTotal: 0, xStop: 0, Qtot: 0 };
    const a1 = g * (Math.sin(p.alpha) - p.mu * Math.cos(p.alpha)), tSlope = Math.sqrt((2 * L) / a1), vB = a1 * tSlope;
    const sFlat = (vB * vB) / (2 * p.mu * g), tFlat = vB / (p.mu * g);
    return { slides: true, L, xBottom, a1, tSlope, vB, sFlat, tFlat, tTotal: tSlope + tFlat, xStop: xBottom + sFlat, Qtot: p.m * g * p.h };
  }
  /* Нақты күй t сәтінде (аналитикалық): {s, v, y, x} */
  function slideAt(p, t) {
    const g = p.g || G0, A = slideAnalytic(p);
    if (!A.slides) return { s: 0, v: 0, y: p.h, x: 0 };
    let s, v;
    if (t <= A.tSlope) { s = 0.5 * A.a1 * t * t; v = A.a1 * t; }
    else { const u = Math.min(t - A.tSlope, A.tFlat); s = A.L + A.vB * u - 0.5 * p.mu * g * u * u; v = Math.max(0, A.vB - p.mu * g * u); }
    return slidePos(p, s, v);
  }
  function slidePos(p, s, v) {
    const { L } = slideGeom(p), ca = Math.cos(p.alpha), sa = Math.sin(p.alpha);
    return s <= L ? { s, v, y: p.h - s * sa, x: s * ca } : { s, v, y: 0, x: L * ca + (s - L) };
  }
  /* Сандық қадам (бөліктік-тұрақты үдеу үшін нақты). st = {s, v, Q}; Q — үйкеліс жұмысы (Дж) */
  function slideStep(st, dt, p) {
    const g = p.g || G0, { L } = slideGeom(p), a1 = g * (Math.sin(p.alpha) - p.mu * Math.cos(p.alpha)), fS = p.mu * p.m * g * Math.cos(p.alpha), fF = p.mu * p.m * g;
    if (a1 <= 0 && st.s < L && st.v === 0) return st;
    let rem = dt, guard = 0;
    while (rem > 1e-15 && guard++ < 8) {
      if (st.s < L) {
        let tc = Infinity; if (a1 > 0) tc = (-st.v + Math.sqrt(st.v * st.v + 2 * a1 * (L - st.s))) / a1;
        const d = Math.min(rem, tc), ds = st.v * d + 0.5 * a1 * d * d;
        st.Q += fS * ds; st.s += ds; st.v += a1 * d; rem -= d; if (d === tc) st.s = L;
      } else {
        if (st.v <= 0) { st.v = 0; return st; }
        const a = -p.mu * g, ts = st.v / -a, d = Math.min(rem, ts), ds = st.v * d + 0.5 * a * d * d;
        st.Q += fF * ds; st.s += ds; st.v = d === ts ? 0 : st.v + a * d; rem -= d; if (d === ts) return st;
      }
    }
    return st;
  }
  const slideEnergy = (p, st) => { const g = p.g || G0, pos = slidePos(p, st.s, st.v); return { Ek: 0.5 * p.m * st.v * st.v, Ep: p.m * g * pos.y, Q: st.Q, y: pos.y }; };

  /* ---------- 2) Тегіс шұңқыр (қисық сым): y = c·x² ----------
     (1+4c²x²)·ẍ + 4c²x·ẋ² = −2cg·x  ⇒  ẍ = −2c·x·(g + 2c·ẋ²)/(1+4c²x²) */
  const bowlAcc = (x, xd, c, g) => (-2 * c * x * (g + 2 * c * xd * xd)) / (1 + 4 * c * c * x * x);
  function bowlStep(st, dt, c, g) { /* RK4, st = {x, xd} */
    g = g || G0;
    const f = (x, v) => [v, bowlAcc(x, v, c, g)];
    const k1 = f(st.x, st.xd), k2 = f(st.x + 0.5 * dt * k1[0], st.xd + 0.5 * dt * k1[1]), k3 = f(st.x + 0.5 * dt * k2[0], st.xd + 0.5 * dt * k2[1]), k4 = f(st.x + dt * k3[0], st.xd + dt * k3[1]);
    st.x += (dt / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); st.xd += (dt / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]); return st;
  }
  function bowlEnergy(st, c, m, g) {
    g = g || G0; const sl = 2 * c * st.x, v2 = (1 + sl * sl) * st.xd * st.xd, y = c * st.x * st.x;
    return { Ek: 0.5 * m * v2, Ep: m * g * y, y, v: Math.sqrt(v2) };
  }
  const bowlVBottom = (h0, g) => Math.sqrt(2 * (g || G0) * h0);
  const bowlPeriodSmall = (c, g) => (2 * Math.PI) / Math.sqrt(2 * c * (g || G0));
  /* Дәл период (амплитуда x0): T = 4/√(2cg) · ∫₀^{π/2} √(1+4c²x0² sin²φ) dφ (Симпсон) */
  function bowlPeriodExact(c, x0, g) {
    g = g || G0; const N = 2000, h = Math.PI / 2 / N, f = (ph) => Math.sqrt(1 + 4 * c * c * x0 * x0 * Math.sin(ph) ** 2);
    let s = f(0) + f(Math.PI / 2); for (let i = 1; i < N; i++) s += f(i * h) * (i % 2 ? 4 : 2);
    return (4 / Math.sqrt(2 * c * g)) * ((s * h) / 3);
  }

  /* ---------- 3) Көтергіш: жұмыс, қуат, ПӘК ----------
     m жүкті h биіктікке v тұрақты жылдамдықпен көтереді; қозғалтқыш ПӘК-і eta */
  function liftAnalytic(p) {
    const g = p.g || G0, Au = p.m * g * p.h, t = p.h / p.v, Pu = p.m * g * p.v;
    return { t, Au, Pu, Pm: Pu / p.eta, Am: Au / p.eta, Q: Au / p.eta - Au, F: p.m * g };
  }
  /* st = {y, Eu (пайдалы жұмыс = ∫F·v dt), Em (қозғалтқыш жұмсаған энергия = ∫P dt)} */
  function liftStep(st, dt, p) {
    const g = p.g || G0; const room = p.h - st.y, d = Math.min(dt, room / p.v); if (d <= 0) return st;
    st.y += p.v * d; st.Eu += p.m * g * p.v * d; st.Em += (p.m * g * p.v * d) / p.eta; return st;
  }
  /* Күштің жұмысы A = F·s·cosα */
  const work = (F, s, alphaRad) => F * s * Math.cos(alphaRad);

  return { G0, slideGeom, slideSlides, slideAnalytic, slideAt, slideStep, slideEnergy, slidePos, bowlAcc, bowlStep, bowlEnergy, bowlVBottom, bowlPeriodSmall, bowlPeriodExact, liftAnalytic, liftStep, work };
});
