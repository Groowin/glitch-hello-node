/* Тақырып: Шеңбер бойымен қозғалыс — жіптегі шар (жіпті қию), дөңес/ойыс көпір, вираж */
(function () {
  'use strict';
  const { UI, V, Kit } = PL, C = PL.X_circular, fmt = UI.fmt, g0 = C.G0;
  const shell = UI.shell({ title: 'Шеңбер бойымен қозғалыс', sub: 'Центрге тартқыш үдеу · жіптегі шар · көпір · вираж · 9–10-сынып' });
  const eng = UI.boot(shell, { skyTop: [0.42, 0.6, 0.84], skyBot: [0.84, 0.9, 0.95], fogK: 0.004 });
  window.__eng = eng;
  const M = Kit.meshes(eng), ground = Kit.ground(eng, M, 4000, '#7c9470'), scenery = Kit.natureAuto(eng, M, { seed: 11 });
  const P = { mode: 'carousel', cT: 5, cr: 2.0, cmu: 0.5,  R: 1.0, v: 3.0, m: 0.2, bR: 30, bv: 12, bType: 'convex', kR: 40, kA: 15, kV: 12, scale: 1, showV: true, showA: true };
  const M_RIDER = 40, R_PLAT = 3, H_PLAT = 0.4, M_CAR = 1200, M_BANK = 900, TM = 0.5 /* көпір доғасының жарты бұрышы */, H_TABLE = 0.9, R_TABLE = 2.4, R_BALL = 0.1;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const mm = (A, B) => { const o = new Array(9); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) o[j * 3 + i] = A[i] * B[j * 3] + A[3 + i] * B[j * 3 + 1] + A[6 + i] * B[j * 3 + 2]; return o; };
  const mv = (A, v) => [A[0] * v[0] + A[3] * v[1] + A[6] * v[2], A[1] * v[0] + A[4] * v[1] + A[7] * v[2], A[2] * v[0] + A[5] * v[1] + A[8] * v[2]];

  /* ---- нысандар: жіптегі шар ---- */
  const tTop = eng.add(M.cyl, { color: PL.rgb('#c9a77a'), spec: 0.05 }), tLeg = eng.add(M.cyl, { color: PL.rgb('#a8895f'), spec: 0.04 });
  const post = eng.add(M.cyl, { color: PL.rgb('#6d747c'), spec: 0.3 }), strO = eng.add(M.cyl, { color: PL.rgb('#efe6d0'), spec: 0.05, shadow: false });
  const ball = eng.add(M.sphere, { color: PL.rgb('#4f8cff'), spec: 0.6, shin: 50 });
  const trail = Kit.trail(eng, '#ff8a3d', 1, 0.35);
  const arrV = Kit.arrow(eng, M, '#2f7be0'), arrA = Kit.arrow(eng, M, '#e0555a'), arrW = Kit.arrow(eng, M, '#6b7480'), arrN = Kit.arrow(eng, M, '#2faa6a'), arrF = Kit.arrow(eng, M, '#e0a33a');
  const lV = eng.label('', [0, 0, 0], 'n'), lA = eng.label('', [0, 0, 0], 'f'), lW = eng.label('', [0, 0, 0], 'sm'), lN = eng.label('', [0, 0, 0], 'v'), lF = eng.label('', [0, 0, 0], 'sm');
  /* ---- карусель ---- */
  const cPlat = eng.add(M.cyl, { color: PL.rgb('#b9a98c'), spec: 0.04 }), cPole = eng.add(M.cyl, { color: PL.rgb('#6d747c'), spec: 0.3 });
  const cSp = [0, 1].map(() => eng.add(M.box, { color: PL.rgb('#8fb3a0'), spec: 0.03, shadow: false })), rBody = eng.add(M.cyl, { color: PL.rgb('#4f8cff'), spec: 0.2 }), rHead = eng.add(M.sphere, { color: PL.rgb('#e8c9a0'), spec: 0.1 });
  const carsObjs = [cPlat, cPole, ...cSp, rBody, rHead];
  /* ---- көлік (көпір, вираж) ---- */
  const body = eng.add(M.box, { color: PL.rgb('#d96a6a'), spec: 0.5, shin: 50 }), cab = eng.add(M.box, { color: PL.rgb('#c75a5a'), spec: 0.5 }), glass = eng.add(M.box, { color: PL.rgb('#9fb6c8'), spec: 0.8 });
  const wheels = [0, 1, 2, 3].map(() => eng.add(M.cyl, { color: PL.rgb('#2e3238'), spec: 0.1 }));
  const NSEG = 90, NRING = 72, slabs = []; for (let i = 0; i < Math.max(NSEG, NRING); i++) slabs.push(eng.add(M.box, { color: PL.rgb('#6e7176'), spec: 0.03 }));
  const tops = []; for (let i = 0; i < NSEG; i++) tops.push(eng.add(M.box, { color: PL.rgb('#62666c'), spec: 0.04, shadow: false }));
  const NDASH = 36, dashes = []; for (let i = 0; i < NDASH; i++) dashes.push(eng.add(M.box, { color: PL.rgb('#d8d4c4'), shadow: false }));
  const carObjs = [body, cab, glass, ...wheels], strObjs = [tTop, tLeg, post, strO, ball];
  const Rw0 = PL.rotYto([0, 0, 1]);

  /* ---- интерфейс ---- */
  const chipT = UI.chip(shell.hud, '', 'big'), chipS = UI.chip(shell.hud, '');
  const graph = UI.graph(shell.stage, { title: 'x(t), y(t)', series: [{ name: 'x', color: '#d96a6a' }, { name: 'y', color: '#4f8cff' }], window: 6 });
  const fbdBox = document.createElement('div'); fbdBox.className = 'graphbox fbd'; const fbdC = document.createElement('canvas'); fbdBox.innerHTML = '<div class="gt"><b style="color:var(--txt)">Күштер (көлденең қима)</b></div>'; fbdBox.append(fbdC); shell.stage.append(fbdBox);
  function legend(t, n1, n2) { graph.box.querySelector('.gt b').textContent = t; const sp = graph.box.querySelectorAll('.gt span'); [n1, n2].forEach((n, i) => { sp[i].lastChild.textContent = n; sp[i].style.display = n ? '' : 'none'; }); }
  const pnl = shell.panel, sM = UI.section(pnl, 'Тәжірибе');
  UI.segment(sM, [['carousel', 'Карусель'], ['string', 'Жіп'], ['bridge', 'Көпір'], ['bank', 'Вираж']], P.mode, (k) => { P.mode = k; sync(); refresh(); });
  const gC = UI.section(pnl, 'Карусель (бала массасы 40 кг, платформа R = 3 м)');
  UI.slider(gC, { label: 'Айналым периоды T', min: 1.5, max: 10, step: 0.1, value: P.cT, unit: 'с', onInput: (v) => { P.cT = v; refresh(); } });
  UI.slider(gC, { label: 'Баланың орталықтан қашықтығы r', min: 0.5, max: 2.8, step: 0.1, value: P.cr, unit: 'м', onInput: (v) => { P.cr = v; refresh(); } });
  UI.slider(gC, { label: 'Үйкеліс коэффициенті μ', min: 0.1, max: 0.9, step: 0.05, value: P.cmu, unit: '', onInput: (v) => { P.cmu = v; refresh(); } });
  UI.toggle(gC, 'v векторы (жанама)', P.showV, (b) => { P.showV = b; });
  UI.toggle(gC, 'a векторы (центрге)', P.showA, (b) => { P.showA = b; });
  const gS = UI.section(pnl, 'Жіптегі шар (үстел үстінде, үйкеліссіз)');
  UI.slider(gS, { label: 'Радиус R', min: 0.5, max: 2, step: 0.1, value: P.R, unit: 'м', onInput: (v) => { P.R = v; refresh(); } });
  UI.slider(gS, { label: 'Сызықтық жылдамдық v', min: 0.5, max: 6, step: 0.1, value: P.v, unit: 'м/с', onInput: (v) => { P.v = v; refresh(); } });
  UI.slider(gS, { label: 'Шардың массасы m', min: 0.1, max: 1, step: 0.05, value: P.m, unit: 'кг', onInput: (v) => { P.m = v; refresh(); } });
  UI.toggle(gS, 'v векторы (жанама)', P.showV, (b) => { P.showV = b; });
  UI.toggle(gS, 'a векторы (центрге)', P.showA, (b) => { P.showA = b; });
  const gB = UI.section(pnl, 'Көпір (көліктің массасы 1200 кг, v = const)');
  const tw = document.createElement('div'); tw.className = 'ctl'; tw.innerHTML = '<div class="row"><span>Көпір түрі</span></div>'; gB.append(tw);
  UI.segment(tw, [['convex', 'Дөңес (төбе)'], ['concave', 'Ойыс (ойпат)']], P.bType, (k) => { P.bType = k; refresh(); });
  UI.slider(gB, { label: 'Қисықтық радиусы R', min: 10, max: 60, step: 1, value: P.bR, unit: 'м', onInput: (v) => { P.bR = v; refresh(); } });
  UI.slider(gB, { label: 'Көліктің жылдамдығы v', min: 1, max: 30, step: 0.5, value: P.bv, unit: 'м/с', onInput: (v) => { P.bv = v; refresh(); } });
  const gK = UI.section(pnl, 'Вираж (көліктің массасы 900 кг)');
  UI.slider(gK, { label: 'Жолдың көлбеу бұрышы α', min: 0, max: 40, step: 1, value: P.kA, unit: '°', onInput: (v) => { P.kA = v; refresh(); } });
  UI.slider(gK, { label: 'Бұрылыс радиусы R', min: 20, max: 80, step: 1, value: P.kR, unit: 'м', onInput: (v) => { P.kR = v; refresh(); } });
  UI.slider(gK, { label: 'Көліктің жылдамдығы v', min: 3, max: 35, step: 0.5, value: P.kV, unit: 'м/с', onInput: (v) => { P.kV = v; refresh(); } });
  const sC = UI.section(pnl, 'Басқару');
  const btn = UI.buttons(sC, [
    { id: 'go', text: '▶ Іске қосу', cls: 'pri', onClick: () => { if (done()) refresh(); running = !running || done(); if (t === 0 && !running) running = true; setBtn(); } },
    { id: 'cut', text: '✂ Жіпті қию', onClick: () => cutString() },
    { text: '↺ Бастапқы күй', onClick: () => refresh() }]);
  const sp = document.createElement('div'); sp.className = 'ctl'; sp.style.marginTop = '12px'; sp.innerHTML = '<div class="row"><span>Уақыт жылдамдығы</span></div>'; sC.append(sp);
  UI.segment(sp, [[0.25, '0.25×'], [0.5, '0.5×'], [1, '1×'], [2, '2×']], 1, (k) => { P.scale = Number(k); });
  const note = UI.note(sC, '');
  const sT = UI.section(pnl, 'Теория'), roT = UI.readout(sT, [['a', '', '', true], ['b', '', ''], ['c', '', ''], ['d', '', ''], ['e', '', ''], ['f', '', '']]);
  const sX = UI.section(pnl, 'Тәжірибе (өлшеу)'), roX = UI.readout(sX, [['a', '', '', true], ['b', '', ''], ['c', '', '']]);
  function labels(ro, arr) { ['a', 'b', 'c', 'd', 'e', 'f'].forEach((k, i) => { const c = ro.cells[k]; if (!c) return; const tr = c.parentElement.parentElement; tr.firstChild.textContent = arr[i] || ''; tr.style.display = arr[i] ? '' : 'none'; }); }
  UI.theory(pnl, 'Формулалар мен идея', `
    <p><b>Біркелкі шеңбер бойымен қозғалыс:</b> <span class="fm">T = 2πR/v &nbsp; ν = 1/T &nbsp; ω = 2π/T = v/R &nbsp; a = v²/R = ω²R</span>
    Жылдамдықтың <i>модулі</i> тұрақты, бірақ <i>бағыты</i> үздіксіз өзгереді — сондықтан үдеу бар. Ол әрқашан центрге бағытталған және v-ға перпендикуляр.</p>
    <p><b>Күш:</b> Ньютонның 2-заңы бойынша центрге тартқыш күш <span class="fm">F = m v²/R</span> Бұл жеке күш емес, нақты күштердің (жіптің керілуі, ауырлық, реакция, үйкеліс) центрге бағытталған теңәрекетші күші.</p>
    <p><b>Жіпті қиғанда</b> центрге тартқыш күш жоғалады, дене бірқалыпты <i>жанама</i> бойымен ұшады (Ньютонның 1-заңы). Үстелден шыққан соң еркін құлайды.</p>
    <p><b>Дөңес көпірдің төбесінде:</b> <span class="fm">m g − N = m v²/R &nbsp; N = m(g − v²/R)</span> Көлік жеңілдейді; v = √(gR) болғанда N = 0 (салмақсыздық). <b>Ойыс жерде:</b> <span class="fm">N = m(g + v²/R)</span> — көлік ауырлайды.</p>
    <p><b>Вираж:</b> жол сыртқа қарай көтеріледі. Үйкеліссіз тұрақты қозғалыс үшін <span class="fm">tg α = v²/(gR)</span> Басқа жылдамдықта үйкеліс күші қажет: <span class="fm">N = m(g cos α + v²/R · sin α) &nbsp; f = m(g sin α − v²/R · cos α)</span> (f&gt;0 — жоғары, f&lt;0 — ішке-төмен). Қажетті үйкеліс коэффициенті μ ≥ |f|/N.</p>`);

  /* ---- күй ---- */
  let running = false, t = 0, fit = { cs: 1, dist: 10 };
  let st = null, cut = false, landed = false, trailPts = [], edgeInfo = null, cutPos = null, lastRev = 0, Tmeas = null, phiCum = 0, hb = H_TABLE + R_BALL, vz = 0, velHist = [];
  let rd = null, B = null, bs = 0, fly = null, bLand = false, Nnow = 0, bank = { phi: 0, lap: 0, T: null };
  const gravity = () => g0;
  function done() { return P.mode === 'carousel' ? (rd && rd.landed) : P.mode === 'string' ? landed : P.mode === 'bridge' ? (bLand || (B && bs >= B.sEnd)) : false; }
  function setBtn() { btn.go.textContent = running ? '⏸ Тоқтату' : '▶ Іске қосу'; btn.cut.style.display = P.mode === 'string' ? '' : 'none'; }
  function sync() {
    gC.style.display = P.mode === 'carousel' ? '' : 'none'; gS.style.display = P.mode === 'string' ? '' : 'none'; gB.style.display = P.mode === 'bridge' ? '' : 'none'; gK.style.display = P.mode === 'bank' ? '' : 'none';
    graph.box.style.display = P.mode === 'bank' ? 'none' : ''; fbdBox.style.display = P.mode === 'bank' ? '' : 'none';
  }
  function cutString() { if (P.mode !== 'string' || cut || landed) return; if (t === 0) { running = true; } cut = true; cutPos = { x: st.x, y: st.y, vx: st.vx, vy: st.vy, t }; edgeInfo = null; setBtn(); const asp = (eng.cssW || 900) / (eng.cssH || 600), tf = Math.tan(eng.fov / 2); eng.flyTo([0, 0.3, 0], Math.max(fit.dist, 6.5 / (tf * Math.min(asp, 1.5))), 0.3, 0.8); }

  /* ---- көпір геометриясы ---- */
  function bridgeGeom() {
    const R = P.bR, conv = P.bType === 'convex', ramp = 0.45 * R, sA = R * TM, sEnd = sA + ramp;
    const raw = (s) => { const th = clamp(s / R, -TM, TM), d = conv ? [Math.cos(th), -Math.sin(th)] : [Math.cos(th), Math.sin(th)], n = conv ? [Math.sin(th), Math.cos(th)] : [-Math.sin(th), Math.cos(th)], p0 = conv ? [R * Math.sin(th), -R + R * Math.cos(th)] : [R * Math.sin(th), R - R * Math.cos(th)], e = s - R * th; return { x: p0[0] + e * d[0], y: p0[1] + e * d[1], d, n, th }; };
    const yOff = conv ? -raw(sEnd).y : 0, pt = (s) => { const r = raw(s); return { x: r.x, y: r.y + yOff, d: r.d, n: r.n, th: r.th }; };
    const hMax = conv ? pt(0).y : pt(sEnd).y;
    return { R, conv, ramp, sA, sEnd, pt, hMax, xEnd: pt(sEnd).x, onArc: (s) => Math.abs(s) <= sA };
  }
  function roadY(x) { if (Math.abs(x) >= B.xEnd) return 0; let lo = -B.sEnd, hi = B.sEnd; for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (B.pt(mid).x < x) lo = mid; else hi = mid; } return B.pt(lo).y; }
  const CARH = 0.38 + 0.9 / 2 + 0.05;

  /* ---- көлікті орналастыру: origin — жол бетіндегі нүкте, Rm — базис (x алға, y нормаль, z енінде) */
  function poseCar(origin, Rm, k) {
    const L = 4.2 * k, W = 1.9 * k, H = 0.9 * k, rw = 0.38 * k, put = (o, lp, sc, R2) => { o.pos = V.add(origin, mv(Rm, lp)); o.scale = sc; o.R = R2 || Rm; o.visible = true; };
    put(body, [0, rw + H / 2 + 0.05 * k, 0], [L, H, W]); put(cab, [-L * 0.08, rw + H + 0.4 * k, 0], [L * 0.5, 0.7 * k, W * 0.92]); put(glass, [-L * 0.08, rw + H + 0.42 * k, 0], [L * 0.4, 0.46 * k, W * 0.96]);
    wheels.forEach((w, i) => put(w, [i < 2 ? 1.3 * k : -1.3 * k, rw, (i % 2 ? 0.88 : -0.88) * k], [rw, 0.25 * k, rw], mm(Rm, Rw0)));
    return rw + H / 2 + 0.05 * k;
  }
  function hideAll() { [...carObjs, ...slabs, ...tops, ...dashes, ...strObjs, ...carsObjs].forEach((o) => { o.visible = false; }); [arrV, arrA, arrW, arrN, arrF].forEach((a) => a.show(false)); [lV, lA, lW, lN, lF].forEach((l) => { l.visible = false; }); trail.setPoints([], 0); }

  function refresh() {
    running = false; t = 0; cut = false; landed = false; trailPts = []; edgeInfo = null; cutPos = null; Tmeas = null; phiCum = 0; lastRev = 0; vz = 0; hb = H_TABLE + R_BALL; velHist = []; bs = 0; fly = null; bLand = false; bank = { phi: 0, lap: 0, T: null };
    rd = null; hideAll(); graph.clear(); setBtn();
    const asp = (eng.cssW || 900) / (eng.cssH || 600), tf = Math.tan(eng.fov / 2);
    if (P.mode === 'carousel') {
      const om = 2 * Math.PI / P.cT, r = P.cr, k = C.fromOmegaR(om, r), need = C.carouselNeed(M_RIDER, om, r), fmax = P.cmu * M_RIDER * g0, wc = C.carouselCritOmega(P.cmu, r, g0), slip = need > fmax * (1 + 1e-9);
      rd = { om, r, stuck: !slip, slip, s: { x: r, y: 0, vx: 0, vy: om * r }, phi: 0, h: H_PLAT, vz: 0, off: false, landed: false, rev: 0, last: null, T: null, edge: null, a0: null };
      carsObjs.forEach((o) => { o.visible = true; });
      cPlat.scale = [R_PLAT, 0.3, R_PLAT]; cPlat.pos = [0, 0.25, 0]; cPole.scale = [0.07, 1.1, 0.07]; cPole.pos = [0, H_PLAT + 0.55, 0];
      fit.cs = 1; fit.dist = (slip ? 9 : R_PLAT * 1.25 + 0.3) / (tf * Math.min(asp, 1.4)); eng.flyTo([0, 0.3, 0], fit.dist, 0.3, 0.85); eng.shadowCenter = [0, 0, 0]; eng.shadowRadius = 8;
      scenery.update(1, [0, 0, 0], { x0: -9, x1: 9, zFront: 9, zBack: -9 }); ground.grid = 0; legend('x(t), y(t)', 'x', 'y');
      labels(roT, ['Бұрыштық жылдамдық ω = 2π/T', 'Сызықтық жылдамдық v = ωr', 'Центрге тартқыш үдеу a = ω²r', 'Қажетті күш F = mω²r', 'Ең үлкен үйкеліс μmg', 'Сырғу шегі ω_кр = √(μg/r)']);
      labels(roX, ['Период T (секундомер)', 'a (жылдамдықтың өзгерісінен)', 'Күй']);
      roT.set('a', fmt(om, 3) + ' рад/с'); roT.set('b', fmt(k.v, 2) + ' м/с'); roT.set('c', fmt(k.a, 2) + ' м/с²'); roT.set('d', fmt(need, 1) + ' Н'); roT.set('e', fmt(fmax, 1) + ' Н'); roT.set('f', fmt(wc, 3) + ' рад/с (T = ' + fmt(2 * Math.PI / wc, 2) + ' с)');
      roX.set('a', '—'); roX.set('b', '—'); roX.set('c', slip ? 'сырғиды (mω²r > μmg)' : 'сырғымайды: f = mω²r');
      note.innerHTML = slip ? 'Статикалық үйкеліс <b>mω²r</b> күшін бере алмайды (mω²r &gt; μmg). Бала платформаға қатысты сыртқа сырғып, шеттен шыққан соң <b>жанама</b> бойымен ұшады. Теорияны тексеру: сырғу шегі ω_кр = √(μg/r).' : 'Центрге тартқыш күшті <b>статикалық үйкеліс</b> береді: f = mω²r. Айналымды жылдамдатып (T азайту) немесе баланы шетке жылжытып (r арттыру), сырғу шегін табыңыз: mω²r = μmg.';
    } else if (P.mode === 'string') {
      const k = C.fromVR(P.v, P.R); st = { x: P.R, y: 0, vx: 0, vy: P.v };
      strObjs.forEach((o) => { o.visible = true; });
      tTop.scale = [R_TABLE, 0.06, R_TABLE]; tTop.pos = [0, H_TABLE - 0.03, 0]; tLeg.scale = [0.14, H_TABLE - 0.06, 0.14]; tLeg.pos = [0, (H_TABLE - 0.06) / 2, 0];
      post.scale = [0.03, R_BALL + 0.06, 0.03]; post.pos = [0, H_TABLE + (R_BALL + 0.06) / 2, 0];
      fit.cs = 1; fit.dist = (P.R * 1.3 + 0.7) / (tf * Math.min(asp, 1.4)); eng.flyTo([0, 0.8, 0], fit.dist, 0.3, 0.8); eng.shadowCenter = [0, 0, 0]; eng.shadowRadius = 5;
      scenery.update(1, [0, 0, 0], { x0: -4, x1: 4, zFront: 4, zBack: -4 }); ground.grid = 0;
      legend('x(t), y(t)', 'x', 'y');
      labels(roT, ['Период T', 'Жиілік ν', 'Бұрыштық жылдамдық ω', 'Центрге тартқыш үдеу a', 'Жіптің керілуі F = ma', 'Бір айналымдағы жол 2πR']); labels(roX, ['Период T (секундомер)', 'a (жылдамдықтың өзгерісінен)', '']);
      roT.set('a', fmt(k.T, 3) + ' с'); roT.set('b', fmt(k.nu, 3) + ' Гц'); roT.set('c', fmt(k.omega, 3) + ' рад/с'); roT.set('d', fmt(k.a, 2) + ' м/с²'); roT.set('e', fmt(P.m * k.a, 3) + ' Н'); roT.set('f', fmt(2 * Math.PI * P.R, 2) + ' м');
      roX.set('a', '—'); roX.set('b', '—'); roX.set('c', '');
      note.innerHTML = `R екі есе артса (ω тұрақты) v және a екі есе артады. v екі есе артса, a <b>төрт есе</b> артады (a ~ v²). «Жіпті қию» батырмасын басып, шардың жанама бойымен ұшатынын көріңіз.`;
    } else if (P.mode === 'bridge') {
      B = bridgeGeom(); const R = P.bR, cs = Math.max(1, R / 24), conv = B.conv, v = P.bv; fit.cs = cs; bs = -B.sEnd;
      const wRoad = 6 * Math.pow(cs, 0.75), step = (2 * B.sEnd) / NSEG;
      slabs.slice(0, NSEG).forEach((o, i) => { const s = -B.sEnd + (i + 0.5) * step, p = B.pt(s), th = Math.atan2(p.d[1], p.d[0]), thick = 8 + B.hMax; o.color = PL.rgb('#8b9a73'); const tp = tops[i]; tp.R = [Math.cos(th), Math.sin(th), 0, -Math.sin(th), Math.cos(th), 0, 0, 0, 1]; tp.scale = [step * 1.06, 0.1, wRoad * 0.62]; tp.pos = [p.x + p.n[0] * 0.01, p.y + p.n[1] * 0.01, 0]; tp.visible = true; o.R = [Math.cos(th), Math.sin(th), 0, -Math.sin(th), Math.cos(th), 0, 0, 0, 1]; o.scale = [step * 1.06, thick, wRoad]; o.pos = [p.x - p.n[0] * thick / 2, p.y - p.n[1] * thick / 2, 0]; o.visible = true; });
      dashes.slice(0, 30).forEach((o, i) => { const sd = -B.sEnd + (i + 0.5) * (2 * B.sEnd / 30), p = B.pt(sd), th = Math.atan2(p.d[1], p.d[0]); o.R = [Math.cos(th), Math.sin(th), 0, -Math.sin(th), Math.cos(th), 0, 0, 0, 1]; o.scale = [B.sEnd * 2 / 30 * 0.4, 0.05, 0.25 * cs]; o.pos = [p.x + p.n[0] * 0.09, p.y + p.n[1] * 0.09, 0]; o.visible = true; });
      const ck = cs; fit.k = ck;
      const Nap = conv ? C.bridgeConvexN(M_CAR, v, R, 0, g0) : C.bridgeConcaveN(M_CAR, v, R, 0, g0), vc = C.weightlessV(R, g0);
      const arcN0 = conv ? C.bridgeConvexN(M_CAR, v, R, TM, g0) : 1; B.leaves = conv && arcN0 <= 0;
      labels(roT, [conv ? 'N төбеде (θ = 0)' : 'N ойыстың түбінде', 'Көліктің салмағы mg', 'N / mg', conv ? 'Салмақсыздық жылдамдығы √(gR)' : 'Центрге тартқыш үдеу v²/R', conv ? 'Жолдан ажырау (v ≥ √(gR))' : '', '']);
      labels(roX, ['N қазір', 'Қозғалыс күйі', '']);
      roT.set('a', Nap > 0 ? fmt(Nap / 1000, 2) + ' кН' : 'N < 0: жолдан ажырайды'); roT.set('b', fmt(M_CAR * g0 / 1000, 2) + ' кН'); roT.set('c', Nap > 0 ? fmt(Nap / (M_CAR * g0), 3) : '< 0'); roT.set('d', conv ? fmt(vc, 2) + ' м/с' : fmt(v * v / R, 2) + ' м/с²');
      roT.set('e', conv ? (v >= vc ? 'иә' : 'жоқ') : ''); roT.set('f', '');
      roX.set('a', '—'); roX.set('b', 'жолдың басы'); roX.set('c', '');
      const xL = B.xEnd, asp2 = asp, span = 2 * xL + 20 * cs; fit.dist = Math.max((span * 0.52) / (tf * asp2), (B.hMax + 20 * cs) / tf * 0.7, 18);
      eng.flyTo([0, B.hMax * 0.45 + 2 * cs, 0], fit.dist, 0, 0.1); eng.shadowCenter = [0, B.hMax / 2, 0]; eng.shadowRadius = span * 0.7 + 12;
      scenery.update(cs, [0, 0, 0], { x0: -xL - 8 * cs, x1: xL + 8 * cs, zFront: wRoad / 2 + 6 * cs, zBack: -wRoad / 2 - 6 * cs }); ground.grid = 0;
      legend('N − mg, кН', 'N − mg', ''); note.innerHTML = conv ? `Дөңес көпірде көлік жеңілдейді. <b>v ≥ √(gR) = ${fmt(vc, 1)} м/с</b> болса, көлік жолдан ажырап, жоғары лақтырылған дене сияқты ұшады.` : 'Ойыс жерде тіреу реакциясы салмақтан <b>артық</b>: көлік «ауырлайды» (аса жүктелу).';
      B.cs = cs; B.wRoad = wRoad;
    } else {
      const R = P.kR, al = P.kA * Math.PI / 180, v = P.kV, cs = Math.max(1, R / 22), wRoad = 7 * Math.pow(cs, 0.7), b = C.bank(M_BANK, v, R, al, g0);
      fit.cs = cs; bank.cs = cs; bank.wRoad = wRoad; bank.b = b; bank.al = al;
      const len = (2 * Math.PI * R / NRING) * 1.08, hc = 0.6 + (wRoad / 2) * Math.sin(al);
      slabs.slice(0, NRING).forEach((o, i) => { o.color = PL.rgb('#6e7176'); const ph = (i + 0.5) * 2 * Math.PI / NRING, rh = [Math.cos(ph), 0, Math.sin(ph)], tt = [-Math.sin(ph), 0, Math.cos(ph)], n = [-Math.sin(al) * rh[0], Math.cos(al), -Math.sin(al) * rh[2]], u = [Math.cos(al) * rh[0], Math.sin(al), Math.cos(al) * rh[2]], thick = 6 + hc;
        o.R = [...tt, ...n, -u[0], -u[1], -u[2]]; o.scale = [len, thick, wRoad]; o.pos = [R * rh[0] - n[0] * thick / 2, hc - n[1] * thick / 2, R * rh[2] - n[2] * thick / 2]; o.visible = true; });
      dashes.slice(0, NDASH).forEach((o, i) => { const ph = (i + 0.5) * 2 * Math.PI / NDASH, rh = [Math.cos(ph), 0, Math.sin(ph)], tt = [-Math.sin(ph), 0, Math.cos(ph)], n = [-Math.sin(al) * rh[0], Math.cos(al), -Math.sin(al) * rh[2]], u = [Math.cos(al) * rh[0], Math.sin(al), Math.cos(al) * rh[2]]; o.R = [...tt, ...n, -u[0], -u[1], -u[2]]; o.scale = [2 * Math.PI * R / NDASH * 0.35, 0.05, 0.3 * cs]; o.pos = [R * rh[0] + n[0] * 0.03, hc + n[1] * 0.03, R * rh[2] + n[2] * 0.03]; o.visible = true; });
      bank.hc = hc; fit.dist = Math.max(1.5 * (R + wRoad) / (tf * Math.min(asp, 1.5)), 30);
      eng.flyTo([0, 0, 0], fit.dist, 0.35, 0.62); eng.shadowCenter = [0, 0, 0]; eng.shadowRadius = R * 1.3 + wRoad;
      scenery.update(cs, [0, 0, 0], { x0: -R - wRoad, x1: R + wRoad, zFront: R + wRoad, zBack: -R - wRoad }); ground.grid = 0;
      const T = 2 * Math.PI * R / v;
      labels(roT, ['Тіреу реакциясы N', 'Үйкеліс күші f (жол бойымен)', 'Қажетті μ ≥ |f|/N', 'Үйкеліссіз идеал бұрыш α₀', 'Үйкеліссіз идеал жылдамдық', 'Айналым периоды T']);
      labels(roX, ['Центрге Σ күштер (векторлардан)', 'm v²/R', 'T (секундомер)']);
      roT.set('a', fmt(b.N / 1000, 2) + ' кН'); roT.set('b', fmt(b.f / 1000, 2) + ' кН ' + (Math.abs(b.f) < 1 ? '' : b.f > 0 ? '(жоғары)' : '(ішке-төмен)')); roT.set('c', fmt(b.muMin, 3)); roT.set('d', fmt(b.alphaIdeal * 180 / Math.PI, 1) + '°'); roT.set('e', al > 0 ? fmt(b.vIdeal, 2) + ' м/с' : '0 м/с'); roT.set('f', fmt(T, 2) + ' с');
      const Fc = b.N * Math.sin(al) - b.f * Math.cos(al); roX.set('a', fmt(Fc / 1000, 3) + ' кН'); roX.set('b', fmt(M_BANK * v * v / R / 1000, 3) + ' кН'); roX.set('c', '—');
      const mu = b.muMin; note.innerHTML = `Жол беті: құрғақ асфальт μ ≈ 0.7, дымқыл ≈ 0.4, мұз ≈ 0.1. Қажетті μ = <b>${fmt(mu, 2)}</b> → ${mu < 0.1 ? 'мұзда да тұрады' : mu < 0.4 ? 'дымқыл жолда да тұрады' : mu < 0.7 ? '<b>тек құрғақ асфальтта</b> тұрады' : '<b style="color:#ffb454">тіпті құрғақ асфальтта сырғиды</b>'}. v = ${fmt(b.vIdeal, 1)} м/с кезде (идеал) үйкеліс қажет емес.`;
      graph.box.style.display = 'none'; drawFBD();
    }
    pose(); setBtn();
  }

  function stepString(d) {
    const p = { cx: 0, cy: 0, R: P.R, v0: P.v, m: P.m };
    if (!cut) { C.stepRK4(st, p, d, false); } else {
      const onT = Math.hypot(st.x, st.y) <= R_TABLE;
      if (onT) { C.stepRK4(st, p, d, true); } else { st.x += st.vx * d; st.y += st.vy * d; const fq = C.fall(hb, vz, d, g0); hb = fq.h; vz = fq.vz; if (hb <= R_BALL) { hb = R_BALL; landed = true; } }
      if (!edgeInfo && !onT) { const dx = st.x - cutPos.x, dy = st.y - cutPos.y, vm = Math.hypot(cutPos.vx, cutPos.vy), ang = Math.acos(clamp((dx * cutPos.vx + dy * cutPos.vy) / (Math.hypot(dx, dy) * vm), -1, 1)); edgeInfo = { ang: ang * 180 / Math.PI }; roX.set('c', `үзу → шет: ${fmt(edgeInfo.ang, 2)}° (жанамадан)`); }
    }
    t += d;
    /* период: жинақталған бұрыш */
    if (!cut) { const ang = Math.atan2(st.y, st.x); let da = ang - (st.prevAng == null ? Math.atan2(0, P.R) : st.prevAng); while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; phiCum += da; st.prevAng = ang;
      const rev = Math.floor(phiCum / (2 * Math.PI)); if (rev > lastRev) { const tc = t - d + d * ((rev * 2 * Math.PI - (phiCum - da)) / da); Tmeas = Tmeas == null ? tc : tc - st.lastCross; st.lastCross = tc; lastRev = rev; roX.set('a', fmt(Tmeas, 3) + ' с'); } }
    velHist.push([t, st.vx, st.vy]); while (velHist.length > 1 && velHist[0][0] < t - 0.06) velHist.shift();
  }

  function stepCarousel(d) {
    const o = rd, tau = 2 * Math.PI; t += d; o.phi += o.om * d;
    if (o.stuck) {
      const c = Math.cos(o.phi), sn = Math.sin(o.phi); o.s.x = o.r * c; o.s.y = o.r * sn; o.s.vx = -o.om * o.r * sn; o.s.vy = o.om * o.r * c;
      const rev = Math.floor(o.phi / tau); if (rev > o.rev) { const tc = t - d + d * ((rev * tau - (o.phi - o.om * d)) / (o.om * d)); o.T = o.last == null ? tc : tc - o.last; o.last = tc; o.rev = rev; roX.set('a', fmt(o.T, 3) + ' с'); }
    } else if (!o.off) {
      C.carouselStep(o.s, { omega: o.om, mu: P.cmu, g: g0 }, d);
      if (Math.hypot(o.s.x, o.s.y) >= R_PLAT) { o.off = true; o.edge = { x: o.s.x, y: o.s.y, vx: o.s.vx, vy: o.s.vy }; roX.set('c', 'платформадан шықты: жанама бойымен ұшады'); }
    } else {
      o.s.x += o.s.vx * d; o.s.y += o.s.vy * d; const fq = C.fall(o.h, o.vz, d, g0); o.h = fq.h; o.vz = fq.vz;
      if (o.h <= 0) { o.h = 0; o.landed = true; roX.set('c', 'жерге түсті'); }
    }
    velHist.push([t, o.s.vx, o.s.vy]); while (velHist.length > 1 && velHist[0][0] < t - 0.06) velHist.shift();
  }

  function drawFBD() {
    if (P.mode !== 'bank' || !bank.b) return;
    const narrow = window.innerWidth <= 900, W = narrow ? 230 : 300, H = narrow ? 150 : 200, dpr = Math.min(window.devicePixelRatio || 1, 2), ctx = fbdC.getContext('2d');
    fbdC.width = W * dpr; fbdC.height = H * dpr; fbdC.style.width = W + 'px'; fbdC.style.height = H + 'px'; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const txt = PL.Theme.css('--txt') || '#333', mut = PL.Theme.css('--mut') || '#777', b = bank.b, al = bank.al, W0 = M_BANK * g0, Fc = M_BANK * P.kV * P.kV / P.kR;
    const k = (H * 0.33) / Math.max(W0, b.N, Math.abs(b.f), Fc), u = [Math.cos(al), -Math.sin(al)], n = [-Math.sin(al), -Math.cos(al)], P0 = [W * 0.55, H * 0.7], Cc = [P0[0] + n[0] * 12, P0[1] + n[1] * 12];
    ctx.lineCap = 'round'; ctx.strokeStyle = mut; ctx.globalAlpha = 0.45; ctx.setLineDash([3, 4]); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(P0[0] - 105, P0[1]); ctx.lineTo(P0[0] + 105, P0[1]); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    ctx.strokeStyle = '#8b9096'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(P0[0] - u[0] * 105, P0[1] - u[1] * 105); ctx.lineTo(P0[0] + u[0] * 105, P0[1] + u[1] * 105); ctx.stroke();
    ctx.save(); ctx.translate(Cc[0], Cc[1]); ctx.rotate(-al); ctx.fillStyle = '#d96a6a'; ctx.fillRect(-19, -10, 38, 20); ctx.fillStyle = '#9fb6c8'; ctx.fillRect(-9, -9, 16, 7); ctx.restore();
    const arrow = (v, col, lab, dash, off) => { const L = Math.hypot(v[0], v[1]); if (L < 3) return; const e = [Cc[0] + v[0], Cc[1] + v[1]], d = [v[0] / L, v[1] / L]; ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 2.6; ctx.setLineDash(dash ? [5, 4] : []); ctx.beginPath(); ctx.moveTo(Cc[0], Cc[1]); ctx.lineTo(e[0] - d[0] * 7, e[1] - d[1] * 7); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); ctx.moveTo(e[0], e[1]); ctx.lineTo(e[0] - d[0] * 9 - d[1] * 4.5, e[1] - d[1] * 9 + d[0] * 4.5); ctx.lineTo(e[0] - d[0] * 9 + d[1] * 4.5, e[1] - d[1] * 9 - d[0] * 4.5); ctx.fill(); ctx.font = '600 11px system-ui,sans-serif'; ctx.fillText(lab, e[0] + off[0], e[1] + off[1]); };
    arrow([0, W0 * k], '#6b7480', 'mg', false, [6, 4]); arrow([n[0] * b.N * k, n[1] * b.N * k], '#2faa6a', 'N', false, [6, -2]);
    if (Math.abs(b.f) > 5) arrow([u[0] * b.f * k, u[1] * b.f * k], '#e0a33a', 'f', false, b.f > 0 ? [6, -2] : [-14, -6]);
    arrow([-Fc * k, 0], '#e0555a', 'ΣF = mv²/R', true, [-36, -8]);
    ctx.fillStyle = mut; ctx.font = '11px system-ui,sans-serif'; ctx.fillText('← орталық', 8, H - 8); ctx.fillText('α = ' + fmt(P.kA, 0) + '°', P0[0] + 50, P0[1] - 5);
    ctx.fillStyle = txt;
  }
  PL.Theme.on(() => drawFBD());

  function pose() {
    const cs = fit.cs;
    if (P.mode === 'carousel') {
      const o = rd, s = o.s, bx = s.x, bz = -s.y, hy = o.h, ph = [bx, hy + 0.5, bz], sp = Math.hypot(s.vx, s.vy);
      [0, 1].forEach((i) => { const a = o.phi + i * Math.PI / 2, c = Math.cos(a), sn = Math.sin(a); cSp[i].R = [c, 0, -sn, 0, 1, 0, sn, 0, c]; cSp[i].scale = [2 * R_PLAT * 0.96, 0.02, 0.22]; cSp[i].pos = [0, H_PLAT + 0.01, 0]; });
      rBody.scale = [0.2, 0.8, 0.2]; rBody.pos = [bx, hy + 0.4, bz]; rHead.scale = [0.16, 0.16, 0.16]; rHead.pos = [bx, hy + 0.97, bz];
      let a = [0, 0]; if (!o.off) a = o.stuck ? [-o.om * o.om * s.x, -o.om * o.om * s.y] : C.carouselAccel(s, { omega: o.om, mu: P.cmu, g: g0 });
      const am = Math.hypot(a[0], a[1]), kv = 0.2, ka = 0.12, r = 0.03;
      if (P.showV) { arrV.set(ph, [s.vx * kv, 0, -s.vy * kv], r); lV.visible = true; lV.pos = V.add(ph, [s.vx * kv, 0.35, -s.vy * kv]); lV.set(`v = ${fmt(sp, 2)} м/с`); } else { arrV.show(false); lV.visible = false; }
      if (P.showA && am > 1e-6) { const La = Math.min(am * ka, 2.4); arrA.set(ph, [a[0] / am * La, 0, -a[1] / am * La], r); lA.visible = true; lA.pos = V.add(ph, [a[0] / am * La * 0.55, 0.45, -a[1] / am * La * 0.55]); lA.set(`a = ${fmt(am, 2)} м/с²`); } else { arrA.show(false); lA.visible = false; }
      trailPts.push([bx, hy + 0.05, bz]); if (trailPts.length > 900) trailPts.shift(); if (trailPts.length % 3 === 0 || o.off) trail.setPoints(trailPts, 0.015);
      let amm = null; if (velHist.length > 2 && !o.off) { const q0 = velHist[0], q1 = velHist[velHist.length - 1], dt = q1[0] - q0[0]; if (dt > 0.02) amm = Math.hypot(q1[1] - q0[1], q1[2] - q0[2]) / dt; } if (amm != null) roX.set('b', fmt(amm, 2) + ' м/с²');
      chipS.set(`r = <b>${fmt(o.r, 1)}</b> м &nbsp; v = <b>${fmt(sp, 2)}</b> м/с &nbsp; ${o.off ? '<b style="color:#ffb454">ұшуда</b>' : o.stuck ? `f = <b>${fmt(M_RIDER * am, 0)}</b> Н` : '<b style="color:#ffb454">сырғуда</b>'}`);
    } else if (P.mode === 'string') {
      const bx = st.x, bz = -st.y, ph = [bx, hb, bz];
      ball.scale = [R_BALL, R_BALL, R_BALL]; ball.pos = ph;
      const peg = [0, H_TABLE + R_BALL, 0], vec = V.sub([bx, H_TABLE + R_BALL, bz], peg), L = V.len(vec);
      if (!cut && L > 1e-4) { strO.visible = true; strO.R = PL.rotYto(vec); strO.scale = [0.012, L, 0.012]; strO.pos = V.add(peg, V.mul(vec, 0.5)); } else strO.visible = false;
      const vm = Math.hypot(st.vx, st.vy), ac = !cut ? vm * vm / P.R : 0, ax = !cut ? -ac * st.x / Math.hypot(st.x, st.y) : 0, ay = !cut ? -ac * st.y / Math.hypot(st.x, st.y) : 0;
      const kv = 0.16, ka = 0.06, r = 0.022;
      if (P.showV && (hb <= H_TABLE + R_BALL + 1e-6 || cut)) { arrV.set(ph, [st.vx * kv, 0, -st.vy * kv], r); lV.visible = true; lV.pos = V.add(ph, [st.vx * kv, 0.12, -st.vy * kv]); lV.set(`v = ${fmt(vm, 2)} м/с`); } else { arrV.show(false); lV.visible = false; }
      if (P.showA && !cut) { const La = Math.min(ac * ka, 0.95 * P.R); arrA.set(ph, [ax / ac * La, 0, -ay / ac * La], r); lA.visible = true; lA.pos = V.add(ph, [ax / ac * La * 0.6, 0.2, -ay / ac * La * 0.6]); lA.set(`a = ${fmt(ac, 1)} м/с²`); } else { arrA.show(false); lA.visible = false; }
      trailPts.push([bx, hb, bz]); if (trailPts.length > 900) trailPts.shift(); if (trailPts.length % 3 === 0 || cut) trail.setPoints(trailPts, 0.012);
      let am = null; if (velHist.length > 2 && !cut) { const a = velHist[0], b = velHist[velHist.length - 1], dt = b[0] - a[0]; if (dt > 0.02) am = Math.hypot(b[1] - a[1], b[2] - a[2]) / dt; } if (am != null) roX.set('b', fmt(am, 2) + ' м/с²');
      chipS.set(`R = <b>${fmt(P.R, 1)}</b> м &nbsp; |v| = <b>${fmt(vm, 2)}</b> м/с &nbsp; ${cut ? '<b style="color:#ffb454">жіп қиылды</b>' : `керілу = <b>${fmt(P.m * P.v * P.v / P.R, 2)}</b> Н`}`);
      graph.push && 0;
    } else if (P.mode === 'bridge') {
      const sNow = fly ? 0 : bs, ps = B.pt(clamp(sNow, -B.sEnd, B.sEnd)), k = fit.k;
      let origin, Rm, nvec;
      if (!fly) { origin = [ps.x, ps.y, 0]; Rm = [ps.d[0], ps.d[1], 0, ps.n[0], ps.n[1], 0, 0, 0, 1]; nvec = [ps.n[0], ps.n[1], 0]; }
      else { const a = Math.atan2(fly.vy, fly.vx); origin = [fly.x, fly.y - CARH * k, 0]; Rm = [Math.cos(a), Math.sin(a), 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 1]; nvec = [0, 1, 0]; }
      const hh = poseCar(origin, Rm, k), cc = V.add(origin, mv(Rm, [0, hh, 0]));
      const Nn = fly || bLand ? 0 : (B.onArc(bs) ? (B.conv ? C.bridgeConvexN(M_CAR, P.bv, P.bR, ps.th, g0) : C.bridgeConcaveN(M_CAR, P.bv, P.bR, ps.th, g0)) : M_CAR * g0 * Math.cos(TM)); Nnow = Nn;
      const kA = 0.5 * k / 1000, W = M_CAR * g0;
      arrW.set(cc, [0, -W * kA, 0], 0.07 * k); lW.visible = true; lW.pos = V.add(cc, [1.4 * k, -W * kA * 0.6, 0]); lW.set(`mg = ${fmt(W / 1000, 1)} кН`);
      if (Nn > 1) { arrN.set(cc, V.mul(nvec, Nn * kA), 0.07 * k); lN.visible = true; lN.pos = V.add(cc, V.add(V.mul(nvec, Nn * kA), [-1.8 * k, 0.5 * k, 0])); lN.set(`N = ${fmt(Nn / 1000, 1)} кН`); } else { arrN.show(false); lN.visible = false; }
      roX.set('a', fly || bLand ? '0 (ұшуда)' : fmt(Nn / 1000, 2) + ' кН'); roX.set('b', bLand ? 'жерге түсті' : fly ? 'жолдан ажырады: еркін ұшу' : bs < -B.sA ? 'бастапқы жол (тік)' : B.onArc(bs) ? 'доға бойымен' : 'тұйық жол');
      chipS.set(`N = <b>${fmt(Nn / 1000, 2)}</b> кН &nbsp; N/mg = <b>${fmt(Nn / W, 2)}</b> &nbsp; v = <b>${fmt(P.bv, 1)}</b> м/с`);
      if (running || t === 0) { /* графикті қадамда толтырады */ }
    } else {
      const R = P.kR, al = bank.al, ph = bank.phi, rh = [Math.cos(ph), 0, Math.sin(ph)], tt = [-Math.sin(ph), 0, Math.cos(ph)], n = [-Math.sin(al) * rh[0], Math.cos(al), -Math.sin(al) * rh[2]], u = [Math.cos(al) * rh[0], Math.sin(al), Math.cos(al) * rh[2]];
      const Rm = [...tt, ...n, -u[0], -u[1], -u[2]], origin = [R * rh[0], bank.hc, R * rh[2]], k = fit.cs * 1.5, hh = poseCar(origin, Rm, k), cc = V.add(origin, V.mul(n, hh)), b = bank.b, kA = 0.5 * k / 1000, W = M_BANK * g0;
      arrW.set(cc, [0, -W * kA, 0], 0.07 * k); lW.visible = true; lW.pos = V.add(cc, [0, -W * kA - 0.8 * k, 0]); lW.set(`mg = ${fmt(W / 1000, 1)} кН`);
      arrN.set(cc, V.mul(n, b.N * kA), 0.07 * k); lN.visible = true; lN.pos = V.add(cc, V.add(V.mul(n, b.N * kA), [0, 0.8 * k, 0])); lN.set(`N = ${fmt(b.N / 1000, 1)} кН`);
      if (Math.abs(b.f) > 5) { arrF.set(cc, V.mul(u, b.f * kA), 0.07 * k); lF.visible = true; lF.pos = V.add(cc, V.add(V.mul(u, b.f * kA), [0, 0.8 * k, 0])); lF.set(`f = ${fmt(b.f / 1000, 1)} кН`); } else { arrF.show(false); lF.visible = false; }
      chipS.set(`α = <b>${fmt(P.kA, 0)}°</b> &nbsp; v = <b>${fmt(P.kV, 1)}</b> м/с &nbsp; μ_мин = <b>${fmt(b.muMin, 2)}</b>`);
    }
    chipT.set(`t = <b>${fmt(t, 2)}</b> с`);
  }

  eng.onFrame = (dt) => {
    if (running && !done()) {
      let rem = dt * P.scale; const h = 1 / 960;
      while (rem > 1e-12 && !done()) {
        const d = Math.min(h, rem);
        if (P.mode === 'carousel') stepCarousel(d);
        else if (P.mode === 'string') stepString(d);
        else if (P.mode === 'bridge') stepBridge(d);
        else { bank.phi += (P.kV / P.kR) * d; t += d; const lap = Math.floor(bank.phi / (2 * Math.PI)); if (lap > bank.lap) { const tc = t - d + d * ((lap * 2 * Math.PI - (bank.phi - (P.kV / P.kR) * d)) / ((P.kV / P.kR) * d)); bank.T = bank.last == null ? tc : tc - bank.last; bank.last = tc; bank.lap = lap; roX.set('c', fmt(bank.T, 3) + ' с'); } }
        rem -= d;
      }
      if (P.mode === 'carousel') graph.push(t, [rd.s.x, rd.s.y]); else if (P.mode === 'string') graph.push(t, [st.x, st.y]); else if (P.mode === 'bridge') graph.push(t, [(Nnow - M_CAR * g0) / 1000, null]);
      if (done()) { running = false; setBtn(); }
    }
    if (P.mode === 'bank') { /* камера орнында */ }
    pose(); graph.draw();
  };

  function stepBridge(d) {
    const v = P.bv, R = P.bR;
    if (!fly) {
      bs += v * d; t += d; const ps = B.pt(clamp(bs, -B.sEnd, B.sEnd));
      if (B.conv && B.onArc(bs)) { const N = C.bridgeConvexN(M_CAR, v, R, ps.th, g0); if (N <= 0) { fly = { x: ps.x + ps.n[0] * CARH * fit.k, y: ps.y + ps.n[1] * CARH * fit.k, vx: v * ps.d[0], vy: v * ps.d[1], t0: t }; } }
      if (bs >= B.sEnd) bs = B.sEnd;
    } else {
      const fq = C.fall(fly.y, fly.vy, d, g0); fly.y = fq.h; fly.vy = fq.vz; fly.x += fly.vx * d; t += d;
      if (t - fly.t0 > 0.05 && fly.y - CARH * fit.k <= Math.max(0, roadY(fly.x))) { bLand = true; }
    }
  }

  sync(); refresh(); eng.snapCamera(); eng.start();
  window.addEventListener('resize', () => refresh());
  window.__circ = { P, refresh, get rd() { return rd; },  run() { refresh(); running = true; setBtn(); }, cut: cutString, get t() { return t; }, get st() { return st; }, get fly() { return fly; }, get bs() { return bs; }, get bank() { return bank; }, get Tmeas() { return Tmeas; }, get Nnow() { return Nnow; }, get landed() { return landed; }, get bLand() { return bLand; }, get edge() { return edgeInfo; } };
})();
