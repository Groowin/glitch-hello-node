/* Шеңбер бойымен қозғалыс: таза физика (DOM-сыз). Браузерде PL.X_circular, Node-та require() */
(function (root, factory) {
  const X = factory();
  if (typeof module === 'object' && module.exports) module.exports = X;
  else { root.PL = root.PL || {}; root.PL.X_circular = X; }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const G0 = 9.81;

  /* Біркелкі айналу: v және R берілсе — қалған шамалар */
  function fromVR(v, R) { const omega = v / R, T = 2 * Math.PI / omega; return { v, R, omega, T, nu: 1 / T, a: v * v / R }; }
  function fromOmegaR(omega, R) { return fromVR(omega * R, R); }
  function fromTR(T, R) { return fromOmegaR(2 * Math.PI / T, R); }

  /* Нақты (аналитикалық) қозғалыс: центр (cx,cy), бастапқы бұрыш phi0, айналу бағыты қарсы сағат тілі */
  function exact(p, t) {
    const ph = p.phi0 + p.omega * t, c = Math.cos(ph), s = Math.sin(ph);
    return { x: p.cx + p.R * c, y: p.cy + p.R * s, vx: -p.omega * p.R * s, vy: p.omega * p.R * c, ax: -p.omega * p.omega * p.R * c, ay: -p.omega * p.omega * p.R * s };
  }

  /* Жіптегі шар: жіптің керілу күші центрге бағытталған, шамасы T=m v0²/R (тұрақты шама, бағыты — центрге).
     Күйі s={x,y,vx,vy} (центр координатада (cx,cy)); RK4. Жіп үзілсе (cut=true) еркін қозғалыс (F=0). */
  function accel(s, p, cut) {
    if (cut) return [0, 0];
    const dx = s.x - p.cx, dy = s.y - p.cy, r = Math.hypot(dx, dy), F = p.m * p.v0 * p.v0 / p.R / p.m;
    return [-F * dx / r, -F * dy / r];
  }
  function stepRK4(s, p, dt, cut) {
    const f = (q) => { const a = accel(q, p, cut); return [q.vx, q.vy, a[0], a[1]]; };
    const q0 = [s.x, s.y, s.vx, s.vy], add = (q, k, h) => ({ x: q[0] + k[0] * h, y: q[1] + k[1] * h, vx: q[2] + k[2] * h, vy: q[3] + k[3] * h });
    const k1 = f(s), k2 = f(add(q0, k1, dt / 2)), k3 = f(add(q0, k2, dt / 2)), k4 = f(add(q0, k3, dt));
    s.x += dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); s.y += dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
    s.vx += dt / 6 * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]); s.vy += dt / 6 * (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3]);
    return s;
  }

  /* Дөңес көпір (центр төменде): көлік жоғарғы нүктеден θ бұрышта; жылдамдығы тұрақты v.
     Радиалды бағытта: m g cosθ − N = m v²/R  →  N = m (g cosθ − v²/R). */
  function bridgeConvexN(m, v, R, theta, g = G0) { return m * (g * Math.cos(theta) - v * v / R); }
  /* Ойыс көпір (центр жоғарыда): көлік ең төменгі нүктеден θ бұрышта: N − m g cosθ = m v²/R */
  function bridgeConcaveN(m, v, R, theta, g = G0) { return m * (g * Math.cos(theta) + v * v / R); }
  /* Дөңес көпірдің жоғарғы нүктесінде салмақсыздық жылдамдығы */
  function weightlessV(R, g = G0) { return Math.sqrt(g * R); }
  /* Дөңес көпірде көлік жолдан қай бұрышта ажырайды (N=0): cosθ = v²/(gR), тек v ≤ √(gR) үшін; v ≥ √(gR) болса сәтінде жоғарғы нүктеде */
  function leaveAngle(v, R, g = G0) { const c = v * v / (g * R); return c >= 1 ? 0 : Math.acos(c); }

  /* Вираж: жол сыртқа қарай көтеріледі (көлбеу бұрышы α), центр ішкі жағында. Радиус R, жылдамдық v, масса m.
     Күштер: ауырлық m g (төмен), N (жолға перпендикуляр: ішке және жоғары), f (жол бойымен, ТӨБЕГЕ=сыртқа-жоғары оң).
     Ішке (центрге): −N sinα + f cosα = −m v²/R ;  Тік: N cosα + f sinα = m g.
     Шешімі: N = m (g cosα + (v²/R) sinα),  f = m (g sinα − (v²/R) cosα).
     f>0: көлік төмен сырғығысы келеді (үйкеліс жоғары), f<0: сыртқа лақтырылғысы келеді (үйкеліс ішке-төмен). */
  function bank(m, v, R, alpha, g = G0) {
    const ac = v * v / R, N = m * (g * Math.cos(alpha) + ac * Math.sin(alpha)), f = m * (g * Math.sin(alpha) - ac * Math.cos(alpha));
    return { N, f, muMin: Math.abs(f) / N, alphaIdeal: Math.atan2(ac, g), vIdeal: Math.sqrt(g * R * Math.tan(alpha)) };
  }
  return { G0, fromVR, fromOmegaR, fromTR, exact, accel, stepRK4, bridgeConvexN, bridgeConcaveN, weightlessV, leaveAngle, bank };
});
