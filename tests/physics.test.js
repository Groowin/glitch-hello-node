/* Физика ядросын формулаларға салыстырып тексеру: node tests/physics.test.js */
const P = require('../js/physics.js');
let fail = 0, ok = 0;
function near(name, got, want, relTol) {
  const err = Math.abs(got - want) / (Math.abs(want) || 1);
  const pass = err <= relTol; pass ? ok++ : fail++;
  console.log(`${pass ? 'OK  ' : 'FAIL'} ${name}: алынған=${got.toPrecision(7)} күтілген=${want.toPrecision(7)} қате=${(err * 100).toExponential(2)}%`);
}

/* 1. Лақтыру: вакуум, h0=0 — R=v²sin2θ/g, H=v²sin²θ/2g, T=2v sinθ/g */
for (const [v, a, g] of [[20, 45, 9.81], [30, 30, 9.81], [25, 60, 1.62], [40, 15, 3.71]]) {
  const s = P.projSimulate(v, a, 0, { g, k: 0 });
  const th = a * P.D2R;
  near(`R v=${v} θ=${a} g=${g}`, s.R, (v * v * Math.sin(2 * th)) / g, 2e-4);
  near(`H v=${v} θ=${a} g=${g}`, s.H, (v * v * Math.sin(th) ** 2) / (2 * g), 2e-4);
  near(`T v=${v} θ=${a} g=${g}`, s.T, (2 * v * Math.sin(th)) / g, 2e-4);
}
/* 2. h0>0: талдамалы формуламен */
{
  const v = 18, a = 35, h0 = 12, g = 9.81, an = P.projAnalytic(v, a, h0, g), s = P.projSimulate(v, a, h0, { g, k: 0 });
  near('T h0=12', s.T, an.T, 2e-4); near('R h0=12', s.R, an.R, 2e-4); near('H h0=12', s.H, an.H, 2e-4);
}
/* 3. Ауа кедергісі: тік құлау терминал жылдамдығы v_t=√(g/k) */
{
  const k = P.dragK(1.225, 0.47, 0.11, 0.43), g = 9.81, f = P.projDeriv({ g, k });
  let s = [0, 1e6, 0, 0]; for (let i = 0; i < 60 / 0.002; i++) s = P.rk4(s, 0.002, f);
  near('терминал жылдамдық', -s[3], Math.sqrt(g / k), 1e-4);
}
/* 4. Кедергімен қашықтық вакуумнан кіші, ал 45° үшін оңтайлы бұрыш 45°-тан кіші */
{
  const k = P.dragK(1.225, 0.47, 0.11, 0.43), g = 9.81;
  const vac = P.projSimulate(30, 45, 0, { g, k: 0 }), air = P.projSimulate(30, 45, 0, { g, k });
  console.log(air.R < vac.R ? 'OK   ауада R < вакуумдағы R' : 'FAIL ауада R≥'); air.R < vac.R ? ok++ : fail++;
  let best = 0, bestA = 0; for (let a = 20; a <= 60; a += 1) { const r = P.projSimulate(30, a, 0, { g, k }).R; if (r > best) { best = r; bestA = a; } }
  console.log(bestA < 45 ? `OK   ауадағы оңтайлы бұрыш ${bestA}° < 45°` : `FAIL ${bestA}`); bestA < 45 ? ok++ : fail++;
}
/* 5. Көлбеу жазықтық: үдеу a=g(sinθ−μcosθ); түсу уақыты t=√(2L/a); түбіндегі v=√(2aL) */
for (const [deg, mu, L] of [[30, 0.2, 4], [45, 0.5, 3], [20, 0.1, 5], [60, 0, 4]]) {
  const th = deg * P.D2R, g = 9.81, a = g * (Math.sin(th) - mu * Math.cos(th));
  const st = P.inclineInit(); const Pm = { theta: th, mu, g, L };
  for (let i = 0; i < 20000 && st.tBottom === null; i++) P.inclineStep(st, Pm, 1 / 240);
  near(`t_түсу θ=${deg} μ=${mu}`, st.tBottom, Math.sqrt((2 * L) / a), 1e-9);
  near(`v_түбі θ=${deg} μ=${mu}`, st.vBottom, Math.sqrt(2 * a * L), 1e-9);
  /* еденде: v_f=v cosθ, тоқтау жолы v_f²/(2μg) */
  if (mu > 0) {
    for (let i = 0; i < 200000 && st.phase !== 'rest'; i++) P.inclineStep(st, Pm, 1 / 240);
    near(`еден жолы θ=${deg} μ=${mu}`, st.x, (st.vBottom * Math.cos(th)) ** 2 / (2 * mu * g), 1e-9);
  }
}
/* 6. Статикалық жағдай: tanθ ≤ μ — тұр; Fтр = mg sinθ */
{
  const f = P.inclineForces(2, 20 * P.D2R, 0.5, 9.81, false);
  console.log(f.static && Math.abs(f.Fr - 2 * 9.81 * Math.sin(20 * P.D2R)) < 1e-9 ? 'OK   статикалық үйкеліс = mg·sinθ' : 'FAIL статика'); f.static ? ok++ : fail++;
  const st = P.inclineInit(); for (let i = 0; i < 1000; i++) P.inclineStep(st, { theta: 20 * P.D2R, mu: 0.5, g: 9.81, L: 4 }, 1 / 240);
  console.log(st.s === 0 && st.phase === 'rest' ? 'OK   дене қозғалмайды' : 'FAIL қозғалды'); st.s === 0 ? ok++ : fail++;
}
/* 7. Бастапқы жылдамдықпен ақтарылу: тежелу кезінде тоқтайды, артқа кетпейді */
{
  const th = 15 * P.D2R, st = P.inclineInit(1.5), Pm = { theta: th, mu: 0.6, g: 9.81, L: 4 };
  for (let i = 0; i < 5000; i++) P.inclineStep(st, Pm, 1 / 240);
  const a = 9.81 * (Math.sin(th) - 0.6 * Math.cos(th));
  near('тоқтау жолы', st.s, (1.5 * 1.5) / (2 * -a), 1e-9);
}
/* 7b. Еңіс аналитикасы ↔ қадамдық симуляция; μ=0 болса энергия сақталады: v² = v0² + 2gL·sinθ */
for (const [deg, mu, v0, g] of [[30, 0.2, 0, 9.81], [45, 0.5, 1, 9.81], [20, 0.1, 2, 1.62], [60, 0, 0, 3.71], [25, 0.4, 3, 9.81], [10, 0.9, 2, 9.81]]) {
  const th = deg * P.D2R, Pm = { theta: th, mu, g, L: 5 }, A = P.inclineAnalytic(Pm, v0), st = P.inclineInit(v0);
  for (let i = 0; i < 200000 && st.phase !== 'rest'; i++) P.inclineStep(st, Pm, 1 / 500);
  if (A.reaches) {
    near(`t түбіне (θ=${deg}° μ=${mu} v0=${v0} g=${g})`, st.tBottom, A.tBottom, 1e-9);
    near(`v түбінде (θ=${deg}° μ=${mu})`, st.vBottom, A.vBottom, 1e-9);
    if (mu > 0) near(`еденде тоқтау жолы (θ=${deg}° μ=${mu})`, st.x, A.xStop, 1e-6);
  } else near(`жолда тоқтау s (θ=${deg}° μ=${mu})`, st.s, A.sStop, 1e-9);
}
{
  const th = 37 * P.D2R, A = P.inclineAnalytic({ theta: th, mu: 0, g: 9.81, L: 7 }, 1.2);
  near('μ=0: энергия сақталуы v²=v0²+2gLsinθ', A.vBottom ** 2, 1.2 ** 2 + 2 * 9.81 * 7 * Math.sin(th), 1e-12);
}
/* 8. Серіппе: T=2π√(m/k), энергия сақталады, өшу аналитикамен сәйкес */
for (const [m, k] of [[0.5, 20], [2, 50], [0.1, 5]]) {
  const p = { m, k, c: 0 }, f = P.springDeriv(p), A = 0.2, dt = 1 / 2000, mt = P.periodMeter();
  let s = [-A, 0], t = 0; const E0 = 0.5 * k * A * A; let Emax = 0;
  for (let i = 0; i < 20 / dt; i++) { s = P.rk4(s, dt, f); t += dt; mt.feed(t, s[0]); Emax = Math.max(Emax, Math.abs(0.5 * m * s[1] ** 2 + 0.5 * k * s[0] ** 2 - E0) / E0); }
  near(`T серіппе m=${m} k=${k}`, mt.T, P.springPeriod(m, k), 1e-5);
  console.log(`${Emax < 1e-8 ? 'OK  ' : 'FAIL'} энергия ауытқуы ${Emax.toExponential(2)}`); Emax < 1e-8 ? ok++ : fail++;
}
{
  const m = 0.5, k = 20, c = 0.6, p = { m, k, c }, f = P.springDeriv(p); let s = [0.2, 0], t = 0, worst = 0;
  for (let i = 0; i < 5000; i++) { s = P.rk4(s, 0.001, f); t += 0.001; worst = Math.max(worst, Math.abs(s[0] - P.springAnalytic(0.2, m, k, c, t))); }
  console.log(`${worst < 1e-9 ? 'OK  ' : 'FAIL'} өшетін тербеліс RK4 vs аналитика: макс айырма ${worst.toExponential(2)} м`); worst < 1e-9 ? ok++ : fail++;
}
/* 9. Математикалық маятник: үлкен амплитудада дәл кезең (AGM), кіші амплитудада 2π√(L/g) */
for (const deg of [5, 30, 60, 90, 120, 150]) {
  const L = 1.3, g = 9.81, th0 = deg * P.D2R, f = P.pendDeriv({ g, L, b: 0 }), mt = P.periodMeter(), dt = 1 / 4000;
  let s = [-th0, 0], t = 0; for (let i = 0; i < 40 / dt; i++) { s = P.rk4(s, dt, f); t += dt; mt.feed(t, s[0]); }
  near(`T маятник θ0=${deg}°`, mt.T, P.pendPeriodExact(L, g, th0), 1e-5);
}
near('T(θ0→0) = 2π√(L/g)', P.pendPeriodExact(1, 9.81, 1e-4), P.pendPeriodSmall(1, 9.81), 1e-8);
console.log(`\nНәтиже: ${ok} өтті, ${fail} сәтсіз`);
process.exit(fail ? 1 : 0);
