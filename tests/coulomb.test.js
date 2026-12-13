/* Электр заряды және Кулон заңы: Кулон заңы, суперпозиция, тепе-теңдік, электрлену, электроскоп, Кулон таразысы, атом: node tests/coulomb.test.js */
const X = require('../js/physics/coulomb.js');
let fail = 0, ok = 0;
function near(name, got, want, tol, abs = false) { const err = abs ? Math.abs(got - want) : Math.abs(got - want) / (Math.abs(want) || 1), pass = err <= tol; pass ? ok++ : fail++; console.log(`${pass ? 'OK  ' : 'FAIL'} ${name}: ${got} ${pass ? '≈' : '≠'} ${want} (қате ${err.toExponential(2)} ≤ ${tol})`); }
function check(name, cond, info = '') { cond ? ok++ : fail++; console.log(`${cond ? 'OK  ' : 'FAIL'} ${name} ${info}`); }
const { K, E_CH, EPS0, g } = X, D2R = Math.PI / 180, norm = (v) => Math.hypot(v[0], v[1], v[2]);
const ch = (q, x, y = 0, z = 0) => ({ q, x, y, z });

/* ===== 1. НEГІЗГІ ТҰРАҚТЫЛАР ===== */
near('k = 1/(4πε0) = 8.988·10⁹ Н·м²/Кл²', K, 8.9875517923e9, 1e-9);
near('  кітаптегі k = 9·10⁹ (0.15 % аралығында)', K, 9e9, 2e-3);
near('ε0 = 8.85·10⁻¹² (кітап) → 1/(4π ε0)', 1 / (4 * Math.PI * 8.85e-12), 9e9, 1e-2);
near('e = 1.602·10⁻¹⁹ Кл (кітапта 1.6·10⁻¹⁹)', E_CH, 1.6e-19, 2e-3);

/* ===== 2. КІТАП ЕСЕПТЕРІ (8-сынып, жаттығу 4.1; 10-сынып, жаттығу 28) ===== */
near('8/1: 1 Кл және 1 Кл, 1 км → F ≈ 9·10³ Н', X.force(1, 1, 1000), 9e3, 2e-3);
near('8/2: 10⁻⁴ Кл екеуі, 1 м → F ≈ 90 Н', X.force(1e-4, 1e-4, 1), 90, 2e-3);
near('8/3: 2.3·10⁻⁶ және 3.5·10⁻⁵ Кл, 1.7 см → 2507 Н (k = 9·10⁹)', X.force(2.3e-6, 3.5e-5, 0.017), 9e9 * 2.3e-6 * 3.5e-5 / 0.017 ** 2, 2e-3);
{ const L = 0.5 * Math.SQRT2 / (Math.SQRT2 - 1); check(`8/4: L = ${L.toFixed(4)} м (арақашықтық 0.5 м қысқарса F екі есе өседі)`, Math.abs(X.force(1e-6, 1e-6, L - 0.5) / X.force(1e-6, 1e-6, L) - 2) < 1e-12); near('  L = 1.707 м', L, 1.7071, 1e-4); }
{ const q1 = 1.6e-9, q2 = 0.4e-9, q3 = -0.5e-9, d = 0.2, t = X.thirdEq(q1, q2, d), xs = [ch(q1, 0), ch(q2, d), ch(q3, t.x)]; near('8/5: үшінші заряд q2-ден 6.67 см-де (аралықта)', d - t.x, 0.2 / 3, 1e-12); check('  орын q1 мен q2 арасында', t.where === 'between');
  check('  үшінші зарядқа әсер ететін күш = 0 (сандық)', norm(X.netForce(xs, 2)) < 1e-12 * Math.abs(X.force(q1, q3, d)), `F = ${norm(X.netForce(xs, 2)).toExponential(2)}`);
  near('  q1 және q2 бұл зарядтың шамасына тәуелсіз: q3 = +7 нКл үшін де сол орын', norm(X.netForce([ch(q1, 0), ch(q2, d), ch(7e-9, t.x)], 2)) / X.force(q1, 7e-9, t.x), 0, 1e-9, true); }
near('10/1: 10 нКл және 15 нКл, 5 см → 0.54 мН', X.force(10e-9, 15e-9, 0.05), 5.4e-4, 2e-3);

