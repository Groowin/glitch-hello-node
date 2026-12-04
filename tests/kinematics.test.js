/* Түзусызықты қозғалыс физикасын аналитикаға салыстыру: node tests/kinematics.test.js */
const K = require('../js/physics/kinematics.js');
let ok = 0, fail = 0;
function near(name, got, want, tol, abs) {
  const err = abs ? Math.abs(got - want) : Math.abs(got - want) / (Math.abs(want) || 1);
  const pass = err <= tol; pass ? ok++ : fail++;
  console.log(`${pass ? 'OK  ' : 'FAIL'} ${name}: алынған=${got.toPrecision(8)} күтілген=${want.toPrecision(8)} қате=${err.toExponential(2)}`);
}
function check(name, cond) { cond ? ok++ : fail++; console.log(`${cond ? 'OK  ' : 'FAIL'} ${name}`); }

/* 1. Сандық қадам ↔ аналитика, dt-ге тәуелсіз */
for (const dt of [1 / 60, 1 / 960, 0.0137]) {
  const p = { x0: 3, v0: 4, a: 1.7 }, s = { x: p.x0, v: p.v0 }; let t = 0;
  for (let i = 0; i < Math.round(8 / dt); i++) { K.step(s, p.a, dt); t += dt; }
  const A = K.uam(p, t); near(`x(t) dt=${dt.toFixed(4)}`, s.x, A.x, 1e-12); near(`v(t) dt=${dt.toFixed(4)}`, s.v, A.v, 1e-12);
}
/* 2. Уақытсыз формула v² − v0² = 2a·Δx және орташа жылдамдық Δx/Δt = (v0+v)/2 */
{
  const p = { x0: 0, v0: 2.5, a: -0.8 }, T = 3.1, A = K.uam(p, T);
  near('v²−v0² = 2aΔx', A.v * A.v - p.v0 * p.v0, 2 * p.a * (A.x - p.x0), 1e-12);
  near('Δx/Δt = (v0+v)/2', (A.x - p.x0) / T, (p.v0 + A.v) / 2, 1e-12);
}
/* 3. v–t графигінің астындағы аудан (трапеция) = орын ауыстыру; x–t графигінің көлбеуі = v */
{
  const p = { x0: 0, v0: 1, a: 2.2 }, N = 4000, T = 5; let area = 0;
  for (let i = 0; i < N; i++) { const t0 = (i / N) * T, t1 = ((i + 1) / N) * T; area += 0.5 * (K.uam(p, t0).v + K.uam(p, t1).v) * (t1 - t0); }
  near('аудан v–t = Δx', area, K.uam(p, T).x - p.x0, 1e-12);
  const h = 1e-4, t = 2.3; near('көлбеу x–t = v', (K.uam(p, t + h).x - K.uam(p, t - h).x) / (2 * h), K.uam(p, t).v, 1e-9);
}
/* 4. Тежелген көлік: тоқтау жолы v0²/(2|a|), жолда артқа кетпейді, тоқтаған соң x тұрақты */
for (const [v0, a] of [[20, -4], [12, -1.5], [30, -6]]) {
  const p = { x0: 0, v0, a }, s = { x: 0, v: v0 }; let prev = 0, mono = true;
  for (let i = 0; i < 20 * 960; i++) { K.step(s, a, 1 / 960, true); if (s.x < prev - 1e-12 || s.v < 0) mono = false; prev = s.x; }
  near(`тоқтау жолы v0=${v0} a=${a}`, s.x, (v0 * v0) / (2 * -a), 1e-9);
  check(`артқа кетпейді v0=${v0}`, mono && s.v === 0);
  near(`аналитика car(t→∞) x`, K.car(p, 100).x, s.x, 1e-9); near('тоқтау уақыты', K.carStop(p).t, v0 / -a, 1e-12);
}
/* 5. Кездесу: екі денені қадаммен жүргізіп, орнының теңелу сәтін бисекциямен табу ↔ квадрат теңдеу түбірі */
for (const [v0, a, vr, d] of [[0, 1.5, 5, 20], [2, 0.8, 7, 55], [0, 3, 4, 10]]) {
  const c = { x0: 0, v0, a }, r = { x0: d, v: vr }, roots = K.meet(c, r);
  const gap = (t) => K.uam(r.x0 ? { x0: d, v0: vr, a: 0 } : r, t).x - K.uam(c, t).x;
  let lo = 0, hi = 1; while (gap(hi) > 0) hi *= 2; for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; gap(mid) > 0 ? (lo = mid) : (hi = mid); }
  check(`бір оң түбір v0=${v0} a=${a} vr=${vr} d=${d}`, roots.length === 1);
  near(`t кездесу v0=${v0} a=${a} vr=${vr} d=${d}`, roots[0], lo, 1e-9);
  /* арақашықтық ең үлкен: gap'(t)=0 ⇔ v_көлік = v_жүгіруші */
  const ts = K.maxGapTime(c, r); let best = 0, tb = 0; for (let i = 0; i <= 200000; i++) { const t = (i / 200000) * roots[0]; if (gap(t) > best) { best = gap(t); tb = t; } }
  near(`t(max gap) v0=${v0}`, ts, tb, 1e-4); near('жылдамдықтар теңеседі', K.uam(c, ts).v, vr, 1e-12);
}
check('d=0: екі түбір (0 және 2(vr−v0)/a)', (() => { const r = K.meet({ x0: 0, v0: 0, a: 2 }, { x0: 0, v: 6 }); return r.length === 2 && Math.abs(r[0]) < 1e-12 && Math.abs(r[1] - 6) < 1e-12; })());
check('кездеспейді (жүгіруші тым жылдам, a<0)', K.meet({ x0: 0, v0: 0, a: -1 }, { x0: 10, v: 3 }).length === 0);
/* 6. Еркін түсу: энергия E = v²/2 + g·y сақталады (сандық қадам), t, v соқтығысу, 1:3:5 */
for (const [h, v0, g] of [[45, 0, 9.81], [30, 8, 1.62], [60, -5, 3.71], [20, 12, 9.81]]) {
  const F = K.fall(h, v0, g), s = { x: h, v: v0 }, dt = 1 / 2000; let t = 0, dE = 0; const E0 = 0.5 * v0 * v0 + g * h;
  while (s.x > 0) { K.step(s, -g, dt); t += dt; dE = Math.max(dE, Math.abs(0.5 * s.v * s.v + g * s.x - E0) / E0); }
  const tc = t - (s.x < 0 ? (-s.x / -s.v) : 0);
  near(`t түсу h=${h} v0=${v0} g=${g}`, tc, F.tHit, 2e-4); near('v соқтығысу', Math.abs(s.v), F.vHit, 2e-3);
  check(`энергия сақталады (${dE.toExponential(1)})`, dE < 1e-8);
  near('v соқтығысу = √(v0²+2gh) (энергия)', F.vHit, Math.sqrt(2 * E0), 1e-12);
}
{
  const g = 9.81, tau = 0.4, S = K.fallStrips(g, tau, 5), y = (t) => 0.5 * g * t * t;
  S.forEach((s, i) => near(`жол k=${i + 1} аралығында`, s, y((i + 1) * tau) - y(i * tau), 1e-12));
  near('қатынас 1:3:5', S[2] / S[0], 5, 1e-12); near('қатынас 1:3', S[1] / S[0], 3, 1e-12);
  near('t ∝ 1/√g (Ай/Жер)', K.fall(10, 0, 1.62).tHit / K.fall(10, 0, 9.81).tHit, Math.sqrt(9.81 / 1.62), 1e-12);
  near('жоғары лақтыру: Hmax=h+v0²/2g', K.fall(5, 10, 9.81).Hmax, 5 + 100 / (2 * 9.81), 1e-12);
}
/* 7. Салыстырмалы қозғалыс: Галилей */
{
  const VT = 20, vp = 1.5, T = { x: 0, v: VT }, P = { x: 4, v: vp }, dt = 1 / 960; // P — пойыздағы координата x'
  const gx = (t) => (T.x + VT * t) + (P.x + vp * t); // Жердегі координата = x_пойыз + x'
  const h = 1e-4; near('v_абс = v_пойыз + v_адам (дифф.)', (gx(2 + h) - gx(2 - h)) / (2 * h), K.addVel(VT, vp), 1e-9);
  near('v_AB = −v_BA', K.relVel(3, 8), -K.relVel(8, 3), 1e-15);
  near('қарсы пойыздар: жақындау жылдамдығы v1+v2', Math.abs(K.relVel(20, -15)), 35, 1e-15);
  near('транзитивтілік v_AC = v_AB + v_BC', K.relVel(2, 9), K.relVel(2, 5) + K.relVel(5, 9), 1e-15);
  /* үдеу инвариантты: екі жүйеде бірдей a (Δv/Δt) */
  const s1 = { x: 0, v: 3 }, s2 = { x: 0, v: 3 - VT }; for (let i = 0; i < 960; i++) { K.step(s1, 1.3, dt); K.step(s2, 1.3, dt); }
  near('a инвариантты: Δv екі жүйеде бірдей', s1.v - 3, s2.v - (3 - VT), 1e-12);
  near('x айырымы = V·t', s1.x - s2.x, VT * 1, 1e-9);
}
console.log(`\nНәтиже: ${ok} өтті, ${fail} сәтсіз`);
process.exit(fail ? 1 : 0);
