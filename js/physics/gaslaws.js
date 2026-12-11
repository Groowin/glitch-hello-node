/* Идеал газ және газ заңдары (таза математика, DOM жоқ):
   1) күй теңдеуі pV = νRT (Менделеев–Клапейрон), тығыздық, молекула саны; МКТ-ның негізгі теңдеуі;
   2) изопроцестер: изотерма (Бойль–Мариотт), изобара (Гей-Люссак/Шарль), изохора; жұмыс W = ∫p dV, ΔU, Q;
   3) Дальтон заңы (қоспа); ван дер Ваальс (нақты газ) және Z-фактор;
   4) Гей-Люссак тәжірибесі: V(t) деректері, ең кіші квадраттар түзуі, абсолют нөлге экстраполяция. */
(function (root, factory) {
  const P = factory();
  if (typeof module === 'object' && module.exports) module.exports = P; else { root.PL = root.PL || {}; root.PL.X_gaslaws = P; }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const KB = 1.380649e-23, NA = 6.02214076e23, R = KB * NA, T0 = 273.15, P0 = 101325;
  /* M, кг/моль; a (Па·м⁶/моль²), b (м³/моль) — ван дер Ваальс; i — еркіндік дәрежесі */
  const SPEC = {
    H2: { name: 'Сутегі H₂', M: 2.016e-3, a: 0.0245, b: 2.66e-5, i: 5 }, He: { name: 'Гелий He', M: 4.003e-3, a: 0.00346, b: 2.38e-5, i: 3 },
    N2: { name: 'Азот N₂', M: 28.014e-3, a: 0.1370, b: 3.87e-5, i: 5 }, O2: { name: 'Оттегі O₂', M: 31.998e-3, a: 0.1378, b: 3.18e-5, i: 5 },
    Ar: { name: 'Аргон Ar', M: 39.948e-3, a: 0.1355, b: 3.20e-5, i: 3 }, CO2: { name: 'Көмірқышқыл газы CO₂', M: 44.01e-3, a: 0.3658, b: 4.286e-5, i: 6 },
  };
  /* ---- күй теңдеуі ---- */
  const pIdeal = (nu, T, V) => (nu * R * T) / V, vIdeal = (nu, T, p) => (nu * R * T) / p, tIdeal = (nu, p, V) => (p * V) / (nu * R), nuIdeal = (p, V, T) => (p * V) / (R * T);
  const nuOf = (m, M) => m / M, massOf = (nu, M) => nu * M, density = (p, M, T) => (p * M) / (R * T);
  const nMol = (nu) => nu * NA, nDensity = (p, T) => p / (KB * T);                   // n = p/(kT), м⁻³
  /* МКТ: p = (1/3) n m₀ ⟨v²⟩ = (2/3) n ⟨Eк⟩ ; ⟨Eк⟩ = 3kT/2 */
  const pMKT = (n, m0, v2) => (n * m0 * v2) / 3, ekMean = (T) => 1.5 * KB * T, vrms = (M, T) => Math.sqrt((3 * R * T) / M), vmp = (M, T) => Math.sqrt((2 * R * T) / M);
  /* ---- изопроцестер: s = {nu, p, V, T} ----
     kind: 'T' — изотерма (x = V₂), 'p' — изобара (x = T₂), 'V' — изохора (x = T₂) */
  const state = (nu, T, V) => ({ nu, T, V, p: pIdeal(nu, T, V) });
  function proc(kind, s, x) {
    if (kind === 'T') return state(s.nu, s.T, x);
    if (kind === 'p') return state(s.nu, x, (s.V * x) / s.T);
    return state(s.nu, x, s.V);
  }
  function curve(kind, s, x, n = 100) { const a = kind === 'T' ? s.V : s.T, out = []; for (let k = 0; k <= n; k++) out.push(proc(kind, s, a + ((x - a) * k) / n)); return out; }
  function work(kind, s, x) {                                                       // газ істеген жұмыс W = ∫p dV
    const s2 = proc(kind, s, x);
    if (kind === 'T') return s.nu * R * s.T * Math.log(s2.V / s.V); if (kind === 'p') return s.p * (s2.V - s.V); return 0;
  }
  function workNum(kind, s, x, n = 4000) { const c = curve(kind, s, x, n); let w = 0; for (let k = 1; k < c.length; k++) w += 0.5 * (c[k].p + c[k - 1].p) * (c[k].V - c[k - 1].V); return w; }
  const dU = (i, nu, T1, T2) => 0.5 * i * nu * R * (T2 - T1);
  const heat = (i, kind, s, x) => { const s2 = proc(kind, s, x); return dU(i, s.nu, s.T, s2.T) + work(kind, s, x); };   // Q = ΔU + W
  /* ---- Дальтон ---- */
  function dalton(nus, T, V) { const p = nus.map((nu) => pIdeal(nu, T, V)); return { p, total: p.reduce((a, b) => a + b, 0) }; }
  /* ---- ван дер Ваальс ---- */
  const pVdw = (nu, T, V, a, b) => (nu * R * T) / (V - nu * b) - (a * nu * nu) / (V * V), zOf = (p, V, nu, T) => (p * V) / (nu * R * T);
  const vdwCrit = (a, b) => ({ T: (8 * a) / (27 * R * b), p: a / (27 * b * b), V: 3 * b });
  /* ---- Гей-Люссак: l(t) = l₀(1 + t/273,15) ---- */
  const lenAt = (l0, t) => l0 * (1 + t / T0);
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function gauss(rand) { let u = 0; while (u === 0) u = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand()); }
  const measure = (l0, t, sigmaRel, rand) => lenAt(l0, t) * (1 + sigmaRel * gauss(rand));
  function fitLine(pts) {                                                           // ең кіші квадраттар: y = k x + b
    const n = pts.length; let sx = 0, sy = 0, sxx = 0, sxy = 0; for (const [x, y] of pts) { sx += x; sy += y; sxx += x * x; sxy += x * y; }
    const k = (n * sxy - sx * sy) / (n * sxx - sx * sx), b = (sy - k * sx) / n; return { k, b, zero: -b / k };
  }
  return { KB, NA, R, T0, P0, SPEC, pIdeal, vIdeal, tIdeal, nuIdeal, nuOf, massOf, density, nMol, nDensity, pMKT, ekMean, vrms, vmp, state, proc, curve, work, workNum, dU, heat, dalton, pVdw, zOf, vdwCrit, lenAt, rng, gauss, measure, fitLine };
});