/* ===== 3. КУЛОН ЗАҢЫНЫҢ ҚАСИЕТТЕРІ ===== */
near('F ∝ 1/r²: F(2r) = F/4', X.force(3e-9, 5e-9, 0.2), 4 * X.force(3e-9, 5e-9, 0.4), 1e-12);
near('F ∝ q1q2: q1 екі есе → F екі есе', X.force(6e-9, 5e-9, 0.2), 2 * X.force(3e-9, 5e-9, 0.2), 1e-12);
near('q1 және q2 екеуі 2 есе кемісе F төрт есе кемиді (Кулон әдісі)', X.force(1.5e-9, 2.5e-9, 0.2), X.force(3e-9, 5e-9, 0.2) / 4, 1e-12);
check('аттас зарядтар тебіледі (F > 0), әраттас — тартылады (F < 0)', X.force(1e-9, 1e-9, 1) > 0 && X.force(1e-9, -1e-9, 1) < 0 && X.force(-1e-9, -1e-9, 1) > 0);
{ const a = { q: 3e-9, x: 0.1, y: 0.2, z: -0.05 }, b = { q: -7e-9, x: -0.15, y: 0.05, z: 0.1 }, f = X.forceVec(a, b), f2 = X.forceVec(b, a), r = [a.x - b.x, a.y - b.y, a.z - b.z], rr = Math.hypot(...r);
  near('Ньютонның 3-заңы: F_ab = −F_ba', norm([f[0] + f2[0], f[1] + f2[1], f[2] + f2[2]]), 0, 1e-12, true);
  near('күш зарядтарды қосатын түзу бойымен (F × r = 0)', norm([f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]]), 0, 1e-12, true);
  near('|F| = k|q1q2|/r²', norm(f), K * Math.abs(a.q * b.q) / (rr * rr), 1e-12); check('әраттас: күш b-ға қарай (r·F < 0)', f[0] * r[0] + f[1] * r[1] + f[2] * r[2] < 0); }
near('ε = F₀/F_орта; суда F 81 есе кем', X.force(1e-6, 1e-6, 0.1, 81), X.force(1e-6, 1e-6, 0.1) / 81, 1e-12);
check('ε: су 81, керосин 2.1, ауа ≈ 1', X.MEDIA.water.eps === 81 && X.MEDIA.kerosene.eps === 2.1 && Math.abs(X.MEDIA.air.eps - 1) < 1e-3);

/* ===== 4. СУПЕРПОЗИЦИЯ ===== */
{ const L = [ch(2e-9, 0, 0), ch(-3e-9, 0.2, 0.1, 0), ch(5e-9, -0.1, 0.3, 0.05), ch(1e-9, 0.15, -0.2, 0.1), ch(-4e-9, 0.02, 0.05, -0.12)];
  for (let i = 0; i < L.length; i++) { const f = X.netForce(L, i), h = 1e-6, num = ['x', 'y', 'z'].map((c) => { const o = L[i][c]; L[i][c] = o + h; const up = X.energy(L); L[i][c] = o - h; const dn = X.energy(L); L[i][c] = o; return -(up - dn) / (2 * h); });
    near(`F_${i} = −∇_i U (тәуелсіз: энергияның градиенті)`, norm([f[0] - num[0], f[1] - num[1], f[2] - num[2]]) / norm(f), 0, 1e-6, true); }
  const tot = X.netForces(L).reduce((s, f) => [s[0] + f[0], s[1] + f[1], s[2] + f[2]], [0, 0, 0]); near('ішкі күштердің қосындысы = 0 (жүйенің импульсі сақталады)', norm(tot), 0, 1e-9 * X.force(2e-9, 3e-9, 0.2), true);
  const base = X.netForce(L.slice(0, 4), 0), extra = X.forceVec(L[0], L[4]), all = X.netForce(L, 0); near('суперпозиция: F(5 заряд) = F(4 заряд) + F₀₄', norm([all[0] - base[0] - extra[0], all[1] - base[1] - extra[1], all[2] - base[2] - extra[2]]), 0, 1e-12 * norm(all), true); }
{ const a = 0.3, q = 2e-9, tri = [ch(q, 0, 0), ch(q, a, 0), ch(q, a / 2, a * Math.sqrt(3) / 2)]; const cen = ch(5e-9, a / 2, a * Math.sqrt(3) / 6); check('тең жақты үшбұрыштың центріндегі зарядқа күш = 0', norm(X.netForce([...tri, cen], 3)) < 1e-12);
  const f0 = X.netForce(tri, 0), fa = X.forceVec(tri[0], tri[1]), fb = X.forceVec(tri[0], tri[2]); near('екі заряд әсері: |F| = √3 · kq²/a² (60° үшбұрыш)', norm(f0), Math.sqrt(3) * K * q * q / (a * a), 1e-12); near('  және қосындысы F_a + F_b', norm([f0[0] - fa[0] - fb[0], f0[1] - fa[1] - fb[1], 0]), 0, 1e-12, true); }

