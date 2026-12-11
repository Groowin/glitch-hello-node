/* Газ заңдары: күй теңдеуі, изопроцестер, жұмыс, МКТ, Дальтон, ван дер Ваальс, абсолют нөл, MD-мен салыстыру: node tests/gaslaws.test.js */
const G = require('../js/physics/gaslaws.js'), TM = require('../js/physics/thermal-motion.js');
let fail = 0, ok = 0;
function near(name, got, want, tol, abs = false) { const err = abs ? Math.abs(got - want) : Math.abs(got - want) / (Math.abs(want) || 1), pass = err <= tol; pass ? ok++ : fail++; console.log(`${pass ? 'OK  ' : 'FAIL'} ${name}: алынған=${got.toPrecision(7)} күтілген=${want.toPrecision(7)} қате=${err.toExponential(2)}`); }
function check(name, cond, info = '') { cond ? ok++ : fail++; console.log(`${cond ? 'OK  ' : 'FAIL'} ${name} ${info}`); }
const { R, KB, NA } = G;

/* 1. Күй теңдеуі */
near('R = N_A·k', R, 8.314462618, 1e-9); near('1 моль, 273,15 К, 101325 Па: V = 22,414 л', G.vIdeal(1, 273.15, 101325) * 1e3, 22.414, 2e-4);
near('Лошмидт саны n = p/(kT) = 2,687·10²⁵ м⁻³', G.nDensity(101325, 273.15), 2.6868e25, 2e-4); near('ν = pV/(RT) кері', G.nuIdeal(G.pIdeal(2.3, 350, 0.04), 0.04, 350), 2.3, 1e-12); near('T = pV/(νR)', G.tIdeal(2, 2e5, 0.03), 2e5 * 0.03 / (2 * R), 1e-12);
near('N₂ тығыздығы (0 °C, 1 атм) = 1,250 кг/м³', G.density(101325, G.SPEC.N2.M, 273.15), 1.2504, 5e-4); near('CO₂ тығыздығы (идеал газ) = 1,9635; нақты 1,977 (0,7 % айырма — нақты газ)', G.density(101325, G.SPEC.CO2.M, 273.15), 1.9635, 1e-3);
near('ν = m/M: 28,014 г N₂ = 1 моль', G.nuOf(0.028014, G.SPEC.N2.M), 1, 1e-12); near('N = νN_A', G.nMol(2), 2 * NA, 1e-12);
/* 2. МКТ */
{ const T = 300, m0 = G.SPEC.N2.M / NA, n = G.nDensity(101325, T), v2 = 3 * KB * T / m0;
  near('p = (1/3) n m₀ ⟨v²⟩ = nkT', G.pMKT(n, m0, v2), 101325, 1e-12); near('⟨Eк⟩ = 3kT/2 (300 К) = 6,213·10⁻²¹ Дж', G.ekMean(300), 6.2129e-21, 1e-4); near('p = (2/3) n ⟨Eк⟩', 2 / 3 * n * G.ekMean(T), 101325, 1e-12);
  near('v_rms(N₂, 300 К) = 517 м/с', G.vrms(G.SPEC.N2.M, 300), 516.8, 2e-3); near('v_rms(H₂, 300 К) = 1927 м/с', G.vrms(G.SPEC.H2.M, 300), 1927, 2e-3); near('v_rms ~ √T: ×2 температурада ×√2', G.vrms(0.028, 600) / G.vrms(0.028, 300), Math.SQRT2, 1e-12); near('v_ең ықт. = √(2RT/M)', G.vmp(0.028, 300), Math.sqrt(2 * R * 300 / 0.028), 1e-12); }
