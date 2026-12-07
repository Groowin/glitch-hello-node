/* Тақырып: Гидростатика — қатынас ыдыстар (p=ρgh), гидравликалық пресс (Паскаль), Архимед күші мен жүзу */
(function () {
  'use strict';
  const { UI, Kit } = PL, X = PL.X_hydrostatics, fmt = UI.fmt, G = X.G, rgb = PL.rgb;
  const shell = UI.shell({ title: 'Гидростатика: қысым, Паскаль, Архимед', sub: 'p = ρgh · гидравликалық пресс · F_A = ρgV · жүзу шарты · 7–10-сынып' });
  const eng = UI.boot(shell, { skyTop: [0.42, 0.6, 0.84], skyBot: [0.84, 0.9, 0.95], fogK: 0.004 });
  window.__eng = eng;
  const M = Kit.meshes(eng), ground = Kit.ground(eng, M, 4000, '#7c9470'), scenery = Kit.natureAuto(eng, M, { seed: 41 });
  scenery.update(1, [0, 0, 0], { x0: -6, x1: 6, zFront: 5, zBack: -5 });
  const LIQ = { water: { c: '#4aa3e0', a: 0.5 }, salt: { c: '#3fb0b8', a: 0.52 }, oil: { c: '#d9b44a', a: 0.55 }, glycerin: { c: '#a8c98a', a: 0.55 }, mercury: { c: '#9aa0a8', a: 0.9 } };
  const P = { mode: 'press0', liq: 'water', h: 0.8, d: 0.4, S1: 10, S2: 200, F1: 120, mLoad: 150, shape: 'cube', rb: 600, held: false, dive: 0.25, scale: 1 };
  P.mode = 'vessels';
  const objs = { vessels: [], press: [], arch: [] };
  const add = (mode, geo, o) => { const ob = eng.add(geo, o); objs[mode].push(ob); return ob; };
  const lab = (mode, cls) => { const l = eng.label('', [0, 0, 0], cls || 'sm'); objs[mode].push(l); return l; };
  const AXX = PL.rotYto([1, 0, 0]);
  const glass = { color: rgb('#cfe6f2'), alpha: 0.13, shadow: false }, liqO = (mode) => add(mode, M.cyl, { color: rgb('#4aa3e0'), alpha: 0.5, shadow: false });
  const setLiq = (o, k) => { o.color = rgb(LIQ[k].c); o.alpha = LIQ[k].a; };

  /* ================= 1. ҚАТЫНАС ЫДЫСТАР ================= */
  const VR = { A: { x: -1.3, r: 0.35 }, B: { x: 0, r: 0.1 }, C: { x: 1.3, r1: 0.12, r2: 0.35, hs: 0.5 } }, YB = 0.12, VH = 1.5;
  const vBase = add('vessels', M.box, { color: rgb('#8b8e93'), spec: 0.1 });
  const gA = add('vessels', M.cyl, glass), gB = add('vessels', M.cyl, glass), gC1 = add('vessels', M.cyl, glass), gC2 = add('vessels', M.cyl, glass), gP = add('vessels', M.cyl, glass);
  const lA = liqO('vessels'), lB = liqO('vessels'), lC1 = liqO('vessels'), lC2 = liqO('vessels'), lP = liqO('vessels');
  const lvl = add('vessels', M.box, { color: rgb('#2f6fd8'), emis: [0.1, 0.15, 0.3], shadow: false }), probe = add('vessels', M.sphere, { color: rgb('#d96a6a'), emis: [0.2, 0.05, 0.05], shadow: false });
  const tH = lab('vessels', 'n'), tP = lab('vessels'), tPb = lab('vessels', 'n');

  /* ================= 2. ГИДРАВЛИКАЛЫҚ ПРЕСС ================= */
  const PH = 1.1, YP = 0.12, VIS = 4;                                                  // көрсету масштабы: радиус = VIS·√(S/π)
  const pBase = add('press', M.box, { color: rgb('#8b8e93'), spec: 0.1 }), pg1 = add('press', M.cyl, glass), pg2 = add('press', M.cyl, glass), pgP = add('press', M.cyl, glass);
  const pl1 = liqO('press'), pl2 = liqO('press'), plP = liqO('press'), pis1 = add('press', M.cyl, { color: rgb('#c9ced4'), spec: 0.5, shin: 50 }), pis2 = add('press', M.cyl, { color: rgb('#c9ced4'), spec: 0.5, shin: 50 });
  const rod = add('press', M.box, { color: rgb('#5a5f66'), spec: 0.2 }), loadO = add('press', M.box, { color: rgb('#d96a6a'), spec: 0.4, shin: 40 });
  const aF1 = Kit.arrow(eng, M, '#2f6fd8'), aF2 = Kit.arrow(eng, M, '#2f9a6a'); [aF1, aF2].forEach((a) => a.show(false));
  const tS1 = lab('press'), tS2 = lab('press'), tLd = lab('press');
  let pd1 = 0, pRun = false;

  /* ================= 3. АРХИМЕД ================= */
  const TW = 1.7, TD = 0.8, TH = 1.45, TB = 0.1, HW = 1.1;                           // ыдыс: ені, тереңдігі, биіктігі, түбі; су деңгейі (әлемдік y)
  const tBase = add('arch', M.box, { color: rgb('#8b8e93'), spec: 0.1 }), tWalls = [0, 1, 2, 3].map(() => add('arch', M.box, glass)), tWater = add('arch', M.box, { color: rgb('#4aa3e0'), alpha: 0.5, shadow: false }), tSurf = add('arch', M.box, { color: rgb('#bfe3f7'), emis: [0.08, 0.1, 0.12], alpha: 0.5, shadow: false });
  const bCube = add('arch', M.box, { color: rgb('#d9a03a'), spec: 0.35, shin: 40 }), bSph = add('arch', M.sphere, { color: rgb('#d9a03a'), spec: 0.35, shin: 40 }), cord = add('arch', M.box, { color: rgb('#2e3238'), shadow: false });
  const aW = Kit.arrow(eng, M, '#c84a4a'), aA = Kit.arrow(eng, M, '#2f9a6a'); [aW, aA].forEach((a) => a.show(false));
  const lBd = lab('arch', 'n'), lW = lab('arch'), lA2 = lab('arch');
  let ast = X.init(0.5), ap = null, aYeq = null, aRun = false;
  const SIZE = { cube: 0.2, sphere: 0.13 };
  const archP = () => ({ shape: P.shape, size: SIZE[P.shape], rhoB: P.rb, rhoF: X.RHO[P.liq], g: G, c: 0, yFloor: TB - HW + X.half(P.shape, SIZE[P.shape]), h: 0.0005 });

  /* ================= интерфейс ================= */
  const chipT = UI.chip(shell.hud, '', 'big'), chipS = UI.chip(shell.hud, '');
  const graph = UI.graph(shell.stage, { title: 'y(t), см', series: [{ name: 'модель', color: '#4f8cff' }, { name: 'тепе-теңдік', color: '#d9a03a' }], window: 12 });
  const pnl = shell.panel, sM = UI.section(pnl, 'Тәжірибе');
  UI.segment(sM, [['vessels', 'Қысым'], ['press', 'Пресс'], ['arch', 'Архимед']], P.mode, (k) => { P.mode = k; refresh(); });
  const liqSeg = (parent, cb) => UI.segment(parent, [['water', 'Су'], ['salt', 'Тұзды'], ['oil', 'Мұнай'], ['glycerin', 'Глиц.'], ['mercury', 'Сынап']], P.liq, cb);
  const gV = UI.section(pnl, 'Қатынас ыдыстар (түбі біріккен)');
  const lw = document.createElement('div'); lw.className = 'ctl'; lw.innerHTML = '<div class="row"><span>Сұйық</span></div>'; gV.append(lw); liqSeg(lw, (k) => { P.liq = k; });
  UI.slider(gV, { label: 'Сұйық деңгейі h (түптен)', min: 0.2, max: 1.3, step: 0.05, value: P.h, unit: 'м', onInput: (v) => { P.h = v; } });
  UI.slider(gV, { label: 'Датчиктің тереңдігі d', min: 0, max: 1.3, step: 0.05, value: P.d, unit: 'м', onInput: (v) => { P.d = v; } });
  const secP = UI.section(pnl, 'Гидравликалық пресс');
  UI.slider(secP, { label: 'Кіші поршень ауданы S₁', min: 5, max: 40, step: 1, value: P.S1, unit: 'см²', onInput: (v) => { P.S1 = v; pReset(); } });
  UI.slider(secP, { label: 'Үлкен поршень ауданы S₂', min: 50, max: 400, step: 10, value: P.S2, unit: 'см²', onInput: (v) => { P.S2 = v; pReset(); } });
  UI.slider(secP, { label: 'Жүктің массасы m', min: 20, max: 500, step: 10, value: P.mLoad, unit: 'кг', onInput: (v) => { P.mLoad = v; pReset(); } });
  const slF1 = UI.slider(secP, { label: 'Кіші поршеньге күш F₁', min: 5, max: 400, step: 1, value: P.F1, unit: 'Н', onInput: (v) => { P.F1 = v; } });
  UI.buttons(secP, [{ text: 'F₁ = F_min', onClick: () => { P.F1 = Math.min(400, Math.ceil(X.hydMinForce(P.mLoad, P.S1 / 1e4, P.S2 / 1e4) * 1.001)); slF1.set(P.F1); } }]);
  const secA = UI.section(pnl, 'Архимед: дене сұйықта');
  const sh = document.createElement('div'); sh.className = 'ctl'; sh.innerHTML = '<div class="row"><span>Дене пішіні</span></div>'; secA.append(sh); UI.segment(sh, [['cube', 'Куб'], ['sphere', 'Шар']], P.shape, (k) => { P.shape = k; aReset(); });
  const lw2 = document.createElement('div'); lw2.className = 'ctl'; lw2.innerHTML = '<div class="row"><span>Сұйық</span></div>'; secA.append(lw2); liqSeg(lw2, (k) => { P.liq = k; aReset(); });
  UI.slider(secA, { label: 'Дененің тығыздығы ρ', min: 100, max: 8000, step: 50, value: P.rb, unit: 'кг/м³', onInput: (v) => { P.rb = v; aReset(); } });
  const hw = document.createElement('div'); hw.className = 'ctl'; hw.innerHTML = '<div class="row"><span>Режим</span></div>'; secA.append(hw); UI.segment(hw, [['free', 'Еркін (түсіру)'], ['held', 'Динамометрде']], 'free', (k) => { P.held = k === 'held'; aReset(); });
  UI.slider(secA, { label: 'Динамометрде: батыру тереңдігі', min: 0, max: 0.8, step: 0.01, value: P.dive, unit: 'м', onInput: (v) => { P.dive = v; } });
  const sC = UI.section(pnl, 'Басқару'), btnGo = UI.buttons(sC, [{ id: 'go', text: '▶ Іске қосу', cls: 'pri', onClick: () => { if (P.mode === 'press') { pRun = !pRun; } else if (P.mode === 'arch') { if (!P.held) { aReset(); aRun = true; } } setBtn(); } }, { text: '↺ Бастапқы күй', onClick: () => { if (P.mode === 'press') pReset(); else if (P.mode === 'arch') aReset(); setBtn(); } }]);
  const sTV = UI.section(pnl, 'Теория (қысым)'), roTV = UI.readout(sTV, [['a', 'Сұйық тығыздығы ρ', 'кг/м³'], ['b', 'Түптегі қысым p = ρgh', 'кПа', true], ['c', 'Датчиктегі қысым p = ρgd', 'кПа', true], ['d', 'A ыдыс: F_түп · салмағы', 'Н'], ['e', 'B ыдыс: F_түп · салмағы', 'Н'], ['f', 'C ыдыс: F_түп · салмағы', 'Н']]);
  const sTP = UI.section(pnl, 'Теория (пресс)'), roTP = UI.readout(sTP, [['a', 'Қысым p = F₁/S₁', 'кПа'], ['b', 'Үлкен поршеньдегі күш F₂ = F₁S₂/S₁', 'Н', true], ['c', 'Жүкті көтеретін ең аз F_min', 'Н', true], ['d', 'Күштен ұтыс S₂/S₁', '']]);
  const sXP = UI.section(pnl, 'Тәжірибе (пресс)'), roXP = UI.readout(sXP, [['a', 'Кіші поршеньнің жалпы жолы d₁ (бірнеше басу)', 'м'], ['b', 'Үлкен поршень көтерілуі d₂ = d₁S₁/S₂', 'см', true], ['c', 'Күш жұмысы A₁ = F₁d₁', 'Дж'], ['d', 'Жүкке жұмыс A₂ = mg·d₂', 'Дж'], ['e', 'Күйі', '']]);
  const sTA = UI.section(pnl, 'Теория (Архимед)'), roTA = UI.readout(sTA, [['a', 'Дененің массасы m · көлемі V', ''], ['b', 'Толық батқандағы F_A = ρgV', 'Н', true], ['c', 'Салмағы mg', 'Н', true], ['d', 'Нәтиже', '', true], ['e', 'Батқан үлес V_б/V = ρ_д/ρ_с', '']]);
  const sXA = UI.section(pnl, 'Тәжірибе (Архимед)'), roXA = UI.readout(sXA, [['a', 'Центр биіктігі y (беттен)', 'см'], ['b', 'Қазіргі F_A', 'Н'], ['c', 'Динамометр P = mg − F_A / түп реакциясы', 'Н', true], ['d', 'Батқан үлес', '']]);
  UI.theory(pnl, 'Формулалар мен идея', `
    <p><b>Сұйық қысымы</b> тереңдікке тура пропорционал: <span class="fm">p = ρ·g·h</span> (артық қысым; атмосфералық <span class="fm">p₀ ≈ 101 325 Па</span> қосылады). Қысым ыдыстың пішініне тәуелсіз, тек тереңдік пен сұйық тығыздығына байланысты — сондықтан қатынас ыдыстарда деңгей бірдей. Ыдыс түбіне күш <span class="fm">F = ρgh·S_түп</span> сұйық салмағынан үлкен немесе кіші болуы мүмкін («гидростатикалық парадокс»): қалғанын қабырғалар көтереді.</p>
    <p><b>Паскаль заңы:</b> жабық сұйыққа түсірілген қысым барлық бағытта өзгеріссіз беріледі. Гидравликалық пресс: <span class="fm">${UI.frac('F₁', 'S₁')} = ${UI.frac('F₂', 'S₂')}</span>. Күштен ұтқанда жолда ұтыласыз: <span class="fm">S₁d₁ = S₂d₂</span>, ал жұмыс <span class="fm">F₁d₁ = F₂d₂</span> өзгермейді (үйкеліссіз). Жүк көтерілу үшін <span class="fm">F₁ ≥ mg·S₁/S₂</span>.</p>
    <p><b>Архимед заңы:</b> сұйыққа батқан денеге көтеруші күш әсер етеді, <span class="fm">F_A = ρ_с·g·V_батқан</span>. Ол денеге ықпал ететін қысым күштерінің қосындысы: төменгі бетте қысым үлкен, сондықтан <span class="fm">F_A = (p_төмен − p_жоғары)·S = ρ g a·S</span>. Дене: <span class="fm">ρ_д &lt; ρ_с</span> болса жүзеді, батқан үлес <span class="fm">ρ_д/ρ_с</span>; <span class="fm">ρ_д = ρ_с</span> — қалқиды; <span class="fm">ρ_д &gt; ρ_с</span> — батады. Динамометр: <span class="fm">P = mg − F_A</span>.</p>
    <p>Жүзу тепе-теңдігінен ауытқыған дене қайтарушы күш <span class="fm">k = ρ_с·g·A</span> әсерінен тербеледі (T = 2π√(m/k)), үйкеліс оны тоқтатады. Модельде ыдыс кең (деңгей өзгермейді), ыдыс түбі тірейді.</p>`);

  /* ---- қатынас ыдыстар ---- */
  function poseVessels() {
    const rho = X.RHO[P.liq], h = P.h, d = Math.min(P.d, h), hs = VR.C.hs;
    vBase.pos = [0, 0.03, 0]; vBase.scale = [3.4, 0.06, 0.8];
    [gA, lA].forEach((o, i) => { o.pos = [VR.A.x, YB + (i ? h : VH) / 2, 0]; o.scale = [VR.A.r * (i ? 0.97 : 1), i ? h : VH, VR.A.r * (i ? 0.97 : 1)]; });
    [gB, lB].forEach((o, i) => { o.pos = [VR.B.x, YB + (i ? h : VH) / 2, 0]; o.scale = [VR.B.r * (i ? 0.95 : 1), i ? h : VH, VR.B.r * (i ? 0.95 : 1)]; });
    gC1.pos = [VR.C.x, YB + hs / 2, 0]; gC1.scale = [VR.C.r1, hs, VR.C.r1]; gC2.pos = [VR.C.x, YB + hs + (VH - hs) / 2, 0]; gC2.scale = [VR.C.r2, VH - hs, VR.C.r2];
    const h1 = Math.min(h, hs), h2 = Math.max(0, h - hs); lC1.pos = [VR.C.x, YB + h1 / 2, 0]; lC1.scale = [VR.C.r1 * 0.95, h1, VR.C.r1 * 0.95]; lC2.visible = h2 > 0; lC2.pos = [VR.C.x, YB + hs + h2 / 2, 0]; lC2.scale = [VR.C.r2 * 0.97, h2, VR.C.r2 * 0.97];
    gP.R = AXX; gP.pos = [0, YB, 0]; gP.scale = [0.075, 2.6, 0.075]; lP.R = AXX; lP.pos = [0, YB, 0]; lP.scale = [0.065, 2.6, 0.065];
    [lA, lB, lC1, lC2, lP].forEach((o) => setLiq(o, P.liq));
    lvl.pos = [0, YB + h, 0.4]; lvl.scale = [3.0, 0.01, 0.01];
    probe.pos = [VR.A.x, YB + h - d, 0]; probe.scale = [0.05, 0.05, 0.05];
    tH.pos = [VR.B.x, YB + h + 0.12, 0.4]; tH.set(`h = ${fmt(h, 2)} м`); tP.pos = [VR.A.x + 0.5, YB + h - d, 0.1]; tP.set(`p = ${fmt(rho * G * d / 1000, 2)} кПа`); tPb.pos = [0, YB - 0.08, 0.45]; tPb.set(`түп: ${fmt(rho * G * h / 1000, 2)} кПа`);
    const ab = Math.PI * VR.A.r ** 2, bb = Math.PI * VR.B.r ** 2, cb = Math.PI * VR.C.r1 ** 2;
    const vol = [ab * h, bb * h, Math.PI * VR.C.r1 ** 2 * h1 + Math.PI * VR.C.r2 ** 2 * h2], ar = [ab, bb, cb], ks = ['d', 'e', 'f'];
    roTV.set('a', fmt(rho, 0)); roTV.set('b', fmt(rho * G * h / 1000, 3)); roTV.set('c', fmt(rho * G * d / 1000, 3));
    ks.forEach((k, i) => roTV.set(k, `${fmt(rho * G * h * ar[i], 1)} · ${fmt(rho * G * vol[i], 1)}`));
    chipT.set(`p<sub>түп</sub> = <b>${fmt(rho * G * h / 1000, 2)}</b> кПа`); chipS.set(`${X.NAMES[P.liq]}: ρ = ${fmt(rho, 0)} кг/м³ · ыдыс пішініне тәуелсіз`);
  }

  /* ---- пресс ---- */
  function pReset() { pd1 = 0; pRun = false; setBtn(); }
  function posePress(dt) {
    const S1 = P.S1 / 1e4, S2 = P.S2 / 1e4, F1 = P.F1, m = P.mLoad, Fmin = X.hydMinForce(m, S1, S2), r1 = VIS * Math.sqrt(S1 / Math.PI), r2 = VIS * Math.sqrt(S2 / Math.PI), xL = -(r1 + r2) / 2 - 0.35, xR = (r1 + r2) / 2 + 0.35 - 0.0;
    const moves = F1 >= Fmin, d2max = 0.45, d1max = d2max * S2 / S1, vP = 0.6, STROKE = 0.4;   // d₁ — кіші поршеньнің ЖАЛПЫ жолы (бірнеше басу, клапандармен)
    if (pRun && dt > 0) { if (moves) pd1 = Math.min(d1max, pd1 + vP * dt); if (pd1 >= d1max - 1e-12) { pRun = false; setBtn(); } }
    const d2 = X.hydDisp(pd1, S1, S2), yTopL = YP + 0.6 - (pd1 % STROKE), yTopR = YP + 0.6 + d2;
    pBase.pos = [0, 0.03, 0]; pBase.scale = [Math.abs(xR - xL) + r1 + r2 + 0.5, 0.06, 0.8];
    pg1.pos = [xL, YP + PH / 2, 0]; pg1.scale = [r1 + 0.012, PH, r1 + 0.012]; pg2.pos = [xR, YP + PH / 2, 0]; pg2.scale = [r2 + 0.012, PH, r2 + 0.012];
    pgP.R = AXX; pgP.pos = [(xL + xR) / 2, YP, 0]; pgP.scale = [0.05, Math.abs(xR - xL), 0.05];
    pl1.pos = [xL, YP + (yTopL - YP) / 2, 0]; pl1.scale = [r1, yTopL - YP, r1]; pl2.pos = [xR, YP + (yTopR - YP) / 2, 0]; pl2.scale = [r2, yTopR - YP, r2];
    plP.R = AXX; plP.pos = [(xL + xR) / 2, YP, 0]; plP.scale = [0.04, Math.abs(xR - xL), 0.04];
    [pl1, pl2, plP].forEach((o) => setLiq(o, 'water'));
    pis1.pos = [xL, yTopL + 0.03, 0]; pis1.scale = [r1, 0.06, r1]; pis2.pos = [xR, yTopR + 0.03, 0]; pis2.scale = [r2, 0.06, r2];
    rod.pos = [xL, yTopL + 0.35, 0]; rod.scale = [0.03, 0.6, 0.03];
    const s = 0.2 + 0.07 * Math.cbrt(m / 50); loadO.pos = [xR, yTopR + 0.06 + s / 2, 0]; loadO.scale = [Math.min(2 * r2 * 0.9, s * 1.6), s, Math.min(2 * r2 * 0.9, s * 1.6)];
    const kf = 0.0016, up = (F) => Math.min(1.1, F * kf);
    aF1.set([xL, yTopL + 0.65 + up(F1), 0], [0, -up(F1), 0], 0.025); aF1.show(true);
    tS1.pos = [xL, 0.0, 0.55]; tS1.set(`S₁ = ${fmt(P.S1, 0)} см²`); tS2.pos = [xR, 0.0, 0.55]; tS2.set(`S₂ = ${fmt(P.S2, 0)} см²`); tLd.pos = [xR, yTopR + 0.25 + s, 0.2]; tLd.set(`m = ${fmt(m, 0)} кг`);
    roTP.set('a', fmt(F1 / S1 / 1000, 1)); roTP.set('b', fmt(X.hydForce(F1, S1, S2), 0)); roTP.set('c', fmt(Fmin, 1)); roTP.set('d', fmt(S2 / S1, 1) + ' ×');
    roXP.set('a', fmt(pd1, 2)); roXP.set('b', fmt(d2 * 100, 2)); roXP.set('c', fmt(F1 * pd1, 1)); roXP.set('d', fmt(m * G * d2, 1)); roXP.set('e', moves ? (pd1 >= d1max - 1e-9 ? 'шекке жетті' : pRun ? 'жүк көтерілуде' : 'F₁ ≥ F_min') : 'F₁ < F_min: жүк көтерілмейді');
    chipT.set(`F₂ = <b>${fmt(X.hydForce(F1, S1, S2), 0)}</b> Н &nbsp; (mg = ${fmt(m * G, 0)} Н)`); chipS.set(moves ? `S₂/S₁ = ${fmt(S2 / S1, 1)} ·  d₂ = d₁/${fmt(S2 / S1, 1)}` : 'F₁ жеткіліксіз: F₁ < F_min');
  }

  /* ---- Архимед ---- */
  function aReset() {
    ap = archP(); ap.c = X.dampingFor(ap, 0.18); aYeq = X.equilibrium(ap.shape, ap.size, ap.rhoB, ap.rhoF);
    ast = X.init(P.held ? 0.5 : 0.55); aRun = false; graph.clear(); graph.push(0, [ast.y * 100, aYeq == null ? ap.yFloor * 100 : aYeq * 100]); setBtn();
    if (P.held) aRun = false;
  }
  function poseArch(dt) {
    ap = archP(); const c0 = ap.c; ap.c = X.dampingFor(ap, 0.18) || c0;
    const size = ap.size, half = X.half(ap.shape, size), sg = P.shape === 'cube';
    aYeq = X.equilibrium(ap.shape, size, ap.rhoB, ap.rhoF);
    if (P.held) { ast.y = half - P.dive; ast.v = 0; } else if (aRun && dt > 0) { X.step(ast, ap, dt); graph.push(ast.t, [ast.y * 100, aYeq == null ? ap.yFloor * 100 : aYeq * 100]); }
    const y = ast.y, wy = HW + y;
    tBase.pos = [0, TB / 2, 0]; tBase.scale = [TW + 0.1, TB, TD + 0.1];
    tWalls[0].pos = [-TW / 2, TB + (TH - TB) / 2, 0]; tWalls[0].scale = [0.03, TH - TB, TD]; tWalls[1].pos = [TW / 2, TB + (TH - TB) / 2, 0]; tWalls[1].scale = [0.03, TH - TB, TD];
    tWalls[2].pos = [0, TB + (TH - TB) / 2, TD / 2]; tWalls[2].scale = [TW, TH - TB, 0.03]; tWalls[3].pos = [0, TB + (TH - TB) / 2, -TD / 2]; tWalls[3].scale = [TW, TH - TB, 0.03];
    tWater.pos = [0, TB + (HW - TB) / 2, 0]; tWater.scale = [TW - 0.04, HW - TB, TD - 0.04]; setLiq(tWater, P.liq); tSurf.pos = [0, HW, 0]; tSurf.scale = [TW - 0.04, 0.008, TD - 0.04];
    bCube.visible = sg; bSph.visible = !sg; const col = rgb(P.rb > ap.rhoF ? '#c07a4a' : '#d9a03a');
    const o = sg ? bCube : bSph; o.pos = [0, wy, 0]; o.scale = sg ? [size, size, size] : [size, size, size]; o.color = col;
    const m = X.mass(ap.rhoB, ap.shape, size), Wt = m * G, Fa = X.buoyancy(ap.rhoF, ap.shape, size, y), top = wy + half;
    cord.visible = P.held; cord.pos = [0, (top + TH + 0.35) / 2, 0]; cord.scale = [0.012, TH + 0.35 - top, 0.012];
    const kf = 0.0025, len = (F) => Math.min(0.6, F * kf);
    aW.show(true); aW.set([size * 0.62 + 0.18, wy, 0.5], [0, -len(Wt), 0], 0.02); aA.show(Fa > 0.01); if (Fa > 0.01) aA.set([-(size * 0.62 + 0.18), wy - len(Fa) / 2, 0.5], [0, len(Fa), 0], 0.02);
    lW.pos = [size * 0.62 + 0.18, wy - len(Wt) - 0.1, 0.5]; lW.set(`mg = ${fmt(Wt, 1)} Н`); lA2.visible = Fa > 0.01; lA2.pos = [-(size * 0.62 + 0.18), wy + len(Fa) / 2 + 0.1, 0.5]; lA2.set(`F_A = ${fmt(Fa, 1)} Н`);
    lBd.pos = [0, top + 0.12, 0.45]; lBd.set(`ρ = ${fmt(P.rb, 0)} кг/м³`);
    const V = X.volume(ap.shape, size), rf = ap.rhoF, FaMax = rf * G * V, sinks = aYeq == null;
    roTA.set('a', `${fmt(m, 2)} кг · ${fmt(V * 1000, 2)} л`); roTA.set('b', fmt(FaMax, 2)); roTA.set('c', fmt(Wt, 2));
    roTA.set('d', P.rb < rf ? 'жүзеді (ρ_д < ρ_с)' : P.rb === rf ? 'қалқиды' : 'батады (ρ_д > ρ_с)'); roTA.set('e', fmt(Math.min(1, P.rb / rf), 3));
    roXA.set('a', fmt(y * 100, 2)); roXA.set('b', fmt(Fa, 2));
    const onFloor = !P.held && ast.onFloor; roXA.set('c', P.held ? fmt(X.apparentWeight(ap, y), 2) : onFloor ? fmt(X.floorReaction(ap, y), 2) : '—'); roXA.set('d', fmt(X.submergedVolume(ap.shape, size, y) / V, 3));
    chipT.set(`F_A = <b>${fmt(Fa, 1)}</b> Н &nbsp; mg = <b>${fmt(Wt, 1)}</b> Н`); chipS.set(P.held ? `динамометр: P = mg − F_A = <b>${fmt(X.apparentWeight(ap, y), 1)}</b> Н` : sinks ? 'ρ_д ≥ ρ_с: дене батады' : `жүзеді: ${fmt(Math.min(1, P.rb / rf) * 100, 1)} % батқан (теория)`);
  }

  /* ---- жалпы ---- */
  function setBtn() { btnGo.go.textContent = (P.mode === 'press' && pRun) ? '⏸ Тоқтату' : (P.mode === 'arch' ? '▶ Түсіру' : '▶ Басу'); }
  function frame(cx, cy, halfW, halfH, yaw, pitch) {
    const asp = (eng.cssW || 900) / (eng.cssH || 600), tf = Math.tan(eng.fov / 2), dd = Math.max(halfW / (tf * Math.min(asp, 1.4)), halfH / tf);
    eng.flyTo([cx, cy, 0], dd, yaw, pitch);
  }
  function refresh() {
    ['vessels', 'press', 'arch'].forEach((k) => objs[k].forEach((o) => { o.visible = k === P.mode; }));
    const v = P.mode === 'vessels', p = P.mode === 'press', a = P.mode === 'arch';
    gV.style.display = sTV.style.display = v ? '' : 'none'; secP.style.display = sTP.style.display = sXP.style.display = p ? '' : 'none'; secA.style.display = sTA.style.display = sXA.style.display = a ? '' : 'none';
    sC.style.display = v ? 'none' : ''; graph.box.style.display = a ? '' : 'none'; if (!p) { aF1.show(false); aF2.show(false); } if (!a) { aW.show(false); aA.show(false); }
    if (v) frame(0, 0.8, 2.3, 1.0, 0.15, 0.1);
    if (p) { pReset(); frame(0, 0.8, 1.7, 1.15, 0.1, 0.1); }
    if (a) { aReset(); frame(0, 0.9, 0.95, 0.85, 0.15, 0.1); }
    setBtn(); eng.snapCamera();
  }
  eng.onFrame = (dt) => {
    const d = Math.min(dt, 0.1) * P.scale;
    if (P.mode === 'vessels') poseVessels(); else if (P.mode === 'press') posePress(d); else poseArch(d);
    graph.draw(); eng.shadowCenter = [0, 0.8, 0]; eng.shadowRadius = 6;
  };
  window.__hyd = { P, get ast() { return ast; }, get ap() { return ap; }, get yeq() { return aYeq; }, get pd1() { return pd1; }, setMode(m) { P.mode = m; refresh(); }, runArch() { aReset(); aRun = true; }, runPress() { pRun = true; }, aReset, refresh };
  refresh(); eng.start();
})();
