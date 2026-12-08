/* Дыбыс: жылдамдық, дБ, жаңғырық, жабық түтіктегі резонанс (FD-мен салыстыру): node tests/sound.test.js */
const S = require('../js/physics/sound.js'), W = require('../js/physics/waves.js');
let fail = 0, ok = 0;
function near(name, got, want, tol, abs = false) {
  const err = abs ? Math.abs(got - want) : Math.abs(got - want) / (Math.abs(want) || 1), pass = err <= tol; pass ? ok++ : fail++;
  console.log(`${pass ? 'OK  ' : 'FAIL'} ${name}: алынған=${got.toPrecision(8)} күтілген=${want.toPrecision(8)} қате=${err.toExponential(2)}`);
}
function check(name, cond, info = '') { cond ? ok++ : fail++; console.log(`${cond ? 'OK  ' : 'FAIL'} ${name} ${info}`); }

/* 1. Дыбыс жылдамдығы мен тығыздық */
near('v(0 °C) = 331,3 м/с', S.speedAir(0), 331.3, 1e-12);
near('v(20 °C) = 331,3·√(293,15/273,15) = 343,2 м/с (қолмен)', S.speedAir(20), 343.2, 5e-4);
near('v(20 °C) ≈ 331 + 0,6·20 = 343 (оқулық жуықтауы)', S.speedAir(20), 343, 1e-3);
near('v(T) ∝ √T: v(100 °C)/v(0 °C) = √(373,15/273,15)', S.speedAir(100) / S.speedAir(0), Math.sqrt(373.15 / 273.15), 1e-12);
near('ρ(0 °C, 101325 Па) = 1,2923 кг/м³', S.rhoAir(0), 1.2923, 5e-4);
near('ρ(20 °C) = 1,2041 кг/м³', S.rhoAir(20), 1.2041, 5e-4);