/* 3. Изопроцестер */
{ const s = G.state(1, 300, 0.0246), c = (k, x, n) => G.curve(k, s, x, n);
  const iso = G.proc('T', s, s.V / 2); near('Бойль–Мариотт: V/2 ⇒ p·2', iso.p, 2 * s.p, 1e-12); near('  pV = const', iso.p * iso.V, s.p * s.V, 1e-12);
  const isb = G.proc('p', s, 450); near('Гей-Люссак: T ×1,5 ⇒ V ×1,5', isb.V, 1.5 * s.V, 1e-12); near('  p = const', isb.p, s.p, 1e-12);
  const isc = G.proc('V', s, 600); near('Шарль: T ×2 ⇒ p ×2', isc.p, 2 * s.p, 1e-12); near('  V = const', isc.V, s.V, 1e-12);
  for (const [k, x, nm] of [['T', s.V / 3, 'изотерма'], ['T', s.V * 2.5, 'изотерма (кеңею)'], ['p', 550, 'изобара'], ['p', 200, 'изобара (сығылу)'], ['V', 500, 'изохора']]) { near(`W = ∫p dV: ${nm} (аналитика ↔ сандық)`, G.work(k, s, x), G.workNum(k, s, x, 6000), 2e-6, Math.abs(G.work(k, s, x)) < 1e-9); }
  near('изотермада W = νRT ln(V₂/V₁) = −RT ln 2 (V/2)', G.work('T', s, s.V / 2), -R * 300 * Math.LN2, 1e-12); near('изобарада W = νRΔT', G.work('p', s, 450), R * 150, 1e-12); near('изохорада W = 0', G.work('V', s, 600), 0, 1e-15, true);
  near('изотермада ΔU = 0 ⇒ Q = W', G.heat(3, 'T', s, s.V / 2), G.work('T', s, s.V / 2), 1e-12); near('изохорада Q = ΔU = (i/2)νRΔT', G.heat(5, 'V', s, 600), 2.5 * R * 300, 1e-12); near('изобарада Q = ((i+2)/2)νRΔT = c_p ν ΔT', G.heat(3, 'p', s, 450), 2.5 * R * 150, 1e-12);
  check('қисық: p·V/T = νR әр нүктеде', c('T', s.V * 2, 20).concat(c('p', 500, 20), c('V', 150, 20)).every((q) => Math.abs(q.p * q.V / q.T / R - 1) < 1e-12)); check('изотерма гипербола: p V тұрақты', c('T', s.V * 3, 50).every((q) => Math.abs(q.p * q.V / (s.p * s.V) - 1) < 1e-12)); }
/* 4. Дальтон */
{ const d = G.dalton([0.5, 1.5], 300, 0.03); near('Дальтон: p = p₁ + p₂ = (ν₁+ν₂)RT/V', d.total, 2 * R * 300 / 0.03, 1e-12); near('p₂/p₁ = ν₂/ν₁', d.p[1] / d.p[0], 3, 1e-12); }
/* 5. Ван дер Ваальс */
{ const S = G.SPEC; near('vdW → идеал (V үлкен): N₂, 1 моль, 1 м³', G.pVdw(1, 300, 1, S.N2.a, S.N2.b), G.pIdeal(1, 300, 1), 2e-4);
  const p = G.pVdw(1, 300, 1e-3, S.CO2.a, S.CO2.b); near('CO₂, 1 моль 1 л, 300 К: p_vdW = 2,24 МПа', p, 2.2402e6, 2e-3); near('  Z = pV/(νRT) = 0,898', G.zOf(p, 1e-3, 1, 300), 0.8983, 2e-3);
  const c = G.vdwCrit(S.CO2.a, S.CO2.b); near('CO₂: T_сыни = 8a/(27Rb) = 304 К (нақты 304,1)', c.T, 304.1, 3e-3); near('CO₂: p_сыни = 7,38 МПа', c.p, 7.375e6, 5e-3); near('He: T_сыни ≈ 5,2 К', G.vdwCrit(S.He.a, S.He.b).T, 5.2, 0.05);
  check('Z < 1 тартылыс (CO₂ орташа қысым), Z > 1 өте жоғары қысымда (H₂, b көлемі)', G.zOf(G.pVdw(1, 300, 1e-3, S.CO2.a, S.CO2.b), 1e-3, 1, 300) < 1 && G.zOf(G.pVdw(1, 300, 4e-5, S.H2.a, S.H2.b), 4e-5, 1, 300) > 1); }
