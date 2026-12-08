/* Механикалық толқындар: бегуші, жіптегі толқын теңдеуі (FD), тұрғын толқын, интерференция: node tests/waves.test.js */
const W = require('../js/physics/waves.js');
let fail = 0, ok = 0;
function near(name, got, want, tol, abs = false) {
  const err = abs ? Math.abs(got - want) : Math.abs(got - want) / (Math.abs(want) || 1), pass = err <= tol; pass ? ok++ : fail++;
  console.log(`${pass ? 'OK  ' : 'FAIL'} ${name}: алынған=${got.toPrecision(8)} күтілген=${want.toPrecision(8)} қате=${err.toExponential(2)}`);
}
function check(name, cond, info = '') { cond ? ok++ : fail++; console.log(`${cond ? 'OK  ' : 'FAIL'} ${name} ${info}`); }

/* 1. Бегуші толқын: қолмен сандар және айырымдық тексеру */
{
  const lam = 0.8, f = 2.5, A = 0.05, k = W.wavenumber(lam), w = W.omega(f);
  near('v = λf = 0.8·2.5 = 2 м/с', W.speed(lam, f), 2, 1e-12);
  near('ω/k = v (фазалық жылдамдық)', w / k, W.speed(lam, f), 1e-12);
  near('жіп: v = √(T/μ) = √(50/0.02) = 50', W.stringSpeed(50, 0.02), 50, 1e-12);
  const x = 0.37, t = 0.21, h = 1e-6;
  near('∂y/∂t айырымдық = dispVel', (W.disp(A, k, w, 0.3, x, t + h) - W.disp(A, k, w, 0.3, x, t - h)) / (2 * h), W.dispVel(A, k, w, 0.3, x, t), 1e-6);
  near('∂ξ/∂x айырымдық = strain', (W.disp(A, k, w, 0.3, x + h, t) - W.disp(A, k, w, 0.3, x - h, t)) / (2 * h), W.strain(A, k, w, 0.3, x, t), 1e-6);
  /* таралу: y(x + vΔt, t + Δt) = y(x, t) */
  near('қозғалатын толқын профилі: y(x+vΔt,t+Δt)=y(x,t)', W.disp(A, k, w, 0.3, x + 2 * 0.13, t + 0.13), W.disp(A, k, w, 0.3, x, t), 1e-12);
  /* бөлшек максимал жылдамдығы Aω (толқын жылдамдығынан өзгеше шама) */
  let vmax = 0; for (let i = 0; i < 2000; i++) vmax = Math.max(vmax, Math.abs(W.dispVel(A, k, w, 0, 0.2, i * 0.4 / 2000)));
  near('|v_бөлшек|_max = Aω', vmax, A * w, 1e-5);
  /* қума толқын: екі көрші бөлшектің арақашықтығы 1 + ∂ξ/∂x (сақталу: тығыздық δρ/ρ = −∂ξ/∂x) */
  const dx0 = 1e-4, a0 = 0.02, kk = W.wavenumber(0.5), ww = W.omega(3), x0 = 0.31, tt = 0.07;
  const sp = (W.longPos(x0 + dx0 / 2, a0, kk, ww, 0, tt) - W.longPos(x0 - dx0 / 2, a0, kk, ww, 0, tt)) / dx0;
  near('бөлшектер арақашықтығы = 1 + ∂ξ/∂x', sp, 1 + W.strain(a0, kk, ww, 0, x0, tt), 1e-6);
  near('тығыздық: ρ/ρ₀ = 1/(арақашықтық) ≈ 1 + δρ/ρ', 1 / sp, 1 + W.density(a0, kk, ww, 0, x0, tt), 2 * (a0 * kk) ** 2);
}

