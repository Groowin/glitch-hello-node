/* Шеңбер бойымен қозғалыс: аналитикаға салыстыру. node tests/circular.test.js */
const C = require('../js/physics/circular.js');
let ok = 0, fail = 0;
function near(name, got, want, tol, abs) {
  const err = abs ? Math.abs(got - want) : Math.abs(got - want) / (Math.abs(want) || 1);
  const pass = err <= tol; pass ? ok++ : fail++;
  console.log(`${pass ? 'OK  ' : 'FAIL'} ${name}: алынған=${got.toPrecision(8)} күтілген=${want.toPrecision(8)} қате=${err.toExponential(2)}`);
}
function check(name, cond) { cond ? ok++ : fail++; console.log(`${cond ? 'OK  ' : 'FAIL'} ${name}`); }

/* 1. Кинематика: v=2πR/T, a=4π²R/T² (T арқылы тәуелсіз формула), ν=1/T */
{
  const R = 2.5, T = 1.7, k = C.fromTR(T, R);
  near('v = 2πR/T', k.v, 2 * Math.PI * R / T, 1e-12);
  near('a = 4π²R/T²', k.a, 4 * Math.PI * Math.PI * R / (T * T), 1e-12);
  near('ν = 1/T', k.nu, 1 / T, 1e-12);
  const k2 = C.fromVR(k.v, R); near('v,R → T', k2.T, T, 1e-12); near('ω = v/R', k2.omega, 2 * Math.PI / T, 1e-12);
  /* Жылдамдықтар қатынасы: R екі есе → v екі есе (ω бірдей), a екі есе */
  const a = C.fromOmegaR(3, 1), b = C.fromOmegaR(3, 2); near('v ~ R', b.v / a.v, 2, 1e-12); near('a ~ R', b.a / a.a, 2, 1e-12);
}
/* 2. Сандық қозғалыс (жіп, RK4) ↔ аналитика, шеңберден ауытқымау */
for (const dt of [1 / 60, 1 / 240, 1 / 960]) {
  const R = 1.2, v0 = 4.0, k = C.fromVR(v0, R), p = { cx: 0, cy: 0, R, v0, m: 0.3, omega: k.omega, phi0: 0.4 };
  const s = { x: R * Math.cos(0.4), y: R * Math.sin(0.4), vx: -v0 * Math.sin(0.4), vy: v0 * Math.cos(0.4) };
  let t = 0, maxDr = 0, maxDv = 0; const n = Math.round(5 * k.T / dt);
  for (let i = 0; i < n; i++) { C.stepRK4(s, p, dt, false); t += dt; maxDr = Math.max(maxDr, Math.abs(Math.hypot(s.x, s.y) - R)); maxDv = Math.max(maxDv, Math.abs(Math.hypot(s.vx, s.vy) - v0)); }
  const A = C.exact(p, t);
  console.log(`   dt=${dt.toFixed(4)} max|r−R|=${maxDr.toExponential(2)} max||v|−v0|=${maxDv.toExponential(2)}`);
  check(`радиус сақталады dt=${dt.toFixed(4)}`, maxDr < (dt > 0.01 ? 2e-3 : 1e-4));
  check(`жылдамдық модулі сақталады dt=${dt.toFixed(4)}`, maxDv < (dt > 0.01 ? 2e-3 : 1e-4));
  if (dt < 0.002) { near('x(5T) ↔ аналитика', s.x, A.x, 2e-4, true); near('y(5T) ↔ аналитика', s.y, A.y, 2e-4, true); }
}
/* 3. Центрге тартқыш үдеу векторы: a = −ω² r (аналитика) және a ⟂ v, a·r̂ < 0 */
{
  const R = 0.8, om = 5, p = { cx: 1, cy: -2, R, omega: om, phi0: 1.1 };
  for (const t of [0, 0.37, 1.9]) {
    const e = C.exact(p, t); near('a = −ω²(r−c) x', e.ax, -om * om * (e.x - 1), 1e-12, true); near('a = −ω²(r−c) y', e.ay, -om * om * (e.y + 2), 1e-12, true);
    near('a ⟂ v', e.ax * e.vx + e.ay * e.vy, 0, 1e-9, true);
  }
}
/* 4. Жіп үзілді: дене жанама бойымен бірқалыпты ұшады, v өзгермейді */
{
  const R = 1.5, v0 = 3, k = C.fromVR(v0, R), p = { cx: 0, cy: 0, R, v0, m: 1 }, s = { x: R, y: 0, vx: 0, vy: v0 };
  for (let i = 0; i < 1000; i++) C.stepRK4(s, p, k.T / 1000, false); // тура 1 период, бастапқы нүктеге қайтты
  near('1 период кейін x', s.x, R, 1e-6, true); near('1 период кейін y', s.y, 0, 1e-6, true);
  const x0 = s.x, y0 = s.y, vx0 = s.vx, vy0 = s.vy, T2 = 0.8;
  for (let i = 0; i < 800; i++) C.stepRK4(s, p, T2 / 800, true);
  near('үзілгеннен кейін x = x0+vx·t', s.x, x0 + vx0 * T2, 1e-12, true); near('y = y0+vy·t', s.y, y0 + vy0 * T2, 1e-12, true);
  near('v модулі өзгермейді', Math.hypot(s.vx, s.vy), v0, 1e-5);
  /* жанама бағыты: r·v ≈ 0 алғашқы сәтте (A нүктесінде v ⟂ r) */
  near('үзілу сәтінде v ⟂ r', x0 * vx0 + y0 * vy0, 0, 1e-5, true);
}
/* 5. Көпір: N(θ) формуласы, жоғарғы нүктеде N=0 болғанда v=√(gR) */
{
  const m = 1200, R = 40, g = 9.81, vc = C.weightlessV(R, g);
  near('v_кр = √(gR)', vc, Math.sqrt(g * R), 1e-12);
  near('N(жоғары, v=v_кр) = 0', C.bridgeConvexN(m, vc, R, 0, g), 0, 1e-9, true);
  near('N(жоғары, v=0) = mg', C.bridgeConvexN(m, 0, R, 0, g), m * g, 1e-12);
  const v = 10; near('дөңес жоғарғы N = m(g − v²/R)', C.bridgeConvexN(m, v, R, 0, g), m * (g - v * v / R), 1e-12);
  near('ойыс төменгі N = m(g + v²/R)', C.bridgeConcaveN(m, v, R, 0, g), m * (g + v * v / R), 1e-12);
  check('дөңесте N < mg, ойыста N > mg', C.bridgeConvexN(m, v, R, 0, g) < m * g && C.bridgeConcaveN(m, v, R, 0, g) > m * g);
  /* тәуелсіз тексеру: радиалды теңдеу Σ F_радиал = m v²/R, күштерді векторлармен қосып */
  const th = 0.3, N = C.bridgeConvexN(m, v, R, th, g), rad = [Math.sin(th), Math.cos(th)]; // центрден сыртқа бағыт (төменде центр)
  const Fn = [N * rad[0], N * rad[1]], W = [0, -m * g], tot = [Fn[0] + W[0], Fn[1] + W[1]], toCenter = [-rad[0], -rad[1]];
  near('Σ F центрге: m v²/R', tot[0] * toCenter[0] + tot[1] * toCenter[1], m * v * v / R, 1e-9);
  near('Σ F жанама: m g sinθ', Math.abs(tot[0] * rad[1] - tot[1] * rad[0]), m * g * Math.sin(th), 1e-9);
  near('ажырау: cosθ = v²/(gR)', Math.cos(C.leaveAngle(7, R, g)), 49 / (g * R), 1e-12);
  near('v ≥ v_кр: ажырау 0', C.leaveAngle(vc * 1.1, R, g), 0, 1e-12, true);
}
/* 6. Вираж: күштердің векторлық теңдеулері, идеал бұрышта f=0 */
{
  const m = 900, v = 20, R = 80, g = 9.81, al = 0.35, b = C.bank(m, v, R, al, g);
  /* центр сол жақта (−x). Жол сыртқа (+x) көтеріледі: бойымен жоғары бағыт (cosα, sinα), нормаль (−sinα, cosα) */
  const Nv = [-b.N * Math.sin(al), b.N * Math.cos(al)], fv = [b.f * Math.cos(al), b.f * Math.sin(al)], W = [0, -m * g];
  near('Σ F_x = −m v²/R', Nv[0] + fv[0] + W[0], -m * v * v / R, 1e-9);
  near('Σ F_y = 0', Nv[1] + fv[1] + W[1], 0, 1e-9, true);
  const al0 = Math.atan(v * v / (g * R)), b0 = C.bank(m, v, R, al0, g);
  near('идеал бұрыш α=atan(v²/gR)', b.alphaIdeal, al0, 1e-12); near('идеал: f=0', b0.f, 0, 1e-9, true); near('идеал: N = mg/cosα', b0.N, m * g / Math.cos(al0), 1e-12);
  near('v_идеал(α0) = v', C.bank(m, v, R, al0, g).vIdeal, v, 1e-12);
  check('v>v_идеал: f<0 (үйкеліс ішке-төмен)', C.bank(m, 25, R, al0, g).f < 0); check('v<v_идеал: f>0 (жоғары)', C.bank(m, 15, R, al0, g).f > 0);
  near('α=0: N=mg, f=−m v²/R (ішке)', C.bank(m, v, R, 0, g).f, -m * v * v / R, 1e-12);
}
console.log(`\nНәтиже: ${ok} өтті, ${fail} сәтсіз`);
process.exit(fail ? 1 : 0);