/* ===== 5. ӨРІС ПЕН ПОТЕНЦИАЛ ===== */
{ const L = [ch(2e-9, 0, 0), ch(-3e-9, 0.2, 0.1, 0), ch(5e-9, -0.1, 0.3, 0.05)], p = [0.07, 0.04, 0.02], E = X.fieldAt(L, p), q0 = 1e-10, F = X.netForce([...L, { q: q0, x: p[0], y: p[1], z: p[2] }], 3);
  near('qE = F (сынақ заряд)', norm([q0 * E[0] - F[0], q0 * E[1] - F[1], q0 * E[2] - F[2]]) / norm(F), 0, 1e-12, true);
  const h = 1e-6, grad = [0, 1, 2].map((i) => { const a = p.slice(), b = p.slice(); a[i] += h; b[i] -= h; return -(X.potentialAt(L, a) - X.potentialAt(L, b)) / (2 * h); }); near('E = −∇φ (тәуелсіз)', norm([grad[0] - E[0], grad[1] - E[1], grad[2] - E[2]]) / norm(E), 0, 1e-6, true);
  const sph = X.potentialAt([ch(1e-9, 0, 0)], [0.3, 0, 0]); near('φ = kq/r: 1 нКл, 30 см → 30 В', sph, K * 1e-9 / 0.3, 1e-12); near('  k·1 нКл/0.3 м ≈ 30 В', sph, 30, 2e-3); }

/* ===== 6. ТЕПЕ-ТЕҢДІК ЖӘНЕ ОРНЫҚТЫЛЫҚ (Ирншоу) ===== */
for (const [q1, q2, d, where] of [[1.6e-9, 0.4e-9, 0.2, 'between'], [4e-9, 1e-9, 0.3, 'between'], [-2e-9, -2e-9, 0.1, 'between'], [1e-9, -4e-9, 0.2, 'beyond1'], [-5e-9, 2e-9, 0.15, 'beyond2']]) {
  const t = X.thirdEq(q1, q2, d), E = X.fieldAt([ch(q1, 0), ch(q2, d)], [t.x, 0, 0]); check(`thirdEq(${q1},${q2}): ${t.where}`, t.where === where); near('  E(x*) = 0', norm(E) / (K * Math.abs(q1) / (d * d)), 0, 1e-9, true); }
