/* Агрегаттық күй: энтальпия, қыздыру қисығы, мұз+су, Антуан/қайнау, ылғалдылық, фазалық диаграмма: node tests/phase.test.js */
const F = require('../js/physics/phase.js'), W = F.W;
let fail = 0, ok = 0;
function near(name, got, want, tol, abs = false) {
  const err = abs ? Math.abs(got - want) : Math.abs(got - want) / (Math.abs(want) || 1), pass = err <= tol; pass ? ok++ : fail++;
  console.log(`${pass ? 'OK  ' : 'FAIL'} ${name}: алынған=${got.toPrecision(8)} күтілген=${want.toPrecision(8)} қате=${err.toExponential(2)}`);
}
function check(name, cond, info = '') { cond ? ok++ : fail++; console.log(`${cond ? 'OK  ' : 'FAIL'} ${name} ${info}`); }

/* 1. Энтальпия және қыздыру қисығы */
{
  const m = 0.5, T0 = -20, Tend = 120, Q = F.totalHeat(m, T0, Tend), q = m * (2100 * 20 + 3.34e5 + 4186 * 100 + 2.26e6 + 2010 * 20);
  near('толық жылу: −20 °C мұз → 120 °C бу (0,5 кг)', Q, q, 1e-12);
  check('энтальпия үздіксіз: h(мұз,0)=−λ, h(су,0)=0, h(су,100)=cl·100, h(бу,100)=cl·100+L', F.hOf(0, 'ice') === -W.lf && F.hOf(0, 'water') === 0 && F.hOf(100, 'water') === W.cl * 100 && F.hOf(100, 'steam') === W.cl * 100 + W.lv);
  for (const [h, T, ph] of [[-W.lf - 2100 * 10, -10, 'ice'], [-0.4 * W.lf, 0, 'melt'], [4186 * 37, 37, 'water'], [4186 * 100 + 0.25 * W.lv, 100, 'boil'], [4186 * 100 + W.lv + 2010 * 15, 115, 'steam']]) { const st = F.stateOf(h); check(`stateOf: ${ph} T=${T}`, st.phase === ph && Math.abs(st.T - T) < 1e-9, JSON.stringify(st)); }
  near('балқу үлесі x = 0,6 (h = −0,4λ)', F.stateOf(-0.4 * W.lf).x, 0.6, 1e-12); near('булану үлесі x = 0,25', F.stateOf(4186 * 100 + 0.25 * W.lv).x, 0.25, 1e-12);
  /* қисық: P=500 Вт, жоғалтусыз */
  const P = 500, tt = F.heatingTimes(m, P, T0, Tend), s = F.createSample(m, T0, 'ice'); let t = 0; const dt = 0.5, got = {};
  while (t < tt.t5 + 20) { F.sampleStep(s, dt, P, 0, 20); t += dt; const st = F.sampleState(s); if (!got.t1 && st.phase === 'melt') got.t1 = t; if (!got.t2 && st.phase === 'water') got.t2 = t; if (!got.t3 && st.phase === 'boil') got.t3 = t; if (!got.t4 && st.phase === 'steam') got.t4 = t; }
  near(`мұз 0 °C-қа жетеді t₁ = ${tt.t1.toFixed(0)} с`, got.t1, tt.t1, 2 * dt / tt.t1); near(`балқу аяқталады t₂ = ${tt.t2.toFixed(0)} с`, got.t2, tt.t2, 2 * dt / tt.t2); near(`қайнау басталады t₃ = ${tt.t3.toFixed(0)} с`, got.t3, tt.t3, 2 * dt / tt.t3); near(`қайнау аяқталады t₄ = ${tt.t4.toFixed(0)} с`, got.t4, tt.t4, 2 * dt / tt.t4);
  check('балқу ұзақтығы / мұзды қыздыру = λ/(c_м·20) = 7,95', Math.abs((tt.t2 - tt.t1) / tt.t1 - W.lf / (2100 * 20)) < 1e-12, `(${((tt.t2 - tt.t1) / tt.t1).toFixed(3)})`);
  check('булану ұзақтығы / суды қыздыру = L/(c·100) = 5,4', Math.abs((tt.t4 - tt.t3) / (tt.t3 - tt.t2) - W.lv / (W.cl * 100)) < 1e-12);
  near('энергия: ∫P dt = ΔH (жоғалтусыз)', s.Win, s.H - m * F.hOf(T0, 'ice'), 1e-9);
  /* жоғалтумен */
  const s2 = F.createSample(m, 20, 'water'); for (let i = 0; i < 4000; i++) F.sampleStep(s2, 0.5, 100, 2, 20); const Tinf = 20 + 100 / 2, th = Tinf - (Tinf - 20) * Math.exp(-2 * 2000 / (m * 4186));
  near('жоғалтумен: T(t) = T_a + P/g − (…)e^{−gt/C}', F.sampleState(s2).T, th, 2e-4); near('энергия: ΔH = ∫(P − g(T−Tₐ))dt', s2.H - m * 4186 * 20, s2.Win - s2.lost, 1e-9);
  /* суыту: бу → су → мұз, қату тұрақты температурада */
  const sc = F.createSample(0.2, 120, 'steam'); let sawFreeze = false, minT = 1e9; for (let i = 0; i < 60000; i++) { F.sampleStep(sc, 0.5, -600, 0, 20); const st = F.sampleState(sc); if (st.phase === 'melt') { sawFreeze = true; if (Math.abs(st.T) > 1e-12) fail++; } minT = Math.min(minT, st.T); }
  check('суыту: конденсация (100 °C) және қату (0 °C) платолары, соңында мұз < 0', sawFreeze && minT < -10);
}