/* 2. Тұрғын толқын = екі қарсы толқын қосындысы (тригонометриялық теңдік) */
{
  const A = 0.03, lam = 1.2, k = W.wavenumber(lam), w = W.omega(4); let maxErr = 0;
  for (let i = 0; i < 50; i++) { const x = i * 0.07, t = i * 0.031; maxErr = Math.max(maxErr, Math.abs(W.disp(A, k, w, 0, x, t) + W.disp(A, -k, w, 0, x, t) * -1 * -1 - W.standing(A, k, w, x, t) * 0 - (A * Math.sin(k * x - w * t) + A * Math.sin(k * x + w * t)) + 0 + (A * Math.sin(k * x - w * t) + A * Math.sin(k * x + w * t)) - W.standing(A, k, w, x, t))); }
  /* жоғарыдағы өрнек қорытындысы: sin(kx−ωt)+sin(kx+ωt) = 2 sin(kx)cos(ωt) */
  let e2 = 0; for (let i = 0; i < 50; i++) { const x = i * 0.07, t = i * 0.031; e2 = Math.max(e2, Math.abs(A * Math.sin(k * x - w * t) + A * Math.sin(k * x + w * t) - W.standing(A, k, w, x, t))); }
  check('sin(kx−ωt)+sin(kx+ωt) = 2sin(kx)cos(ωt)', e2 < 1e-15, `max қате=${e2.toExponential(2)}`);
  near('жиіліктер: f_n = nv/2L (n=3, v=20, L=5)', W.fFixedFixed(3, 20, 5), 6, 1e-12);
  near('бір ұшы бос: f_n = (2n−1)v/4L (n=2, v=20, L=5)', W.fFixedFree(2, 20, 5), 3, 1e-12);
  const nd = W.nodesFrom(1.2, 3), an = W.antinodesFrom(1.2, 3);
  check('түйіндер x = jλ/2 : 0, 0.6, 1.2, 1.8, 2.4, 3.0', nd.length === 6 && Math.abs(nd[5] - 3) < 1e-12);
  check('шоқтықтар x = (j+½)λ/2 : 0.3, 0.9, 1.5, 2.1, 2.7', an.length === 5 && Math.abs(an[4] - 2.7) < 1e-12);
}

