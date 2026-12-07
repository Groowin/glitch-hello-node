/* Гидростатика физикасы (таза математика, DOM жоқ): қысым p=ρgh, Паскаль/гидравликалық пресс, Архимед күші, жүзу.
   Координата: y — дененің ОРТАСЫНЫҢ су бетінен биіктігі (жоғары оң). Су ыдысы кең деп алынады (деңгей өзгермейді). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else { root.PL = root.PL || {}; root.PL.X_hydrostatics = factory(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const G = 9.81, P_ATM = 101325;
  const RHO = { water: 1000, salt: 1030, oil: 800, glycerin: 1260, mercury: 13600 };
  const NAMES = { water: 'Су', salt: 'Тұзды су', oil: 'Мұнай', glycerin: 'Глицерин', mercury: 'Сынап' };

  const pressure = (rho, h, p0 = 0, g = G) => p0 + rho * g * h;                      // тереңдіктегі қысым (p0 = 0 → артық қысым)
  const hydForce = (F1, S1, S2) => F1 * S2 / S1;                                      // F2/F1 = S2/S1
  const hydDisp = (d1, S1, S2) => d1 * S1 / S2;                                       // сұйық көлемі сақталады: S1 d1 = S2 d2
  const hydMinForce = (mLoad, S1, S2, g = G) => mLoad * g * S1 / S2;                  // жүкті көтеруге керек ең аз F1

  /* ---- денелер: куб (қабырға a) және шар (радиус R) ---- */
  const volume = (shape, size) => shape === 'cube' ? size ** 3 : 4 / 3 * Math.PI * size ** 3;
  const half = (shape, size) => shape === 'cube' ? size / 2 : size;                    // центрден төменгі нүктеге дейін
  const capVolume = (R, h) => Math.PI * h * h * (3 * R - h) / 3;                       // шар сегментінің көлемі
  /* батқан тереңдік (дененің ең төменгі нүктесінің беттен төмен тереңдігі) */
  const depthBelow = (shape, size, y) => half(shape, size) - y;
  function submergedVolume(shape, size, y) {
    const d = depthBelow(shape, size, y);
    if (shape === 'cube') return size * size * Math.min(Math.max(d, 0), size);
    return capVolume(size, Math.min(Math.max(d, 0), 2 * size));
  }
  const buoyancy = (rhoF, shape, size, y, g = G) => rhoF * g * submergedVolume(shape, size, y);
  const mass = (rhoB, shape, size) => rhoB * volume(shape, size);

  /* жүзу тепе-теңдігі: y_eq (центрдің биіктігі) немесе null (батады, ρ_дене ≥ ρ_сұйық) */
  function equilibrium(shape, size, rhoB, rhoF) {
    if (rhoB >= rhoF) return null;
    const f = rhoB / rhoF;
    if (shape === 'cube') return size / 2 - f * size;                                  // батқан ұзындық = f·a
    const V = volume('sphere', size) * f; let lo = 0, hi = 2 * size;                  // шар: сегмент көлемі = f·V
    for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; (capVolume(size, mid) < V ? (lo = mid) : (hi = mid)); }
    return size - (lo + hi) / 2;
  }
  const submergedFraction = (rhoB, rhoF) => Math.min(1, rhoB / rhoF);
  /* су бетіндегі қима ауданы және қайтарушы күш жұғырты k = dF/dy тепе-теңдікте */
  function stiffness(shape, size, rhoF, y, g = G) {
    if (shape === 'cube') return rhoF * g * size * size;
    const h = Math.min(Math.max(depthBelow(shape, size, y), 0), 2 * size);
    return rhoF * g * Math.PI * (2 * size * h - h * h);
  }
  function dampingFor(p, zeta) {
    const y0 = equilibrium(p.shape, p.size, p.rhoB, p.rhoF); if (y0 == null) return 0;
    return 2 * zeta * Math.sqrt(stiffness(p.shape, p.size, p.rhoF, y0, p.g || G) * mass(p.rhoB, p.shape, p.size));
  }
  const smallPeriod = (p) => { const y0 = equilibrium(p.shape, p.size, p.rhoB, p.rhoF); return 2 * Math.PI * Math.sqrt(mass(p.rhoB, p.shape, p.size) / stiffness(p.shape, p.size, p.rhoF, y0, p.g || G)); };

  /* ---- динамика: m y'' = −mg + F_A(y) − c·v·(суға тиген үлес) ; түбі: yFloor (центр биіктігінің ең төменгісі) ---- */
  const init = (y0, v0 = 0) => ({ y: y0, v: v0, t: 0, onFloor: false });
  function accel(p, y, v) {
    const g = p.g || G, V = volume(p.shape, p.size), m = p.rhoB * V, Vs = submergedVolume(p.shape, p.size, y);
    return (-m * g + p.rhoF * g * Vs - (p.c || 0) * (Vs / V) * v) / m;
  }
  function step(s, p, dt) {
    const h0 = p.h || 0.0005, n = Math.max(1, Math.ceil(dt / h0)), h = dt / n;
    for (let i = 0; i < n; i++) {
      const y = s.y, v = s.v;
      const k1y = v, k1v = accel(p, y, v), k2y = v + 0.5 * h * k1v, k2v = accel(p, y + 0.5 * h * k1y, v + 0.5 * h * k1v);
      const k3y = v + 0.5 * h * k2v, k3v = accel(p, y + 0.5 * h * k2y, v + 0.5 * h * k2v), k4y = v + h * k3v, k4v = accel(p, y + h * k3y, v + h * k3v);
      s.y += h / 6 * (k1y + 2 * k2y + 2 * k3y + k4y); s.v += h / 6 * (k1v + 2 * k2v + 2 * k3v + k4v); s.t += h;
      s.onFloor = false;
      if (p.yFloor != null && s.y <= p.yFloor) { s.y = p.yFloor; if (s.v < 0) s.v = 0; if (accel(p, s.y, 0) <= 0) s.onFloor = true; }
    }
    return s;
  }
  /* түбіне тірелген дененің реакциясы N = (ρ_дене − ρ_сұйық)·V·g (толық батқанда) */
  const floorReaction = (p, y) => { const g = p.g || G; return Math.max(0, mass(p.rhoB, p.shape, p.size) * g - buoyancy(p.rhoF, p.shape, p.size, y, g)); };
  /* динамометр көрсеткіші (дене сұйықта ұсталғанда) */
  const apparentWeight = (p, y) => { const g = p.g || G; return mass(p.rhoB, p.shape, p.size) * g - buoyancy(p.rhoF, p.shape, p.size, y, g); };

  return { G, P_ATM, RHO, NAMES, pressure, hydForce, hydDisp, hydMinForce, volume, half, capVolume, depthBelow, submergedVolume, buoyancy, mass, equilibrium, submergedFraction, stiffness, dampingFor, smallPeriod, init, accel, step, floorReaction, apparentWeight };
});
