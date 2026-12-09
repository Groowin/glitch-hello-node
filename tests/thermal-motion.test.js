/* Жылулық қозғалыс: Максвелл үлестірімі, p = nkT, Z(η), броундық диффузия (Энског): node tests/thermal-motion.test.js */
const T = require('../js/physics/thermal-motion.js');
let fail = 0, ok = 0;
function near(name, got, want, tol, abs = false) {
  const err = abs ? Math.abs(got - want) : Math.abs(got - want) / (Math.abs(want) || 1), pass = err <= tol; pass ? ok++ : fail++;
  console.log(`${pass ? 'OK  ' : 'FAIL'} ${name}: алынған=${got.toPrecision(6)} күтілген=${want.toPrecision(6)} қате=${err.toExponential(2)}`);
}
function check(name, cond, info = '') { cond ? ok++ : fail++; console.log(`${cond ? 'OK  ' : 'FAIL'} ${name} ${info}`); }
const { KB, NA, VU } = T;

/* 1. Өлшем бірліктері, Максвелл формулалары */
{
  const m = T.molMass('N2');
  near('m(N₂) = 28,014 г/моль / N_A', m, 28.014e-3 / NA, 1e-12);
  near('v_rms(N₂, 300 К) = √(3kT/m) ≈ 517 м/с', T.vrms(m, 300), 516.9, 2e-3);
  near('v_орт / v_rms = √(8/(3π))', T.vmean(m, 300) / T.vrms(m, 300), Math.sqrt(8 / (3 * Math.PI)), 1e-12);
  near('v_ықт / v_rms = √(2/3)', T.vmp(m, 300) / T.vrms(m, 300), Math.sqrt(2 / 3), 1e-12);
  near('v_rms ∝ √T: 1200 К / 300 К = 2', T.vrms(m, 1200) / T.vrms(m, 300), 2, 1e-12);
  near('v_rms ∝ 1/√m: He/H₂ = √(2,016/4,003)', T.vrms(T.molMass('He'), 300) / T.vrms(T.molMass('H2'), 300), Math.sqrt(2.016 / 4.003), 1e-12);
  /* сандық интегралдау: нормалау, орташа, орташа квадрат, максимум */
  let I0 = 0, I1 = 0, I2 = 0, pk = 0, vpk = 0; const dv = 0.5;
  for (let v = dv / 2; v < 6000; v += dv) { const f = T.maxwellPdf(v, m, 300); I0 += f * dv; I1 += f * v * dv; I2 += f * v * v * dv; if (f > pk) { pk = f; vpk = v; } }
  near('∫f(v)dv = 1', I0, 1, 1e-6); near('∫v f dv = v_орт', I1, T.vmean(m, 300), 1e-5); near('∫v² f dv = v_rms²', I2, T.vrms(m, 300) ** 2, 1e-5); near('f(v) максимумы v_ықт-та', vpk, T.vmp(m, 300), 1e-3);
  near('Z(η=0) = 1', T.zCS(0), 1, 1e-14); near('Z_CS(0,3) = (1+η+η²−η³)/(1−η)³ = 3,8826 (қолмен)', T.zCS(0.3), (1 + 0.3 + 0.09 - 0.027) / 0.343, 1e-12);
}

/* 2. Бастапқы күй: температура дәл, молекулалар қорапта, қиылыспайды */
{
  const g = T.createGas({ N: 300, species: 'N2', T: 300, L: [6, 6, 6], d: 0.37, seed: 7 });
  near('T(0) = 300 К (масштабтаудан кейін дәл)', T.temperature(g), 300, 1e-12);
  let inside = true, minD = 1e9; for (let i = 0; i < g.N; i++) { if (g.X[i] < 0 || g.X[i] > 6 || g.Y[i] < 0 || g.Y[i] > 6 || g.Z[i] < 0 || g.Z[i] > 6) inside = false; for (let j = 0; j < i; j++) minD = Math.min(minD, Math.hypot(g.X[i] - g.X[j], g.Y[i] - g.Y[j], g.Z[i] - g.Z[j])); }
  check('барлық молекула қорапта', inside); check('молекулалар қиылыспайды (r_ij ≥ d)', minD >= 0.37, `min r = ${minD.toFixed(3)} нм`);
  near('⟨Eк⟩ = 3/2 kT', T.meanKE(g), 1.5 * KB * 300, 1e-12);
  const e = T.createGas({ N: 500, species: 'He', T: 300, L: [10, 10, 10], d: 0, seed: 3, start: 'equal' }), sp = T.speeds(e), vr = T.vrms(T.molMass('He'), 300);
  check('«бірдей жылдамдық» старты: барлық |v| = v_rms', sp.every((v) => Math.abs(v - vr) / vr < 1e-9)); near('T = 300 К (equal старт)', T.temperature(e), 300, 1e-12);
}

