/* Жылу алмасу: өткізгіштік (Фурье қатары, erfc, қанатша), конвекция (де Вал Дэвис Nu), сәулелену (Планк, Вин, түс), термос: node tests/heat-transfer.test.js */
const X = require('../js/physics/heat-transfer.js');
let fail = 0, ok = 0;
function near(name, got, want, tol, abs = false) {
  const err = abs ? Math.abs(got - want) : Math.abs(got - want) / (Math.abs(want) || 1), pass = err <= tol; pass ? ok++ : fail++;
  console.log(`${pass ? 'OK  ' : 'FAIL'} ${name}: алынған=${got.toPrecision(7)} күтілген=${want.toPrecision(7)} қате=${err.toExponential(2)}`);
}
function check(name, cond, info = '') { cond ? ok++ : fail++; console.log(`${cond ? 'OK  ' : 'FAIL'} ${name} ${info}`); }

/* 0. Арнайы функциялар, материалдар */
near('erf(0,5)', X.erf(0.5), 0.5204998778, 1e-9); near('erf(1)', X.erf(1), 0.8427007929, 1e-9); near('erfc(3,5)', X.erfc(3.5), 7.43098372e-7, 1e-5);
near('erfc⁻¹(0,5) = 0,476936', X.erfcinv(0.5), 0.4769362762, 1e-9);
near('α(мыс) = 401/(8960·385) = 1,162·10⁻⁴', X.alphaOf(X.MAT.cu), 401 / (8960 * 385), 1e-12);
check('α: мыс > алюминий > жез > болат > шыны > ағаш', ['cu', 'al', 'brass', 'fe', 'glass', 'wood'].map((k) => X.alphaOf(X.MAT[k])).every((v, i, a) => i === 0 || v < a[i - 1]));
near('Фурье: P = kAΔT/L = 401·1e-4·80/0,3 = 10,69 Вт', X.conductionPower(401, 1e-4, 80, 0.3), 10.6933, 1e-4);
{ const w = X.wallSteady([{ L: 0.004, k: 1.0 }, { L: 0.012, k: 0.026 }, { L: 0.004, k: 1.0 }], 1, 20, -10, 8, 25);       // қос әйнек
  near('қос әйнек: R = 1/8+0,004+0,4615+0,004+1/25', w.R, 0.125 + 0.004 + 0.012 / 0.026 + 0.004 + 0.04, 1e-12); near('P = ΔT/R', w.P, 30 / w.R, 1e-12);
  near('соңғы T = T_сырт', w.T[w.T.length - 1], -10, 1e-9, true); check('температура монотонды төмендейді', w.T.every((v, i, a) => i === 0 || v < a[i - 1]));
  const one = X.wallSteady([{ L: 0.02, k: 1.0 }], 1, 20, -10, 8, 25); check('бір әйнек ағыны қос әйнектен >3 есе көп', one.P > 3 * w.P, `(${one.P.toFixed(1)} vs ${w.P.toFixed(1)} Вт/м²)`); }