check('тең модульді әраттас зарядтарда тепе-теңдік нүктесі жоқ', X.thirdEq(1e-9, -1e-9, 0.2).x === null);
{ const q = 3e-9, a = 0.25, q0 = X.squareCenterCharge(q); near('q0 = −q(1+2√2)/4 = −0.9571 q', q0 / q, -0.957107, 1e-5); near('  кітап: q0 = −(q/4)(1+2√2)', q0, -(q / 4) * (1 + 2 * Math.SQRT2), 1e-12);
  const s = a / 2, sq = [ch(q, s, s), ch(q, -s, s), ch(q, -s, -s), ch(q, s, -s), ch(q0, 0, 0)], F0 = K * q * q / (a * a);
  for (let i = 0; i < 5; i++) check(`шаршы: ${i}-зарядқа күш = 0`, norm(X.netForce(sq, i)) < 1e-12 * F0, `|F| = ${norm(X.netForce(sq, i)).toExponential(2)}`);
  const sq2 = sq.map((c) => Object.assign({}, c)); sq2[4].q = -0.8 * q; check('  q0 басқа болса вертекске күш ≠ 0', norm(X.netForce(sq2, 0)) > 0.01 * F0);
  const H2 = X.energyHessian(sq, [0, 1, 2, 3, 4], 1, 'xy'), ev = X.eigSym(H2), sc = Math.abs(ev[ev.length - 1]);
  check('  Гессиан (жазықтықта): теріс меншікті мән бар → орнықсыз тепе-теңдік (кітап жауабы)', ev[0] < -1e-3 * sc, `λ_min = ${ev[0].toExponential(2)}`);
  const trace = H2.reduce((s, r, i) => s + r[i], 0); const Hc = X.energyHessian(sq, [4], 1, 'xy'); check('  центрлік заряд: жазықтықта энергия максимум (екі λ < 0)', X.eigSym(Hc).every((l) => l < 0), `λ = ${X.eigSym(Hc).map((l) => l.toExponential(2))}`);
  const Hz = X.energyHessian(sq, [4], 1, 'z'); check('  центрлік заряд жазықтыққа перпендикуляр бағытта орнықты (λ_z > 0), бірақ жалпы 3D-да Σλ = 0', Hz[0][0] > 0); const H3 = X.energyHessian(sq, [4], 1, 'xyz'); near('  Лаплас: ∇²U = 0 (Гессиан ізі)', H3[0][0] + H3[1][1] + H3[2][2], 0, 1e-4 * Math.abs(Hz[0][0]), true); }
{ const src = [ch(2e-9, 0, 0), ch(-3e-9, 0.2, 0.1, 0), ch(5e-9, -0.1, 0.3, 0.05), ch(1e-9, 0.3, -0.1, 0.2)], t = ch(1e-9, 0.1, 0.05, 0.02), all = [...src, t], H = X.energyHessian(all, [4], 1, 'xyz'), ev = X.eigSym(H);
  near('Ирншоу: кез келген электростатикалық өрісте Σλ = 0 (∇²φ = 0)', H[0][0] + H[1][1] + H[2][2], 0, 1e-4 * Math.max(...ev.map(Math.abs)), true); check('  ⇒ кемінде бір λ < 0: орнықты тепе-теңдік жоқ', ev[0] < 0); }
{ const q = 1e-9, line = [ch(q, 0), ch(q, 0.2), ch(q, 0.1)], Hl = X.energyHessian(line, [2], 1, 'x'), Ht = X.energyHessian(line, [2], 1, 'y'); check('екі аттас заряд арасындағы үшінші аттас заряд: түзу бойымен орнықты', Hl[0][0] > 0); check('  бірақ көлденең бағытта орнықсыз', Ht[0][0] < 0);
  const opp = [ch(q, 0), ch(q, 0.2), ch(-q, 0.1)], Ho = X.energyHessian(opp, [2], 1, 'x'); check('  әраттас үшінші заряд түзу бойымен де орнықсыз', Ho[0][0] < 0); }

