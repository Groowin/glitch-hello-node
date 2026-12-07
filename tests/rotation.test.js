/* Айналмалы қозғалыс физикасын аналитикалық формулалар мен сақталу заңдарымен тексеру: node tests/rotation.test.js */
const R = require('../js/physics/rotation.js');
let fail = 0, ok = 0;
function near(name, got, want, relTol) {
  const err = Math.abs(got - want) / (Math.abs(want) || 1), pass = err <= relTol; pass ? ok++ : fail++;
  console.log(`${pass ? 'OK  ' : 'FAIL'} ${name}: алынған=${got.toPrecision(7)} күтілген=${want.toPrecision(7)} қате=${(err * 100).toExponential(2)}%`);
}
function check(name, cond, info = '') { cond ? ok++ : fail++; console.log(`${cond ? 'OK  ' : 'FAIL'} ${name} ${info}`); }
const G = 9.81;

/* 1. Инерция моменті: формулалар ↔ тікелей сандық интеграл ∫ r² dm (формуламен байланыссыз) */
{
  const m = 2.4, Rr = 0.35, n = 200000;
  /* дискі: dm = σ 2π r dr */
  let I = 0; const sg = m / (Math.PI * Rr * Rr);
  for (let i = 0; i < n; i++) { const r = (i + 0.5) * Rr / n; I += sg * 2 * Math.PI * r * (Rr / n) * r * r; }
  near('дискі: ∫r²dm = ½mR²', I, R.Idisk(m, Rr), 1e-9);
  /* біртекті шар: қабаттар z бойынша, диск I = ½ dm ρ² */
  const rho = m / (4 / 3 * Math.PI * Rr ** 3); let Is = 0;
  for (let i = 0; i < n; i++) { const z = -Rr + (i + 0.5) * 2 * Rr / n, a2 = Rr * Rr - z * z, dm = rho * Math.PI * a2 * (2 * Rr / n); Is += 0.5 * dm * a2; }
  near('шар: ∫ = 2/5 mR²', Is, R.Isphere(m, Rr), 1e-8);
  /* стержень: ортасы және ұшы */
  const L = 1.3; let Ic = 0, Ie = 0;
  for (let i = 0; i < n; i++) { const x = -L / 2 + (i + 0.5) * L / n, dm = m / n; Ic += dm * x * x; Ie += dm * (x + L / 2) ** 2; }
  near('стержень (орта): mL²/12', Ic, R.IrodCenter(m, L), 1e-8);
  near('стержень (ұшы): mL²/3', Ie, R.IrodEnd(m, L), 1e-8);
  near('Штейнер: ұшы = орта + m(L/2)²', R.Iparallel(R.IrodCenter(m, L), m, L / 2), R.IrodEnd(m, L), 1e-14);
  near('сақина: mR²', R.Iring(m, Rr), m * Rr * Rr, 1e-14);
  near('қуыс шар (тор интегралы): ∫ ρ² dm = 2/3 mR²', (() => { let Ih = 0; for (let i = 0; i < n; i++) { const th = (i + 0.5) * Math.PI / n, dm = m * 0.5 * Math.sin(th) * (Math.PI / n); Ih += dm * (Rr * Math.sin(th)) ** 2; } return Ih; })(), R.IhollowSphere(m, Rr), 1e-8);
}

