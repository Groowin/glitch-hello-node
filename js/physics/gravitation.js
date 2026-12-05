/* Тартылыс және ғарыш қозғалысы: таза физика (DOM-сыз). Браузерде PL.X_gravitation, Node-та require() */
(function (root, factory) {
  const X = factory();
  if (typeof module === 'object' && module.exports) module.exports = X;
  else { root.PL = root.PL || {}; root.PL.X_gravitation = X; }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const G = 6.674e-11, M_E = 5.972e24, R_E = 6.371e6, GM = G * M_E, T_SIDEREAL = 86164.0905, W_E = 2 * Math.PI / T_SIDEREAL;

  const force = (m1, m2, r) => G * m1 * m2 / (r * r);
  const gAt = (h) => GM / ((R_E + h) * (R_E + h));
  const vCirc = (r) => Math.sqrt(GM / r);
  const vEsc = (r) => Math.sqrt(2 * GM / r);
  const period = (a) => 2 * Math.PI * Math.sqrt(a * a * a / GM);
  const geoRadius = () => Math.cbrt(GM * T_SIDEREAL * T_SIDEREAL / (4 * Math.PI * Math.PI));

  /* Күйден (r=(x,y), v=(vx,vy)) орбита элементтері */
  function elements(s) {
    const r = Math.hypot(s.x, s.y), v2 = s.vx * s.vx + s.vy * s.vy, eps = v2 / 2 - GM / r, h = s.x * s.vy - s.y * s.vx, rv = s.x * s.vx + s.y * s.vy;
    const ex = ((v2 - GM / r) * s.x - rv * s.vx) / GM, ey = ((v2 - GM / r) * s.y - rv * s.vy) / GM, e = Math.hypot(ex, ey);
    const p = h * h / GM, out = { r, eps, h, e, p, omega: Math.atan2(ey, ex), dir: Math.sign(h) || 1 };
    if (eps < 0) { out.a = -GM / (2 * eps); out.T = period(out.a); out.rp = out.a * (1 - e); out.ra = out.a * (1 + e); out.type = e < 1e-4 ? 'circle' : 'ellipse'; }
    else { out.rp = p / (1 + e); out.ra = Infinity; out.a = Infinity; out.T = Infinity; out.type = Math.abs(eps) < 1e-9 * GM / r ? 'parabola' : 'hyperbola'; }
    return out;
  }
  /* Орбитаның аналитикалық нүктесі: бұрыш ν (периапсидтен) → (x,y) */
  function conicPoint(el, nu) { const r = el.p / (1 + el.e * Math.cos(nu)), ang = el.omega + el.dir * nu; return { x: r * Math.cos(ang), y: r * Math.sin(ang), r }; }

  /* RK4, сағ=секунд. Күй s={x,y,vx,vy}. Адаптивті қадам: dt ≤ k·√(r³/GM) */
  function acc(x, y) { const r2 = x * x + y * y, r3 = r2 * Math.sqrt(r2); return [-GM * x / r3, -GM * y / r3]; }
  function stepRK4(s, dt) {
    const f = (x, y, vx, vy) => { const a = acc(x, y); return [vx, vy, a[0], a[1]]; };
    const k1 = f(s.x, s.y, s.vx, s.vy), k2 = f(s.x + k1[0] * dt / 2, s.y + k1[1] * dt / 2, s.vx + k1[2] * dt / 2, s.vy + k1[3] * dt / 2),
      k3 = f(s.x + k2[0] * dt / 2, s.y + k2[1] * dt / 2, s.vx + k2[2] * dt / 2, s.vy + k2[3] * dt / 2), k4 = f(s.x + k3[0] * dt, s.y + k3[1] * dt, s.vx + k3[2] * dt, s.vy + k3[3] * dt);
    s.x += dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); s.y += dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
    s.vx += dt / 6 * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]); s.vy += dt / 6 * (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3]); return s;
  }
  function advance(s, T, kmax = 0.004) { let rem = T; while (rem > 1e-9) { const r = Math.hypot(s.x, s.y), d = Math.min(rem, kmax * Math.sqrt(r * r * r / GM)); stepRK4(s, d); rem -= d; if (r < R_E) return false; } return true; }
  const energy = (s) => (s.vx * s.vx + s.vy * s.vy) / 2 - GM / Math.hypot(s.x, s.y);
  const angMom = (s) => s.x * s.vy - s.y * s.vx;
  return { G, M_E, R_E, GM, T_SIDEREAL, W_E, force, gAt, vCirc, vEsc, period, geoRadius, elements, conicPoint, stepRK4, advance, energy, angMom, acc };
});
