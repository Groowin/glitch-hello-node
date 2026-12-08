/* Гидродинамика физикасы (таза математика, DOM жоқ): үздіксіздік және Бернулли (құбыр, Вентури), Торричелли (ыдыстан ағу), тұтқырлық (Стокс). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else { root.PL = root.PL || {}; root.PL.X_hydrodynamics = factory(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const G = 9.81;
  /* ρ (кг/м³), η (Па·с), 20 °C шамасында */
  const LIQ = { water: { rho: 1000, eta: 0.001, name: 'Су' }, oil: { rho: 880, eta: 0.25, name: 'Мотор майы' }, glycerin: { rho: 1260, eta: 1.4, name: 'Глицерин' }, honey: { rho: 1400, eta: 10, name: 'Бал (шамамен)' } };
  const BALL = { steel: { rho: 7800, name: 'Болат' }, glass: { rho: 2500, name: 'Шыны' }, lead: { rho: 11300, name: 'Қорғасын' }, wood: { rho: 700, name: 'Ағаш' } };

  /* ================= 1. ҚҰБЫР: үздіксіздік + Бернулли ================= */
  /* радиус профилі: r1 → r2 (косинусты тегіс тарылу x∈[xa,xb]), содан кейін r2, [xc,xd] кері кеңею */
  function radius(x, p) {
    const s = (t) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, t)));
    return p.r1 + (p.r2 - p.r1) * (s((x - p.xa) / (p.xb - p.xa)) - s((x - p.xc) / (p.xd - p.xc)));
  }
  const area = (x, p) => Math.PI * radius(x, p) ** 2;
  const speed = (x, p) => p.Q / area(x, p);                                           // S·v = Q
  const pressure = (x, p) => p.p1 + 0.5 * p.rho * ((p.Q / (Math.PI * p.r1 * p.r1)) ** 2 - speed(x, p) ** 2); // p₁ — кіріс (кең бөлік, r₁) қысымы; горизонталь құбыр: p + ρv²/2 = const
  const head = (x, p) => pressure(x, p) / (p.rho * G);                                  // пьезометр түтігіндегі баған биіктігі (артық қысым бойынша)
  const dpVenturi = (S1, S2, Q, rho) => 0.5 * rho * ((Q / S2) ** 2 - (Q / S1) ** 2);   // Δp = p1 − p2
  const flowFromDp = (S1, S2, dp, rho) => S1 * Math.sqrt(2 * dp / (rho * ((S1 / S2) ** 2 - 1)));
  /* тасушы бөлшек (ағыс сызығы бойымен): dx/dt = Q/S(x), RK4 */
  function tracerStep(x, p, dt) {
    const f = (xx) => speed(xx, p), k1 = f(x), k2 = f(x + 0.5 * dt * k1), k3 = f(x + 0.5 * dt * k2), k4 = f(x + dt * k3);
    return x + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4);
  }
  const maxSpeedCavitationFree = (rho, p1, vmax) => p1 - 0.5 * rho * vmax * vmax;     // (қосымша) — ең төмен қысым бағасы

  /* ================= 2. ТОРРИЧЕЛЛИ ================= */
  const efflux = (h, g = G) => Math.sqrt(2 * g * Math.max(h, 0));                       // v = √(2gh)
  const levelAnalytic = (h0, ratio, t, g = G) => { const s = Math.sqrt(h0) - ratio * Math.sqrt(g / 2) * t; return s > 0 ? s * s : 0; }; // ratio = S_тесік/S_ыдыс
  const drainTime = (h0, ratio, g = G) => Math.sqrt(2 * h0 / g) / ratio;
  function levelStep(h, ratio, dt, g = G) {                                             // dh/dt = −ratio·√(2gh), RK4
    const f = (hh) => -ratio * Math.sqrt(2 * g * Math.max(hh, 0)), k1 = f(h), k2 = f(h + 0.5 * dt * k1), k3 = f(h + 0.5 * dt * k2), k4 = f(h + dt * k3);
    return Math.max(0, h + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4));
  }
  const jetRange = (yHole, H) => 2 * Math.sqrt(Math.max(yHole, 0) * Math.max(H - yHole, 0));  // тесік биіктігі yHole, су беті H (жерден)
  /* тамшы: тесіктен v көлденең жылдамдықпен шығады, жерге түскенге дейінгі қашықтық ((x,y) бойынша интеграл) */
  function jetLanding(v, yHole, g = G, dt = 1e-4) { let x = 0, y = yHole, vy = 0; while (true) { const yn = y + vy * dt - 0.5 * g * dt * dt; if (yn <= 0) { x += v * dt * (y / (y - yn)); break; } y = yn; vy -= g * dt; x += v * dt; } return x; }   // Верле қадамы (g=const үшін дәл) + соңғы қадамда интерполяция
  const jetPos = (v, yHole, t, g = G) => [v * t, yHole - 0.5 * g * t * t];

  /* ================= 3. ТҰТҚЫРЛЫҚ: шарик сұйықта (Стокс) ================= */
  const vol = (r) => 4 / 3 * Math.PI * r ** 3;
  const stokesTerminal = (r, rhoB, rhoF, eta, g = G) => 2 * r * r * (rhoB - rhoF) * g / (9 * eta);
  const stokesTau = (r, rhoB, eta) => 2 * rhoB * r * r / (9 * eta);                       // m/(6πηr)
  const reynolds = (rhoF, v, r, eta) => rhoF * Math.abs(v) * 2 * r / eta;
  /* Re-ге байланысты түзету (Шиллер–Науманн, Re < 800): F = 6πηrv·(1 + 0.15 Re^0.687); Re → 0 болғанда Стокс заңына ауысады */
  const dragFactor = (Re) => 1 + 0.15 * Math.pow(Re, 0.687);
  function dragForce(v, r, rhoF, eta, mode) {
    const f = 6 * Math.PI * eta * r * v;
    return mode === 'stokes' ? f : f * dragFactor(reynolds(rhoF, v, r, eta));
  }
  /* m dv/dt = (ρ_ш − ρ_с) V g − F_drag(v)  (v — төмен қарай оң; қосылған масса ескерілмейді) */
  function ballAccel(v, p) { const V = vol(p.r), m = p.rhoB * V; return ((p.rhoB - p.rhoF) * V * (p.g || G) - dragForce(v, p.r, p.rhoF, p.eta, p.mode)) / m; }
  function ballStep(s, p, dt) {
    const h0 = p.h || 1e-4, n = Math.max(1, Math.ceil(dt / h0)), h = dt / n;
    for (let i = 0; i < n; i++) {
      const v = s.v, k1 = ballAccel(v, p), k2 = ballAccel(v + 0.5 * h * k1, p), k3 = ballAccel(v + 0.5 * h * k2, p), k4 = ballAccel(v + h * k3, p);
      const vn = v + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4); s.x += 0.5 * (v + vn) * h; s.v = vn; s.t += h;
    }
    return s;
  }
  const ballInit = () => ({ x: 0, v: 0, t: 0 });
  /* шекті жылдамдық: ρ_ш g V' = F_drag(v) теңдеуін бисекциямен шешу (Re түзетуімен) */
  function terminalNumeric(p) {                                                        // төмен қарай батса v>0, жоғары қалқыса v<0
    const a0 = ballAccel(0, p); if (a0 === 0) return 0;
    const sg = a0 > 0 ? 1 : -1, f = (u) => sg * ballAccel(sg * u, p); let lo = 0, hi = Math.max(1e-9, Math.abs(stokesTerminal(p.r, p.rhoB, p.rhoF, p.eta, p.g || G)) * 1.0001);
    while (f(hi) > 0) hi *= 2;
    for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; (f(mid) > 0 ? (lo = mid) : (hi = mid)); }
    return sg * (lo + hi) / 2;
  }
  /* таза Стокс үшін аналитикалық: v(t) = vt(1 − e^{−t/τ}), x(t) = vt(t − τ(1 − e^{−t/τ})) */
  const stokesV = (t, vt, tau) => vt * (1 - Math.exp(-t / tau));
  const stokesX = (t, vt, tau) => vt * (t - tau * (1 - Math.exp(-t / tau)));

  return { G, LIQ, BALL, radius, area, speed, pressure, head, dpVenturi, flowFromDp, tracerStep, maxSpeedCavitationFree,
    efflux, levelAnalytic, drainTime, levelStep, jetRange, jetLanding, jetPos,
    vol, stokesTerminal, stokesTau, reynolds, dragFactor, dragForce, ballAccel, ballStep, ballInit, terminalNumeric, stokesV, stokesX };
});