/* 1. Өзектегі жылуөткізгіштік: КН-схемасы мен аналитикалық шешімдер */
{
  const L = 0.3, N = 300, al = X.alphaOf(X.MAT.al), T0 = 20, Th = 100, Tc = 20;
  /* (а) екі ұшы бекітілген, Фурье қатары */
  const r = X.rodInit(N, L, T0), p = { alpha: al, Th, Tc, Ta: 20, b: 0, theta: 0.5 }, dt = 0.2; let tt = 0;
  for (const tEnd of [60, 300, 1500]) { while (tt < tEnd - 1e-9) { X.rodStep(r, dt, p); tt += dt; } let md = 0;
    for (let i = 0; i <= N; i += 10) md = Math.max(md, Math.abs(r.T[i] - X.rodFourier(i * L / N, tt, { L, alpha: al, T0, Th, Tc }))); check(`КН ↔ Фурье қатары, t=${tEnd} с: max|ΔT| = ${md.toFixed(4)} K < 0,05`, md < 0.05); }
  /* (б) стационар: сызықтық профиль, T = Th − (Th−Tc)x/L және ағын Q = kA ΔT/L */
  for (let k = 0; k < 40000 && Math.abs(r.T[N >> 1] - 60) > 1e-9; k++) X.rodStep(r, 5, p);
  near('стационар: T(L/2) = 60 °C', r.T[N >> 1], 60, 1e-7); const A = Math.PI * 0.005 ** 2;
  near('стационар жылу ағыны = kAΔT/L (сол ұш)', X.rodFlux(r, 0, 237, A), X.conductionPower(237, A, 80, L), 1e-6);
  near('ағын өзек бойында тұрақты (орта ↔ оң ұш)', X.rodFlux(r, N >> 1, 237, A), X.rodFlux(r, N, 237, A), 1e-6);
  /* (в) жартылай шексіз өзек: T = T0 + (Th−T0)erfc(x/2√αt) және балауыз алды */
  const r2 = X.rodInit(1200, 1.2, T0), p2 = { alpha: X.alphaOf(X.MAT.cu), Th, Tc: null, Ta: 20, b: 0 }; let t2 = 0; const tE = 200;
  while (t2 < tE - 1e-9) { X.rodStep(r2, 0.1, p2); t2 += 0.1; }
  let md = 0; for (let i = 0; i <= 600; i += 20) md = Math.max(md, Math.abs(r2.T[i] - X.semiInf(i * 1.2 / 1200, t2, p2.alpha, T0, Th))); check(`КН ↔ erfc (мыс, 200 с): max|ΔT| = ${md.toFixed(4)} K < 0,05`, md < 0.05);
  const xf = X.waxFront(t2, p2.alpha, T0, Th); let ix = 0; while (r2.T[ix + 1] >= 60) ix++;                                    // T = 60 °C болатын нүкте
  near('балауыз алды x_m = 2√(αt)·erfc⁻¹(0,5) (КН-мен)', ix * 1.2 / 1200 + (r2.T[ix] - 60) / (r2.T[ix] - r2.T[ix + 1]) * 1.2 / 1200, xf, 2e-3);
  near('waxTime ↔ waxFront кері', X.waxTime(xf, p2.alpha, T0, Th), t2, 1e-9);
  check('x_m ∝ √t: x_m(4t) = 2·x_m(t)', Math.abs(X.waxFront(4 * t2, p2.alpha, T0, Th) / xf - 2) < 1e-12);
  check('мыс алюминийден ~ √(α_Cu/α_Al) = 1,11 есе тез жүреді', Math.abs(X.waxFront(100, X.alphaOf(X.MAT.cu), T0, Th) / X.waxFront(100, al, T0, Th) - Math.sqrt(X.alphaOf(X.MAT.cu) / al)) < 1e-12);
  /* (г) қанатша: бүйір жылу жоғалтуы, стационар */
  const d = 0.01, h = 10, k = X.MAT.fe.k, m2 = X.finM2(h, d, k), m = Math.sqrt(m2), bb = 4 * h / (X.MAT.fe.rho * X.MAT.fe.c * d);
  near('m² = 4h/(kd) = 4·10/(50·0,01) = 80', m2, 80, 1e-12); check('b = hP/(ρcA) = m²·α', Math.abs(bb - m2 * X.alphaOf(X.MAT.fe)) < 1e-12);
  const r3 = X.rodInit(300, 0.4, 20), p3 = { alpha: X.alphaOf(X.MAT.fe), Th: 100, Tc: 20, Ta: 20, b: bb, theta: 1 };
  for (let s = 0; s < 4000; s++) X.rodStep(r3, 20, p3);
  let m3 = 0; for (let i = 0; i <= 300; i += 15) m3 = Math.max(m3, Math.abs(r3.T[i] - X.finSteady(i * 0.4 / 300, 0.4, m, 100, 20, 20))); check(`қанатша стационары: max|ΔT| = ${m3.toExponential(2)} K < 1e-3`, m3 < 1e-3);
  near('ұзын қанатша: T−Tₐ = θ·e^{−mx}, x=0,1 м', X.finSteady(0.1, 0.4, m, 100, 20, 20) - 20, 80 * Math.exp(-m * 0.1) + (80 * (Math.sinh(m * 0.4 - m * 0.1) / Math.sinh(m * 0.4) - Math.exp(-m * 0.1))), 1e-12);
  /* оқшауланған оң ұш: жоғалтусыз ⇒ T → Th */
  const r4 = X.rodInit(100, 0.3, 20), p4 = { alpha: al, Th: 100, Tc: null, Ta: 20, b: 0 }; for (let s = 0; s < 4000; s++) X.rodStep(r4, 5, p4);
  near('оқшауланған ұшы бар өзек соңында T → T_ыстық', r4.T[100], 100, 1e-6);
  /* энергия: жартылай шексіз өзекке енген жылу ∫(T−T₀)dx = (Th−T₀)·2√(αt/π) (мыс, 200 с) */
  { let E = 0; for (let i = 0; i <= 1200; i++) E += (r2.T[i] - T0) * (i === 0 || i === 1200 ? 0.5 : 1) * r2.dx; near('энергия: ∫ΔT dx = (Th−T₀)·2√(αt/π)', E, (Th - T0) * 2 * Math.sqrt(p2.alpha * t2 / Math.PI), 2e-3); }
}

