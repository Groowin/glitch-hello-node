/* Тақырып: Статика — иін (таразы), екі тіректі көпір, ілінген дене (массалар центрі), көлбеудегі қорап (аударылу / сырғу) */
(function () {
  'use strict';
  const { UI, Kit } = PL, X = PL.X_statics, fmt = UI.fmt, G = X.G, D2R = Math.PI / 180;
  const shell = UI.shell({ title: 'Статика: тепе-теңдік', sub: 'Күш моменті · реакциялар · массалар центрі · орнықтылық · 10-сынып' });
  const eng = UI.boot(shell, { skyTop: [0.42, 0.6, 0.84], skyBot: [0.84, 0.9, 0.95], fogK: 0.004 });
  window.__eng = eng;
  const M = Kit.meshes(eng), ground = Kit.ground(eng, M, 4000, '#7c9470'), scenery = Kit.natureAuto(eng, M, { seed: 23 });
  scenery.update(1, [0, 0, 0], { x0: -6, x1: 6, zFront: 5, zBack: -5 });
  const P = { mode: 'lever', Mb: 2, xp: 2.0, m1: 3, x1: 0.6, m2: 1.5, x2: 3.4, mL: 60, xL: 2.0, pin: 'B', th: 25, w: 0.6, H: 1.0, mu: 0.7, scale: 1 };
  const rgb = PL.rgb, cube = (m) => 0.22 + 0.11 * Math.cbrt(m);
  const objs = { lever: [], bridge: [], hang: [], tip: [] };
  const add = (mode, geo, o) => { const ob = eng.add(geo, o); objs[mode].push(ob); return ob; };
  const lab = (mode, cls) => { const l = eng.label('', [0, 0, 0], cls || 'sm'); objs[mode].push(l); return l; };
  const arr = (hex) => Kit.arrow(eng, M, hex);

  /* ================= 1. ИІН ================= */
  const LB = 4, FH = 0.9;
  const fulc = add('lever', M.cone, { color: rgb('#8b8e93'), spec: 0.1 }), beam = add('lever', M.box, { color: rgb('#c9a56a'), spec: 0.2 });
  const ldA = add('lever', M.box, { color: rgb('#d96a6a'), spec: 0.4, shin: 40 }), ldB = add('lever', M.box, { color: rgb('#4f8cff'), spec: 0.4, shin: 40 });
  const ticks = []; for (let i = 0; i <= 8; i++) ticks.push(add('lever', M.box, { color: rgb('#6d5a3a'), shadow: false }));
  const lLa = lab('lever'), lLb = lab('lever'), lLf = lab('lever', 'n');

  /* ================= 2. КӨПІР ================= */
  const BA = 0.4, BB = 4.6, BL = 5, BM = 20;
  const brBeam = add('bridge', M.box, { color: rgb('#c9a56a'), spec: 0.2 }), brSa = add('bridge', M.box, { color: rgb('#8b8e93'), spec: 0.1 }), brSb = add('bridge', M.box, { color: rgb('#8b8e93'), spec: 0.1 });
  const brLoad = add('bridge', M.box, { color: rgb('#d96a6a'), spec: 0.4, shin: 40 });
  const aNa = arr('#2f9a6a'), aNb = arr('#2f9a6a'), aW = arr('#c84a4a'), aWb = arr('#c84a4a');
  [aNa, aNb, aW, aWb].forEach((a) => a.show(false));
  const lNa = lab('bridge', 'n'), lNb = lab('bridge', 'n'), lW = lab('bridge'), lWb = lab('bridge');

  /* ================= 3. ІЛІНГЕН Т-ПЛАСТИНА ================= */
  const TS = X.tShape(0.8, 0.2, 0.2, 0.6), SIG = 5, com = X.comRects(TS, SIG), body = { m: com.m, cx: com.x, cy: com.y, I: X.inertiaRects(TS, SIG) };
  const PINS = { A: { x: -0.35, y: 0.75 }, B: { x: 0, y: 0.05 }, C: { x: 0.3, y: 0.7 } }, P0 = [0, 2.4];
  const board = add('hang', M.box, { color: rgb('#d8cfb8'), spec: 0.05 });
  const plate = [add('hang', M.box, { color: rgb('#4f8cff'), spec: 0.3, shin: 30 }), add('hang', M.box, { color: rgb('#6a9bff'), spec: 0.3, shin: 30 })];
  const pinO = add('hang', M.cyl, { color: rgb('#2e3238'), spec: 0.3 }), plumb = add('hang', M.box, { color: rgb('#2e3238'), shadow: false }), comO = add('hang', M.sphere, { color: rgb('#d96a6a'), emis: [0.2, 0.05, 0.05], shadow: false });
  const lComH = lab('hang', 'n'), lPinH = lab('hang');
  let hst = X.hangInit(0.9), hCtl = 0;

  /* ================= 4. ҚОРАП ЕҢІСТЕ ================= */
  const rampMesh = eng.mesh(PL.Geo.prism([[0, 0], [1, 0], [0, 1]], 1.4), true), ramp = eng.add(rampMesh, { color: rgb('#a88f6a'), spec: 0.05 }); objs.tip.push(ramp);
  const crate = add('tip', M.box, { color: rgb('#d9a03a'), spec: 0.3, shin: 30 }), crateTop = add('tip', M.box, { color: rgb('#ffffff'), alpha: 0.18, shadow: false });
  const comT = add('tip', M.sphere, { color: rgb('#d96a6a'), emis: [0.2, 0.05, 0.05], shadow: false }), line = add('tip', M.box, { color: rgb('#2e3238'), shadow: false }), corner = add('tip', M.sphere, { color: rgb('#2f6fd8'), shadow: false });
  const lTc = lab('tip', 'n'), lTk = lab('tip');
  let tst = null, tShift = 0, tVel = 0, tRegime = 'stay', tT = 0, tRun = false;

  /* ================= интерфейс ================= */
  const chipT = UI.chip(shell.hud, '', 'big'), chipS = UI.chip(shell.hud, '');
  const pnl = shell.panel, sM = UI.section(pnl, 'Тәжірибе');
  UI.segment(sM, [['lever', 'Иін'], ['bridge', 'Көпір'], ['hang', 'Ілінген дене'], ['tip', 'Қорап']], P.mode, (k) => { P.mode = k; refresh(); });
  const gLev = UI.section(pnl, 'Иін (таразы): арқалық 4 м');
  UI.slider(gLev, { label: 'Арқалықтың массасы', min: 0, max: 6, step: 0.5, value: P.Mb, unit: 'кг', onInput: (v) => { P.Mb = v; lReset(); } });
  const slXp = UI.slider(gLev, { label: 'Тірек орны (сол шеттен)', min: 0.5, max: 3.5, step: 0.01, value: P.xp, unit: 'м', onInput: (v) => { P.xp = v; lReset(); } });
  UI.slider(gLev, { label: 'Сол жүк m₁', min: 0, max: 8, step: 0.5, value: P.m1, unit: 'кг', onInput: (v) => { P.m1 = v; lReset(); } });
  UI.slider(gLev, { label: 'Сол жүктің орны', min: 0.1, max: 3.9, step: 0.05, value: P.x1, unit: 'м', onInput: (v) => { P.x1 = v; lReset(); } });
  UI.slider(gLev, { label: 'Оң жүк m₂', min: 0, max: 8, step: 0.5, value: P.m2, unit: 'кг', onInput: (v) => { P.m2 = v; lReset(); } });
  UI.slider(gLev, { label: 'Оң жүктің орны', min: 0.1, max: 3.9, step: 0.05, value: P.x2, unit: 'м', onInput: (v) => { P.x2 = v; lReset(); } });
  UI.buttons(gLev, [{ text: '⚖ Тіректі теңестіру', cls: 'pri', onClick: () => { const x = X.leverBalancePivot(lp()); P.xp = Math.min(3.5, Math.max(0.5, x)); slXp.set(P.xp); lReset(); } }]);
  const gBr = UI.section(pnl, 'Екі тіректі көпір: арқалық 5 м, 20 кг');
  UI.slider(gBr, { label: 'Жүк массасы', min: 0, max: 150, step: 5, value: P.mL, unit: 'кг', onInput: (v) => { P.mL = v; } });
  UI.slider(gBr, { label: 'Жүктің орны (сол шеттен)', min: 0, max: 5, step: 0.05, value: P.xL, unit: 'м', onInput: (v) => { P.xL = v; } });
  const gHg = UI.section(pnl, 'Ілінген Т-пластина (біртекті)');
  const pinWrap = document.createElement('div'); pinWrap.className = 'ctl'; pinWrap.innerHTML = '<div class="row"><span>Ілу нүктесі</span></div>'; gHg.append(pinWrap);
  UI.segment(pinWrap, [['A', 'A (жоғары сол)'], ['B', 'B (аяқ ұшы)'], ['C', 'C (жоғары оң)']], P.pin, (k) => { P.pin = k; hReset(); });
  UI.buttons(gHg, [{ text: '↺ Қайта түрту', onClick: () => hReset() }]);
  UI.note(gHg, 'Ауа кедергісі салдарынан дене тоқтайды: массалар центрі әрқашан ілу нүктесінің дәл астына келеді. B нүктесінде дене алдымен аударылып, содан кейін ғана тоқтайды.');
  const gTp = UI.section(pnl, 'Көлбеу жазықтықтағы қорап');
  UI.slider(gTp, { label: 'Еңіс бұрышы θ', min: 5, max: 45, step: 1, value: P.th, unit: '°', onInput: (v) => { P.th = v; tReset(); } });
  UI.slider(gTp, { label: 'Қораптың табан ені w', min: 0.3, max: 1.2, step: 0.05, value: P.w, unit: 'м', onInput: (v) => { P.w = v; tReset(); } });
  UI.slider(gTp, { label: 'Қораптың биіктігі H', min: 0.3, max: 1.6, step: 0.05, value: P.H, unit: 'м', onInput: (v) => { P.H = v; tReset(); } });
  UI.slider(gTp, { label: 'Үйкеліс коэффициенті μ', min: 0.1, max: 1.2, step: 0.05, value: P.mu, unit: '', onInput: (v) => { P.mu = v; tReset(); } });
  const tbtn = UI.buttons(gTp, [{ id: 'go', text: '▶ Іске қосу', cls: 'pri', onClick: () => { tReset(); tRun = true; } }, { text: '↺ Бастапқы күй', onClick: () => tReset() }]);
  const sp = document.createElement('div'); sp.className = 'ctl'; sp.innerHTML = '<div class="row"><span>Уақыт жылдамдығы</span></div>'; gTp.append(sp);
  UI.segment(sp, [[0.25, '0.25×'], [0.5, '0.5×'], [1, '1×'], [2, '2×']], 1, (k) => { P.scale = Number(k); });

  const sTL = UI.section(pnl, 'Теория'), roTL = UI.readout(sTL, [['a', 'Сол жақ момент', 'Н·м'], ['b', 'Оң жақ момент', 'Н·м'], ['c', 'Теңестіретін тірек x*', 'м', true], ['d', 'Тірек реакциясы Σmg', 'Н']]);
  const sXL = UI.section(pnl, 'Тәжірибе (иін)'), roXL = UI.readout(sXL, [['a', 'Бұрыш φ', '°', true], ['b', 'Күйі', '']]);
  const sTB = UI.section(pnl, 'Теория'), roTB = UI.readout(sTB, [['a', 'Сол тірек реакциясы N_A', 'Н', true], ['b', 'Оң тірек реакциясы N_B', 'Н', true], ['c', 'Жалпы салмақ', 'Н']]);
  const sXB = UI.section(pnl, 'Тексеру'), roXB = UI.readout(sXB, [['a', 'ΣF (тік)', 'Н'], ['b', 'ΣM (A тірегіне қатысты)', 'Н·м'], ['c', 'ΣM (B тірегіне қатысты)', 'Н·м'], ['d', 'Күйі', '']]);
  const sTH = UI.section(pnl, 'Теория'), roTH = UI.readout(sTH, [['a', 'Массалар центрі (пластина жүйесінде)', 'м'], ['b', 'Тепе-теңдік бұрышы ψ*', '°', true], ['c', 'Кіші тербеліс периоды T', 'с'], ['d', 'Массасы · I_COM', '']]);
  const sXH = UI.section(pnl, 'Тәжірибе (ілінген дене)'), roXH = UI.readout(sXH, [['a', 'Қазіргі бұрыш ψ', '°'], ['b', 'COM-тың тіктен ауытқуы', 'м', true]]);
  const sTT = UI.section(pnl, 'Теория'), roTT = UI.readout(sTT, [['a', 'β = arctg(w/H)', '°'], ['b', 'arctg μ', '°'], ['c', 'Болжам', '', true]]);
  const sXT = UI.section(pnl, 'Тәжірибе (қорап)'), roXT = UI.readout(sXT, [['a', 'Аудару бұрышы φ', '°'], ['b', 'COM − тірек қыры (көлденең)', 'м'], ['c', 'Нәтиже', '', true]]);
  UI.theory(pnl, 'Формулалар мен идея', `
    <p><b>Күш моменті</b> <span class="fm">M = F·d</span>, d — күштің иіні (айналу осінен күштің әсер сызығына дейінгі қашықтық). Дененің тепе-теңдігі: <span class="fm">ΣF = 0</span> және <span class="fm">ΣM = 0</span>.</p>
    <p><b>Иін:</b> <span class="fm">m₁g·d₁ = m₂g·d₂</span>. Арқалықтың өз салмағы ортасында әсер етеді. Тірек жүйенің массалар центрінде болса, иін тепе-теңдікте: <span class="fm">x* = ${UI.frac('Σ mᵢxᵢ', 'Σ mᵢ')}</span>.</p>
    <p><b>Екі тіректі көпір:</b> A тірегі айналасындағы моменттер: <span class="fm">N_B·(b − a) = Σ wᵢ(xᵢ − a)</span>, ал <span class="fm">N_A + N_B = Σ wᵢ</span>. Жүк қай тірекке жақын болса, сол тірек көбірек жүктеледі. Реакция теріс болса — арқалық сол тіректен көтеріледі.</p>
    <p><b>Массалар центрі:</b> <span class="fm">x_c = ${UI.frac('Σ mᵢxᵢ', 'Σ mᵢ')}</span>. Ілінген дене тек COM ілу нүктесінің дәл астында тұрғанда тоқтайды, өйткені сонда ауырлық күшінің моменті нөлге тең. Кіші тербеліс периоды <span class="fm">T = 2π√(${UI.frac('I', 'm·g·d')})</span>, мұндағы I — ілу нүктесі айналасындағы инерция моменті (Штейнер: I = I_COM + m·d²).</p>
    <p><b>Орнықтылық:</b> қорап көлбеуде COM-тың тік проекциясы тірек табанынан (төменгі қыры) асып кетсе аударылады: <span class="fm">tg θ &gt; w/H</span>. Ал <span class="fm">tg θ &gt; μ</span> болса, сырғиды. Қайсысы алдымен орындалса, сол болады.</p>
    <p>Модельде үйкеліс кулондық, тіреу нүктесі сырғымайды деп алынған; қорап — біртекті тік төртбұрышты.</p>`);

  /* ================= жалпы ================= */
  function frame(cx, cy, halfW, halfH, yaw, pitch) {
    const asp = (eng.cssW || 900) / (eng.cssH || 600), tf = Math.tan(eng.fov / 2), d = Math.max(halfW / (tf * Math.min(asp, 1.4)), halfH / tf);
    eng.flyTo([cx, cy, 0], d, yaw, pitch);
  }
  function refresh() {
    ['lever', 'bridge', 'hang', 'tip'].forEach((k) => objs[k].forEach((o) => { o.visible = k === P.mode; }));
    if (P.mode !== 'bridge') [aNa, aNb, aW, aWb].forEach((a) => a.show(false));
    gLev.style.display = sTL.style.display = sXL.style.display = P.mode === 'lever' ? '' : 'none';
    gBr.style.display = sTB.style.display = sXB.style.display = P.mode === 'bridge' ? '' : 'none';
    gHg.style.display = sTH.style.display = sXH.style.display = P.mode === 'hang' ? '' : 'none';
    gTp.style.display = sTT.style.display = sXT.style.display = P.mode === 'tip' ? '' : 'none';
    if (P.mode === 'lever') { lReset(); frame(0, 1.3, 3.0, 1.6, 0.12, 0.12); }
    if (P.mode === 'bridge') frame(0, 1.2, 3.5, 1.6, 0.12, 0.12);
    if (P.mode === 'hang') { hReset(); frame(0, 2.1, 1.25, 1.4, 0.1, 0.08); }
    if (P.mode === 'tip') { tReset(); frame(0, 1.5, 3.4, 2.3, 0.2, 0.15); }
    eng.snapCamera();
  }

  /* ---- иін ---- */
  const lp = () => ({ M: P.Mb, Lb: LB, xp: P.xp, loads: [{ m: P.m1, x: P.x1 }, { m: P.m2, x: P.x2 }], c: 0, g: G, phiMax: 0.28 });
  let lst = X.leverInit(0);
  function lReset() { lst = X.leverInit(0); }
  function leverMoments() {
    const L = P.xp, R = LB - P.xp; let ml = P.Mb * L * L / (2 * LB), mr = P.Mb * R * R / (2 * LB);
    [[P.m1, P.x1], [P.m2, P.x2]].forEach(([m, x]) => { if (x < L) ml += m * (L - x); else mr += m * (x - L); });
    return [ml * G, mr * G];
  }
  function poseLever(dt) {
    const p = lp(); p.c = 0.9 * X.leverInertia(p);
    if (dt > 0) X.leverStep(lst, p, dt);
    const phi = lst.phi, u = [Math.cos(phi), Math.sin(phi)], n = [-u[1], u[0]], pv = [P.xp - LB / 2, FH + 0.06];
    const at = (x, off) => [pv[0] + (x - P.xp) * u[0] + n[0] * off, pv[1] + (x - P.xp) * u[1] + n[1] * off, 0];
    const c = at(LB / 2, 0); beam.pos = c; beam.scale = [LB, 0.12, 0.5]; beam.euler = [0, 0, phi];
    fulc.pos = [pv[0], FH / 2, 0]; fulc.scale = [0.34, FH, 0.34];
    ticks.forEach((t_, i) => { t_.pos = at(i * 0.5, 0.0); t_.scale = [0.02, 0.125, 0.52]; t_.euler = [0, 0, phi]; });
    [[ldA, P.m1, P.x1, lLa, 'm₁'], [ldB, P.m2, P.x2, lLb, 'm₂']].forEach(([o, m, x, l, nm]) => {
      const s = cube(m); o.visible = m > 0; o.pos = at(x, 0.06 + s / 2); o.scale = [s, s, s]; o.euler = [0, 0, phi];
      l.visible = m > 0; const q = at(x, 0.06 + s + 0.22); l.pos = q; l.set(`${nm} = ${fmt(m, 1)} кг · d = ${fmt(Math.abs(x - P.xp), 2)} м`);
    });
    lLf.pos = [pv[0], 0.12, 0.3]; lLf.set(`тірек: ${fmt(P.xp, 2)} м`);
    const [ml, mr] = leverMoments(), mt = X.leverTorque0(p);
    roTL.set('a', fmt(ml, 2)); roTL.set('b', fmt(mr, 2)); roTL.set('c', fmt(X.leverBalancePivot(p), 3)); roTL.set('d', fmt(X.leverTotalMass(p) * G, 1));
    roXL.set('a', fmt(phi / D2R, 1)); roXL.set('b', Math.abs(mt) < 1e-6 ? 'тепе-теңдік' : mt > 0 ? 'сол жақ түседі' : 'оң жақ түседі');
    chipT.set(`ΣM = <b>${fmt(mt, 2)}</b> Н·м`); chipS.set(`сол <b>${fmt(ml, 2)}</b> · оң <b>${fmt(mr, 2)}</b> Н·м`);
  }

  /* ---- көпір ---- */
  function poseBridge() {
    const wx = (x) => x - BL / 2, w = P.mL * G, Wb = BM * G, R = X.bridgeReactions(BA, BB, BL, Wb, [{ w, x: P.xL }]);
    brBeam.pos = [0, 1.0, 0]; brBeam.scale = [BL, 0.2, 0.6];
    brSa.pos = [wx(BA), 0.45, 0]; brSa.scale = [0.36, 0.9, 0.5]; brSb.pos = [wx(BB), 0.45, 0]; brSb.scale = [0.36, 0.9, 0.5];
    const s = cube(P.mL), top = 1.1; brLoad.visible = P.mL > 0; brLoad.pos = [wx(P.xL), top + s / 2, 0]; brLoad.scale = [s, s, s];
    const k = 0.0015, len = (f) => Math.max(0, Math.abs(f)) * k;
    const up = (a, x, f) => { if (f < 0) { a.set([x, 1.2, 0.55], [0, -len(f), 0], 0.04); } else a.set([x, 0.05, 0.55], [0, len(f), 0], 0.04); };
    up(aNa, wx(BA), R.Na); up(aNb, wx(BB), R.Nb);
    lNa.pos = [wx(BA), 0.05 + len(R.Na) + 0.2, 0.55]; lNa.set(`N_A = ${fmt(R.Na, 1)} Н`); lNb.pos = [wx(BB), 0.05 + len(R.Nb) + 0.2, 0.55]; lNb.set(`N_B = ${fmt(R.Nb, 1)} Н`);
    if (P.mL > 0) { aW.show(true); aW.set([wx(P.xL), top + s + len(w), 0], [0, -len(w), 0], 0.04); lW.visible = true; lW.pos = [wx(P.xL), top + s + len(w) + 0.2, 0]; lW.set(`${fmt(w, 0)} Н`); } else { aW.show(false); lW.visible = false; }
    aWb.set([0, 1.1 + len(Wb), 0.4], [0, -len(Wb), 0], 0.04); lWb.pos = [0, 1.1 + len(Wb) + 0.2, 0.4]; lWb.set(`арқалық ${fmt(Wb, 0)} Н`);
    roTB.set('a', fmt(R.Na, 1)); roTB.set('b', fmt(R.Nb, 1)); roTB.set('c', fmt(w + Wb, 1));
    const sF = R.Na + R.Nb - (w + Wb), mA = R.Nb * (BB - BA) - (w * (P.xL - BA) + Wb * (BL / 2 - BA)), mB = -R.Na * (BB - BA) + (w * (BB - P.xL) + Wb * (BB - BL / 2));
    roXB.set('a', fmt(sF, 3)); roXB.set('b', fmt(mA, 3)); roXB.set('c', fmt(mB, 3));
    const lift = R.Na < 0 || R.Nb < 0; roXB.set('d', lift ? 'арқалық көтеріледі!' : 'тепе-теңдік');
    chipT.set(`N_A = <b>${fmt(R.Na, 0)}</b> Н &nbsp; N_B = <b>${fmt(R.Nb, 0)}</b> Н`); chipS.set(`Σ = ${fmt(R.Na + R.Nb, 0)} Н = ${fmt(w + Wb, 0)} Н`);
  }

  /* ---- ілінген дене ---- */
  const pinOf = () => PINS[P.pin];
  function hReset() { hst = X.hangInit(0.9); hCtl = 0; }
  function poseHang(dt) {
    const pin = pinOf(), I = X.hangInertia(body, pin), d = Math.hypot(body.cx - pin.x, body.cy - pin.y), cc = 2 * 0.15 * Math.sqrt(I * body.m * G * d);
    if (dt > 0) X.hangStep(hst, body, pin, dt, cc, G);
    const ps = hst.psi, c = Math.cos(ps), s = Math.sin(ps), W = (px, py) => [P0[0] + (px - pin.x) * c - (py - pin.y) * s, P0[1] + (px - pin.x) * s + (py - pin.y) * c];
    board.pos = [0, 2.1, -0.3]; board.scale = [2.1, 2.5, 0.05];
    TS.forEach((r, i) => { const q = W((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2); plate[i].pos = [q[0], q[1], 0.01]; plate[i].scale = [r.x1 - r.x0, r.y1 - r.y0, 0.06]; plate[i].euler = [0, 0, ps]; });
    pinO.pos = [P0[0], P0[1], -0.12]; pinO.R = PL.rotYto([0, 0, 1]); pinO.scale = [0.05, 0.3, 0.05];
    plumb.pos = [P0[0], P0[1] - 1.1, 0.06]; plumb.scale = [0.012, 2.2, 0.01];
    const q = W(body.cx, body.cy); comO.pos = [q[0], q[1], 0.1]; comO.scale = [0.07, 0.07, 0.07];
    lComH.pos = [q[0] + 0.28, q[1], 0.1]; lComH.set('масса центрі'); lPinH.pos = [P0[0] - 0.3, P0[1] + 0.12, 0.1]; lPinH.set('ілу нүктесі');
    const eq = X.hangEquilibrium(body, pin), off = q[0] - P0[0];
    roTH.set('a', `(${fmt(body.cx, 3)}; ${fmt(body.cy, 3)})`); roTH.set('b', fmt(eq / D2R, 1)); roTH.set('c', fmt(X.hangSmallPeriod(body, pin, G), 3)); roTH.set('d', `${fmt(body.m, 2)} кг · ${fmt(body.I, 4)}`);
    roXH.set('a', fmt(ps / D2R, 1)); roXH.set('b', fmt(off, 4));
    chipT.set(`ψ = <b>${fmt(ps / D2R, 1)}</b>°`); chipS.set(`COM тіктен <b>${fmt(Math.abs(off) * 100, 1)}</b> см ауытқыған`);
  }

  /* ---- қорап ---- */
  function tReset() { tst = X.tipInit(0); tShift = 0; tVel = 0; tT = 0; tRun = false; tRegime = X.boxRegime(P.th * D2R, P.w, P.H, P.mu, 0); }
  function poseTip(dt) {
    const th = P.th * D2R, w = P.w, H = P.H, dir = [Math.cos(th), -Math.sin(th)], nor = [Math.sin(th), Math.cos(th)];
    if (tRun && dt > 0) {
      tT += dt;
      if (tRegime === 'tip') X.tipStep(tst, { m: 1, w, H, th, g: G, c: 0.0 }, dt);
      else if (tRegime === 'slide') { const a = X.slideAccel(th, P.mu, G), lim = 2.15; let rem = dt; while (rem > 1e-9) { const h = Math.min(rem, 0.005); tVel += a * h; tShift += tVel * h; if (tShift >= lim) { tShift = lim; tVel = 0; } rem -= h; } }
      if (tRegime === 'stay') tRun = false;
    }
    const O = [0, 2.2 * Math.sin(th)], A = [O[0] - 2.2 * dir[0], O[1] - 2.2 * dir[1]], B = [O[0] + 2.2 * dir[0], O[1] + 2.2 * dir[1]];
    eng.updateMesh(rampMesh, PL.Geo.prism([[A[0], 0], [B[0], 0], [A[0], A[1]]], 1.4)); ramp.pos = [0, 0, 0]; ramp.scale = [1, 1, 1];
    const phi = tst.phi, c = Math.cos(-phi), s = Math.sin(-phi), cx = -w / 2, cy = H / 2, rx = cx * c - cy * s, ry = cx * s + cy * c;
    const base = [O[0] + tShift * dir[0], O[1] + tShift * dir[1]], C = [base[0] + rx * dir[0] + ry * nor[0], base[1] + rx * dir[1] + ry * nor[1]];
    crate.pos = [C[0], C[1], 0]; crate.scale = [w, H, 0.8]; crate.euler = [0, 0, -(th + phi)]; crateTop.pos = [C[0], C[1], 0]; crateTop.scale = [w * 1.01, H * 1.01, 0.81]; crateTop.euler = [0, 0, -(th + phi)];
    comT.pos = [C[0], C[1], 0.45]; comT.scale = [0.08, 0.08, 0.08];
    line.pos = [C[0], C[1] / 2, 0.45]; line.scale = [0.015, C[1], 0.012]; corner.pos = [base[0], base[1], 0.45]; corner.scale = [0.07, 0.07, 0.07];
    lTc.pos = [C[0] + 0.55, C[1] + 0.45, 0.45]; lTc.set('масса центрі'); lTk.pos = [base[0] + 0.4, base[1] - 0.12, 0.45]; lTk.set('тірек қыры');
    const be = Math.atan(w / H), com_x = X.tipComX(w, H, th, phi) - 0;
    roTT.set('a', fmt(be / D2R, 1)); roTT.set('b', fmt(Math.atan(P.mu) / D2R, 1)); roTT.set('c', tRegime === 'slide' ? 'сырғиды (tgθ > μ, μ < w/H)' : tRegime === 'tip' ? 'аударылады (θ > β)' : 'тұрады (θ < β және tgθ ≤ μ)');
    roXT.set('a', fmt(phi / D2R, 1)); roXT.set('b', fmt(com_x, 3)); roXT.set('c', tRegime === 'tip' ? (tst.fallen ? 'аударылды' : tRun ? 'аударылуда…' : 'аударылады') : tRegime === 'slide' ? (tRun ? `сырғиды: ${fmt(tShift, 2)} м` : 'сырғиды') : 'тұрады');
    chipT.set(`θ = <b>${fmt(P.th, 0)}</b>° &nbsp; β = <b>${fmt(be / D2R, 1)}</b>°`); chipS.set(tT > 0 ? `t = <b>${fmt(tT, 2)}</b> с` : 'COM проекциясы тірек қырынан асса, қорап аударылады');
  }

  eng.onFrame = (dt) => {
    const d = Math.min(dt, 0.1) * P.scale;
    if (P.mode === 'lever') poseLever(dt); else if (P.mode === 'bridge') poseBridge(); else if (P.mode === 'hang') poseHang(Math.min(dt, 0.1)); else poseTip(d);
    eng.shadowCenter = [0, 1, 0]; eng.shadowRadius = 9;
  };
  window.__sta = { P, get lst() { return lst; }, get hst() { return hst; }, get tst() { return tst; }, get tShift() { return tShift; }, get tRegime() { return tRegime; }, body, refresh, lp, run() { tReset(); tRun = true; }, setMode(m) { P.mode = m; refresh(); }, hReset, lReset, tReset };
  refresh(); eng.start();
})();