/* 3. Жіп (FD, c=1): дәл шешімдермен салыстыру */
const L = 4, N = 200, v = 2, dx = L / N, dt = dx / v, T0 = 8, mu = T0 / (v * v);
{ /* 3a. меншікті тербеліс y = sin(nπx/L)·cos(ω_n t), екі ұшы бекітілген */
  for (const n of [1, 2, 5]) {
    const s = W.stringInit(N), kn = n * Math.PI / L, wn = kn * v; W.stringSetStatic(s, (x) => Math.sin(kn * x), dx);
    const p = { gamma: 0, dt, left: { type: 'fixed' }, right: 'fixed' }; let maxErr = 0;
    for (let i = 1; i <= 700; i++) { W.stringStep(s, p); const t = i * dt; for (let j = 0; j <= N; j += 7) maxErr = Math.max(maxErr, Math.abs(s.y[j] - Math.sin(kn * j * dx) * Math.cos(wn * t))); }
    check(`меншікті тербеліс n=${n}: FD = аналитикалық (c=1 дәл)`, maxErr < 1e-4, `max қате=${maxErr.toExponential(2)}`);
  }
}
{ /* 3b. энергия сақталады (γ=0, бекітілген ұштар), гаусс импульсі */
  const s = W.stringInit(N); W.stringSetPulse(s, W.gauss(1.2, 0.25, 0.1), dx); const p = { gamma: 0, dt, left: { type: 'fixed' }, right: 'fixed' }, ep = { dx, dt, mu, T: T0 };
  W.stringStep(s, p); const E0 = W.stringEnergy(s, ep); let worst = 0;
  for (let i = 0; i < 3000; i++) { W.stringStep(s, p); worst = Math.max(worst, Math.abs(W.stringEnergy(s, ep) - E0) / E0); }
  check('энергия 3000 қадамда сақталады', worst < 1e-9, `max қатысты өзгеріс=${worst.toExponential(2)}`);
  /* аналитикалық энергия: гаусс a·exp(−((x−x0)/w)²), бір бағытта таралатын импульс E = T∫(y')²dx = T·a²·√(π/2)/w */
  const aa = 0.1, ww = 0.25, Ea = T0 * aa * aa * Math.sqrt(Math.PI / 2) / ww;
  near('импульстің энергиясы E = T·a²√(π/2)/w (2-ретті, (dx/w)² ~ 0.6 %)', E0, Ea, 1e-2);
}
{ /* 3c. импульс жылдамдығы v және шағылу: бекітілген ұш — инверсия, бос ұш — инверсиясыз */
  const run = (right) => {
    const s = W.stringInit(N); W.stringSetPulse(s, W.gauss(1.0, 0.18, 0.1), dx); const p = { gamma: 0, dt, left: { type: 'fixed' }, right };
    const argmax = () => { let m = 0, im = 0; for (let i = 0; i <= N; i++) if (s.y[i] > m) { m = s.y[i]; im = i; } return [im * dx, m]; };
    const argmin = () => { let m = 0; for (let i = 0; i <= N; i++) m = Math.min(m, s.y[i]); return m; };
    const steps = Math.round(1.0 / dt);                                                  // t = 1 с: түсетін импульс x = 1.0 + 2 = 3.0
    for (let i = 0; i < steps; i++) W.stringStep(s, p); const [xp, ap] = argmax(); const mid = [xp, ap, argmin()];
    for (let i = 0; i < Math.round(2.0 / dt); i++) W.stringStep(s, p);                  // t = 3 с: қайтқан импульс
    const after = [argmax(), argmin()]; return { mid, after };
  };
  const a = run('fixed'), b = run('free');
  near('импульс жылдамдығы: x(1 с) = 1.0 + v·t = 3.0', a.mid[0], 3.0, 0.02, true);
  near('бекітілген ұш: шағылған импульс инверсияланған (минимум ≈ −0.1)', a.after[1], -0.1, 2e-3, true);
  check('бекітілген ұш: оң максимум қалмаған', a.after[0][1] < 5e-3, `max=${a.after[0][1].toExponential(2)}`);
  near('бос ұш: шағылған импульс таңбасы сақталған (максимум ≈ +0.1)', b.after[0][1], 0.1, 2e-3, true);
  near('бос ұш: x = 4 − (3 − 4)... қайтқан импульс орны x = 5 − 3 = 2.0 → жолы 1.0 + 2·3 = 7 ⇒ x = 8 − 7 = 1.0', b.after[0][0], 1.0, 0.02, true);
}
{ /* 3d. жетекші ұш + ашық (жұтқыш) ұш: y(x,t) = a·sin(ω(t − x/v)) — бегуші толқын */
  const f = 1.0, w = W.omega(f), a = 0.05, s = W.stringInit(N), p = { gamma: 0, dt, left: { type: 'drive', a, w, phi: 0 }, right: 'open' }; let maxErr = 0;
  const steps = Math.round(5 / dt); for (let i = 1; i <= steps; i++) { W.stringStep(s, p); const t = i * dt; if (t > L / v + 0.2) for (let j = 0; j <= N; j += 9) { const x = j * dx; maxErr = Math.max(maxErr, Math.abs(s.y[j] - a * Math.sin(w * (t - x / v)))); } }
  check('жетекші ұш + жұтқыш: y = a·sin(ω(t − x/v)), толқын ұзындығы λ = v/f', maxErr < 1e-9, `max қате=${maxErr.toExponential(2)}`);
}
{ /* 3e. өшу: γ>0 болғанда меншікті тербеліс амплитудасы e^{−γt/2} заңымен кемиді */
  const gam = 0.8, n = 2, kn = n * Math.PI / L, wn = kn * v, s = W.stringInit(N); W.stringSetStatic(s, (x) => Math.sin(kn * x), dx);
  const p = { gamma: gam, dt, left: { type: 'fixed' }, right: 'fixed' }; const tEnd = 6, steps = Math.round(tEnd / dt); let amp = 0, tAt = 0;
  const per = 2 * Math.PI / wn, st0 = Math.round(per * 3 / dt);                      // 3 кезеңнен кейінгі максимум және одан 3 кезең өткендегі
  const peaks = []; const ia = Math.round(L / (2 * n) / dx);                           // шоқтық нүктесі: x = λ/4 = L/(2n)
  let y_prev = 0, y_prev2 = 0; for (let i = 1; i <= steps; i++) { W.stringStep(s, p); const y = s.y[ia]; if (i > 2 && y_prev > y_prev2 && y_prev > y && y_prev > 0) peaks.push([(i - 1) * dt, y_prev]); y_prev2 = y_prev; y_prev = y; }
  const p0 = peaks[0], p1 = peaks[peaks.length - 1];
  near('амплитуда өшуі: ln(A₁/A₀)/(t₁−t₀) = −γ/2', Math.log(p1[1] / p0[1]) / (p1[0] - p0[0]), -gam / 2, 0.02);
}
{ /* 3f. резонанс: екі ұшы бекітілген жіп, жетек y(0,t)=a·sin ωt, f_n = nv/2L. Дәл шешім y = a·sin(ωt)·sin(k(L−x))/sin(kL), k = (ω + iγ/2... ) → резонанста шоқтық амплитудасы a/sinh(γL/2v) */
  const lamTh = (n) => 2 * L / n, gam = 0.1, a = 0.002;
  /* дәл (комплекс) шешім: k² = (ω² − iγω)/v², |y(x)| = a·|sin(k(L−x))|/|sin(kL)| */
  const csinAbs = (re, im) => Math.hypot(Math.sin(re) * Math.cosh(im), Math.cos(re) * Math.sinh(im));
  const envTh = (f, x) => { const w = 2 * Math.PI * f, mod = Math.hypot(w * w, gam * w), arg = Math.atan2(-gam * w, w * w), kk = Math.sqrt(mod) / v, kr = kk * Math.cos(arg / 2), ki = kk * Math.sin(arg / 2); return a * csinAbs(kr * (L - x), ki * (L - x)) / csinAbs(kr * L, ki * L); };
  const drive = (f) => { const w = W.omega(f), s = W.stringInit(N), p = { gamma: gam, dt, left: { type: 'drive', a, w, phi: 0 }, right: 'fixed' }, env = new Float64Array(N + 1), steps = Math.round(120 / dt), win = Math.round(1 / f / dt);
    for (let i = 1; i <= steps; i++) { W.stringStep(s, p); if (i > steps - win) for (let j = 0; j <= N; j++) env[j] = Math.max(env[j], Math.abs(s.y[j])); } return env; };
  for (const n of [2, 3]) {
    const f = W.fFixedFixed(n, v, L), env = drive(f), lam = lamTh(n); let nodeMax = 0, antiMin = 1e9, antiMax = 0;
    for (let j = 1; j < n; j++) { const xn = L - j * lam / 2; nodeMax = Math.max(nodeMax, env[Math.round(xn / dx)]); }
    for (let j = 1; j <= n; j++) { const xa = L - (j - 0.5) * lam / 2; const e = env[Math.round(xa / dx)]; antiMin = Math.min(antiMin, e); antiMax = Math.max(antiMax, e); }
    const gain = 1 / Math.sinh(gam * L / (2 * v));
    near(`резонанс n=${n} (f=${f} Гц): шоқтық амплитудасы ≈ a/sinh(γL/2v)`, antiMax / a, gain, 0.03);
    check(`резонанс n=${n}: барлық ${n} шоқтықта амплитуда бірдей`, (antiMax - antiMin) / antiMax < 0.03, `${antiMin.toExponential(3)} … ${antiMax.toExponential(3)}`);
    /* түйіннің нөл еместігі өшуден */
    for (let j = 1; j < n; j++) { const sd = j * lam / 2, ig = Math.round((L - sd) / dx); near(`резонанс n=${n}: ${j}-түйін маңы (x = ${(ig * dx).toFixed(2)} м): дәл комплекс шешім`, env[ig], envTh(f, ig * dx), 0.03); }
    check(`резонанс n=${n}: шоқтық түйіннен >10 есе үлкен`, antiMin > 10 * nodeMax, `шоқтық≥${antiMin.toExponential(2)}, түйін≤${nodeMax.toExponential(2)}`);
  }
  const fOff = 0.5 * (W.fFixedFixed(2, v, L) + W.fFixedFixed(3, v, L)), eOff = drive(fOff), eRes = drive(W.fFixedFixed(2, v, L));
  check('резонанс амплитудасы резонанссыз жиіліктен >4 есе үлкен', Math.max(...eRes) > 4 * Math.max(...eOff), `резонанс=${Math.max(...eRes).toExponential(2)}, резонанссыз=${Math.max(...eOff).toExponential(2)}`);
}