/* 3. Сақталу заңдары */
{
  const g = T.createGas({ N: 2, species: 'Ar', T: 300, L: [100, 100, 100], d: 0.4, seed: 1 }); const m = g.m[0];
  g.X[0] = 40; g.Y[0] = 50; g.Z[0] = 50; g.X[1] = 41.0; g.Y[1] = 50; g.Z[1] = 50; g.VX[0] = 0.4; g.VX[1] = -0.3; g.VY[0] = g.VY[1] = 0.1; g.VZ[0] = g.VZ[1] = 0;
  const p0 = T.momentum(g), E0 = T.totalKE(g); for (let i = 0; i < 1400; i++) T.step(g, 0.001);
  const p1 = T.momentum(g), E1 = T.totalKE(g);
  near('2 дене соқтығысы: импульс px сақталады', p1[0], p0[0], 1e-12); near('2 дене соқтығысы: py сақталады', p1[1], p0[1], 1e-12); near('2 дене соқтығысы: энергия сақталады', E1, E0, 1e-12);
  near('центрлік соққы (тең масса): жылдамдықтар алмасады, vx₀ = −0,3 нм/пс', g.VX[0], -0.3, 1e-9); near('vx₁ = +0,4', g.VX[1], 0.4, 1e-9); check('1 соқтығыс', g.nColl === 1, `nColl=${g.nColl}`); void m;
  const h = T.createGas({ N: 300, species: 'N2', T: 300, L: [6, 6, 6], d: 0.37, seed: 11 }), Eh = T.totalKE(h); for (let i = 0; i < 4000; i++) T.step(h, 0.002);
  near('қорапта (300 молекула, ~көп соқтығыс): толық кинетикалық энергия сақталады', T.totalKE(h), Eh, 1e-9); 
  /* соқтығыс жиілігі (кинетикалық теория): Z_жалпы = ½·N·√2·n·πd²·v̄·g(d), g = (1−η/2)/(1−η)³ */
  const eta = T.packing(h), nn = 300 / 216, rate = 0.5 * 300 * Math.SQRT2 * nn * Math.PI * 0.37 * 0.37 * (T.vmean(h.m0, 300) / 1000) * ((1 - eta / 2) / Math.pow(1 - eta, 3));
  h.nColl = 0; const t0 = h.t; for (let i = 0; i < 15000; i++) T.step(h, 0.002);
  near('соқтығыс жиілігі: ½N√2 nπd² v̄ g(d) · (1 − 0,1875·d·S/V) (қабырға түзетуі)', h.nColl / (h.t - t0), rate * (1 - 0.1875 * 0.37 * 6 / 6), 0.07);
}

/* 4. Қысым: p = nkT (идеал), p = nkT·Z(η) (қатты сфералар) */
{
  const g = T.createGas({ N: 1000, species: 'N2', T: 300, L: [10, 10, 10], d: 0, seed: 5 }); T.resetImpulse(g); for (let i = 0; i < 40000; i++) T.step(g, 0.005);
  const n = 1000 / 1e-24, p0 = n * KB * 300;
  near('идеал газ: p(қабырға импульсі) = nkT', T.pressureWall(g), p0, 0.03); near('p(кинетикалық) = nkT (T-ның анықтамасынан)', T.pressureKinetic(g), p0, 1e-9);
  near('Бойль: V ×2 ⇒ p ÷2 (қабырға импульсі)', (() => { const h = T.createGas({ N: 1000, species: 'N2', T: 300, L: [20, 10, 10], d: 0, seed: 5 }); T.resetImpulse(h); for (let i = 0; i < 40000; i++) T.step(h, 0.005); return T.pressureWall(h); })() / T.pressureWall(g), 0.5, 0.04);
  near('Шарль (V=const): T ×2 ⇒ p ×2', (() => { const h = T.createGas({ N: 1000, species: 'N2', T: 600, L: [10, 10, 10], d: 0, seed: 5 }); T.resetImpulse(h); for (let i = 0; i < 40000; i++) T.step(h, 0.0035); return T.pressureWall(h); })() / T.pressureWall(g), 2, 0.04);
  const s = T.createGas({ N: 300, species: 'N2', T: 300, L: [6, 6, 6], d: 0.37, seed: 2 }); for (let i = 0; i < 3000; i++) T.step(s, 0.002); T.resetImpulse(s); for (let i = 0; i < 25000; i++) T.step(s, 0.002);
  const eta = T.packing(s), pw = T.pressureWall(s), pid = (300 / 216e-27) * KB * 300;
  near('қатты сфералар: p/(nkT) = Z_CS(η) (η = ' + eta.toFixed(3) + ')', pw / pid, T.zCS(eta), 0.06); check('нақты газ қысымы идеалдан үлкен (p/nkT > 1)', pw / pid > 1.05, `p/nkT=${(pw / pid).toFixed(3)}`);
}

