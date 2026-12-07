/* Статика физикасын аналитикалық формулалар мен сақталу заңдарымен тексеру: node tests/statics.test.js */
const S = require('../js/physics/statics.js');
let fail = 0, ok = 0;
function near(name, got, want, relTol) {
  const err = Math.abs(got - want) / (Math.abs(want) || 1), pass = err <= relTol; pass ? ok++ : fail++;
  console.log(`${pass ? 'OK  ' : 'FAIL'} ${name}: алынған=${got.toPrecision(7)} күтілген=${want.toPrecision(7)} қате=${(err * 100).toExponential(2)}%`);
}
function check(name, cond, info = '') { cond ? ok++ : fail++; console.log(`${cond ? 'OK  ' : 'FAIL'} ${name} ${info}`); }

/* 1. Иін тепе-теңдігі: m1·d1 = m2·d2 (салмақсыз арқалыққа жуық, M→0) және жалпы жағдайда тірек = массалар центрі */
{
  const p = { M: 0.8, Lb: 2, xp: 1.0, g: 9.81, loads: [{ m: 3, x: 0.2 }, { m: 1.2, x: 1.7 }, { m: 0.5, x: 1.45 }] };
  const xc = S.leverBalancePivot(p);
  check('тепе-теңдік: Στ(xc)=0', Math.abs(S.leverTorque0({ ...p, xp: xc })) < 1e-12, `xc=${xc.toFixed(4)} м`);
  const q = { M: 1e-9, Lb: 2, xp: 0.5, g: 9.81, loads: [{ m: 3, x: 0 }, { m: 1, x: 2 }] }; // 3·0.5 = 1·1.5
  check('m1·d1 = m2·d2 → τ=0 (Архимед иіні)', Math.abs(S.leverTorque0(q)) < 1e-6);
  near('тепе-теңдік: масса центрі формуласы', xc, (0.8 * 1 + 3 * 0.2 + 1.2 * 1.7 + 0.5 * 1.45) / (0.8 + 3 + 1.2 + 0.5), 1e-14);
}
/* 2. Иін динамикасы: энергия сақталуы E = ½Iφ'² − τ0 sinφ (өшусіз, шектегішсіз) және кіші t-да φ ≈ τ0 t²/(2I) */
{
  const p = { M: 0.5, Lb: 1.6, xp: 0.9, g: 9.81, c: 0, phiMax: Infinity, loads: [{ m: 0.4, x: 0.1 }, { m: 0.1, x: 1.5 }] };
  const st = S.leverInit(0), E0 = S.leverEnergy(st, p); let worst = 0;
  for (let i = 0; i < 300; i++) { S.leverStep(st, p, 0.01); worst = Math.max(worst, Math.abs(S.leverEnergy(st, p) - E0) / Math.abs(S.leverInertia(p) * 4)); }
  check('иін энергиясы сақталады', worst < 1e-9, `ауытқу ${worst.toExponential(2)}`);
  const s2 = S.leverInit(0); S.leverStep(s2, p, 0.02);
  near('φ ≈ τ0·t²/(2I)', s2.phi, (S.leverTorque0(p) * 0.02 ** 2) / (2 * S.leverInertia(p)), 1e-3);
}
/* 2b. Өшуі бар иін, шектегішке тірелгенде тоқтайды; тепе-теңдікте қозғалмайды */
{
  const p = { M: 0.5, Lb: 1.6, xp: 0.8, g: 9.81, c: 0.05, phiMax: 0.4, loads: [{ m: 0.6, x: 0.1 }, { m: 0.3, x: 1.5 }] };
  const st = S.leverInit(0); S.leverStep(st, p, 5);
  check('ауыр жақ шектегішке жетеді', Math.abs(st.phi - 0.4) < 1e-12 && st.w === 0);
  const q = { ...p, loads: [{ m: 0.3, x: 0.1 }, { m: 0.3, x: 1.5 }] }, s3 = S.leverInit(0); S.leverStep(s3, q, 5);
  check('симметриялы жүк: қозғалмайды', Math.abs(s3.phi) < 1e-12);
}
/* 3. Екі тірек: ΣF=0 және кез келген нүктеге қатысты Στ=0 */
{
  const loads = [{ w: 500, x: 1.3 }, { w: 120, x: 4.4 }, { w: 800, x: 2.9 }], a = 0.5, b = 5.5, r = S.beamReactions(a, b, loads);
  near('ΣF: Na+Nb = ΣW', r.Na + r.Nb, 1420, 1e-12);
  for (const pt of [0, 3.3, 7]) {
    let tau = r.Na * (a - pt) + r.Nb * (b - pt) - loads.reduce((s, l) => s + l.w * (l.x - pt), 0);
    check(`Στ=0 (нүкте x=${pt})`, Math.abs(tau) < 1e-9, tau.toExponential(1));
  }
  const c = S.beamReactions(0, 4, [{ w: 100, x: 0 }]); check('жүк сол тіректе: Na=W, Nb=0', Math.abs(c.Na - 100) < 1e-12 && Math.abs(c.Nb) < 1e-12);
}
/* 4. Тепе-теңдік түрлері: шұңқырдағы тербеліс кезеңі T=2π√((1+k)/(g a)); энергия; төбеден ауытқу; жазықта қозғалыс жоқ */
for (const k of [0, 0.4]) {
  const a = 0.7, g = 9.81, prof = S.profile('valley', a), f = S.slideDeriv(prof, g, k, 0), A = 0.02, dt = 1 / 4000;
  let s = [-A, 0], t = 0, prev = s[0], last = null, T = null, E0 = S.slideEnergy(prof, g, k, s), worst = 0;
  for (let i = 0; i < 20 / dt; i++) {
    s = S.rk4(s, dt, f); t += dt; worst = Math.max(worst, Math.abs(S.slideEnergy(prof, g, k, s) - E0) / Math.abs(E0));
    if (prev < 0 && s[0] >= 0) { const tc = t - dt + dt * (-prev / (s[0] - prev)); if (last != null) T = tc - last; last = tc; } prev = s[0];
  }
  near(`T шұңқырда k=${k}`, T, S.slideSmallPeriod(a, g, k), 2e-4);
  check(`шұңқыр энергиясы k=${k}`, worst < 1e-9, worst.toExponential(2));
}
{
  const g = 9.81, hill = S.profile('hill', 1), f = S.slideDeriv(hill, g, 0, 0); let s = [1e-6, 0];
  for (let i = 0; i < 2000; i++) s = S.rk4(s, 1 / 1000, f);
  check('төбе: ауытқу экспоненциалды өседі (тұрақсыз)', s[0] > 1e-6 * 1e2, `x(2с)=${s[0].toExponential(2)}`);
  near('төбе: x = x₀·ch(√(g|y″|)·t)', s[0], 1e-6 * Math.cosh(Math.sqrt(g) * 2), 1e-6);
  const fl = S.slideDeriv(S.profile('flat'), g, 0, 0); let u = [0, 0.3]; for (let i = 0; i < 1000; i++) u = S.rk4(u, 1 / 1000, fl);
  near('жазық: жылдамдық тұрақты (бейтарап)', u[1], 0.3, 1e-12);
  const dbl = S.profile('double'), fd = S.slideDeriv(dbl, g, 0, 0); let w = [0.9, 0]; const E1 = S.slideEnergy(dbl, g, 0, w); let wo = 0;
  for (let i = 0; i < 8000; i++) { w = S.rk4(w, 1 / 2000, fd); wo = Math.max(wo, Math.abs(S.slideEnergy(dbl, g, 0, w) - E1)); }
  check('екі шұңқыр: энергия сақталады, барьерден өтпейді', wo < 1e-8 && w[0] > 0, `жылжу ${wo.toExponential(1)}`);
  check('түрлер: y″ белгісі', S.equilibriumKind(S.profile('valley', 1).d2(0)) === 'тұрақты' && S.equilibriumKind(hill.d2(0)) === 'тұрақсыз' && S.equilibriumKind(0) === 'бейтарап');
}
/* 5. Қорап еңісте: аударылу/сырғу критерийлері */
{
  const w = 0.4, H = 1.0, th0 = Math.atan(w / H);
  near('tipCritical = atan(w/H)', S.tipCriticalAngle(w, H), Math.atan(0.4), 1e-14);
  check('μ < w/H → сырғиды, μ > w/H → аударылады', S.firstFailure(w, H, 0.3) === 'slide' && S.firstFailure(w, H, 0.6) === 'tip');
  const run = (th, phi0) => { const st = S.tipInit(phi0); S.tipStep(st, { m: 2, w, H, th, g: 9.81, c: 0 }, 6); return st; };
  check('θ<θк, φ₀=0: тұрады', run(th0 - 0.02, 0).phi === 0);
  check('θ>θк: құлайды', run(th0 + 0.02, 1e-4).fallen);
  check('θ<θк, түрту φ₀+θ<β: қайта отырады', run(th0 - 0.05, 0.03).phi === 0);
  check('θ<θк, түрту φ₀+θ>β: құлайды', run(th0 - 0.05, 0.07).fallen);
}
/* 5b. Аударылу энергиясы: ½Iφ'² + m g h(φ), h — бұрыштарды айналдырып тікелей есептелген; I = m(w²+H²)/3 */
{
  const m = 3, w = 0.5, H = 1.2, th = 0.3, p = { m, w, H, th, g: 9.81, c: 0 }, st = S.tipInit(0.15), I = S.tipInertia(m, w, H);
  const E = () => 0.5 * I * st.w * st.w + m * 9.81 * S.tipComHeight(w, H, th, st.phi), E0 = E(); let worst = 0;
  let steps = 0, phiMax = 0;
  for (; steps < 5000; steps++) { S.tipStep(st, p, 0.002); if (st.fallen) break; worst = Math.max(worst, Math.abs(E() - E0)); phiMax = Math.max(phiMax, st.phi); }
  check('аударылу кезінде энергия сақталады (қабырғаға жатқанға дейін)', worst < 1e-8 && st.fallen && phiMax > 1.0 && steps > 20, `ауытқу ${worst.toExponential(2)} Дж, φ_max=${phiMax.toFixed(2)}, қадам=${steps}`);
  near('I (бұрыш айналасында) = m(w²+H²)/3', I, m * (w * w + H * H) / 3, 1e-14);
  /* момент: dU/dφ = −τ (сандық туынды) */
  const d = 1e-6, dU = (m * 9.81 * (S.tipComHeight(w, H, th, 0.2 + d) - S.tipComHeight(w, H, th, 0.2 - d))) / (2 * d);
  near('τ = −dU/dφ', S.tipTorque(m, w, H, th, 0.2), -dU, 1e-7);
  near('сырғу үдеуі g(sinθ−μcosθ)', S.slideAccel(0.5, 0.2), 9.81 * (Math.sin(0.5) - 0.2 * Math.cos(0.5)), 1e-14);
}
/* 6. Массалар центрі: қолмен есептелген мәндер (формуладан тәуелсіз) */
{
  const c = S.comPoints([{ m: 2, x: 0, y: 0 }, { m: 3, x: 4, y: 0 }, { m: 5, x: 1, y: 6 }]);
  near('нүктелік массалар: x_c = (0+12+5)/10', c.x, 1.7, 1e-14); near('нүктелік массалар: y_c = 30/10', c.y, 3, 1e-14); near('Σm', c.m, 10, 1e-14);
  const T = S.tShape(0.8, 0.2, 0.2, 0.6), t = S.comRects(T, 5);   // σ=5 кг/м²
  near('Т-пластина: y_c = (0.112+0.036)/0.28', t.y, 0.148 / 0.28, 1e-13); near('Т-пластина: x_c = 0 (симметрия)', t.x + 1, 1, 1e-14); near('Т-пластина: m = σ·A = 5·0.28', t.m, 1.4, 1e-14);
  /* инерция: ұсақ торлы сандық интеграл ∬σ r² dA (Штейнерден тәуелсіз) */
  let I = 0; const n = 400, sg = 5;
  for (const r of T) { const dx = (r.x1 - r.x0) / n, dy = (r.y1 - r.y0) / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = r.x0 + (i + 0.5) * dx, y = r.y0 + (j + 0.5) * dy; I += sg * dx * dy * ((x - t.x) ** 2 + (y - t.y) ** 2); } }
  near('Т-пластина: I_COM (Штейнер ↔ тор интегралы)', S.inertiaRects(T, sg), I, 1e-5);   // тор қателігі ~1/n² ≈ 3e-6
  near('I нүктелер: 2 масса, ара қашықтық L → μL²', S.inertiaPoints([{ m: 1, x: 0, y: 0 }, { m: 3, x: 2, y: 0 }]), (1 * 3 / 4) * 4, 1e-14);
}
/* 7. Ілінген дене (физикалық маятник): тепе-теңдік бұрышы, COM астында; ΣF=0, ΣM=0; T = 2π√(I/(m g d)); энергия */
{
  const T = S.tShape(0.8, 0.2, 0.2, 0.6), c = S.comRects(T, 5), b = { m: c.m, cx: c.x, cy: c.y, I: S.inertiaRects(T, 5) };
  for (const pin of [{ x: -0.35, y: 0.75 }, { x: 0, y: 0.05 }, { x: 0.3, y: 0.7 }]) {
    const eq = S.hangEquilibrium(b, pin), rx = b.cx - pin.x, ry = b.cy - pin.y;
    /* COM-тың әлемдік орны бекіту нүктесіне қатысты: R(ψ)·r. Көлденең ығысу = 0 және төменде */
    const X = rx * Math.cos(eq) - ry * Math.sin(eq), Y = rx * Math.sin(eq) + ry * Math.cos(eq);
    check(`тепе-теңдік pin=(${pin.x},${pin.y}): COM дәл астында`, Math.abs(X) < 1e-12 && Y < 0, `X=${X.toExponential(1)} Y=${Y.toFixed(4)}`);
    /* ΣF = 0: бекіту реакциясы R = m g жоғары; ΣM (COM айналасында): R-дің иіні = X = 0 → Στ=0; ауырлықтың бекіту нүктесі айналасындағы моменті = 0 */
    check('ΣM = 0 тепе-теңдікте: τ_ауырлық(ψ_eq) = 0', Math.abs(S.hangTorque(b, pin, eq)) < 1e-12);
    check('тұрақты: ψ_eq-ден аздап ауытқысаң момент қайтарады', S.hangTorque(b, pin, eq + 0.01) * 1 < 0 && S.hangTorque(b, pin, eq - 0.01) > 0);
    /* өшумен ұзақ күту → аналитикалық бұрышқа жақындайды */
    const st = S.hangInit(0.4), I = S.hangInertia(b, pin), d = Math.hypot(rx, ry), cc = 2 * 0.3 * Math.sqrt(I * b.m * 9.81 * d);
    S.hangStep(st, b, pin, 60, cc);
    let dpsi = st.psi - eq; dpsi = Math.atan2(Math.sin(dpsi), Math.cos(dpsi));
    near(`өшумен тоқтаған бұрыш ↔ аналитикалық (pin ${pin.x},${pin.y})`, dpsi + 1, 1, 1e-6);
  }
  /* кезең */
  const pin = { x: -0.35, y: 0.75 }, I = S.hangInertia(b, pin), d = Math.hypot(b.cx - pin.x, b.cy - pin.y), eq = S.hangEquilibrium(b, pin);
  near('I_pin = I_COM + m d²', I, b.I + b.m * d * d, 1e-14);
  const st = S.hangInit(eq - 0.02), dt = 1 / 4000; let prev = st.psi - eq, last = null, Tm = null, E0 = S.hangEnergy(st, b, pin), worst = 0;
  for (let i = 0, tt = 0; i < 20 / dt; i++) {
    S.hangStep(st, b, pin, dt); tt += dt; const q = st.psi - eq; worst = Math.max(worst, Math.abs(S.hangEnergy(st, b, pin) - E0));
    if (prev < 0 && q >= 0) { const tc = tt - dt + dt * (-prev / (q - prev)); if (last != null) Tm = tc - last; last = tc; } prev = q;
  }
  near('T = 2π√(I/(m g d))', Tm, 2 * Math.PI * Math.sqrt(I / (b.m * 9.81 * d)), 5e-5); near('hangSmallPeriod ↔ өлшенген', S.hangSmallPeriod(b, pin), Tm, 5e-5);
  check('ілінген дене: энергия сақталады', worst / (b.m * 9.81 * d * 0.02 ** 2 / 2) < 1e-6, worst.toExponential(2));
  /* бекіту нүктесі COM-та: бейтарап (момент жоқ) */
  check('pin = COM: момент нөл (бейтарап)', Math.abs(S.hangTorque(b, { x: b.cx, y: b.cy }, 0.7)) < 1e-12);
}
/* 8. Орнықтылық: COM-тың көлденең проекциясы; критикалық бұрышта тірек қыры үстінде */
{
  const w = 0.4, H = 1.0, beta = Math.atan(w / H);
  near('tipComX(φ=β, θ=0) = 0 (COM тірек қырының үстінде)', S.tipComX(w, H, 0, beta) + 1, 1, 1e-13);
  check('φ<β: COM тірек ішінде (X<0)', S.tipComX(w, H, 0, beta - 0.05) < 0 && S.tipComX(w, H, 0, beta + 0.05) > 0);
  near('τ = m g · X_com (θ=0)', S.tipTorque(2, w, H, 0, 0.17), 2 * 9.81 * S.tipComX(w, H, 0, 0.17), 1e-12);
  near('көлбеуде: X_com(θ=β, φ=0) = 0', S.tipComX(w, H, beta, 0) + 1, 1, 1e-13);
  check('boxRegime: φ₀ түрткенде μ<w/H, θ<atanμ тұрақты', S.boxRegime(0.1, w, H, 0.5, 0) === 'stay' && S.boxRegime(0.1, w, H, 0.5, 0.4) === 'tip' && S.boxRegime(0.3, w, H, 0.2, 0) === 'slide' && S.boxRegime(0.3, w, H, 0.9, 0) === 'stay' && S.boxRegime(0.5, w, H, 0.9, 0) === 'tip');
}
console.log(`\nНәтиже: ${ok} өтті, ${fail} сәтсіз`);
process.exit(fail ? 1 : 0);