/* 2. Маховик + жүк (Обербек): a = mg/(m + I/ra²); сандық x(t) ↔ x = ½at²; энергия mg x = ½mv² + ½Iω²; M = Iε */
{
  const p = { m: 0.5, ra: 0.04, I: 0.012, g: G, h: 1.2 };
  const a = p.m * G / (p.m + p.I / p.ra ** 2), tL = Math.sqrt(2 * p.h / a);
  near('a формула: Ньютон теңдеулерінің шешімі', R.flyAccel(p), a, 1e-14);
  const s = R.flyInit(); let worst = 0, t0 = 0;
  for (let i = 0; i < 1000 && !s.landed; i++) {
    R.flyStep(p, s, 0.005);
    if (!s.landed) { const e = R.flyEnergy(p, s); worst = Math.max(worst, Math.abs(e.Ep - e.Kt - e.Kr) / (p.m * G * p.h)); }
    if (i === 99) { t0 = s.t; near('x(t) = ½at² (t=0.5 с)', s.x, 0.5 * a * t0 * t0, 1e-12); near('ω = v/ra (жіп созылмайды)', s.w, s.v / p.ra, 1e-12); }
  }
  check('энергия сақталады (Ep = Kt + Kr)', worst < 1e-12, `ауытқу ${worst.toExponential(2)}`);
  near('жерге тию уақыты t = √(2h/a)', s.tLand, tL, 1e-12);
  near('M = I ε: T·ra = I·ε (ε = a/ra)', R.flyTension(p) * p.ra, p.I * (a / p.ra), 1e-12);
  near('жерге тигенде ω = v/ra', s.w, a * tL / p.ra, 1e-10);
  /* I → ∞ : a → 0; I → 0 : a → g (еркін түсу) */
  check('I→0: жүк еркін түседі a → g', Math.abs(R.flyAccel({ ...p, I: 1e-12 }) - G) < 1e-6);
  check('I→∞: a → 0', R.flyAccel({ ...p, I: 1e9 }) < 1e-6);
}

/* 3. Көлбеу бойымен домалау: a = g sinα/(1+k); жету уақыты; домалау үшін μ ≥ tgα·k/(1+k); энергия баланс; сырғу */
{
  const al = 25 * Math.PI / 180, L = 3, base = { m: 1.7, R: 0.1, alpha: al, mu: 0.9, g: G };
  const res = {};
  for (const [nm, k] of [['sphere', 0.4], ['disk', 0.5], ['hollow', 2 / 3], ['ring', 1]]) {
    const p = { ...base, k }, s = R.rollInit(0, 0); let worst = 0, maxE = 0, i = 0;
    const E0 = 0;
    while (s.s < L && i < 100000) {
      const prev = { ...s }; R.rollStep(p, s, 0.0005); i++;
      const e = R.rollEnergy(p, s); worst = Math.max(worst, Math.abs(Math.abs(s.v - s.w * p.R)) / 1); maxE = Math.max(maxE, Math.abs(e.Kt + e.Kr - e.Ep) / (p.m * G * L * Math.sin(al)));
    }
    /* дәл жету уақыты: s=L сызықты интерполяция (a тұрақты → шаршы) */
    const th = R.rollTheory(p, L);
    const a = th.a, tExact = Math.sqrt(2 * L / a);
    res[nm] = { t: s.t, a, tExact };
    check(`${nm}: сырғымай домалайды (|v−ωR|<1e-9)`, worst < 1e-9, `max=${worst.toExponential(2)}`);
    check(`${nm}: энергия сақталады Ep = Kt + Kr`, maxE < 1e-9, `ауытқу ${maxE.toExponential(2)}`);
    near(`${nm}: t жету ↔ √(2L/a), a=g sinα/(1+k)`, s.t, tExact, 2e-3);
    near(`${nm}: a формуласы`, a, G * Math.sin(al) / (1 + k), 1e-14);
    near(`${nm}: Edis = 0 (статикалық үйкеліс жұмыс істемейді)`, s.Edis + 1, 1, 1e-9);
  }
  check('жарыс реті: шар < дискі < қуыс шар < сақина (уақыт)', res.sphere.t < res.disk.t && res.disk.t < res.hollow.t && res.hollow.t < res.ring.t, JSON.stringify({ s: res.sphere.t.toFixed(3), d: res.disk.t.toFixed(3), h: res.hollow.t.toFixed(3), r: res.ring.t.toFixed(3) }));
  near('қатынас: t_сақина / t_шар = √((1+1)/(1+0.4))', res.ring.t / res.sphere.t, Math.sqrt((1 + 1) / (1 + 0.4)), 3e-3);
  /* үйкеліс жеткіліксіз: μ < μ_min → сырғиды, a = g(sinα − μcosα), Edis > 0 және энергия баланс Ep = K + Edis */
  const q = { ...base, k: 0.5, mu: 0.1 }, th = R.rollTheory(q, 2), muMin = Math.tan(al) * 0.5 / 1.5;
  check('μ_min = tgα·k/(1+k) сырғуды анықтайды', q.mu < muMin && !th.rolls && base.mu >= muMin, `μ_min=${muMin.toFixed(4)}`);
  const s = R.rollInit(0, 0); let t = 0;
  for (let i = 0; i < 4000; i++) { R.rollStep(q, s, 0.0005); t += 0.0005; }
  near('сырғу: v = g(sinα − μ cosα)·t', s.v, G * (Math.sin(al) - q.mu * Math.cos(al)) * t, 1e-9);
  near('сырғу: ω = f R/I · t,  f = μ m g cosα', s.w, q.mu * q.m * G * Math.cos(al) * q.R / (q.k * q.m * q.R * q.R) * t, 1e-9);
  const e = R.rollEnergy(q, s);
  near('сырғу: Ep = Kt + Kr + Q (Q — үйкеліс жылуы)', e.Kt + e.Kr + s.Edis, e.Ep, 1e-8);
  check('сырғу: жылу Q > 0', s.Edis > 0, `Q=${s.Edis.toFixed(3)} Дж`);
  /* Q тікелей: Q = f·(жанасу нүктесінің жолы) = μmg cosα·(s − θR) */
  near('сырғу: Q = f·(s − θR)', s.Edis, q.mu * q.m * G * Math.cos(al) * (s.s - s.th * q.R), 1e-6);
}