/* ===== 7. ЭЛЕКТРЛЕНУ ===== */
near('N = q/e: 1 нКл ≈ 6.24·10⁹ электрон', X.electronsFor(1e-9), 6.2415e9, 1e-4); near('  q = N·e', X.electronsFor(2 * E_CH), 2, 1e-12);
{ const qs = 4e-8, n0 = 15; check('үйкеліс: q(0) = 0, монотонды өседі, q → q_қан', X.rubCharge(0, qs, n0) === 0 && X.rubCharge(10, qs, n0) < X.rubCharge(20, qs, n0) && X.rubCharge(1000, qs, n0) / qs > 0.999); }
near('σ_макс = ε0·E_ауа = 26.6 мкКл/м² (ауаның электрлік беріктігі 3 МВ/м)', X.sigmaMax() * 1e6, 26.56, 1e-3);
near('заряд сақталады: екі шар жанасқанда q₁ + q₂', 2 * X.shareEqual(5e-9, -1e-9), 4e-9, 1e-12); near('  әраттас тең модуль → 0', X.shareEqual(3e-9, -3e-9), 0, 1e-12, true);
{ const Cs = [5.6e-12, 8e-12, 2e-12], qs = X.shareCap(30e-9, Cs), Vs = qs.map((q, i) => q / Cs[i]); near('сыйымдылықтар арқылы бөліну: Σq = Q', qs.reduce((a, b) => a + b), 30e-9, 1e-12); near('  потенциалдар тең', Vs[0] - Vs[1], 0, 1e-9, true); const e0 = X.capEnergy([30e-9, 0, 0], Cs), e1 = X.capEnergy(qs, Cs); check('  энергия азаяды (жылу/ұшқынға кетеді)', e1 < e0, `${e0.toExponential(2)} → ${e1.toExponential(2)} Дж`); }
{ const C = { Cc: 6e-12, Cl: 2e-12 }, Qb = 30e-9, d0 = 0.15, dl0 = 0.45, nu = X.scopeSolve({ ...C, Qb, dc: d0, dl: dl0, Qn: 0, grounded: false });
  near('индукция: электроскоп бейтарап (Σq = 0)', nu.qc + nu.ql, 0, 1e-20, true); check('  оң дене қақпақта (−) және жапырақшада (+) индукциялайды', nu.qc < 0 && nu.ql > 0); near('  өткізгіш бір потенциалда: q_c/C_c + V_c = q_l/C_l + V_l', nu.qc / C.Cc + nu.Vc - (nu.ql / C.Cl + nu.Vl), 0, 1e-9, true);
  const qlNum = C.Cc * C.Cl * (K * Qb / d0 - K * Qb / dl0) / (C.Cc + C.Cl); near('  q_l = C_cC_l(V_c − V_l)/(C_c + C_l) (қолмен)', nu.ql, qlNum, 1e-12);
  const far = X.scopeSolve({ ...C, Qb, dc: 1e6, dl: 1e6 + 0.3, Qn: 0 }); check('  дене алыс болса индукция → 0', Math.abs(far.ql) < 1e-3 * Math.abs(nu.ql)); const dbl = X.scopeSolve({ ...C, Qb: 2 * Qb, dc: d0, dl: dl0 }); near('  q_l ∝ Q (сызықтық)', dbl.ql, 2 * nu.ql, 1e-12);
  const nr = X.scopeSolve({ ...C, Qb, dc: 0.08, dl: dl0 - 0.07 }); check('  жақындаған сайын q_l өседі', nr.ql > nu.ql);
  const gr = X.scopeSolve({ ...C, Qb, dc: d0, dl: dl0, grounded: true }); near('жерге қосу: V0 = 0', gr.V0, 0, 1e-20, true); near('  q_c = −C_c V_c, q_l = −C_l V_l', gr.qc + C.Cc * gr.Vc, 0, 1e-20, true); check('  электроскоп оң дененің қарсы таңбасымен зарядталды (Q_n < 0)', gr.Qn < 0);
  near('  Q_n = −(C_cV_c + C_lV_l)', gr.Qn, -(C.Cc * gr.Vc + C.Cl * gr.Vl), 1e-12);
  const rem = X.scopeSolve({ ...C, Qb: 0, Qn: gr.Qn, grounded: false }); near('жерді алып, денені әкету: Q_n сақталады', rem.Qn, gr.Qn, 1e-12); near('  q_l = Q_n C_l/(C_c + C_l) (теріс)', rem.ql, gr.Qn * C.Cl / (C.Cc + C.Cl), 1e-12); check('  жапырақшалар енді САҚТАЛАТЫН зарядпен ажырайды', rem.ql < 0 && Math.abs(rem.ql) > 0);
  const fl = X.scopeSolve({ ...C, Qb, dc: d0, dl: dl0, Qn: gr.Qn, grounded: false }); near('жер алынғанда дене тұрғанда ештеңе өзгермейді', fl.ql, gr.ql, 1e-9);
  const ct = X.scopeContact({ ...C, Cb: 5.6e-12, Qb, Qn: 0 }); near('жанастыру: Q_b + Q_n сақталады', ct.Qb + ct.Qn, Qb, 1e-12); near('  потенциалдар тең V = Q_n/(C_c+C_l) = Q_b/C_b', ct.Qn / (C.Cc + C.Cl) - ct.Qb / 5.6e-12, 0, 1e-6, true); check('  электроскоп таңбасы дене таңбасындай', ct.Qn > 0); }
{ const m = 2e-5, l = 0.04; for (const q of [1e-10, 5e-10, 1e-9, 3e-9]) { const th = X.leafAngle(q, m, l), F = K * q * q / Math.pow(2 * l * Math.sin(th), 2); near(`жапырақша q = ${q}: m g (l/2) sinθ = F l cosθ`, m * g * (l / 2) * Math.sin(th), F * l * Math.cos(th), 1e-9); }
  const a1 = X.leafAngle(1e-10, m, l); near('  кіші q: θ ≈ (kq²/(2mgl²))^{1/3}', a1, Math.cbrt(K * 1e-20 / (2 * m * g * l * l)), 5e-3); check('  θ(q) өседі, q = 0 → 0, шектен π/2-ден аспайды', X.leafAngle(0, m, l) === 0 && X.leafAngle(2e-9, m, l) > X.leafAngle(1e-9, m, l) && X.leafAngle(1e-3, m, l) < Math.PI / 2);
  check('  тар түрдегі масса ауырлау → бұрыш кіші', X.leafAngle(1e-9, 4 * m, l) < X.leafAngle(1e-9, m, l)); }
{ const p = { m: 5e-4, L: 0.5, D: 0.04, eps: 1 }, q = 8e-9, th = X.pendEq(q, q, p.m, p.L, p.D, 1), r = p.D + 2 * p.L * Math.sin(th); near('ілінген шариктер: tanθ = F/(mg)', Math.tan(th), X.force(q, q, r) / (p.m * g), 1e-9); check('  әраттас зарядта тепе-теңдік жоқ', X.pendEq(q, -q, p.m, p.L, p.D) === null);
  check('  ортада (керосин ε = 2.1) бұрыш кіші', X.pendEq(q, q, p.m, p.L, p.D, 2.1) < th); const th2 = X.pendEq(2 * q, q / 2, p.m, p.L, p.D); near('  q1q2 ғана маңызды: (2q, q/2) ≡ (q, q)', th2, th, 1e-9);
  const s = { th1: 0, th2: 0, w1: 0, w2: 0 }, P = { q1: q, q2: q, m: p.m, L: p.L, D: p.D, c: 1.5, eps: 1 }; for (let i = 0; i < 40000; i++) X.pendStep(s, P, 1e-3); near('  динамика (RK4, үйкеліспен) → тепе-теңдік бұрышы θ₂', s.th2, th, 1e-5); near('  θ₁ = −θ₂ (симметрия)', s.th1 + s.th2, 0, 1e-8, true);
  const s0 = { th1: 0.05, th2: 0.05, w1: 0, w2: 0 }, P0 = { q1: 0, q2: 0, m: p.m, L: 1, D: 0, c: 0, eps: 1 }; const T = 2 * Math.PI * Math.sqrt(1 / g) * (1 + 0.05 * 0.05 / 16); for (let i = 0; i < 20000; i++) X.pendStep(s0, P0, T / 20000); near('  зарядсыз: математикалық маятник, период T = 2π√(L/g)', s0.th1, 0.05, 5e-6); }

