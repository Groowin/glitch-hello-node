/* Гидродинамика: үздіксіздік, Бернулли (Эйлер теңдеуімен тәуелсіз), Торричелли, Стокс: node tests/hydrodynamics.test.js */
const H = require('../js/physics/hydrodynamics.js');
let fail = 0, ok = 0;
function near(name, got, want, relTol) {
  const err = Math.abs(got - want) / (Math.abs(want) || 1), pass = err <= relTol; pass ? ok++ : fail++;
  console.log(`${pass ? 'OK  ' : 'FAIL'} ${name}: алынған=${got.toPrecision(8)} күтілген=${want.toPrecision(8)} қате=${(err * 100).toExponential(2)}%`);
}
function check(name, cond, info = '') { cond ? ok++ : fail++; console.log(`${cond ? 'OK  ' : 'FAIL'} ${name} ${info}`); }
const G = 9.81;

/* 1. Венту­ри: қолмен есептелетін сандар. S1=10 см², S2=5 см², Q=1 л/с, су */
{
  const S1 = 10e-4, S2 = 5e-4, Q = 1e-3;
  near('v₁ = Q/S₁ = 1 м/с', Q / S1, 1, 1e-14); near('v₂ = Q/S₂ = 2 м/с', Q / S2, 2, 1e-14);
  near('Δp = ½ρ(v₂² − v₁²) = 1500 Па', H.dpVenturi(S1, S2, Q, 1000), 1500, 1e-14);
  near('Венту­ри өлшегіші: Q = S₁√(2Δp/(ρ((S₁/S₂)²−1)))', H.flowFromDp(S1, S2, 1500, 1000), Q, 1e-12);
}

/* 2. Профильді құбыр: үздіксіздік S·v = Q барлық жерде; Бернулли ↔ Эйлер теңдеуінің тәуелсіз сандық интегралы */
{
  const p = { r1: 0.04, r2: 0.02, xa: 0.4, xb: 0.8, xc: 1.4, xd: 1.8, Q: 0.0016, rho: 1000, p1: 5000 };
  near('S(0)·v(0) = Q', H.area(0, p) * H.speed(0, p), p.Q, 1e-14); near('S(1.1)·v(1.1) = Q (тар қима)', H.area(1.1, p) * H.speed(1.1, p), p.Q, 1e-14);
  near('v тар қимада: v₂ = v₁·(r₁/r₂)²', H.speed(1.1, p), H.speed(0, p) * (p.r1 / p.r2) ** 2, 1e-12);
  /* Эйлер: ρ v dv/dx = −dp/dx. p(x)-ті осыдан Рунге–Кутта/трапециямен интегралдаймыз (v — үздіксіздіктен), Бернулли формуласымен салыстырамыз */
  const N = 200000, L = 2.2, dx = L / N; let pE = p.p1;
  for (let i = 0; i < N; i++) { const x0 = i * dx, x1 = x0 + dx, dv = (xx) => (H.speed(xx + 1e-7, p) - H.speed(xx - 1e-7, p)) / 2e-7; const f0 = -p.rho * H.speed(x0, p) * dv(x0), f1 = -p.rho * H.speed(x1, p) * dv(x1); pE += 0.5 * (f0 + f1) * dx; }
  near('p(x=2.2) Эйлер интегралынан ↔ Бернулли', pE, H.pressure(2.2, p), 1e-6);
  let pMin = 1e18; for (let x = 0; x <= 2.2; x += 0.01) pMin = Math.min(pMin, H.pressure(x, p));
  near('ең төмен қысым тар жерде: p_min = p₁ − ½ρ(v₂² − v₁²)', pMin, H.pressure(1.1, p), 1e-12);
  /* бөлшектің ағыс уақыты = көлем/Q (Симпсон бойынша S(x) интегралы тәуелсіз) */
  let Vtot = 0, n = 20000, h = 2.2 / n; for (let i = 0; i <= n; i++) { const w = (i === 0 || i === n) ? 1 : (i % 2 ? 4 : 2); Vtot += w * H.area(i * h, p); } Vtot *= h / 3;
  let x = 0, t = 0; const dt = 2e-4; while (x < 2.2) { const xn = H.tracerStep(x, p, dt); if (xn >= 2.2) { t += dt * (2.2 - x) / (xn - x); break; } x = xn; t += dt; }
  near('бөлшектің өту уақыты = V/Q', t, Vtot / p.Q, 2e-5);
}

