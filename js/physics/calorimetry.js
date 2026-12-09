/* Жылу мөлшері физикасы (таза математика, DOM жоқ): Q = cmΔT, жылулық баланс (калориметр), меншікті жылу сыйымдылықты өлшеу,
   екі дененің жылу алмасуы (жылу өткізгіштігі G, сыртқа жоғалту g), электр қыздырғыш P·t, отынның жануы Q = qm және ПӘК. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else { root.PL = root.PL || {}; root.PL.X_calorimetry = factory(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  /* меншікті жылу сыйымдылық c, Дж/(кг·К) */
  const SPEC = {
    water: { name: 'Су', c: 4186 }, ice: { name: 'Мұз', c: 2100 }, ethanol: { name: 'Спирт', c: 2440 }, oil: { name: 'Күнбағыс майы', c: 1970 }, mercury: { name: 'Сынап', c: 139 },
    al: { name: 'Алюминий', c: 897 }, cu: { name: 'Мыс', c: 385 }, fe: { name: 'Болат', c: 460 }, brass: { name: 'Жез', c: 380 }, lead: { name: 'Қорғасын', c: 130 }, glass: { name: 'Шыны', c: 840 },
  };
  /* отынның меншікті жану жылуы q, Дж/кг */
  const FUEL = {
    wood: { name: 'Құрғақ отын (ағаш)', q: 1.0e7 }, coal: { name: 'Тас көмір', q: 2.7e7 }, ethanol: { name: 'Спирт', q: 2.7e7 }, kerosene: { name: 'Керосин', q: 4.6e7 },
    gasoline: { name: 'Бензин', q: 4.6e7 }, gas: { name: 'Табиғи газ', q: 4.4e7 }, hydrogen: { name: 'Сутегі', q: 1.2e8 },
  };
  const heat = (c, m, dT) => c * m * dT;                                              // Q = c·m·ΔT, Дж
  const heatCap = (c, m) => c * m;                                                    // C = c·m, Дж/К

  /* ---- жылулық баланс: тепе-теңдік температурасы (бөлінген жылу = алынған жылу): ΣCᵢ(Tᵢ − T_f) = 0 ---- */
  function mixTemp(bodies) { let a = 0, b = 0; for (const x of bodies) { const C = x.C != null ? x.C : x.c * x.m; a += C * x.T; b += C; } return a / b; }
  /* калориметр тәжірибесі: қыздырылған дене (m_x, T_x) суға түседі; c_x = (m_w·c_w + C_cal)(T_f − T_w)/(m_x(T_x − T_f)) */
  function specificHeatFromMix(mw, cw, Ccal, Tw, mx, Tx, Tf) { return (mw * cw + Ccal) * (Tf - Tw) / (mx * (Tx - Tf)); }

  /* ---- екі дене: Cₙ Tₙ' = ±G(T₁ − T₂) − gₙ(Tₙ − Tₐ) ---- */
  /* G — жылу өткізгіштік (Вт/К) денелер арасында; g₁,g₂ — сыртқы ортаға жоғалту коэффициенттері; Ta — орта температурасы.
     s = { T1, T2, Q12 (1→2 берілген жылу), L1, L2 (орта жоғалтқан) } — Q-лар интегралданады. RK4. */
  function twoBodyInit(T1, T2) { return { T1, T2, Q12: 0, L1: 0, L2: 0, t: 0 }; }
  function twoBodyStep(s, dt, p) {
    const f = (T1, T2) => { const q = p.G * (T1 - T2), l1 = (p.g1 || 0) * (T1 - p.Ta), l2 = (p.g2 || 0) * (T2 - p.Ta); return [(-q - l1) / p.C1, (q - l2) / p.C2, q, l1, l2]; };
    const k1 = f(s.T1, s.T2), k2 = f(s.T1 + 0.5 * dt * k1[0], s.T2 + 0.5 * dt * k1[1]), k3 = f(s.T1 + 0.5 * dt * k2[0], s.T2 + 0.5 * dt * k2[1]), k4 = f(s.T1 + dt * k3[0], s.T2 + dt * k3[1]);
    const w = (i) => dt / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
    s.T1 += w(0); s.T2 += w(1); s.Q12 += w(2); s.L1 += w(3); s.L2 += w(4); s.t += dt; return s;
  }
  /* жоғалтусыз нақты шешім: ΔT = (T₁−T₂)e^{−t/τ}, τ = C₁C₂/((C₁+C₂)G) */
  const tauTwo = (C1, C2, G) => C1 * C2 / ((C1 + C2) * G);
  function twoBodyExact(C1, T1, C2, T2, G, t) { const Tf = (C1 * T1 + C2 * T2) / (C1 + C2), d = (T1 - T2) * Math.exp(-t / tauTwo(C1, C2, G)); return { T1: Tf + C2 / (C1 + C2) * d, T2: Tf - C1 / (C1 + C2) * d, Tf }; }

  /* ---- қыздырғыш: C·T' = P − g(T − Tₐ) ---- */
  const heaterT = (T0, Ta, P, g, C, t) => (g > 0 ? Ta + P / g - (Ta + P / g - T0) * Math.exp(-g * t / C) : T0 + P * t / C);
  function heaterStep(T, dt, p) { const f = (x) => (p.P - p.g * (x - p.Ta)) / p.C; const k1 = f(T), k2 = f(T + 0.5 * dt * k1), k3 = f(T + 0.5 * dt * k2), k4 = f(T + dt * k3); return T + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4); }
  const heaterTime = (C, dT, P) => C * dT / P;                                        // жоғалтусыз: t = cmΔT/P

  /* ---- отын: Q = q·m; қуат P_су = η·q·ṁ; ПӘК η = Q_пайдалы/Q_толық ---- */
  const fuelHeat = (q, m) => q * m;
  const efficiency = (Quseful, Qfull) => Quseful / Qfull;
  const fuelNeeded = (Q, q, eta = 1) => Q / (q * eta);

  return { SPEC, FUEL, heat, heatCap, mixTemp, specificHeatFromMix, twoBodyInit, twoBodyStep, tauTwo, twoBodyExact, heaterT, heaterStep, heaterTime, fuelHeat, efficiency, fuelNeeded };
});
