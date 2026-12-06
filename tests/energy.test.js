/* Жұмыс, қуат және энергия физикасын аналитикаға салыстыру: node tests/energy.test.js */
const X = require('../js/physics/energy.js');
let ok = 0, fail = 0;
function near(name, got, want, tol, abs) {
  const err = abs ? Math.abs(got - want) : Math.abs(got - want) / (Math.abs(want) || 1);
  const pass = err <= tol; pass ? ok++ : fail++;
  console.log(`${pass ? 'OK  ' : 'FAIL'} ${name}: алынған=${got.toPrecision(8)} күтілген=${want.toPrecision(8)} қате=${err.toExponential(2)}`);
}
function check(name, cond) { cond ? ok++ : fail++; console.log(`${cond ? 'OK  ' : 'FAIL'} ${name}`); }
const D2R = Math.PI / 180;

/* 1. Көлбеу жазықтық: сандық (бөліктік-нақты) ↔ аналитикалық формулалар, dt-ге тәуелсіз */
for (const dt of [1 / 60, 0.0137, 0.5]) {
  const p = { h: 5, alpha: 30 * D2R, mu: 0.2, m: 3, g: 9.81 }, A = X.slideAnalytic(p), st = { s: 0, v: 0, Q: 0 };
  let t = 0, tB = null;
  while (t < A.tTotal + 5) { const s0 = st.s; X.slideStep(st, dt, p); t += dt; if (tB == null && st.s >= A.L && s0 < A.L) tB = t; }
  near(`соңғы жол s (dt=${dt.toFixed(4)})`, st.s, A.L + A.sFlat, 1e-9);
  near(`Q = mgh (dt=${dt.toFixed(4)})`, st.Q, p.m * 9.81 * p.h, 1e-9);
  check(`дене тоқтады (dt=${dt.toFixed(4)})`, st.v === 0);
}
/* 2. Тәуелсіз формулалар: vB² = 2gh(1 − μ·ctgα), тоқтау жолы sFlat = h(1 − μ ctgα)/μ */
{
  const p = { h: 4, alpha: 25 * D2R, mu: 0.15, m: 1, g: 9.81 }, A = X.slideAnalytic(p), k = 1 - p.mu / Math.tan(p.alpha);
  near('vB = √(2gh(1−μ ctgα))', A.vB, Math.sqrt(2 * 9.81 * p.h * k), 1e-12);
  near('sFlat = h(1−μ ctgα)/μ', A.sFlat, (p.h * k) / p.mu, 1e-12);
  near('жұмыс–энергия: Ek(B) = mgh − μmg cosα·L', 0.5 * p.m * A.vB ** 2, p.m * 9.81 * p.h - p.mu * p.m * 9.81 * Math.cos(p.alpha) * A.L, 1e-12);
  /* аналитикалық at(t) ↔ сандық */
  const st = { s: 0, v: 0, Q: 0 }; let t = 0; for (let i = 0; i < 3000; i++) { X.slideStep(st, 1 / 600, p); t += 1 / 600; const a = X.slideAt(p, t); if (i % 700 === 0) { near(`s(t=${t.toFixed(2)}) аналитика`, st.s, a.s, 1e-9, true); near(`v(t=${t.toFixed(2)}) аналитика`, st.v, a.v, 1e-9, true); } }
}
/* 3. Энергия балансы әр сәтте: Ek+Ep+Q = mgh */
{
  const p = { h: 6, alpha: 40 * D2R, mu: 0.3, m: 2.5, g: 9.81 }, st = { s: 0, v: 0, Q: 0 }; let worst = 0;
  for (let i = 0; i < 4000; i++) { X.slideStep(st, 1 / 100, p); const e = X.slideEnergy(p, st); worst = Math.max(worst, Math.abs(e.Ek + e.Ep + e.Q - p.m * 9.81 * p.h)); }
  near('max |Ek+Ep+Q − mgh|', worst, 0, 1e-9, true);
}
/* 4. Үйкеліс жеткіліксіз: tgα ≤ μ — дене сырғымайды */
{ const p = { h: 3, alpha: 10 * D2R, mu: 0.3, m: 1, g: 9.81 }; check('tgα<μ: сырғымайды', !X.slideSlides(p)); const st = { s: 0, v: 0, Q: 0 }; X.slideStep(st, 1, p); check('қозғалмады', st.s === 0 && st.v === 0); }
/* 5. Шұңқыр: энергия сақталуы, түбіндегі жылдамдық, қарама-қарсы шекте сол биіктік */
{
  const c = 0.2, x0 = 4, h0 = c * x0 * x0, g = 9.81, m = 1.7, E0 = m * g * h0, st = { x: x0, xd: 0 }; let worst = 0, vmax = 0, xmin = x0, t = 0, crossings = [];
  const dt = 1 / 4000; let prev = st.x;
  for (let i = 0; i < 40000; i++) {
    X.bowlStep(st, dt, c, g); t += dt; const e = X.bowlEnergy(st, c, m, g); worst = Math.max(worst, Math.abs(e.Ek + e.Ep - E0) / E0); vmax = Math.max(vmax, e.v); xmin = Math.min(xmin, st.x);
    if (prev > 0 && st.x <= 0) crossings.push(t); prev = st.x;
  }
  near('max ΔE/E (RK4, 10 с)', worst, 0, 1e-9, true);
  near('түбіндегі жылдамдық √(2gh)', vmax, X.bowlVBottom(h0, g), 1e-6);
  near('қарама-қарсы шектік нүкте −x0', xmin, -x0, 1e-4);
  /* нөлден өту (жоғарыдан төмен) арасы — толық период */
  const Tn = crossings[1] - crossings[0]; near('период сандық ↔ дәл квадратура', Tn, X.bowlPeriodExact(c, x0, g), 2e-4);
}
/* 6. Шағын амплитудада T → 2π/√(2cg) */
{
  const c = 0.3, x0 = 0.005, g = 9.81, st = { x: x0, xd: 0 }, dt = 1 / 20000; let t = 0, prev = st.x, cr = [];
  for (let i = 0; i < 80000; i++) { X.bowlStep(st, dt, c, g); t += dt; if (prev > 0 && st.x <= 0) cr.push(t); prev = st.x; }
  near('T шағын амплитуда → 2π/√(2cg)', cr[1] - cr[0], X.bowlPeriodSmall(c, g), 1e-4);
  near('дәл период шағын амплитудада → 2π/√(2cg)', X.bowlPeriodExact(c, x0, g), X.bowlPeriodSmall(c, g), 1e-5);
}
check('амплитуда өссе период ұзарады', X.bowlPeriodExact(0.2, 6) > X.bowlPeriodExact(0.2, 2));
/* 7. Көтергіш */
{
  const p = { m: 120, h: 18, v: 0.6, eta: 0.8, g: 9.81 }, L = X.liftAnalytic(p), st = { y: 0, Eu: 0, Em: 0 }; let t = 0;
  while (st.y < p.h - 1e-12 && t < 100) { X.liftStep(st, 1 / 60, p); t += 1 / 60; }
  near('A = mgh', st.Eu, p.m * 9.81 * p.h, 1e-9);
  near('қозғалтқыш энергиясы = A/η', st.Em, L.Am, 1e-9);
  near('қуат P = F·v', L.Pu, p.m * 9.81 * p.v, 1e-12);
  near('ПӘК = Aпайд/Aтолық', L.Au / L.Am, p.eta, 1e-12);
  near('t = h/v', L.t, 30, 1e-12);
  near('Q = Aтолық − Aпайд', L.Q, L.Am - L.Au, 1e-12);
}
/* 8. A = F·s·cosα */
near('A = F s cos60°', X.work(10, 4, 60 * D2R), 20, 1e-12);
near('A = 0 (α=90°)', X.work(10, 4, Math.PI / 2), 0, 1e-12, true);
console.log(`\nНәтиже: ${ok} өтті, ${fail} сәтсіз`); process.exit(fail ? 1 : 0);