/* ===== 8. КУЛОН ТАРАЗЫСЫ ===== */
{ const L = 0.1, kappa = 1.43e-4, q = 20e-9, a = X.balanceAlpha({ q1: q, q2: q, L, kappa }); near('таразы: κ(α+β) = F L cos(α/2)', kappa * a, X.balTorque(q, q, L, a), 1e-9); near('  α ≈ 36° (параметрлер осыған таңдалды)', a / D2R, 36, 2e-2);
  const sm = X.balanceAlpha({ q1: 1e-9, q2: 1e-9, L, kappa: 1e-3 }); near('  кіші α: α³ = kq²/(κL)', sm * sm * sm, K * 1e-18 / (1e-3 * L), 2e-2);
  check('  α(q) өседі; κ өссе α кемиді', X.balanceAlpha({ q1: 2 * q, q2: q, L, kappa }) > a && X.balanceAlpha({ q1: q, q2: q, L, kappa: 2 * kappa }) < a);
  const half = X.balanceAlpha({ q1: q / 2, q2: q, L, kappa }), full = a; check('  q₁ → q₁/2 (бейтарап шарик жанасты): α азаяды', half < full); near('  және момент ∝ q₁q₂ (α кезінде момент екі есе кемиді)', X.balTorque(q / 2, q, L, a), X.balTorque(q, q, L, a) / 2, 1e-12);
  const t18 = X.balanceTwist({ q1: q, q2: q, L, kappa, alpha: 18 * D2R }) / D2R, t85 = X.balanceTwist({ q1: q, q2: q, L, kappa, alpha: 8.5 * D2R }) / D2R;
  near('  бастиекті бұру: α = 18° үшін β ≈ 128° (Кулон 1785: 126°)', t18, 126, 2.5e-2); near('  α = 8.5° үшін β ≈ 648° (Кулон 1785: 567°; r ≈ доға деп жуықтаса 575.5° — дәл хорда геометриясы 648° береді)', t85, 648, 1e-2);
  const aB = X.balanceAlpha({ q1: q, q2: q, L, kappa, beta: t18 * D2R }); near('  β берілсе α кері 18°-қа келеді', aB / D2R, 18, 1e-6);
  const tot = (al, be) => al + be, p18 = Math.cos(9 * D2R) / Math.pow(Math.sin(9 * D2R), 2), p36 = Math.cos(18 * D2R) / Math.pow(Math.sin(18 * D2R), 2); near('  (α+β) қатынасы = [cos(α/2)/sin²(α/2)] қатынасы (дәл)', tot(18 * D2R, t18 * D2R) / a, p18 / (Math.cos(a / 2) / Math.pow(Math.sin(a / 2), 2)), 1e-9);
  const opp = X.balanceAlpha({ q1: q, q2: -q, L, kappa, rBall: 0.012 }); near('  әраттас заряд: шариктер жанасады (α_min)', opp, 2 * Math.asin(0.012 / L), 1e-12);
  const st = { a: 10 * D2R, w: 0 }, P = { q1: q, q2: q, L, kappa, beta: 0, eps: 1, c: 1e-4, I: 2 * 5e-3 * L * L, rBall: 0.008 }; for (let i = 0; i < 40000; i++) X.balanceStep(st, P, 1e-3); near('  динамика (бұралу маятнигі, RK4) → тепе-теңдік α', st.a, a, 1e-5);
  near('  сумен толтырылса (ε = 81): α азаяды, F 81 есе кем — q·q/ε', X.balTorque(q, q, L, a, 81), X.balTorque(q, q, L, a) / 81, 1e-12); }