/* 2. Конвекция: де Вал Дэвис (1983) эталоны, Pr = 0,71 */
{
  const REF = { 1e3: { Nu: 1.118, u: 3.649, v: 3.697 }, 1e4: { Nu: 2.243, u: 16.178, v: 19.617 }, 1e5: { Nu: 4.519, u: 34.73, v: 68.59 } };
  for (const [Ra, N, tolNu, tolV] of [[1e3, 41, 0.012, 0.03], [1e4, 41, 0.015, 0.03], [1e5, 61, 0.03, 0.05]]) {
    const c = X.createCavity({ N, Ra: +Ra, Pr: 0.71, theta0: 0.5 }), t0 = Date.now(), r = X.cavitySolve(c, 60000, 1e-6), mx = X.cavityMax(c), R = REF[Ra];
    check(`Ra=${(+Ra).toExponential(0)}: стационар күйге жетті (${r.steps} қадам, ${((Date.now() - t0) / 1000).toFixed(1)} с)`, r.converged);
    near(`Ra=${(+Ra).toExponential(0)}: Nu(ыстық қабырға) де Вал Дэвис`, X.cavityNuWall(c, 'hot'), R.Nu, tolNu);
    near(`Ra=${(+Ra).toExponential(0)}: Nu(суық қабырға) = Nu(ыстық) (энергия балансы)`, X.cavityNuWall(c, 'cold'), X.cavityNuWall(c, 'hot'), 0.01);
    near(`Ra=${(+Ra).toExponential(0)}: Nu орта қимада (∫(uθ−θ_x)dy)`, X.cavityNuAt(c, (N - 1) >> 1), X.cavityNuWall(c, 'hot'), 0.02);
    near(`Ra=${(+Ra).toExponential(0)}: |u|_max (x=0,5)`, Math.abs(mx.umax), R.u, tolV); near(`Ra=${(+Ra).toExponential(0)}: |v|_max (y=0,5)`, Math.abs(mx.vmax), R.v, tolV);
    if (Ra === 1e4) {
      const N1 = c.N, k = (j, i) => j * N1 + i; let sym = 0; for (let j = 1; j < N1 - 1; j++) for (let i = 1; i < N1 - 1; i++) sym = Math.max(sym, Math.abs(c.th[k(j, i)] + c.th[k(N1 - 1 - j, N1 - 1 - i)] - 1));
      check(`Ra=1e4: Буссинеск орталық симметриясы θ(x,y)+θ(1−x,1−y)=1: max ${sym.toExponential(2)} < 0,02`, sym < 0.02);
      check('Ra=1e4: ыстық қабырға бойымен жоғары (v>0), суық қабырға бойымен төмен (v<0)', X.cavityVel(c, 3, N1 >> 1)[1] > 0 && X.cavityVel(c, N1 - 4, N1 >> 1)[1] < 0);
      check('Ra=1e4: орталық ядро стратификацияланған (θ_y>0)', (c.th[k((N1 >> 1) + 5, N1 >> 1)] - c.th[k((N1 >> 1) - 5, N1 >> 1)]) > 0);
    }
  }
  const lo = X.createCavity({ N: 41, Ra: 10, Pr: 0.71, theta0: 0.5 }); X.cavitySolve(lo, 60000, 1e-8); near('Ra → 0: таза өткізгіштік, Nu → 1', X.cavityNuWall(lo, 'hot'), 1, 2e-3);
  near('Ra(ауа, L=5 см, ΔT=10 K) = gβΔT L³/(να)', X.rayleigh(9.81, X.FLUID.air.beta, 10, 0.05, X.FLUID.air.nu, X.FLUID.air.alpha), 9.81 / 293.15 * 10 * 0.05 ** 3 / (1.516e-5 * 2.12e-5), 1e-12);
  check('ауа Pr = ν/α ≈ 0,71; су ≈ 7,0', Math.abs(X.FLUID.air.nu / X.FLUID.air.alpha - 0.715) < 0.01 && Math.abs(X.FLUID.water.nu / X.FLUID.water.alpha - 7.02) < 0.05);
}