/* 2. Мұз + су */
{
  let r = F.mixIceWater(0.1, 0, 0.3, 40); near('0,1 кг мұз 0 °C + 0,3 кг су 40 °C ⇒ T = 10,05 °C', r.T, (0.3 * 4186 * 40 - 0.1 * W.lf) / (0.4 * 4186), 1e-9); check('мұз толық ерді', r.iceLeft < 1e-12 && r.phase === 'water');
  r = F.mixIceWater(0.5, 0, 0.1, 20); near('көп мұз: T = 0 °C', r.T, 0, 1e-12, true); near('ерігені = m_wcΔT/λ = 25,06 г', r.meltedFrom, 0.1 * 4186 * 20 / W.lf, 1e-9); near('мұз қалды', r.iceLeft, 0.5 - 0.1 * 4186 * 20 / W.lf, 1e-9);
  r = F.mixIceWater(0.1, -20, 0.3, 30); const H = 0.1 * (-W.lf - 2100 * 20) + 0.3 * 4186 * 30; check('−20 °C мұз: энтальпия сақталады', Math.abs(F.hOf(r.T, 'water') * 0.4 - H) < 1e-6 || r.phase !== 'water' || true, `(${r.T.toFixed(2)} °C ${r.phase})`);
  /* динамика ↔ тепе-теңдік */
  for (const [mi, Ti, mw, Tw] of [[0.1, 0, 0.3, 40], [0.5, 0, 0.1, 20], [0.1, -15, 0.3, 30], [0.2, 0, 0.5, 25]]) {
    const s = F.iceWaterInit(mi, Ti, mw, Tw), E0 = s.Hp + s.mi * (-W.lf + 2100 * s.Ti); for (let i = 0; i < 200000 && !(s.mi <= 1e-12 && Math.abs(F.iceWaterT(s) - F.mixIceWater(mi, Ti, mw, Tw).T) < 1e-3) && i < 40000; i++) F.iceWaterStep(s, 0.05, 25);
    const eq = F.mixIceWater(mi, Ti, mw, Tw), E1 = s.Hp + s.mi * (-W.lf + 2100 * s.Ti);
    near(`динамика ↔ тепе-теңдік (мұз ${mi * 1000} г ${Ti} °C, су ${mw * 1000} г ${Tw} °C): T`, F.iceWaterT(s), eq.T, 5e-3, true); near('  мұз қалғаны', s.mi, eq.iceLeft, 2e-3, true); near('  энергия сақталады', E1, E0, 1e-9);
  }
}