/* ===== 9. ДИНАМИКА ===== */
{ const q = 20e-9, m = 1e-3, r0 = 0.1, st = { eps: 1, drag: 0, dims: 'xy', bodies: [{ q, m, x: -r0 / 2, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }, { q, m, x: r0 / 2, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }] };
  const U0 = X.energy(st.bodies), mu = m / 2; let t = 0, dt = 1e-4; for (let i = 0; i < 2000; i++) { X.stepSystem(st, dt); t += dt; } const B = st.bodies, r = B[1].x - B[0].x, E1 = X.kinetic(B) + X.energy(B);
  near('екі аттас заряд босатылды: энергия сақталады', E1, U0, 1e-8); near('  v_отн² = 2k q²(1/r₀ − 1/r)/μ', Math.pow(B[1].vx - B[0].vx, 2), 2 * K * q * q * (1 / r0 - 1 / r) / mu, 1e-6); near('  импульс: p = 0', B[0].vx + B[1].vx, 0, 1e-12, true); check('  симметрия және ұзару', r > r0 && Math.abs(B[0].x + B[1].x) < 1e-12);
  const far = 1e-4; const st2 = { eps: 1, drag: 0, dims: 'xy', bodies: [{ q, m, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }, { q, m, x: r0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }] }; for (let i = 0; i < 200000; i++) X.stepSystem(st2, 5e-5); const vinf = Math.sqrt(2 * K * q * q / (r0 * mu)); { const rr = st2.bodies[1].x - st2.bodies[0].x; near('  алыс r: v_отн = √(2kq²(1/r₀ − 1/r)/μ)', Math.abs(st2.bodies[1].vx - st2.bodies[0].vx), Math.sqrt(2 * K * q * q * (1 / r0 - 1 / rr) / mu), 1e-6); check('  r → ∞: v_отн ~ √(2kq²/(μ r₀)) шегіне жақындайды', rr > 20 * r0 && Math.abs(st2.bodies[1].vx - st2.bodies[0].vx) / vinf > 0.95); } }
{ const q1 = 1e-6, q2 = -1e-6, m1 = 1e-3, m2 = 1e-3, mu = X.reducedMass(m1, m2), r = 0.1, c = X.circular(r, q1, q2, mu);
  const mk = (f) => ({ eps: 1, drag: 0, dims: 'xy', bodies: [{ q: q1, m: m1, x: -r / 2, y: 0, z: 0, vx: 0, vy: -f * c.v * m2 / (m1 + m2), vz: 0 }, { q: q2, m: m2, x: r / 2, y: 0, z: 0, vx: 0, vy: f * c.v * m1 / (m1 + m2), vz: 0 }] });
  let st = mk(1); const N = 20000, dt = c.T / N; for (let i = 0; i < N; i++) X.stepSystem(st, dt); near('дөңгелек орбита: период T = 2π√(μr³/(k|q₁q₂|))', c.T, 2 * Math.PI * Math.sqrt(mu * r ** 3 / (K * Math.abs(q1 * q2))), 1e-12); near('  бір период кейін r қайта оралды', st.bodies[1].x - st.bodies[0].x, r, 1e-8); near('  және жылдамдық бағыты', st.bodies[1].vy, c.v * m1 / (m1 + m2), 1e-6);
  st = mk(0.8); let rmin = 1e9, rmax = 0, E0 = X.kinetic(st.bodies) + X.energy(st.bodies); for (let i = 0; i < 2 * N; i++) { X.stepSystem(st, dt / 2); const rr = Math.hypot(st.bodies[1].x - st.bodies[0].x, st.bodies[1].y - st.bodies[0].y); rmin = Math.min(rmin, rr); rmax = Math.max(rmax, rr); }
  const f2 = 0.64; near('эллипс: r_max = r₀ (апоцентр)', rmax, r, 1e-6); near('  vis-viva: r_min = r₀ f²/(2 − f²), f = v/v_дөңг', rmin, r * f2 / (2 - f2), 1e-4); near('  энергия сақталады (RK4)', X.kinetic(st.bodies) + X.energy(st.bodies), E0, 1e-7);
  const a = (rmin + rmax) / 2, Tk = 2 * Math.PI * Math.sqrt(mu * a ** 3 / (K * Math.abs(q1 * q2))); const st3 = mk(0.8); let tt = 0, prevy = 0, cnt = 0, tcross = []; for (let i = 0; i < 40000; i++) { const y0 = st3.bodies[1].y; X.stepSystem(st3, Tk / 20000); tt += Tk / 20000; if (y0 < 0 && st3.bodies[1].y >= 0) tcross.push(tt); } check('  Кеплердің 3-заңы: апоцентрден периодқа дейін қайта оралады (y-ны қиып өту)', tcross.length >= 1 && Math.abs(tcross[0] - Tk) / Tk < 2e-3, `t = ${tcross[0]}, T = ${Tk}`); }
{ const damp = { eps: 1, drag: 20, dims: 'xy', bodies: [{ q: 1e-8, m: 1e-3, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }, { q: 1e-8, m: 1e-3, x: 0.1, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }] }; for (let i = 0; i < 20000; i++) X.stepSystem(damp, 1e-3); const fixed = { eps: 1, drag: 0, dims: 'xy', bodies: [{ q: 1e-8, m: 1e-3, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, fixed: true }, { q: 1e-8, m: 1e-3, x: 0.1, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }] }; for (let i = 0; i < 2000; i++) X.stepSystem(fixed, 1e-4);
  { const rr = damp.bodies[1].x - damp.bodies[0].x, Fr = X.force(1e-8, 1e-8, rr); check('үйкеліс: энергия азаяды (E < E₀)', X.kinetic(damp.bodies) + X.energy(damp.bodies) < X.energy([ch(1e-8, 0), ch(1e-8, 0.1)])); near('  аса демпфирленген: v = F/(mγ) (терминал жылдамдық)', damp.bodies[1].vx, Fr / (1e-3 * 20), 2e-2); } check('  бекітілген заряд қозғалмайды', fixed.bodies[0].x === 0 && fixed.bodies[1].x > 0.1); }