/* 4. Жуковский орындығы: L = Iω (инерциялық жүйедегі декарттық L), ω ≈ I1ω1/I2, жұмысты адам атқарады: ΔK = W */
{
  const p = { Ib: 1.8, m: 2.5, Om: 6, r0: 0.9, w0: 1.5 };
  const s = R.stoolInit(p), L0 = R.stoolLcart(p, s), K0 = R.stoolK(p, s); let worst = 0, wDrift = 0;
  const I1 = R.stoolI(p, 0.9), I2 = R.stoolI(p, 0.25);
  for (let i = 0; i < 4000; i++) {
    R.stoolStep(p, s, 0.001, i < 2000 ? 0.25 : 0.9);
    worst = Math.max(worst, Math.abs(R.stoolLcart(p, s) - L0) / Math.abs(L0));
    if (i === 1999) {
      near('қол жиылды: ω₂ = I₁ω₁/I₂ (сақталу заңы)', s.w, I1 * p.w0 / I2, 2e-4);
      near('қол жиылды: Krot артты, K₂/K₁ = I₁/I₂', R.stoolKrot(p, s) / (0.5 * I1 * p.w0 ** 2), I1 / I2, 2e-4);
      near('жұмыс: W = ΔK (адам атқарған)', s.W, R.stoolK(p, s) - K0, 1e-7);
    }
  }
  check('L сақталады (декарттық есеп, қол қозғалысы кезінде)', worst < 1e-9, `max=${worst.toExponential(2)}`);
  near('қол қайта жазылды: ω қайтады ω₁-ге', s.w, p.w0, 1e-4);
  check('толық цикл: |W|/K₀ < 3e-4 (қол критикалық өшумен толық оралмайды: ~(Ω t)e^(−Ω t))', Math.abs(s.W) / K0 < 3e-4, `W/K0=${(s.W / K0).toExponential(2)}`);
}
console.log(`\nНәтиже: ${ok} өтті, ${fail} сәтсіз`);
process.exit(fail ? 1 : 0);