/* 3. Сәулелену */
{
  near('σ = 2π⁵k⁴/(15h³c²) (өлшемдік тұрақтылардан)', 2 * Math.PI ** 5 * X.KB ** 4 / (15 * X.H ** 3 * X.CL ** 2), X.SIGMA, 1e-8);
  near('Планк интегралы 0…∞ = σT⁴ (T=5778 K)', X.bandPower(5e-8, 2e-4, 5778, 40000), X.exitance(5778), 2e-3);
  near('Планк интегралы 0…∞ = σT⁴ (T=300 K)', X.bandPower(5e-7, 2e-3, 300, 40000), X.exitance(300), 2e-3);
  const T = 5778; let best = 0, lb = 0; for (let l = 1e-7; l < 3e-6; l += 1e-9) { const v = X.planckM(l, T); if (v > best) { best = v; lb = l; } }
  near('Вин: Планк максимумы λ_max = b/T (5778 K ⇒ 501,5 нм)', lb, X.wienLambda(T), 2e-3); near('λ_max(5778) = 501,5 нм', X.wienLambda(5778) * 1e9, 501.5, 1e-3);
  near('λ_max(300 K) ≈ 9,66 мкм (инфрақызыл)', X.wienLambda(300) * 1e6, 9.659, 1e-3);
  near('көрінетін үлес: Планк интегралы ↔ Спарроу–Сесс қатары (5778 K)', X.bandPower(380e-9, 780e-9, 5778) / X.exitance(5778), X.visibleFraction(5778), 2e-3);
  near('көрінетін үлес (5778 K) ≈ 0,46 (кесте F(2200)…F(4500))', X.visibleFraction(5778), 0.4634, 0.01);
  check('300 K денеде көрінетін үлес ≈ 0', X.visibleFraction(300) < 1e-20);
  near('Стефан–Больцман: 2Т ⇒ 16 есе', X.stefan(1, 1, 600) / X.stefan(1, 1, 300), 16, 1e-12);
  near('таза қуат = εσA(T⁴−Tₐ⁴)', X.stefan(0.9, 0.04, 363.15, 293.15), 0.9 * X.SIGMA * 0.04 * (363.15 ** 4 - 293.15 ** 4), 1e-12);
  near('Жердің T_тепе-теңдік (альбедо 0) = 278,6 K', X.planetTeq(5778, 6.957e8, 1.496e11, 0), 278.6, 1e-3); near('альбедо 0,3 ⇒ 255 K', X.planetTeq(5778, 6.957e8, 1.496e11, 0.3), 254.6, 2e-3);
  /* қара дененің түсі: Планк локусы (CIE 1931 x,y) */
  for (const [T, x, y] of [[1000, 0.6528, 0.3444], [2856, 0.4476, 0.4074], [4000, 0.3805, 0.3768], [5000, 0.3451, 0.3516], [6500, 0.3135, 0.3237], [10000, 0.2807, 0.2884]]) {
    const c = X.chromaticity(T); check(`хроматикалық (x,y) T=${T} K: (${c.x.toFixed(4)}, ${c.y.toFixed(4)}) ≈ (${x}, ${y}) ±0,006 (1000 K: ±0,015, Вайман жуықтауының қызыл шеті)`, Math.abs(c.x - x) < (T < 1500 ? 0.015 : 0.006) && Math.abs(c.y - y) < (T < 1500 ? 0.015 : 0.006)); }
  const c6 = X.blackbodyColor(6500).rgb; check('6500 K ≈ ақ (R≈G≈B)', Math.max(...c6) - Math.min(...c6) < 0.25, JSON.stringify(c6.map((v) => +v.toFixed(2))));
  const c1k = X.blackbodyColor(1200).rgb; check('1200 K — қызыл/қызғылт сары (R>G>B)', c1k[0] > c1k[1] && c1k[1] > c1k[2]); const c12k = X.blackbodyColor(12000).rgb; check('12000 K — көгілдір (B>R)', c12k[2] > c12k[0]);
  check('жарқырау Дрейпер нүктесінен (≈800 K) бастап өседі, 3000 K-де ≈1', X.blackbodyColor(600).glow < 0.02 && X.blackbodyColor(900).glow > 0.02 && X.blackbodyColor(3200).glow > 0.99 && X.blackbodyColor(1500).glow < X.blackbodyColor(2000).glow);
  const wl = X.wavelengthRGB(650); check('650 нм — қызыл, 460 нм — көк, 530 нм — жасыл', wl[0] > wl[1] && wl[0] > wl[2] && X.wavelengthRGB(460)[2] > X.wavelengthRGB(460)[0] && X.wavelengthRGB(530)[1] > X.wavelengthRGB(530)[0]);
}