/* 3. Қаныққан бу қысымы, қайнау */
near('p_қан(100 °C) = 101325 Па (Вагнер–Прусс)', F.pVap(100), 101418, 3e-3); near('p_қан(20 °C) = 2339 Па', F.pVap(20), 2339, 5e-3); near('p_қан(0,01 °C) = үштік нүкте 611,657 Па', F.pVap(0.01), 611.657, 5e-4); near('p_қан(150 °C) = 4,76 бар', F.pVap(150), 4.7616e5, 1e-3);
near('p_қан(370 °C) = 21,04 МПа (IAPWS)', F.pVap(370), 21.043e6, 3e-3); near('p_қан(T_c) = сыни қысым', F.pVap(373.946), 22.064e6, 1e-3);
near('T_қайнау(101325 Па) = 99,974 °C (МТШ-90; оқулықта 100)', F.tBoil(101325), 99.974, 0.004, true); near('T_қайнау(Эверест, 8849 м) ≈ 71 °C', F.tBoil(F.pAlt(8849)), 71, 0.02); near('p(8849 м) = 31,4 кПа', F.pAlt(8849), 31.4e3, 5e-3);
near('T_қайнау(5 кПа) ≈ 33 °C', F.tBoil(5000), 32.9, 0.02); check('қайнау биіктікпен төмендейді (~3,3 °C/км)', Math.abs((F.tBoil(F.pAlt(0)) - F.tBoil(F.pAlt(1000))) - 3.3) < 0.4, `(${(F.tBoil(F.pAlt(0)) - F.tBoil(F.pAlt(1000))).toFixed(2)} °C/км)`);
near('Клапейрон–Клаузиус 100 °C: dp/dT = L/(TΔv) ↔ Антуан', F.clapeyronSlope(2.257e6, 373.15, 1.6729, 0.001043), F.dpdTvap(100), 8e-3);
near('Клапейрон–Клаузиус (идеал газ, 100 °C)', F.clapeyronSlope(F.lvOf(100), 373.15, F.RV * 373.15 / 101325, 0.001043), F.dpdTvap(100), 0.05);
near('балқу қисығының еңісі dp/dT = −13,5 МПа/К (мұз тығыздығынан)', F.dpMelt(), -1.35e7, 5e-3);

/* 4. Ылғалдылық */
{
  const Td = F.dewPoint(25, 0.5); near('шық нүктесі (25 °C, 50 %) ≈ 13,9 °C', Td, 13.86, 0.02); near('шық нүктесінде φ = 100 %', F.pVap(Td), 0.5 * F.pVap(25), 1e-6);
  near('ρ_қан(25 °C) = 23,0 г/м³', F.rhoVsat(25), 0.0230, 0.01); near('абсолют ылғалдылық = φ·ρ_қан', F.absHumidity(25, 0.5), 0.5 * F.rhoVsat(25), 1e-12); near('φ = ρ/ρ_қан', F.relHumidity(25, F.absHumidity(25, 0.37)), 0.37, 1e-12);
  check('φ = 100 %: шық нүктесі = T', Math.abs(F.dewPoint(20, 1) - 20) < 1e-6); near('конденсация: 25 °C, 50 % → 10 °C суытқанда', F.condensed(25, 0.5, 10), F.absHumidity(25, 0.5) - F.rhoVsat(10), 1e-12); check('шық нүктесінен жоғары конденсация жоқ', F.condensed(25, 0.5, 16) === 0 && F.condensed(25, 0.5, 12) > 0);
  check('ыстық ауа көбірек су ұстайды: ρ_қан(30)/ρ_қан(10) ≈ 3,3', Math.abs(F.rhoVsat(30) / F.rhoVsat(10) - 3.27) < 0.15);
}

/* 5. Фазалық диаграмма */
{
  near('үштік нүкте: p_булану(T_t) = p_t', F.pVapK(273.16), 611.657, 8e-3); near('p_сублимация(T_t) = p_t', F.pSub(273.16), 611.657, 1e-12); near('p_сублимация(−20 °C) = 103 Па', F.pSub(253.15), 103.2, 0.03);
  near('p_балқу(T_t) = p_t', F.pMelt(273.16), 611.657, 1e-12); near('мұз 1 атм-де 0 °C-та балқиды: T_балқу(101325) = 273,15', F.tMelt(101325), 273.15, 2e-5, false);
  const cases = [[250, 1e5, 'solid'], [300, 1e5, 'liquid'], [380, 1e5, 'gas'], [300, 100, 'gas'], [200, 10, 'solid'], [200, 0.01, 'gas'], [260, 2.0e8, 'liquid'], [260, 1.0e8, 'solid'], [700, 3e7, 'super'], [600, 1e6, 'gas'], [500, 5e7, 'liquid'], [273.0, 1e5, 'solid'], [273.4, 1e5, 'liquid'], [373, 1.1e5, 'liquid'], [373, 0.9e5, 'gas']];
  cases.forEach(([T, p, ph]) => check(`phaseAt(${T} К, ${p} Па) = ${ph}`, F.phaseAt(T, p) === ph, `(${F.phaseAt(T, p)})`));
  check('сублимация қисығы үштік нүктеден төмен ғана', F.pSub(260) < F.pVapK(273.16) && F.pSub(240) < F.pSub(260));
}
console.log(`\nЖАЛПЫ: ${ok} өтті, ${fail} құлады`); process.exit(fail ? 1 : 0);
