/* Жылу мөлшері: Q = cmΔT, жылулық баланс, калориметр, жылу алмасу ODE (энергия сақталады), қыздырғыш, отын: node tests/calorimetry.test.js */
const K = require('../js/physics/calorimetry.js');
let fail = 0, ok = 0;
function near(name, got, want, tol, abs = false) {
  const err = abs ? Math.abs(got - want) : Math.abs(got - want) / (Math.abs(want) || 1), pass = err <= tol; pass ? ok++ : fail++;
  console.log(`${pass ? 'OK  ' : 'FAIL'} ${name}: алынған=${got.toPrecision(8)} күтілген=${want.toPrecision(8)} қате=${err.toExponential(2)}`);
}
function check(name, cond, info = '') { cond ? ok++ : fail++; console.log(`${cond ? 'OK  ' : 'FAIL'} ${name} ${info}`); }

/* 1. Q = cmΔT және кесте */
near('Q = 4186·0,5·40 = 83,72 кДж (0,5 кг суды 20→60 °C)', K.heat(K.SPEC.water.c, 0.5, 40), 83720, 1e-12);
near('C(су, 0,3 кг) = 1255,8 Дж/К', K.heatCap(4186, 0.3), 1255.8, 1e-12);
check('c(су) — ең жоғарыларының бірі: c_су > c_спирт > c_май > c_Al > c_шыны > c_Fe > c_Cu > c_Hg > c_Pb', ['water', 'ethanol', 'oil', 'al', 'glass', 'fe', 'cu', 'mercury', 'lead'].map((k) => K.SPEC[k].c).every((v, i, a) => i === 0 || v < a[i - 1]));
near('Ыстық суды алу: Q = c m ΔT ⇒ ΔT = Q/(cm)', 83720 / (4186 * 0.5), 40, 1e-12);

/* 2. Жылулық баланс */
near('0,2 кг су 80 °C + 0,3 кг су 20 °C ⇒ T_f = 44 °C', K.mixTemp([{ m: 0.2, c: 4186, T: 80 }, { m: 0.3, c: 4186, T: 20 }]), 44, 1e-12);
{ const b = [{ m: 0.2, c: 897, T: 95 }, { m: 0.3, c: 4186, T: 18 }], Tf = K.mixTemp(b), Qg = K.heat(897, 0.2, 95 - Tf), Qr = K.heat(4186, 0.3, Tf - 18);
  near('баланс: Q_берілген = Q_алынған (Al блок + су)', Qg, Qr, 1e-12); console.log(`  T_f = ${Tf.toFixed(3)} °C`); }
near('калориметр: C_кал қосылса T_f азаяды', K.mixTemp([{ m: 0.2, c: 897, T: 95 }, { m: 0.3, c: 4186, T: 18 }, { C: 40, T: 18 }]) < K.mixTemp([{ m: 0.2, c: 897, T: 95 }, { m: 0.3, c: 4186, T: 18 }]) ? 1 : 0, 1, 0);
{ /* c_x өлшеу: ideal */
  for (const k of ['al', 'cu', 'fe', 'lead', 'brass']) { const mx = 0.25, Tx = 95, mw = 0.3, Tw = 18, Cc = 40, c = K.SPEC[k].c, Tf = K.mixTemp([{ m: mx, c, T: Tx }, { m: mw, c: 4186, T: Tw }, { C: Cc, T: Tw }]);
    near(`c_x өлшеу (${K.SPEC[k].name}): T_f = ${Tf.toFixed(2)} °C ⇒ c_x`, K.specificHeatFromMix(mw, 4186, Cc, Tw, mx, Tx, Tf), c, 1e-12); } }