/* 6. Гей-Люссак және абсолют нөл */
{ const ts = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100], pts = ts.map((t) => [t, G.lenAt(1.2, t)]), f = G.fitLine(pts);
  near('ақиқат деректер: экстраполяция t₀ = −273,15 °C', f.zero, -273.15, 1e-12); near('  көлбеу l₀/273,15', f.k, 1.2 / 273.15, 1e-12); near('  l(100 °C)/l(0 °C) = 373,15/273,15', G.lenAt(1, 100), 373.15 / 273.15, 1e-12);
  const zs = []; for (let seed = 1; seed <= 200; seed++) { const rnd = G.rng(seed), p = ts.map((t) => [t, G.measure(1.2, t, 0.003, rnd)]); zs.push(G.fitLine(p).zero); }
  const mean = zs.reduce((a, b) => a + b, 0) / zs.length, sd = Math.sqrt(zs.reduce((a, b) => a + (b - mean) ** 2, 0) / zs.length);
  near(`σ = 0,3 %: орташа t₀ (200 тәжірибе) = −273,15 (±${sd.toFixed(1)})`, mean, -273.15, 4, true); check('  бір тәжірибенің шашырауы 1…10 К (экстраполяция қателігі)', sd > 1 && sd < 10, `(σ = ${sd.toFixed(1)} К)`);
  const a = G.fitLine(ts.map((t) => [t, G.lenAt(0.8, t)])), b = G.fitLine(ts.map((t) => [t, G.lenAt(1.6, t)])); near('әр түрлі ν: изобалар бір нүктеде қиылысады (t₀)', a.zero, b.zero, 1e-12, true); }
/* 7. Молекулалық динамикамен салыстыру (нүктелік молекулалар, термостат): pV = NkT және Бойль */
{ const N = 150, T = 300; function runZ(Lx, seed) { const g = TM.createGas({ N, species: 'He', T, L: [Lx, 6, 6], d: 0, seed, start: 'maxwell' }); for (let i = 0; i < 2000; i++) TM.step(g, 0.004); TM.resetImpulse(g); for (let i = 0; i < 40000; i++) { TM.step(g, 0.004); if (i % 50 === 0) TM.scaleToT(g, T); } const p = TM.pressureWall(g), V = TM.volume(g); return { p, V, Z: p * V / (N * KB * T) }; }
  const a = runZ(12, 3), b = runZ(6, 4), c = runZ(24, 5);
  near('MD: Z = pV/(NkT) (V₁)', a.Z, 1, 0.03); near('MD: Z (V₁/2)', b.Z, 1, 0.03); near('MD: Z (2V₁)', c.Z, 1, 0.05); near('MD Бойль: p(V/2)/p(V) = 2', b.p / a.p, 2, 0.05); near('MD Бойль: p(2V)/p(V) = 1/2', c.p / a.p, 0.5, 0.07);
  const gT = TM.createGas({ N, species: 'He', T: 300, L: [12, 6, 6], d: 0, seed: 7 }), gH = TM.createGas({ N, species: 'He', T: 600, L: [12, 6, 6], d: 0, seed: 7 }); near('MD: ⟨Eк⟩ = 3kT/2', TM.meanKE(gT), G.ekMean(300), 1e-9); near('MD Шарль: T×2 ⇒ ⟨Eк⟩×2', TM.meanKE(gH) / TM.meanKE(gT), 2, 1e-9); }
console.log(`\nЖАЛПЫ: ${ok} өтті, ${fail} құлады`); process.exit(fail ? 1 : 0);
