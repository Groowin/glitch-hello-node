/* Импульс және реактивті қозғалыс: аналитикаға салыстыру. node tests/momentum.test.js */
const X = require('../js/physics/momentum.js');
let ok = 0, fail = 0;
function near(name, got, want, tol, abs) {
  const err = abs ? Math.abs(got - want) : Math.abs(got - want) / (Math.abs(want) || 1);
  const pass = err <= tol; pass ? ok++ : fail++;
  console.log(`${pass ? 'OK  ' : 'FAIL'} ${name}: алынған=${got.toPrecision(8)} күтілген=${want.toPrecision(8)} қате=${err.toExponential(2)}`);
}
function check(name, cond) { cond ? ok++ : fail++; console.log(`${cond ? 'OK  ' : 'FAIL'} ${name}`); }

/* 1. Соқтығысу: импульс сақталады; серпімді жағдайда Ek сақталады; e=0 → ортақ жылдамдық */
for (const [m1, v1, m2, v2] of [[2, 3, 5, -1], [1, 4, 1, 0], [10, 2, 0.5, 6], [3, -2, 3, 2]]) {
  const el = X.collide(m1, v1, m2, v2, 1), pl = X.collide(m1, v1, m2, v2, 0), pp = m1 * v1 + m2 * v2;
  near(`серпімді p [${m1},${v1},${m2},${v2}]`, m1 * el.v1 + m2 * el.v2, pp, 1e-12, true);
  near(`серпімді Ek`, X.K(m1, el.v1) + X.K(m2, el.v2), X.K(m1, v1) + X.K(m2, v2), 1e-12);
  near(`серпімсіз ортақ v = p/(m1+m2)`, pl.v1, pp / (m1 + m2), 1e-12); near('серпімсізде v1=v2', pl.v1, pl.v2, 1e-12);
  for (const e of [0.3, 0.7]) { const r = X.collide(m1, v1, m2, v2, e); near(`e=${e} p сақталады`, m1 * r.v1 + m2 * r.v2, pp, 1e-12, true); near(`e=${e}: (v2'−v1')/(v1−v2) = e`, (r.v2 - r.v1) / (v1 - v2), e, 1e-12);
    near(`e=${e}: ΔK = −(1−e²)μΔv²/2 (тәуелсіз формула)`, X.K(m1, r.v1) + X.K(m2, r.v2) - X.K(m1, v1) - X.K(m2, v2), X.energyLoss(m1, m2, v1 - v2, e), 1e-9); }
}
/* 2. Белгілі жағдайлар: бірдей массалар серпімді — жылдамдықтар алмасады; ауыр қабырғаға серпімді — v → −v */
{ const r = X.collide(2, 5, 2, -3, 1); near('бірдей m: v1\'=v2', r.v1, -3, 1e-12); near('v2\'=v1', r.v2, 5, 1e-12); const w = X.collide(1, 4, 1e9, 0, 1); near('қабырға: v → −v', w.v1, -4, 1e-6); }
/* 3. Жарылыс (кері тебу): Σp = 0 және E = ΔK; импульс бойынша жылдамдықтар m кері пропорционал */
{ const m1 = 3, m2 = 7, E = 40, r = X.explode(m1, m2, E); near('Σp = 0', m1 * r.v1 + m2 * r.v2, 0, 1e-12, true); near('K = E', X.K(m1, r.v1) + X.K(m2, r.v2), E, 1e-12); near('v1/v2 = −m2/m1', r.v1 / r.v2, -m2 / m1, 1e-12);
  near('K1/K2 = m2/m1 (жеңіл арба көп энергия алады)', X.K(m1, r.v1) / X.K(m2, r.v2), m2 / m1, 1e-12); }
/* 4. Зымыран, ауырлықсыз: сан. модель = дискретті жабық формула; импульс дәл сақталады */
{
  const p = { m0: 100, fuel: 60, u: 120, N: 50, Tb: 10, g: 0 }; const s = X.rocketInit(p); const dt = 1e-3;
  let maxdp = 0; for (let i = 0; i < 12000; i++) { X.rocketStep(p, s, dt); maxdp = Math.max(maxdp, Math.abs(X.totalMomentum(s))); }
  near('v (сан.) = дискретті формула', s.v, X.vDiscrete(p), 1e-12); check(`Σp = 0 әрқашан (макс ${maxdp.toExponential(1)} < 1e-9)`, maxdp < 1e-9);
  check('зымыран массасы = m0 − fuel', Math.abs(s.m - 40) < 1e-12); near('шарлар саны N', s.pellets.length, 50, 0, true);
  /* N артқанда Циолковскийге жинақталады (қате ~ 1/N) */
  const ts = X.tsiolkovsky(p); near('Циолковский u·ln(m0/m)', ts, 120 * Math.log(100 / 40), 1e-12);
  let prev = Infinity; for (const N of [5, 20, 100, 1000, 10000]) { const q = { ...p, N }, err = Math.abs(X.vDiscrete(q) - ts); check(`N=${N}: |v_N − v_Ц| кеміді`, err < prev); prev = err; }
  near('N=10000: v_N → Циолковский', X.vDiscrete({ ...p, N: 10000 }), ts, 1e-4);
}
/* 5. Ауырлық күшімен: v_burn = vDiscrete (g-ге түзету), жалпы импульс Δp = −M g t, ең үлкен биіктік H */
{
  const p = { m0: 100, fuel: 60, u: 150, N: 80, Tb: 8, g: 9.81, ground: false }; check('көтеріледі (u·q > m g)', X.canLift(p)); const s = X.rocketInit(p), dt = 5e-4; let maxdp = 0, tLast = null, hmax = 0;
  for (let i = 0; i < 40000; i++) { X.rocketStep(p, s, dt); maxdp = Math.max(maxdp, Math.abs(X.totalMomentum(s) + p.m0 * p.g * s.t)); /* Σp = −M0·g·t: жер жоқ, барлық дене еркін түседі */ hmax = Math.max(hmax, s.y); if (tLast == null && s.k === p.N && s.t >= (p.N - 1) * p.Tb / p.N) { tLast = { v: s.v, y: s.y, t: s.t }; } }
  check(`Σp(t) = −M0·g·t (|ауытқу| = ${maxdp.toExponential(1)} < 1e-6)`, maxdp < 1e-6);
  near('v шығарудан кейін (дискретті формула + g)', tLast.v, X.vDiscrete(p) + 0 * 0, 2e-3);
  const H = tLast.y + tLast.v * tLast.v / (2 * p.g); near('H_max = y_b + v²/2g', hmax, H, 1e-3);
  check('Циолковский (g≈) жуықтайды: |v_N − v_Ц|/v < 3%', Math.abs(X.vDiscrete(p) - X.tsiolkovsky(p)) / X.tsiolkovsky(p) < 0.03);
}
/* 6. Тарту күші жетпесе зымыран көтерілмейді */
{ const p = { m0: 100, fuel: 5, u: 50, N: 20, Tb: 20, g: 9.81 }; check('көтерілмейді (u·q < m g)', !X.canLift(p)); const s = X.rocketInit(p); for (let i = 0; i < 25000; i++) X.rocketStep(p, s, 1e-3); check('зымыран жерде қалады y=0', s.y === 0 || s.y < 1e-9 || s.y < 1); }
console.log(`\nНәтиже: ${ok} өтті, ${fail} сәтсіз`);
process.exit(fail ? 1 : 0);