/* 3. Екі дене: нақты шешім, энергия сақталуы */
{
  const C1 = 0.25 * 897, C2 = 0.3 * 4186 + 40, G = 3, s = K.twoBodyInit(95, 18), p = { C1, C2, G, g1: 0, g2: 0, Ta: 20 }, tau = K.tauTwo(C1, C2, G);
  for (let i = 0; i < 4000; i++) { K.twoBodyStep(s, 0.05, p); if (i === 999) { const e = K.twoBodyExact(C1, 95, C2, 18, G, s.t); near('RK4 ↔ ΔT = ΔT₀e^{−t/τ} (t=50 с): T₁', s.T1, e.T1, 1e-9); near('T₂', s.T2, e.T2, 1e-9); } }
  const e = K.twoBodyExact(C1, 95, C2, 18, G, s.t); near('t=200 с: T₁', s.T1, e.T1, 1e-9);
  near(`τ = C₁C₂/((C₁+C₂)G) = ${tau.toFixed(1)} с: ΔT(τ) = ΔT₀/e`, K.twoBodyExact(C1, 95, C2, 18, G, tau).T1 - K.twoBodyExact(C1, 95, C2, 18, G, tau).T2, 77 / Math.E, 1e-12);
  near('тепе-теңдік T_f = ΣCT/ΣC', e.Tf, K.mixTemp([{ C: C1, T: 95 }, { C: C2, T: 18 }]), 1e-12); near('1-дене берген жылу ∫G(T₁−T₂)dt = C₁(95−T₁)', s.Q12, C1 * (95 - s.T1), 1e-9); near('t→∞: берілген жылу → C₁(95−T_f)', e.Tf > 0 ? C1 * (95 - e.Tf) : 0, K.heat(897, 0.25, 95 - e.Tf), 1e-9);
  near('энергия: C₁T₁ + C₂T₂ = const (G=0 ортасыз)', C1 * s.T1 + C2 * s.T2, C1 * 95 + C2 * 18, 1e-9);
}
{ /* жоғалтумен: Σ C T + L = const */
  const C1 = 224, C2 = 1296, p = { C1, C2, G: 3, g1: 0.2, g2: 0.15, Ta: 20 }, s = K.twoBodyInit(95, 18); for (let i = 0; i < 12000; i++) K.twoBodyStep(s, 0.05, p);
  near('энергия сақталады: C₁(T₁−95) + C₂(T₂−18) + L₁ + L₂ = 0', C1 * (s.T1 - 95) + C2 * (s.T2 - 18) + s.L1 + s.L2, 0, 1e-6, true);
  check('жоғалту нәтижесінде T_f аз: орта T → T_a (t=600 с)', s.T1 < K.mixTemp([{ C: C1, T: 95 }, { C: C2, T: 18 }]) && s.T1 > 20, `(${s.T1.toFixed(2)} °C)`);
  const dt1 = K.twoBodyInit(95, 18), dt2 = K.twoBodyInit(95, 18); for (let i = 0; i < 600; i++) K.twoBodyStep(dt1, 1, p); for (let i = 0; i < 2400; i++) K.twoBodyStep(dt2, 0.25, p);
  near('RK4 қадамнан тәуелсіз (1 с ↔ 0,25 с)', dt1.T2, dt2.T2, 1e-9);
  /* жоғалтуды ескермеген c_x қателігі */
  const mx = 0.25, mw = 0.3, c = 897, st = K.twoBodyInit(95, 18), pp = { C1: mx * c, C2: mw * 4186 + 40, G: 3, g1: 0, g2: 0.15, Ta: 20 }; let Tmax = 0; for (let i = 0; i < 12000; i++) { K.twoBodyStep(st, 0.05, pp); Tmax = Math.max(Tmax, st.T2); }
  const cx = K.specificHeatFromMix(mw, 4186, 40, 18, mx, 95, Tmax); check(`максимум T_су бойынша c_x өлшеу: қате ${(Math.abs(cx / c - 1) * 100).toFixed(2)} % < 5 % (жоғалту — жүйелі қате)`, Math.abs(cx / c - 1) < 0.05);
}

/* 4. Қыздырғыш */
{
  const C = 0.3 * 4186, P = 200, Ta = 20; let T = 20; for (let i = 0; i < 6000; i++) T = K.heaterStep(T, 0.1, { P, g: 0, Ta, C });
  near('P·t = cmΔT: 600 с ⇒ ΔT = 200·600/1255,8', T - 20, P * 600 / C, 1e-9); near('t = cmΔT/P (40 К)', K.heaterTime(C, 40, P), C * 40 / P, 1e-12);
  let T2 = 20; for (let i = 0; i < 6000; i++) T2 = K.heaterStep(T2, 0.1, { P, g: 1.5, Ta, C }); near('жоғалтумен RK4 ↔ T = T_a + P/g(1−e^{−gt/C}) (+...)', T2, K.heaterT(20, Ta, P, 1.5, C, 600), 1e-9);
  check('жоғалту T-ны азайтады, T_∞ = T_a + P/g', T2 < T + 20 && Math.abs(K.heaterT(20, Ta, P, 1.5, C, 1e9) - (Ta + P / 1.5)) < 1e-6);
  const cw = (P * 600 / (0.3 * (T - 20))); near('c = Pt/(mΔT) тәжірибеден (жоғалтусыз) = 4186', cw, 4186, 1e-9);
  const cwl = P * 600 / (0.3 * (T2 - 20)); check('жоғалтумен c өлшемі асыра бағаланады (c_өлш > 4186)', cwl > 4186, `(${cwl.toFixed(0)})`);
}

/* 5. Отын */
near('Q = qm: 10 г спирт = 270 кДж', K.fuelHeat(K.FUEL.ethanol.q, 0.01), 270000, 1e-12);
near('ПӘК: 0,2 кг суды 20→80 қыздыру, 10 г спирт: η', K.efficiency(K.heat(4186, 0.2, 60), K.fuelHeat(2.7e7, 0.01)), 0.186, 2e-3);
near('қажет отын: Q/(qη)', K.fuelNeeded(50232, 2.7e7, 0.186), 0.01, 2e-3); check('q: сутегі > бензин > газ > спирт > ағаш', K.FUEL.hydrogen.q > K.FUEL.gasoline.q && K.FUEL.gasoline.q >= K.FUEL.gas.q && K.FUEL.gas.q > K.FUEL.ethanol.q && K.FUEL.ethanol.q > K.FUEL.wood.q);
console.log(`\nЖАЛПЫ: ${ok} өтті, ${fail} құлады`); process.exit(fail ? 1 : 0);