/* ===== 10. АТОМ (сутегі) ===== */
near('F_e(a₀) = k e²/a₀² = 8.24·10⁻⁸ Н', X.H.F(), 8.2387e-8, 1e-3); near('  F_гравитация = G m_e m_p/a₀² = 3.63·10⁻⁴⁷ Н', X.H.Fg(), 3.6313e-47, 2e-3); near('  F_e/F_g ≈ 2.27·10³⁹', X.H.F() / X.H.Fg(), 2.2687e39, 2e-3);
{ const c = X.circular(X.A0, X.E_CH, -X.E_CH, X.ME); near('v = √(ke²/(m_e a₀)) = α·c (α = 1/137.036)', c.v / X.C_LIGHT, 1 / 137.035999, 2e-4); near('  T = 2πa₀/v = 1.52·10⁻¹⁶ с', c.T, 1.5198e-16, 1e-3); near('  E = −ke²/(2a₀) = −13.606 эВ', c.E / E_CH, -13.6057, 1e-4);
  const cm = X.circular(X.A0); near('  төмендетілген масса μ: v_отн = v·√(1+m_e/m_p) (протон да қозғалады)', cm.v / c.v, Math.sqrt(1 + X.ME / X.MP), 1e-12);
  const mu = X.reducedMass(X.ME, X.MP), st = { eps: 1, drag: 0, dims: 'xy', bodies: [{ q: -X.E_CH, m: X.ME, x: X.A0 * X.MP / (X.ME + X.MP), y: 0, z: 0, vx: 0, vy: cm.v * X.MP / (X.ME + X.MP), vz: 0 }, { q: X.E_CH, m: X.MP, x: -X.A0 * X.ME / (X.ME + X.MP), y: 0, z: 0, vx: 0, vy: -cm.v * X.ME / (X.ME + X.MP), vz: 0 }] };
  const N = 4000; for (let i = 0; i < N; i++) X.stepSystem(st, cm.T / N); near('  RK4-модель: бір периодтан кейін r = a₀', Math.hypot(st.bodies[0].x - st.bodies[1].x, st.bodies[0].y - st.bodies[1].y), X.A0, 1e-6); }

console.log(`\nЖАЛПЫ: ${ok} өтті, ${fail} құлады`);
process.exit(fail ? 1 : 0);