/* 4. Интерференция (су беті) */
{
  const lam = 0.05, k = W.wavenumber(lam), w = W.omega(4), d = 0.16, s1 = { x: -d / 2, z: 0, A: 1, phi: 0 }, s2 = { x: d / 2, z: 0, A: 1, phi: 0 };
  /* гипербола бойында жол айырымы тұрақты */
  for (const m of [0, 1, 2, 3]) { const pts = W.hyperbola(m * lam, d, 40, 0.8); let err = 0; pts.forEach(([x, z]) => { err = Math.max(err, Math.abs(W.pathDiff(x, z, s1, s2) - m * lam)); }); check(`гипербола Δ=${m}λ: жол айырымы тұрақты`, err < 1e-12, `қате=${err.toExponential(2)}`); }
  const pn = W.hyperbola(-2 * lam, d, 40, 0.8); let en = 0; pn.forEach(([x, z]) => { en = Math.max(en, Math.abs(W.pathDiff(x, z, s1, s2) + 2 * lam)); }); check('гипербола Δ=−2λ (x<0 тармағы)', en < 1e-12 && pn[0][0] < 0);
  check('Δ ≥ d болғанда сызық жоқ', W.hyperbola(d, d) === null);
  /* алыс аймақта доға бойындағы максимумдар саны: теория 2⌈d/λ⌉−1 */
  const arcPeaks = (srcs, R) => {
    const n = 4000, a = []; for (let i = 0; i <= n; i++) { const th = -Math.PI / 2 + Math.PI * i / n; a.push(W.amplitudeAt(R * Math.sin(th), R * Math.cos(th), srcs, k, w)); }
    let c = 0; for (let i = 1; i < n; i++) if (a[i] > a[i - 1] && a[i] >= a[i + 1] && a[i] > 0.5 * Math.max(...a)) c++; return { c, a };
  };
  const R = 20;
  const r0 = arcPeaks([s1, s2], R);
  check(`d=${d / lam}λ (бірдей фаза): максимум саны = ${W.countMaxima(d, lam)} (доға бойымен)`, r0.c === W.countMaxima(d, lam), `сан=${r0.c}`);
  const sp = { ...s2, phi: Math.PI };
  const r1 = arcPeaks([s1, sp], R);
  check(`қарсы фаза (π): максимум саны = ${W.countMaxima(d, lam, false)}`, r1.c === W.countMaxima(d, lam, false), `сан=${r1.c}`);
  check(`минимум саны: бірдей фаза ${W.countMinima(d, lam)}`, W.countMinima(d, lam) === 6 && W.countMaxima(d, lam) === 7);
  /* бірінші минимум бұрышы sinθ = λ/(2d) */
  const th1 = Math.asin(lam / (2 * d)); const amp = (th) => W.amplitudeAt(R * Math.sin(th), R * Math.cos(th), [s1, s2], k, w);
  let bestTh = 0, bestA = 1e9; for (let i = 0; i < 4000; i++) { const th = 0.001 + (th1 * 2) * i / 4000; const A = amp(th); if (A < bestA) { bestA = A; bestTh = th; } }
  near('бірінші минимум: sinθ = λ/(2d)', Math.sin(bestTh), lam / (2 * d), 0.01);
  check('минимумда амплитуда ≈ 0 (екі когерентті көз)', bestA < 0.02 * amp(0), `A_мин/A_макс=${(bestA / amp(0)).toExponential(2)}`);
  /* центрдегі максимум (Δ=0): амплитуда екі есе (бірдей фазада), қарсы фазада — нөл */
  const x0 = 0, z0 = 1.0, single = W.amplitudeAt(x0, z0, [s1], k, w);
  near('орталық максимум: A = 2·A₁', W.amplitudeAt(x0, z0, [s1, s2], k, w), 2 * single, 1e-9);
  check('қарсы фазада орталық сызық — түйін', W.amplitudeAt(x0, z0, [s1, sp], k, w) < 1e-9 * single);
  /* энергия: 2D дөңгелек толқын амплитудасы 1/√r (интенсивтілік ∝ 1/r, ағын сақталады) */
  const a1 = W.amplitudeAt(0, 0.5, [{ x: 0, z: 0, A: 1 }], k, w), a2 = W.amplitudeAt(0, 2.0, [{ x: 0, z: 0, A: 1 }], k, w);
  near('амплитуда A ∝ 1/√r: A(0.5)/A(2.0) = 2', a1 / a2, 2, 1e-9);
  near('интенсивтілік·r = const: (A²r)₁ = (A²r)₂', a1 * a1 * 0.5, a2 * a2 * 2.0, 1e-9);
}
{ /* rippleField: градиент айырымдық туындымен, h — rippleHeight-пен сәйкес */
  const k = W.wavenumber(0.04), w = W.omega(8), srcs = [{ x: -0.04, z: 0, A: 0.02, phi: 0 }, { x: 0.04, z: 0, A: 0.02, phi: Math.PI }], o = [0, 0, 0], e = 1e-6;
  W.rippleField(0.13, 0.21, 0.37, srcs, k, w, null, o);
  near('rippleField.h = rippleHeight', o[0], W.rippleHeight(0.13, 0.21, 0.37, srcs, k, w), 1e-12);
  near('∂h/∂x айырымдық', o[1], (W.rippleHeight(0.13 + e, 0.21, 0.37, srcs, k, w) - W.rippleHeight(0.13 - e, 0.21, 0.37, srcs, k, w)) / (2 * e), 1e-6);
  near('∂h/∂z айырымдық', o[2], (W.rippleHeight(0.13, 0.21 + e, 0.37, srcs, k, w) - W.rippleHeight(0.13, 0.21 - e, 0.37, srcs, k, w)) / (2 * e), 1e-6);
  const f = { v: 0.32, lam: 0.04, t: 0.2 }; W.rippleField(0.5, 0, 0.2, [srcs[0]], k, w, f, o);
  check('фронттан тыс аймақта толқын жоқ (r > vt)', Math.abs(o[0]) < 1e-12, `h=${o[0]}`);
}
console.log(`\nНәтиже: ${ok} өтті, ${fail} сәтсіз`);
process.exit(fail ? 1 : 0);