/* 3. Торричелли: деңгей аналитикалық, ағу уақыты, шаптыққа қашықтық */
{
  const h0 = 1.0, ratio = 0.03; let h = h0, t = 0; const dt = 0.01; let worst = 0;
  while (t < 12) { h = H.levelStep(h, ratio, dt); t += dt; worst = Math.max(worst, Math.abs(h - H.levelAnalytic(h0, ratio, t))); }
  check('деңгей h(t): RK4 ↔ (√h₀ − (S₂/S₁)√(g/2)·t)²', worst < 1e-7, `max=${worst.toExponential(2)}`);
  const Td = H.drainTime(h0, ratio); h = h0; t = 0; while (h > 1e-9 && t < 100) { h = H.levelStep(h, ratio, 0.001); t += 0.001; }
  near('толық босау уақыты T = (S₁/S₂)√(2h₀/g)', t, Td, 6e-3);   // h→0 сингулярлы: √h түйіні
  near('v = √(2gh)', H.efflux(0.8), Math.sqrt(2 * G * 0.8), 1e-14);
  for (const [y, Hh] of [[0.3, 1], [0.5, 1], [0.7, 1], [0.1, 1.4]]) {
    const v = H.efflux(Hh - y);
    near(`ағыс қашықтығы x=2√(y(H−y)), y=${y}, H=${Hh}`, H.jetLanding(v, y), H.jetRange(y, Hh), 2e-5);
  }
  near('x(y) = x(H−y) (кері симметрия)', H.jetRange(0.3, 1), H.jetRange(0.7, 1), 1e-14);
  let best = 0, ybest = 0; for (let y = 0.001; y < 1; y += 0.001) { const r = H.jetRange(y, 1); if (r > best) { best = r; ybest = y; } }
  near('максимум: y = H/2', ybest, 0.5, 2e-3); near('максимум қашықтық = H', best, 1, 1e-6);
}