/* 5. Максвелл үлестіріміне релаксация (бастапқы: барлығы v_rms) */
{
  const g = T.createGas({ N: 400, species: 'N2', T: 300, L: [7, 7, 7], d: 0.37, seed: 9, start: 'equal' }), m = g.m0, vmax = 1800, nb = 18, acc = new Float64Array(nb);
  const L1 = (h) => { const tot = h.reduce((a, b) => a + b, 0); let L = 0; for (let k = 0; k < nb; k++) { const a = k * vmax / nb, b = (k + 1) * vmax / nb; let pm = 0; for (let v = a + 0.5; v < b; v += 1) pm += T.maxwellPdf(v, m, 300); L += Math.abs(h[k] / tot - pm); } return L; };
  const L0 = L1(T.histogram(T.speeds(g), nb, vmax));
  for (let i = 0; i < 10000; i++) T.step(g, 0.002);
  for (let r = 0; r < 200; r++) { for (let i = 0; i < 100; i++) T.step(g, 0.002); const h = T.histogram(T.speeds(g), nb, vmax); for (let k = 0; k < nb; k++) acc[k] += h[k]; }
  const Lf = L1(acc); check('бастапқыда үлестірім Максвеллден алыс (L₁ > 0,8)', L0 > 0.8, `L₁(0)=${L0.toFixed(3)}`); check('соқтығыстардан кейін Максвеллге ұқсас (L₁ < 0,06)', Lf < 0.06, `L₁=${Lf.toFixed(3)}`);
  near('T тұрақты (қорапта энергия сақталады)', T.temperature(g), 300, 1e-9);
  const sp = T.speeds(g); near('релаксациядан кейін ⟨v⟩ ≈ v_орт (бір сурет, 400 мол.)', sp.reduce((a, b) => a + b, 0) / sp.length, T.vmean(m, 300), 0.04);
}

/* 6. Броундық бөлшек: тең бөлу, баллистикалық режим, Энског диффузиясы (үлкен қорап, қабырға әсері аз) */
{
  const Mx = 8, R = 1.0, d = 0.37, N = 1500, L = 10.3, seeds = 2, dt = 0.008, lag = 0.3, nsamp = Math.round(40 / lag), lagStep = Math.round(lag / dt), nl = 50;
  let keSum = 0, keN = 0; const msd = new Float64Array(nl + 1), cnt = new Float64Array(nl + 1);
  for (let sd = 1; sd <= seeds; sd++) {
    const g = T.createGas({ N, species: 'N2', T: 300, L: [L, L, L], d, seed: sd * 13, tracer: { M: Mx, R } }); for (let i = 0; i < Math.round(5 / dt); i++) T.step(g, dt);
    const P = []; for (let k = 0; k < nsamp; k++) { for (let i = 0; i < lagStep; i++) { T.step(g, dt); if (i % 2 === 0) { keSum += T.tracerKE(g); keN++; } } P.push([g.X[0], g.Y[0], g.Z[0]]); }
    for (let a = 0; a < P.length; a++) for (let l = 1; l <= nl && a + l < P.length; l++) { msd[l] += (P[a + l][0] - P[a][0]) ** 2 + (P[a + l][1] - P[a][1]) ** 2 + (P[a + l][2] - P[a][2]) ** 2; cnt[l]++; }
  }
  near('Броундық бөлшек: ⟨Eк⟩ = 3/2 kT (тең бөлу; статистика ≈ ±10 %)', keSum / keN, 1.5 * KB * 300, 0.15);
  /* ⟨r²⟩(t) регрессиясы t ∈ [6, 14] пс: D = көлбеу/6 */
  let sx = 0, sy = 0, sxx = 0, sxy = 0, c = 0; for (let l = 1; l <= nl; l++) { const t = l * lag; if (t < 6 || t > 14) continue; const y = msd[l] / cnt[l]; sx += t; sy += y; sxx += t * t; sxy += t * y; c++; }
  const Dm = ((c * sxy - sx * sy) / (c * sxx - sx * sx)) / 6;
  const n = N / (L * L * L), m = T.molMass('N2'), kT = KB * 300, D0 = T.dTracer(m, d, n, 300, Mx, R), g12 = 1;
  console.log(`   D(өлш.) = ${Dm.toFixed(4)} нм²/пс; Энског D = ${D0.toFixed(4)}`);
  near('диффузия: D = ⟨r²⟩/(6t) ≈ Чепмен–Энског D₀/g₁₂ (Энског)', Dm, D0 / g12, 0.2);
  /* баллистикалық режим (t ≪ τ): ⟨r²⟩ = 3kT/M · t² */
  const tb = lag, ball = ((3 * kT) / (m * Mx)) * (tb * 1e-12) ** 2 * 1e18;
  near('қысқа уақытта ⟨r²⟩ ≈ (3kT/M)t² (баллистикалық, соқтығыс түзетуі ≲ 25 %)', msd[1] / cnt[1], ball, 0.3);
  check('⟨r²⟩ уақытпен өседі', msd[40] / cnt[40] > msd[10] / cnt[10] * 2);
}