/* 4. Термос */
{
  const V = X.vessels(0.5), Tc0 = 363.15;
  /* (а) ε=0: Ньютон заңы (экспонента) */
  const pN = { C: 2093, G: 0.2, eps: 0, A: 0.04, Ta: 293.15 }; let T = Tc0; const dt = 5; for (let s = 0; s < 1000; s++) T = X.coolStep(T, dt, pN);
  near('сәуле жоқ: T(t) = Tₐ+(T₀−Tₐ)e^{−Gt/C}', T, X.coolNewton(Tc0, 293.15, 0.2, 2093, 5000), 1e-9);
  /* (б) G=0: тек сәулелену, жабық t(T) */
  const pR = { C: 2093, G: 0, eps: 0.9, A: 0.04, Ta: 293.15 }; T = Tc0; for (let s = 0; s < 3600; s++) T = X.coolStep(T, 10, pR);
  near('тек сәулелену: RK4 ↔ жабық t(T) (36000 с)', X.radTime(T, Tc0, 293.15, 0.9 * X.SIGMA * 0.04 / 2093), 36000, 1e-6);
  check('ε_эфф(0,02; 0,02) = 0,0101', Math.abs(X.epsEff(0.02, 0.02) - 0.0101010) < 1e-6);
  /* (в) ыдыстарды салыстыру: 90 °C → 1 сағ, 6 сағ */
  const cool = (v, hrs) => { let t = Tc0; const n = Math.round(hrs * 3600 / 10); for (let i = 0; i < n; i++) t = X.coolStep(t, 10, v); return t - 273.15; };
  const a = cool(V.glass, 1), b = cool(V.mirror, 1), c = cool(V.flask, 1); console.log(`  1 сағаттан кейін: шыны ${a.toFixed(1)}, айна ${b.toFixed(1)}, термос ${c.toFixed(1)} °C;  6 сағ термос ${cool(V.flask, 6).toFixed(1)} °C`);
  check('тез суиды: шыны < айна < термос (1 сағ)', a < b && b < c);
  check('термос 6 сағатта 90 °C → 60…70 °C', cool(V.flask, 6) > 58 && cool(V.flask, 6) < 72);
  check('шыны стақан 1 сағатта >20 K салқындайды', 90 - a > 20);
  check('айналы ыдыстың құйыны сәулеленуден ≈ 17 есе аз: P_rad(ε=0,05)/P_rad(0,9) = 1/18', Math.abs(V.mirror.eps / V.glass.eps - 1 / 18) < 1e-12);
  const P = (v, Tk) => ({ conv: v.G * (Tk - v.Ta), rad: X.stefan(v.eps, v.A, Tk, v.Ta) }); const pg = P(V.glass, 363.15); check(`шыныда сәулелену үлесі елеулі (${(pg.rad).toFixed(1)} Вт) ~ конвекция (${pg.conv.toFixed(1)} Вт)`, pg.rad / pg.conv > 0.5 && pg.rad / pg.conv < 3);
}
console.log(`\nЖАЛПЫ: ${ok} өтті, ${fail} құлады`); process.exit(fail ? 1 : 0);