/* 4. Стокс: шекті жылдамдық, τ, x(t) (таза Стокс режимі), Re түзетуі */
{
  const g = G, base = { r: 0.003, rhoB: 7800, rhoF: 1260, eta: 1.4, g, mode: 'stokes', h: 1e-5 };
  const vt = H.stokesTerminal(base.r, base.rhoB, base.rhoF, base.eta), tau = H.stokesTau(base.r, base.rhoB, base.eta);
  near('v_шекті = 2r²(ρ_ш−ρ_с)g/(9η) (қолмен: 2·9e-6·6540·9.81/12.6)', vt, 2 * 9e-6 * 6540 * 9.81 / 12.6, 1e-12);
  const sTau = H.ballInit(); H.ballStep(sTau, base, tau); const v1 = sTau.v;                     // дәл t = τ мезетіне дейін
  const s = H.ballInit(); let t = 0; const dt = 5e-4;
  for (let i = 0; i < 40000; i++) {
    H.ballStep(s, base, dt); t += dt;
    if (i === 19999) { near('x(t) = v_ш(t − τ(1−e^{−t/τ})) (t=10 с)', s.x, H.stokesX(s.t, vt, tau), 1e-7); near('v(t) = v_ш(1 − e^{−t/τ})', s.v, H.stokesV(s.t, vt, tau), 1e-7); }
  }
  near('t=τ кезінде v = 0.632 v_шекті', v1 / vt, 1 - Math.exp(-1), 2e-3);
  near('t→∞: v → v_шекті', s.v, vt, 1e-9);
  check('Re ≪ 1 (Стокс заңы орынды)', H.reynolds(base.rhoF, vt, base.r, base.eta) < 1, `Re=${H.reynolds(base.rhoF, vt, base.r, base.eta).toFixed(4)}`);
  /* Re түзетуімен: шекті жылдамдықта күштер тең (бисекциядан тәуелсіз тексеру), Re→0 кезде Стоксқа */
  const pc = { ...base, mode: 'sn', r: 0.0025, rhoF: 1000, eta: 0.05, rhoB: 7800 };
  const vN = H.terminalNumeric(pc), V = H.vol(pc.r), net = (pc.rhoB - pc.rhoF) * V * g - H.dragForce(vN, pc.r, pc.rhoF, pc.eta, 'sn');
  check('Re түзетуі: шекті жылдамдықта F_ауыр − F_кедергі = 0', Math.abs(net) / ((pc.rhoB - pc.rhoF) * V * g) < 1e-12, `net/F=${(net / ((pc.rhoB - pc.rhoF) * V * g)).toExponential(2)}`);
  check('Re түзетуі кедергіні арттырады → v_шекті < Стокс', vN < H.stokesTerminal(pc.r, pc.rhoB, pc.rhoF, pc.eta), `${vN.toFixed(4)} < ${H.stokesTerminal(pc.r, pc.rhoB, pc.rhoF, pc.eta).toFixed(4)}`);
  const tiny = { ...base, mode: 'sn', r: 2e-4, rhoB: 2500, rhoF: 1260, eta: 1.4 }, vs = H.stokesTerminal(tiny.r, tiny.rhoB, tiny.rhoF, tiny.eta);
  near('Re→0 кезінде түзету → Стокс (айырма ~0.15·Re^0.687)', H.terminalNumeric(tiny), vs, 3e-4);
  const sim = H.ballInit(); for (let i = 0; i < 400000; i++) H.ballStep(sim, pc, 5e-4);
  near('сандық интегралдау шекті жылдамдыққа жинақталады', sim.v, vN, 1e-6);
  check('су: Re үлкен → Стокс жарамсыз', H.reynolds(1000, H.terminalNumeric({ ...base, mode: 'sn', rhoF: 1000, eta: 0.001, r: 0.003 }), 0.003, 0.001) > 100);
}
{ /* кіріс қысымы p₁ — кең бөліктегі қысым (мойын x=0 нүктесінде болса да): p(x) кіріс ішінде p₁-ге тең, мойында Бернулли бойынша кемиді */
  const p = { r1: 0.05, r2: 0.025, xa: -0.45, xb: -0.15, xc: 0.15, xd: 0.45, Q: 0.005, rho: 1000, p1: 6000 };
  near('кіріс бөлігінде p = p₁', H.pressure(-0.7, p), 6000, 1e-12);
  const v1 = 0.005 / (Math.PI * 0.05 ** 2), v2 = 0.005 / (Math.PI * 0.025 ** 2);
  near('мойында p = p₁ − ρ(v₂²−v₁²)/2 (қолмен)', H.pressure(0, p), 6000 - 500 * (v2 * v2 - v1 * v1), 1e-12);
  near('шығыста қысым қалпына келеді (идеал)', H.pressure(0.8, p), 6000, 1e-12);
}
{ /* қалқыған шарик (ρ_ш < ρ_с): шекті жылдамдық жоғары қарай (теріс), күштер тең, Стокс шегінде формулаға сәйкес */
  const base = { r: 0.002, rhoB: 700, rhoF: 1260, eta: 1.4, mode: 'sn', g: 9.81, h: 1e-4 };
  const vt = H.terminalNumeric(base);
  check('қалқыған шарик: v_ш < 0 (жоғары)', vt < 0);
  near('күштер теңдігі: ballAccel(v_ш) = 0', H.ballAccel(vt, base) + 1, 1, 1e-9);
  const st = { ...base, mode: 'stokes' };
  near('таза Стокс: v_ш = 2r²(ρ_ш−ρ_с)g/(9η) (теріс)', H.terminalNumeric(st), 2 * 4e-6 * (700 - 1260) * 9.81 / (9 * 1.4), 1e-9);
  const sim = H.ballInit(); for (let i = 0; i < 4000; i++) H.ballStep(sim, base, 0.005);
  near('RK4 қалқу жылдамдығы v_ш-ге жинақталады', sim.v, vt, 1e-6);
}
console.log(`\nНәтиже: ${ok} өтті, ${fail} сәтсіз`);
process.exit(fail ? 1 : 0);