/* 7. Диффузия (өзіндік): ашылмаған x-ығысуынан D және белгіленген молекулалардың F_R(t)-сы */
{
  near('F_R(0) = 0 (қатар қосындысы 8/π²·Σ1/n² = ½)', T.fracRight(0.3, 0, 9, 4000), 0, 2e-4, true); near('F_R(∞) = ½', T.fracRight(0.3, 1e6, 9), 0.5, 1e-12, true);
  const Lx = 9, N = 1020, d = 0.37, dt = 0.004, g = T.createGas({ N, species: 'N2', T: 300, L: [Lx, Lx, Lx], d, seed: 21 }), left = []; for (let i = 0; i < N; i++) left.push(g.X[i] < Lx / 2);
  const n = N / Lx ** 3, D = T.dSelf(g.m0, d, n, 300), tau = (D * g.m0) / (KB * 300) * 1e6 / 1e0;   // τ = D·m/(kT), нм²/пс · кг/Дж → пс
  const U = new Float64Array(N), fl = new Float64Array(N).fill(1), ts = [], fr = [], msd = [];
  for (let st = 1; st <= 7500; st++) {
    const X0 = Array.from(g.X), V0 = Array.from(g.VX); T.step(g, dt);
    for (let i = 0; i < N; i++) { U[i] += fl[i] * V0[i] * dt; if (Math.abs(g.X[i] - (X0[i] + V0[i] * dt)) > 1e-9) fl[i] *= -1; }   // қабырғадағы шағылысуды ашу
    if (st % 250 === 0) { let c = 0, q = 0; for (let i = 0; i < N; i++) { if (left[i] && g.X[i] > Lx / 2) c++; q += U[i] * U[i]; } ts.push(st * dt); fr.push(c / left.filter(Boolean).length); msd.push(q / N); }
  }
  const k0 = ts.findIndex((t) => t >= 10), k1 = ts.length - 1, Dm = (msd[k1] - msd[k0]) / (ts[k1] - ts[k0]) / 2;   // ⟨x²⟩ = 2Dt
  console.log(`   D(ашылмаған ⟨x²⟩, 10–30 пс) = ${Dm.toFixed(3)}; Энског D_өз = ${D.toFixed(3)} нм²/пс; τ = ${tau.toFixed(2)} пс; F_R(30 пс) = ${fr[k1].toFixed(3)}, теория(t−τ) ${T.fracRight(D, ts[k1] - tau, Lx).toFixed(3)}`);
  near('өзіндік диффузия: D = d⟨x²⟩/(2dt) ≈ Энског D_өз = 3/(8nd²g)·√(kT/πm)', Dm, D, 0.15);
  near('F_R(30 пс) өлшенген ≈ диффузия теңдеуі (D = Энског, уақыт кідірісі τ)', fr[k1], T.fracRight(D, ts[k1] - tau, Lx), 0.04, true);
  near('F_R(15 пс) өлшенген ≈ теория(t−τ)', fr[ts.findIndex((t) => t >= 15)], T.fracRight(D, 15 - tau, Lx), 0.05, true);
}

console.log(`\nНәтиже: ${ok} өтті, ${fail} сәтсіз`); process.exit(fail ? 1 : 0);
