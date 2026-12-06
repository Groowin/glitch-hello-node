/* Тақырып: Жұмыс, қуат және энергия — көлбеу жазық (үйкеліс), тегіс шұңқыр, көтергіш (ПӘК) */
(function () {
  'use strict';
  const { UI, Kit } = PL, X = PL.X_energy, fmt = UI.fmt, D2R = Math.PI / 180, g = X.G0;
  const shell = UI.shell({ title: 'Жұмыс, қуат және энергия', sub: 'Ek, Ep, үйкеліс жұмысы · ПӘК · 9–10-сынып' });
  const eng = UI.boot(shell, { skyTop: [0.42, 0.6, 0.84], skyBot: [0.84, 0.9, 0.95], fogK: 0.004 });
  window.__eng = eng;
  const M = Kit.meshes(eng), ground = Kit.ground(eng, M, 4000, '#7c9470'), scenery = Kit.natureAuto(eng, M, { seed: 11 });
  const P = { mode: 'slide', h: 5, alpha: 30, mu: 0.2, m: 3, c: 0.2, x0: 4, lm: 120, lh: 12, lv: 0.6, eta: 0.8, scale: 1 };
  let running = false, t = 0, fit = { cs: 1, tEnd: 10 }, mea = {};
  let st = { s: 0, v: 0, Q: 0 }, bw = { x: 0, xd: 0 }, lf = { y: 0, Eu: 0, Em: 0 }, E0 = 1;

  /* ---------- нысандар ---------- */
  const hill = eng.add(eng.mesh(PL.Geo.box(1, 1, 1), true), { color: PL.rgb('#a89a82'), spec: 0.05, shin: 8 });
  const hillMesh = hill.mesh;
  const slab = eng.add(M.box, { color: PL.rgb('#8e8a80'), spec: 0.04, shadow: true });
  const crate = eng.add(M.box, { color: PL.rgb('#c98a4b'), spec: 0.2, shin: 20 }), lid = eng.add(M.box, { color: PL.rgb('#dcaa70'), spec: 0.2 });
  const hRuler = eng.add(M.box, { color: PL.rgb('#3d4650'), shadow: false }), hTicks = []; for (let i = 0; i < 12; i++) hTicks.push({ o: eng.add(M.box, { color: PL.rgb('#3d4650'), shadow: false }), l: eng.label('', [0, 0, 0], 'sm') });
  const lCart = eng.label('', [0, 0, 0], 'f'), lStop = eng.label('', [0, 0, 0], 'v'), lTop = eng.label('', [0, 0, 0], 'n');
  const stopPost = eng.add(M.box, { color: PL.rgb('#e0a33a'), shadow: false, emis: [0.18, 0.12, 0.02] });
  /* шұңқыр */
  const wire = eng.add(eng.mesh({ pos: new Float32Array(0), nor: new Float32Array(0), idx: new Uint32Array(0) }, true), { color: PL.rgb('#6d7480'), spec: 0.5, shin: 40 });
  const posts = [0, 1].map(() => eng.add(M.box, { color: PL.rgb('#8e8a80'), spec: 0.05 })), base = eng.add(M.box, { color: PL.rgb('#8e8a80'), spec: 0.05 });
  const bead = eng.add(M.sphere, { color: PL.rgb('#4f8cff'), spec: 0.7, shin: 60 });
  const lvl = eng.add(M.box, { color: PL.rgb('#e0a33a'), shadow: false, alpha: 0.7, emis: [0.2, 0.14, 0.02] }), lBead = eng.label('', [0, 0, 0], 'f'), lLvl = eng.label('', [0, 0, 0], 'v');
  /* көтергіш */
  const frame = [0, 1].map(() => eng.add(M.box, { color: PL.rgb('#6e7a8a'), spec: 0.2 })), beam = eng.add(M.box, { color: PL.rgb('#6e7a8a'), spec: 0.2 });
  const motor = eng.add(M.box, { color: PL.rgb('#d96a6a'), spec: 0.4, shin: 30 }), pulley = eng.add(M.cyl, { color: PL.rgb('#c9ced4'), spec: 0.5 }), rope = eng.add(M.box, { color: PL.rgb('#3d3a34'), shadow: false });
  const lCrate = eng.label('', [0, 0, 0], 'f'), lMot = eng.label('', [0, 0, 0], 'n');
  const slideObjs = [hill, slab, crate, lid, hRuler, stopPost, ...hTicks.map((q) => q.o)], bowlObjs = [wire, ...posts, base, bead, lvl], liftObjs = [...frame, beam, motor, pulley, rope, crate, lid];

  /* ---------- интерфейс ---------- */
  const chipT = UI.chip(shell.hud, '', 'big');
  const chipE = UI.chip(shell.hud, '<div class="eb"><i class="k"></i><i class="p"></i><i class="q"></i></div><div class="ev"><span class="ck">Ek <b></b></span><span class="cp">Ep <b></b></span><span class="cq">Q <b></b></span></div>');
  const eK = chipE.el.querySelector('.k'), eP = chipE.el.querySelector('.p'), eQ = chipE.el.querySelector('.q'), evs = chipE.el.querySelectorAll('.ev b');
  const pnl = shell.panel, sM = UI.section(pnl, 'Тәжірибе');
  UI.segment(sM, [['slide', 'Көлбеу жазық'], ['bowl', 'Шұңқыр'], ['lift', 'Көтергіш']], P.mode, (k) => { P.mode = k; sync(); refresh(); });
  const gS = UI.section(pnl, 'Көлбеу жазық және жол (үйкеліспен)');
  UI.slider(gS, { label: 'Биіктік h', min: 1, max: 10, step: 0.5, value: P.h, unit: 'м', onInput: (v) => { P.h = v; refresh(); } });
  UI.slider(gS, { label: 'Еңіс бұрышы α', min: 10, max: 60, step: 1, value: P.alpha, unit: '°', onInput: (v) => { P.alpha = v; refresh(); } });
  UI.slider(gS, { label: 'Үйкеліс коэффициенті μ', min: 0.05, max: 0.6, step: 0.01, value: P.mu, unit: '', onInput: (v) => { P.mu = v; refresh(); } });
  UI.slider(gS, { label: 'Дененің массасы m', min: 1, max: 10, step: 0.5, value: P.m, unit: 'кг', onInput: (v) => { P.m = v; refresh(); } });
  const gB = UI.section(pnl, 'Тегіс шұңқыр (y = c·x²)');
  UI.slider(gB, { label: 'Бастапқы ауытқу x₀', min: 1, max: 6, step: 0.25, value: P.x0, unit: 'м', onInput: (v) => { P.x0 = v; refresh(); } });
  UI.slider(gB, { label: 'Шұңқыр қисықтығы c', min: 0.08, max: 0.5, step: 0.01, value: P.c, unit: '1/м', onInput: (v) => { P.c = v; refresh(); } });
  UI.slider(gB, { label: 'Дененің массасы m', min: 0.5, max: 5, step: 0.5, value: P.m, unit: 'кг', onInput: (v) => { P.m = v; refresh(); } });
  const gL = UI.section(pnl, 'Көтергіш (тұрақты жылдамдық)');
  UI.slider(gL, { label: 'Жүктің массасы m', min: 20, max: 500, step: 10, value: P.lm, unit: 'кг', onInput: (v) => { P.lm = v; refresh(); } });
  UI.slider(gL, { label: 'Көтеру биіктігі h', min: 2, max: 30, step: 1, value: P.lh, unit: 'м', onInput: (v) => { P.lh = v; refresh(); } });
  UI.slider(gL, { label: 'Көтеру жылдамдығы v', min: 0.2, max: 2, step: 0.1, value: P.lv, unit: 'м/с', onInput: (v) => { P.lv = v; refresh(); } });
  UI.slider(gL, { label: 'Қозғалтқыштың ПӘК-і η', min: 0.4, max: 1, step: 0.05, value: P.eta, unit: '', onInput: (v) => { P.eta = v; refresh(); } });
  const sC = UI.section(pnl, 'Басқару');
  const btn = UI.buttons(sC, [{ id: 'go', text: '▶ Іске қосу', cls: 'pri', onClick: () => { if (t > 0 && !running && !done()) { running = true; setBtn(); } else if (done() || t === 0) { refresh(); running = true; setBtn(); } else { running = !running; setBtn(); } } }, { text: '↺ Бастапқы күй', onClick: () => refresh() }]);
  const sp = document.createElement('div'); sp.className = 'ctl'; sp.style.marginTop = '12px'; sp.innerHTML = '<div class="row"><span>Уақыт жылдамдығы</span></div>'; sC.append(sp);
  UI.segment(sp, [[0.25, '0.25×'], [0.5, '0.5×'], [1, '1×'], [2, '2×']], 1, (k) => { P.scale = Number(k); });
  const note = UI.note(sC, '');
  const sT = UI.section(pnl, 'Теория'), roT = UI.readout(sT, [['a', '', ' ', true], ['b', '', ' '], ['c', '', ' '], ['d', '', ' ']]);
  const sX = UI.section(pnl, 'Тәжірибе (сандық модель)'), roX = UI.readout(sX, [['a', '', ' ', true], ['b', '', ' '], ['c', '', ' '], ['d', '', ' ']]);
  const LAB = {
    slide: { T: ['Еңіс етегіндегі жылдамдық v', 'Еңіс бойымен өту уақыты', 'Көлденең жолдағы тоқтау жолы s', 'Үйкеліс жұмысы (барлығы) = mgh'], U: ['м/с', 'с', 'м', 'Дж'] },
    bowl: { T: ['Түбіндегі жылдамдық √(2gh)', 'Дәл период T', 'Кіші тербеліс периоды 2π/√(2cg)', 'Толық энергия E = mgh₀'], U: ['м/с', 'с', 'с', 'Дж'] },
    lift: { T: ['Пайдалы жұмыс A = mgh', 'Пайдалы қуат P = F·v', 'Қозғалтқыш қуаты P/η', 'Жылуға кеткен энергия Q'], U: ['Дж', 'Вт', 'Вт', 'Дж'] },
  }, LABX = {
    slide: ['Етектегі жылдамдық (өлшенген)', 'Өту уақыты (өлшенген)', 'Тоқтау жолы (өлшенген)', 'Ek + Ep + Q (ауытқуы)'], bowl: ['Ең үлкен жылдамдық', 'Период (өлшенген)', 'Энергия ауытқуы |ΔE|/E', 'Жасалған тербеліс саны'], lift: ['Жасалған пайдалы жұмыс', 'Көтеру уақыты', 'Қозғалтқыш жұмсаған энергия', 'Қозғалтқыштың ПӘК-і (өлшенген)'],
  };
  UI.theory(pnl, 'Формулалар мен идея', `
    <p><b>Жұмыс:</b> <span class="fm">A = F·s·cosα</span> Күш орын ауыстыруға перпендикуляр болса жұмыс нөл. <b>Қуат:</b> <span class="fm">P = A/t = F·v</span></p>
    <p><b>Энергия:</b> <span class="fm">Ek = mv²/2 &nbsp; Ep = mgh</span> Үйкеліс жоқта <span class="fm">Ek + Ep = const</span>. Үйкеліс болса, механикалық энергияның кемуі үйкеліс жұмысына тең: <span class="fm">Ek + Ep + Q = mgh₀</span>. Q — жылу (денелердің қызуы).</p>
    <p><b>Көлбеу жазық:</b> <span class="fm">a = g(sinα − μ cosα)</span> Етекте <span class="fm">v² = 2gh(1 − μ·ctgα)</span> Көлденең жолда <span class="fm">s = ${UI.frac('v²', '2μg')} = ${UI.frac('h(1 − μ·ctgα)', 'μ')}</span> Масса жылдамдыққа әсер етпейді (ол қысқарады), бірақ энергия массаға пропорционал. tgα ≤ μ болса, дене сырғымайды.</p>
    <p><b>Шұңқыр:</b> тегіс сымда энергия сақталады: түбінде <span class="fm">v = √(2gh₀)</span>, қарама-қарсы жақта сол биіктікке көтеріледі. Кіші амплитудада период <span class="fm">T = 2π/√(2cg)</span> және амплитудаға байланыссыз; амплитуда өссе, период ұзарады.</p>
    <p><b>ПӘК:</b> <span class="fm">η = A<sub>пайд</sub>/A<sub>толық</sub></span> Көтергіш жүкті тұрақты жылдамдықпен көтергенде F = mg, <span class="fm">A = mgh</span>, ал қозғалтқыш <span class="fm">A/η</span> энергия жұмсайды; айырмасы жылуға кетеді.</p>
    <p>Модель: дене — материалдық нүкте; еңіс пен жол арасындағы бұрыш доғамен тегістелген (жылдамдықтың шамасы сақталады); ауа кедергісі жоқ.</p>`);

  const done = () => (P.mode === 'slide' ? (st.s >= sg().L && st.v === 0) || !X.slideSlides(sp_()) : P.mode === 'lift' ? lf.y >= P.lh - 1e-12 : false);
  function sync() { gS.style.display = P.mode === 'slide' ? '' : 'none'; gB.style.display = P.mode === 'bowl' ? '' : 'none'; gL.style.display = P.mode === 'lift' ? '' : 'none'; }
  function setBtn() { btn.go.textContent = running ? '⏸ Тоқтату' : '▶ Іске қосу'; }
  const sp_ = () => ({ h: P.h, alpha: P.alpha * D2R, mu: P.mu, m: P.m, g }), sg = () => X.slideGeom(sp_());
  const lp = () => ({ m: P.lm, h: P.lh, v: P.lv, eta: P.eta, g });
  function relabel(sec, labels, units) {
    sec.querySelectorAll('table.ro tr').forEach((tr, i) => { tr.children[0].textContent = labels[i]; const u = tr.children[1].querySelector('.u'); if (u) u.textContent = units[i]; });
  }
  const UX = { slide: ['м/с', 'с', 'м', 'Дж'], bowl: ['м/с', 'с', '', 'тербеліс'], lift: ['Дж', 'с', 'Дж', ''] };

  /* ---------- есептеулер ---------- */
  function refresh() {
    running = false; setBtn(); t = 0; mea = {};
    [slideObjs, bowlObjs, liftObjs].forEach((a) => a.forEach((o) => { o.visible = false; })); ({ slide: slideObjs, bowl: bowlObjs, lift: liftObjs })[P.mode].forEach((o) => { o.visible = true; });
    hTicks.forEach((q) => { q.l.visible = false; }); lCart.visible = lStop.visible = lTop.visible = lBead.visible = lLvl.visible = lCrate.visible = lMot.visible = false;
    ['a', 'b', 'c', 'd'].forEach((k) => { roX.set(k, '—'); });
    relabel(sT, LAB[P.mode].T, LAB[P.mode].U); relabel(sX, LABX[P.mode], UX[P.mode]);
    const asp = (eng.cssW || 900) / (eng.cssH || 600), tf = Math.tan(eng.fov / 2);
    if (P.mode === 'slide') {
      const p = sp_(), A = X.slideAnalytic(p), { L, xBottom } = A; st = { s: 0, v: 0, Q: 0 }; E0 = P.m * g * P.h;
      fit.cs = Math.max(0.6, P.h / 6); fit.flat = A.slides ? A.sFlat * 1.05 + 4 * fit.cs : 6 * fit.cs; fit.xEnd = xBottom + fit.flat;
      roT.set('a', A.slides ? fmt(A.vB, 3) : '—'); roT.set('b', A.slides ? fmt(A.tSlope, 3) : '—'); roT.set('c', A.slides ? fmt(A.sFlat, 2) : '—'); roT.set('d', fmt(E0, 1));
      const k = 1 - P.mu / Math.tan(p.alpha);
      note.innerHTML = A.slides ? `Тыныштықтан басталады. Қозғалыс <b>${fmt(A.tTotal, 2)} с</b> жалғасады, соңында mgh = <b>${fmt(E0, 1)} Дж</b> толық жылуға айналады.` : `<b style="color:#ffb454">tgα ≤ μ: үйкеліс күші ауырлық құраушысынан үлкен, дене сырғымайды.</b> α-ны арттырыңыз немесе μ-ді азайтыңыз.`;
      const hw = Math.max(xBottom, 4) + 6 * fit.cs, span = Math.max(P.h * 1.3, hw / (asp > 0 ? Math.max(asp, 0.5) : 1));
      fit.xl = -0.6 * fit.cs - 3.4 * fit.cs; fit.xr = xBottom + 4 * fit.cs; fit.xc0 = (fit.xl + fit.xr) / 2; fit.W = fit.xr - fit.xl;
      fit.dist = Math.max(fit.W * 0.56 / (tf * asp), (P.h + 3 * fit.cs) * 0.62 / tf, 10);
      const e = fit.cs * 0.6, depth = 3 * fit.cs, poly = [[-e, 0], [xBottom, 0], [-e, P.h + e * Math.tan(p.alpha)]];
      /* сына: көпбұрыш (CCW), еңіс беті (0,h)→(xBottom,0) сызығынан өтеді */
      eng.updateMesh(hillMesh, PL.Geo.prism([[-e, 0], [xBottom, 0], [-e, P.h + e * Math.tan(p.alpha)]], depth)); hill.pos = [0, 0, 0]; hill.scale = [1, 1, 1];
      slab.scale = [fit.flat, 0.06, depth]; slab.pos = [xBottom + fit.flat / 2, 0.03, 0];
      hRuler.scale = [0.06 * fit.cs, P.h, 0.06 * fit.cs]; hRuler.pos = [-e - 0.9 * fit.cs, P.h / 2, depth / 2 + 0.2];
      const stp = Kit.niceStep(P.h, 6); hTicks.forEach((q, i) => { const yy = i * stp, vis = yy <= P.h + 1e-9; q.o.visible = q.l.visible = vis; if (vis) { q.o.scale = [0.5 * fit.cs, 0.05 * fit.cs, 0.05 * fit.cs]; q.o.pos = [-e - 0.9 * fit.cs + 0.25 * fit.cs, yy, depth / 2 + 0.2]; q.l.pos = [-e - 1.9 * fit.cs, yy, depth / 2 + 0.2]; q.l.set(`${yy} м`); } });
      lTop.pos = [-e - 2.2 * fit.cs, P.h + 0.5 * fit.cs, depth / 2 + 0.2]; lTop.set(`h = ${fmt(P.h, 1)} м`); lTop.visible = true;
      stopPost.visible = false; ground.grid = 1;
      eng.flyTo([fit.xc0, P.h * 0.42, 0], fit.dist, 0.22, 0.12); eng.shadowCenter = [fit.xc0, P.h / 2, 0]; eng.shadowRadius = fit.W * 0.9 + P.h;
      scenery.update(fit.cs * 1.2, [fit.W / 2, 0, 0], { x0: -8 * fit.cs, x1: Math.max(fit.xEnd, fit.W) + 10 * fit.cs, zFront: depth / 2 + 3 * fit.cs, zBack: -depth / 2 - 3 * fit.cs });
    } else if (P.mode === 'bowl') {
      const c = P.c, x0 = P.x0, h0 = c * x0 * x0; bw = { x: x0, xd: 0 }; E0 = P.m * g * h0; fit.cs = Math.max(0.4, h0 / 10);
      roT.set('a', fmt(X.bowlVBottom(h0, g), 3)); roT.set('b', fmt(X.bowlPeriodExact(c, x0, g), 3)); roT.set('c', fmt(X.bowlPeriodSmall(c, g), 3)); roT.set('d', fmt(E0, 2));
      const xm = x0 * 1.25 + 0.5, hm = c * xm * xm, pts = []; for (let i = 0; i <= 80; i++) { const x = -xm + (2 * xm * i) / 80; pts.push([x, c * x * x, 0]); }
      eng.updateMesh(wire.mesh, PL.Geo.tube(pts, 0.12 * fit.cs, 10)); wire.pos = [0, 0, 0]; wire.scale = [1, 1, 1];
      posts.forEach((q, i) => { const px = (i ? 1 : -1) * xm; q.scale = [0.22 * fit.cs, hm, 0.22 * fit.cs]; q.pos = [px, hm / 2, 0]; }); base.scale = [2 * xm + 2, 0.12, 1.6 * fit.cs]; base.pos = [0, 0.06 - 0.06, 0]; base.visible = false;
      lvl.scale = [2 * xm, 0.07 * fit.cs, 0.07 * fit.cs]; lvl.pos = [0, h0, 0];
      fit.xm = xm; fit.dist = Math.max((2 * xm + 6) * 0.58 / (tf * asp), (hm + 4) * 0.6 / tf, 10);
      eng.flyTo([0, hm * 0.45, 0], fit.dist, 0.2, 0.1); eng.shadowCenter = [0, hm / 2, 0]; eng.shadowRadius = (xm + hm) * 1.2 + 6; ground.grid = 1;
      scenery.update(Math.max(1, fit.dist / 24), [0, 0, 0], { x0: -xm - 4, x1: xm + 4, zFront: 5, zBack: -5 });
      note.innerHTML = `Моншақ тегіс сымда сырғиды: Ek + Ep = <b>${fmt(E0, 2)} Дж</b> тұрақты. Сары сызық — бастапқы биіктік; моншақ қарама-қарсы жақта сол деңгейге дейін көтеріледі.`;
    } else {
      const p = lp(), A = X.liftAnalytic(p); lf = { y: 0, Eu: 0, Em: 0 }; E0 = A.Am; fit.cs = Math.max(0.8, P.lh / 10);
      roT.set('a', fmt(A.Au, 0)); roT.set('b', fmt(A.Pu, 1)); roT.set('c', fmt(A.Pm, 1)); roT.set('d', fmt(A.Q, 0));
      const H = P.lh + 3 * fit.cs, cs = fit.cs, w = 3.2 * cs;
      frame.forEach((q, i) => { q.scale = [0.3 * cs, H, 0.3 * cs]; q.pos = [(i ? 1 : -1) * w / 2, H / 2, 0]; }); beam.scale = [w + 0.3 * cs, 0.3 * cs, 0.3 * cs]; beam.pos = [0, H, 0];
      motor.scale = [1.3 * cs, 0.8 * cs, 1.0 * cs]; motor.pos = [w / 2 - 0.55 * cs, H + 0.15 * cs + 0.4 * cs, 0]; pulley.scale = [0.5 * cs, 0.3 * cs, 0.5 * cs]; pulley.R = PL.rotYto([0, 0, 1]); pulley.pos = [0, H - 0.5 * cs, 0];
      fit.H = H; fit.dist = Math.max(H * 0.62 / tf, (w + 6 * cs) * 0.6 / (tf * asp), 10);
      eng.flyTo([0.6 * cs, H * 0.48, 0], fit.dist, 0.3, 0.1); eng.shadowCenter = [0, H / 2, 0]; eng.shadowRadius = H * 1.2 + 6; ground.grid = 1;
      scenery.update(Math.max(1, cs * 1.2), [0, 0, 0], { x0: -w - 2 * cs, x1: w + 4 * cs, zFront: 4 * cs, zBack: -4 * cs });
      const stp = Kit.niceStep(P.lh, 6); hTicks.forEach((q, i) => { const yy = i * stp, vis = yy <= P.lh + 1e-9; q.o.visible = q.l.visible = vis; if (vis) { q.o.scale = [0.5 * cs, 0.05 * cs, 0.05 * cs]; q.o.pos = [-w / 2 - 0.7 * cs, yy, 0.5 * cs]; q.l.pos = [-w / 2 - 1.5 * cs, yy, 0.5 * cs]; q.l.set(`${yy} м`); } });
      note.innerHTML = `Жүк тұрақты жылдамдықпен көтеріледі, сондықтан F = mg = <b>${fmt(A.F, 0)} Н</b>. Көтеру уақыты <b>${fmt(A.t, 1)} с</b>, қозғалтқыш <b>${fmt(A.Am / 1000, 2)} кДж</b> жұмсайды.`;
    }
    pose(); updateHud();
  }

  /* ---------- сахна қалпы ---------- */
  function pose() {
    const cs = fit.cs;
    if (P.mode === 'slide') {
      const p = sp_(), { L } = sg(), pos = X.slidePos(p, st.s, st.v), hc = 0.7 * cs, a = p.alpha;
      const b = Math.min(1, Math.max(0, (L + 0.9 * cs - st.s) / (1.8 * cs))), th = a * b;
      const cx = pos.x + Math.sin(th) * hc / 2, cy = pos.y + Math.cos(th) * hc / 2 + (st.s > L ? 0.06 : 0);
      crate.scale = [1.3 * cs, hc, 1.0 * cs]; crate.pos = [cx, cy, 0]; crate.R = PL.rotEuler(0, 0, -th);
      lid.scale = [1.3 * cs * 1.02, 0.07 * cs, 1.0 * cs * 1.02]; lid.pos = [cx + Math.sin(th) * (hc / 2 + 0.01), cy + Math.cos(th) * (hc / 2 + 0.01), 0]; lid.R = PL.rotEuler(0, 0, -th);
      lCart.pos = [cx, cy + 1.4 * cs, 0]; lCart.set(`v = ${fmt(st.v, 2)} м/с`); lCart.visible = true;
      if (mea.stopS != null) { const xs = sg().xBottom + (mea.stopS - L); stopPost.scale = [0.06 * cs, 1.2 * cs, 0.06 * cs]; stopPost.pos = [xs, 0.6 * cs, 0.9 * cs * 1.5]; stopPost.visible = true; lStop.pos = [xs, 1.5 * cs, 0.9 * cs * 1.5]; lStop.set(`s = ${fmt(mea.stopS - L, 2)} м`); lStop.visible = true; }
      const xc = Math.max(fit.xc0, pos.x), tf = Math.tan(eng.fov / 2), asp = (eng.cssW || 900) / (eng.cssH || 600);
      eng.flyTo([xc, P.h * 0.4, 0], fit.dist, null, null);
      eng.shadowCenter = [xc, P.h / 2, 0];
    } else if (P.mode === 'bowl') {
      const e = X.bowlEnergy(bw, P.c, P.m, g), r = 0.75 * fit.cs, nx = -2 * P.c * bw.x, ny = 1, nl = Math.hypot(nx, ny);
      bead.scale = [r, r, r]; bead.pos = [bw.x, e.y, 0]; lBead.pos = [bw.x, e.y + 1.8 * fit.cs, 0]; lBead.set(`v = ${fmt(e.v, 2)} м/с`); lBead.visible = true;
      lLvl.pos = [-fit.xm - 0.9, P.c * P.x0 * P.x0 + 0.6 * fit.cs, 0]; lLvl.set(`h₀ = ${fmt(P.c * P.x0 * P.x0, 2)} м`); lLvl.visible = true;
    } else {
      const cs2 = fit.cs, w = 3.2 * cs2, H = fit.H, y = lf.y, sz = 1.1 * cs2 * Math.cbrt(P.lm / 120);
      crate.scale = [sz, sz, sz]; crate.pos = [0, y + sz / 2, 0]; crate.R = PL.rotEuler(0, 0, 0); lid.scale = [sz * 1.03, 0.06 * cs2, sz * 1.03]; lid.pos = [0, y + sz + 0.01, 0]; lid.R = PL.rotEuler(0, 0, 0);
      const top = H - 0.5 * cs2, len = Math.max(0.01, top - (y + sz)); rope.scale = [0.05 * cs2, len, 0.05 * cs2]; rope.pos = [0, y + sz + len / 2, 0];
      lCrate.pos = [sz * 0.9 + 0.8 * cs2, y + sz / 2, 0]; lCrate.set(`m = ${P.lm} кг`); lCrate.visible = true;
      lMot.pos = [w / 2 - 0.55 * cs2, H + 1.5 * cs2, 0]; lMot.set(`P = ${fmt(X.liftAnalytic(lp()).Pm, 0)} Вт`); lMot.visible = true;
    }
  }
  function updateHud() {
    chipT.set(`t = <b>${fmt(t, 2)}</b> с`);
    let Ek, Ep, Q = 0, tot = E0;
    if (P.mode === 'slide') { const e = X.slideEnergy(sp_(), st); Ek = e.Ek; Ep = e.Ep; Q = e.Q; tot = E0; }
    else if (P.mode === 'bowl') { const e = X.bowlEnergy(bw, P.c, P.m, g); Ek = e.Ek; Ep = e.Ep; tot = E0; }
    else { Ek = 0; Ep = lf.Eu; Q = lf.Em - lf.Eu; tot = E0; }
    const f = (x) => `${Math.max(0, Math.min(100, (x / tot) * 100))}%`;
    eK.style.width = f(Ek); eP.style.width = f(Ep); eQ.style.width = f(Q);
    const lbl = P.mode === 'lift' ? ['—', 'A пайд ', 'Q '] : ['Ek ', 'Ep ', 'Q '];
    chipE.el.querySelectorAll('.ev span').forEach((s, i) => { s.firstChild.textContent = lbl[i]; });
    evs[0].textContent = P.mode === 'lift' ? '' : `${fmt(Ek, 1)} Дж`; evs[1].textContent = `${fmt(Ep, 1)} Дж`; evs[2].textContent = `${fmt(Q, 1)} Дж`;
    chipE.el.querySelector('.ev span').style.display = P.mode === 'lift' ? 'none' : '';
  }

  /* ---------- кадр ---------- */
  eng.onFrame = (dt) => {
    if (running) {
      let rem = dt * P.scale; const h = 1 / 960;
      while (rem > 1e-12 && !done()) {
        const d = Math.min(h, rem);
        if (P.mode === 'slide') {
          const p = sp_(), { L } = sg(), v0 = st.v, s0 = st.s; X.slideStep(st, d, p); t += d;
          if (mea.vB == null && s0 < L && st.s >= L) { mea.vB = st.v; mea.tB = t; roX.set('a', fmt(st.v, 3)); roX.set('b', fmt(t, 3)); }
          if (mea.stopS == null && st.s >= L && st.v === 0 && v0 > 0) { mea.stopS = st.s; roX.set('c', fmt(st.s - L, 2)); }
        } else if (P.mode === 'bowl') {
          const x1 = bw.x, v1 = bw.xd; X.bowlStep(bw, d, P.c, g); t += d; const e = X.bowlEnergy(bw, P.c, P.m, g);
          mea.vmax = Math.max(mea.vmax || 0, e.v); mea.dE = Math.max(mea.dE || 0, Math.abs(e.Ek + e.Ep - E0) / E0);
          if (mea.half == null && v1 < 0 && bw.xd >= 0 && t > 0.05) { const f = -v1 / (bw.xd - v1); mea.half = t - d + d * f; roX.set('b', fmt(2 * mea.half, 3)); }
          if (bw.x * x1 < 0 && x1 > 0) mea.osc = (mea.osc || 0) + 0.5; if (bw.x * x1 < 0 && x1 < 0) mea.osc = (mea.osc || 0) + 0.5;
          roX.set('a', fmt(mea.vmax, 3)); roX.set('c', mea.dE.toExponential(1)); roX.set('d', fmt(mea.osc || 0, 1));
        } else {
          X.liftStep(lf, d, lp()); t += d; roX.set('a', fmt(lf.Eu, 0)); roX.set('b', fmt(t, 2)); roX.set('c', fmt(lf.Em, 0)); roX.set('d', lf.Em > 0 ? fmt(lf.Eu / lf.Em, 3) : '—');
        }
        rem -= d;
      }
      if (P.mode === 'slide') { const E = X.slideEnergy(sp_(), st); roX.set('d', (E.Ek + E.Ep + E.Q - E0).toExponential(1)); }
      if (done()) { running = false; setBtn(); }
    }
    pose(); updateHud();
  };

  sync(); eng.flyTo(null, null, 0.2, 0.12); eng.snapCamera(); refresh(); eng.snapCamera(); eng.start();
  window.__en = { P, refresh, run() { refresh(); running = true; setBtn(); }, get t() { return t; }, get st() { return st; }, get bw() { return bw; }, get lf() { return lf; }, get mea() { return mea; }, get E0() { return E0; }, get fit() { return fit; }, crate, get done() { return done(); } };
})();