/* 2. Қысым, қарқындылық, деңгей */
{
  const f = 440, w = 2 * Math.PI * f, rho = S.rhoAir(20), v = S.speedAir(20), xi = 1e-6;
  const p = S.pressureAmp(rho, v, w, xi); near('Δp_max = ρvωξ₀ (ξ₀ = 1 мкм, 440 Гц) ≈ 1,14 Па', p, 1.204 * 343.2 * 2764.6e-6, 2e-3);
  const I = S.intensity(p, rho, v), L1 = S.levelFromI(I), L2 = S.levelFromP(p);
  near('деңгей екі жолмен: 10lg(I/I₀) = 20lg(p_rms/p₀) (±0,2 дБ)', L1, L2, 0.2, true);
  near('амплитуда ×2 ⇒ +6,02 дБ', S.levelFromP(2 * p) - S.levelFromP(p), 6.0206, 1e-4, true);
  near('қарқындылық ×10 ⇒ +10 дБ', S.levelFromI(10 * I) - S.levelFromI(I), 10, 1e-9, true);
  near('I = I₀ = 10⁻¹² Вт/м² ⇒ 0 дБ', S.levelFromI(1e-12), 0, 1e-12, true);
  near('I = 1 Вт/м² ⇒ 120 дБ (ауырсыну шегі)', S.levelFromI(1), 120, 1e-9, true);
  /* ω-ға пропорционал: екі есе жиілік ⇒ қысым екі есе (бірдей ξ₀) */
  near('p ∝ ω', S.pressureAmp(rho, v, 2 * w, xi) / p, 2, 1e-12);
}
/* 3. Ноталар */
near('A5 = 880 Гц (октава)', S.noteFreq(12), 880, 1e-12);
near('C4 = 261,63 Гц (A4-тен −9 жарты тон)', S.noteFreq(-9), 261.6256, 1e-5);
near('жарты тон қатынасы 2^(1/12)', S.noteFreq(1) / S.noteFreq(0), Math.pow(2, 1 / 12), 1e-12);
/* 4. Жаңғырық және эхолот */
near('d = 170 м, v = 340 м/с ⇒ t = 1 с', S.echoTime(170, 340), 1, 1e-12);
near('t = 2,5 с (эхолот, су 1482 м/с) ⇒ тереңдік 1852,5 м', S.echoDistance(2.5, 1482), 1852.5, 1e-12);
near('кері есеп: d → t → d', S.echoDistance(S.echoTime(123.4, 343), 343), 123.4, 1e-12);
near('0,1 с-тан кейін айқын жаңғырық: d ≥ 17,15 м (343 м/с)', S.minEchoDistance(343), 17.15, 1e-12);
/* 5. Жабық түтік */
{
  const v = 343, r = 0.02, L = 0.15;
  near('f₁ = v/(4(L+0,6r)) = 343/(4·0,162)', S.closedFreq(1, v, L, r), 343 / (4 * 0.162), 1e-12);
  near('f₂ = 3f₁ (тақ гармоникалар)', S.closedFreq(2, v, L, r), 3 * S.closedFreq(1, v, L, r), 1e-12);
  near('L₁ = λ/4 − 0,6r (λ = 343/440)', S.closedLen(1, v / 440, r), v / 440 / 4 - 0.012, 1e-12);
  near('қайта есеп: f₁(L₁) = 440 Гц', S.closedFreq(1, v, S.closedLen(1, v / 440, r), r), 440, 1e-12);
}
/* 6. FD (толқын теңдеуі, ашық ұшта ε көзі, жабық ұш) ↔ аналитикалық шешім */
{
  const v = 343, Leff = 0.6, N = 120, dx = Leff / N, dt = dx / v, gam = 60, eps = 2e-7;
  const cases = [['1-резонанс', S.closedFreq(1, v, Leff, 0)], ['2-резонанс', S.closedFreq(2, v, Leff, 0)], ['резонанссыз', 0.5 * (S.closedFreq(1, v, Leff, 0) + S.closedFreq(2, v, Leff, 0))], ['төмен жиілік', 200]];
  for (const [nm, f] of cases) {
    const s = W.stringInit(N), w = 2 * Math.PI * f, p = { gamma: gam, dt, left: { type: 'flux', dx, eps, w, phi: 0 }, right: 'fixed' }, tEnd = 0.4, steps = Math.round(tEnd / dt), win = Math.round(1 / f / dt), env = new Float64Array(N + 1);
    for (let i = 1; i <= steps; i++) { W.stringStep(s, p); if (i > steps - win) for (let j = 0; j <= N; j++) env[j] = Math.max(env[j], Math.abs(s.y[j])); }
    const ij = [0, N / 4, N / 2, 3 * N / 4]; let worst = 0; ij.forEach((j) => { const th = S.tubeAmp(f, Leff, v, gam, eps, j * dx); worst = Math.max(worst, Math.abs(env[j] - th) / Math.max(th, 1e-30)); });
    check(`FD = аналитика (${nm}, f=${f.toFixed(1)} Гц): ξ(x) 4 нүктеде`, worst < 0.03, `max қатысты қате=${worst.toExponential(2)}`);
  }
}
/* 7. Резонанс ұзындықтарын сканерлеу: λ = 2(L₂ − L₁) — ұш түзетуінен тәуелсіз */
{
  const f = 440, v = 343, r = 0.02, rho = S.rhoAir(20), gam = 60, eps = 2e-7, lam = v / f;
  const Ls = S.scanResonances(f, v, r, gam, eps, rho, 0.02, 1.2, 6000);
  check('1.2 м ішінде 3 резонанс (L₁, L₂, L₃)', Ls.length === 3, `табылды ${Ls.length}: ${Ls.map((x) => x.toFixed(4)).join(', ')}`);
  near('L₁ = λ/4 − 0,6r', Ls[0], lam / 4 - 0.6 * r, 3e-3);
  near('λ = 2(L₂ − L₁) (түзетусіз)', 2 * (Ls[1] - Ls[0]), lam, 3e-3);
  near('v = λf = 2f(L₂ − L₁)', 2 * f * (Ls[1] - Ls[0]), v, 3e-3);
  near('L₃ − L₁ = λ', Ls[2] - Ls[0], lam, 3e-3);
  /* резонанстағы жабық ұштағы қысым резонанссыз жағдайдан әлдеқайда үлкен */
  const pr = S.tubePressure(f, Ls[0] + 0.6 * r, v, gam, eps, rho, Ls[0] + 0.6 * r), pn = S.tubePressure(f, (Ls[0] + Ls[1]) / 2 + 0.6 * r + 0.0, v, gam, eps, rho, (Ls[0] + Ls[1]) / 2 + 0.6 * r), pOff = S.tubePressure(f, Ls[0] + 0.6 * r + lam / 8, v, gam, eps, rho, Ls[0] + 0.6 * r + lam / 8);
  check('резонансты қысым / резонанссыз (λ/8 ығысқанда) > 10', pr / pOff > 10, `${(pr / pOff).toFixed(1)}`);
  void pn;
  /* түйін/шоқтық: резонансты түтікте ξ жабық ұшта 0, қысым жабық ұшта максимум */
  const Le = Ls[0] + 0.6 * r; near('жабық ұшта ξ = 0', S.tubeAmp(f, Le, v, gam, eps, Le), 0, 1e-12, true);
  let mp = 0, ip = 0; for (let i = 0; i <= 200; i++) { const x = Le * i / 200, pp = S.tubePressure(f, Le, v, gam, eps, rho, x); if (pp > mp) { mp = pp; ip = i; } }
  check('қысым максимумы жабық ұшта (қысым шоқтығы = ауытқу түйіні)', ip === 200);
}
console.log(`\nНәтиже: ${ok} өтті, ${fail} сәтсіз`);
process.exit(fail ? 1 : 0);
