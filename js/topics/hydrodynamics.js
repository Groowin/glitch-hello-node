/* Тақырып: Гидродинамика және тұтқырлық — үздіксіздік пен Бернулли (Вентури құбыры), Торричелли ағуы, Стокс заңы (шарик тұтқыр сұйықта) */
(function () {
  'use strict';
  const { UI, Kit } = PL, X = PL.X_hydrodynamics, fmt = UI.fmt, G = X.G, rgb = PL.rgb;
  const shell = UI.shell({ title: 'Гидродинамика және тұтқырлық', sub: 'S·v = const · p + ρv²/2 = const · v = √(2gh) · F = 6πηrv · 8–10-сынып' });
  const eng = UI.boot(shell, { skyTop: [0.42, 0.6, 0.84], skyBot: [0.84, 0.9, 0.95], fogK: 0.004 });
  window.__eng = eng;
  const M = Kit.meshes(eng), ground = Kit.ground(eng, M, 4000, '#7c9470'), scenery = Kit.natureAuto(eng, M, { seed: 52 });
  scenery.update(1, [0, 0, 0], { x0: -6, x1: 6, zFront: 5, zBack: -5 });
  const P = { mode: 'pipe', scale: 1 };
  const objs = { pipe: [], tank: [], ball: [] };
  const add = (mode, geo, o) => { const ob = eng.add(geo, o); objs[mode].push(ob); return ob; };
  const lab = (mode, cls) => { const l = eng.label('', [0, 0, 0], cls || 'sm'); objs[mode].push(l); return l; };
  const AXX = PL.rotYto([1, 0, 0]);
  const glass = { color: rgb('#cfe6f2'), alpha: 0.14, shadow: false };
  const TB = 0.06;                                                                    // үстел қалыңдығы: үстел беті y = TB
  const WATER = rgb('#4aa3e0');
  const dyn = (mode, hex, alpha) => { const col = rgb(hex), mesh = eng.mesh({ pos: new Float32Array(0), nor: new Float32Array(0), idx: new Uint32Array(0) }, true); const ob = eng.add(mesh, { color: col, alpha, spec: 0.25, shin: 40, shadow: false }); objs[mode].push(ob); ob.mesh = mesh; return ob; };

  /* ================= 1. ВЕНТУРИ ҚҰБЫРЫ ================= */
  const PP = { Q: 5, p1: 6, r1: 0.05, r2: 0.025 };                                  // Q л/с, p₁ кПа (артық), радиустар м
  const XA = -0.45, XB = -0.15, XC = 0.15, XD = 0.45, XL = 0.95, Y0 = TB + 0.22, HC = 1.15, XP = [-0.7, 0, 0.7], RHO = 1000;
  const pipeP = () => ({ r1: PP.r1, r2: PP.r2, xa: XA, xb: XB, xc: XC, xd: XD, Q: PP.Q / 1000, p1: PP.p1 * 1000, rho: RHO });
  function pipeGeo(p) {
    const nx = 96, na = 40, pos = [], nor = [], idx = [], dx = 2 * XL / nx;
    for (let i = 0; i <= nx; i++) {
      const x = -XL + i * dx, r = X.radius(x, p), dr = (X.radius(x + 1e-4, p) - X.radius(x - 1e-4, p)) / 2e-4, nn = Math.hypot(dr, 1);
      for (let j = 0; j <= na; j++) { const a = j / na * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); pos.push(x, Y0 + r * c, r * s); nor.push(-dr / nn, c / nn, s / nn); }
    }
    for (let i = 0; i < nx; i++) for (let j = 0; j < na; j++) { const a = i * (na + 1) + j, b = a + na + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    return { pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint32Array(idx) };
  }
  const pipeO = dyn('pipe', '#bcd9ea', 0.3);
  const bench = add('pipe', M.box, { color: rgb('#8b8e93'), spec: 0.1 });
  const stands = [-0.82, 0.82].map(() => add('pipe', M.box, { color: rgb('#6f757c'), spec: 0.15 }));
  const colG = XP.map(() => add('pipe', M.cyl, glass)), colL = XP.map(() => add('pipe', M.cyl, { color: WATER, alpha: 0.55, shadow: false }));
  const eLine = add('pipe', M.box, { color: rgb('#e3b341'), emis: [0.35, 0.28, 0.05], shadow: false });
  const NT = 30, tracers = [], trO = [];
  let seed = 0; const rnd = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  for (let i = 0; i < NT; i++) { tracers.push({ x: 0, f: 0.12 + 0.78 * rnd(seed++), th: 2 * Math.PI * rnd(seed++) }); trO.push(add('pipe', M.sphere, { color: rgb('#4f8cff'), emis: [0.1, 0.15, 0.3], spec: 0.3, shadow: false })); }
  const lCol = XP.map(() => lab('pipe')), lE = lab('pipe', 'n'), lS = [lab('pipe', 'n'), lab('pipe', 'n'), lab('pipe', 'n')];
  function tracersInit() {
    const p = pipeP(); seed = 1000;
    tracers.forEach((t, i) => { t.x = -XL; t.f = 0.12 + 0.78 * rnd(seed++); t.th = 2 * Math.PI * rnd(seed++); let age = i * 0.12; while (age > 0) { const d = Math.min(0.01, age); t.x = X.tracerStep(t.x, p, d); age -= d; if (t.x > XL) break; } });
  }

  /* ================= 2. ТОРРИЧЕЛЛИ ================= */
  const TK = { mode: 'three', h0: 1.0, d: 3, yH: 0.3 };                            // деңгей м, тесік диаметрі см, тесік биіктігі м
  const RT = 0.15, HT = 1.3, HOLES3 = [0.2, 0.5, 0.8];
  let tRun = true, tt = 0, ts = 0, tPhase = [0, 0, 0];                              // ts — тесік үстіндегі тереңдік (бір тесік режимі)
  const tBench = add('tank', M.box, { color: rgb('#8b8e93'), spec: 0.1 });
  const tGlass = add('tank', M.cyl, glass), tWater = add('tank', M.cyl, { color: WATER, alpha: 0.5, shadow: false }), tSurf = add('tank', M.cyl, { color: rgb('#bfe3f7'), emis: [0.08, 0.1, 0.12], alpha: 0.5, shadow: false });
  const tBot = add('tank', M.cyl, { color: rgb('#6f757c'), spec: 0.2 });
  const holeO = [0, 1, 2].map(() => add('tank', M.cyl, { color: rgb('#2e3238'), spec: 0.2 }));
  const plugO = [0, 1, 2].map(() => add('tank', M.cyl, { color: rgb('#c84a4a'), spec: 0.2 }));
  const jetT = [0, 1, 2].map(() => dyn('tank', '#5aaee8', 0.7));
  const NDR = 9, drop = [0, 1, 2].map(() => Array.from({ length: NDR }, () => add('tank', M.sphere, { color: rgb('#8fcdf2'), alpha: 0.85, spec: 0.4, shadow: false })));
  const rulerBar = add('tank', M.box, { color: rgb('#e8e6df'), spec: 0.1 }), ticks = [];
  for (let i = 0; i <= 16; i++) ticks.push(add('tank', M.box, { color: rgb('#2e3238') }));
  const mark = [0, 1, 2].map(() => add('tank', M.sphere, { color: rgb('#d96a6a'), emis: [0.25, 0.05, 0.05], shadow: false }));
  const lRul = [0.5, 1.0, 1.5].map(() => lab('tank', 'n')), lMark = [lab('tank'), lab('tank'), lab('tank')], lLev = lab('tank', 'n'), lHole = [lab('tank', 'n'), lab('tank', 'n'), lab('tank', 'n')];

  /* ================= 3. СТОКС: ШАРИК ТҰТҚЫР СҰЙЫҚТА ================= */
  const LQ = { water: { c: '#4aa3e0', a: 0.3 }, oil: { c: '#d9b44a', a: 0.4 }, glycerin: { c: '#a8c98a', a: 0.45 }, honey: { c: '#c98a2e', a: 0.6 } };
  const BC = { steel: '#9ea6ad', glass: '#7fd0c8', lead: '#5b6168', wood: '#a9794a' };
  const BP = { liq: 'glycerin', ball: 'steel', r: 2, drag: 'sn' };                // r — мм
  const RB = 0.07, HB = 0.75, DISP = 8;                                              // түтік радиусы, биіктігі; шарик көрсету үлкейтуі
  let bs = X.ballInit(), bp = null, bRun = false, bDone = false, gW = 1;
  const bBench = add('ball', M.box, { color: rgb('#8b8e93'), spec: 0.1 }), bGlass = add('ball', M.cyl, glass), bLiq = add('ball', M.cyl, { color: rgb(LQ.glycerin.c), alpha: 0.45, shadow: false });
  const bBot = add('ball', M.cyl, { color: rgb('#6f757c'), spec: 0.2 }), ball = add('ball', M.sphere, { color: rgb(BC.steel), spec: 0.7, shin: 80 });
  const bTicks = []; for (let i = 0; i <= 7; i++) bTicks.push(add('ball', M.box, { color: rgb('#2e3238') }));
  const aMg = Kit.arrow(eng, M, '#c84a4a'), aFa = Kit.arrow(eng, M, '#2f9a6a'), aFd = Kit.arrow(eng, M, '#2f6fd8'); [aMg, aFa, aFd].forEach((a) => a.show(false));
  const lMg = lab('ball'), lFa = lab('ball'), lFd = lab('ball'), lBr = lab('ball', 'n');
  const bParams = () => ({ r: BP.r / 1000, rhoB: X.BALL[BP.ball].rho, rhoF: X.LIQ[BP.liq].rho, eta: X.LIQ[BP.liq].eta, mode: BP.drag, g: G, h: 1e-4 });
  const bY = { top: TB + HB - 0.06, bot: TB + 0.06 }, travel = () => bY.top - bY.bot;

  /* ================= интерфейс ================= */
  const chipT = UI.chip(shell.hud, '', 'big'), chipS = UI.chip(shell.hud, '');
  const gTank = UI.graph(shell.stage, { title: 'h(t), см', series: [{ name: 'модель', color: '#4f8cff' }, { name: 'Торричелли формуласы', color: '#d9a03a' }], window: 30 });
  const gBall = UI.graph(shell.stage, { title: '|v|(t), см/с', series: [{ name: 'модель', color: '#4f8cff' }, { name: 'шекті v_ш', color: '#d9a03a' }], window: 10 });
  const pnl = shell.panel, sM = UI.section(pnl, 'Тәжірибе');
  UI.segment(sM, [['pipe', 'Вентури'], ['tank', 'Торричелли'], ['ball', 'Тұтқырлық']], P.mode, (k) => { P.mode = k; refresh(); });
  const sPipe = UI.section(pnl, 'Құбыр: үздіксіздік және Бернулли');
  UI.slider(sPipe, { label: 'Шығын Q', min: 1, max: 10, step: 0.5, value: PP.Q, unit: 'л/с', onInput: (v) => { PP.Q = v; pipeRebuild(); } });
  UI.slider(sPipe, { label: 'Кіріс қысымы p₁ (артық)', min: 2, max: 10, step: 0.5, value: PP.p1, unit: 'кПа', onInput: (v) => { PP.p1 = v; } });
  UI.slider(sPipe, { label: 'Кең бөлік радиусы r₁', min: 3, max: 6, step: 0.5, value: PP.r1 * 100, unit: 'см', onInput: (v) => { PP.r1 = v / 100; if (PP.r2 > PP.r1 * 0.8) { PP.r2 = PP.r1 * 0.8; } pipeRebuild(); } });
  UI.slider(sPipe, { label: 'Тар бөлік (мойын) радиусы r₂', min: 1.5, max: 4, step: 0.5, value: PP.r2 * 100, unit: 'см', onInput: (v) => { PP.r2 = Math.min(v / 100, PP.r1 * 0.8); pipeRebuild(); } });
  const sTank = UI.section(pnl, 'Ыдыстан сұйықтың ағуы');
  const mw = document.createElement('div'); mw.className = 'ctl'; mw.innerHTML = '<div class="row"><span>Тесіктер</span></div>'; sTank.append(mw);
  UI.segment(mw, [['three', 'Үш тесік (деңгей тұрақты)'], ['one', 'Бір тесік (босау)']], TK.mode, (k) => { TK.mode = k; tReset(); refresh(); });
  UI.slider(sTank, { label: 'Су деңгейі h₀ (үстелден)', min: 0.4, max: 1.2, step: 0.05, value: TK.h0, unit: 'м', onInput: (v) => { TK.h0 = v; tReset(); } });
  UI.slider(sTank, { label: 'Тесік диаметрі d', min: 1, max: 5, step: 0.5, value: TK.d, unit: 'см', onInput: (v) => { TK.d = v; tReset(); } });
  const slY = UI.slider(sTank, { label: 'Тесік биіктігі y (бір тесік)', min: 0.05, max: 0.9, step: 0.05, value: TK.yH, unit: 'м', onInput: (v) => { TK.yH = v; tReset(); } });
  const sBall = UI.section(pnl, 'Шарик тұтқыр сұйықта');
  const lw = document.createElement('div'); lw.className = 'ctl'; lw.innerHTML = '<div class="row"><span>Сұйық</span></div>'; sBall.append(lw);
  UI.segment(lw, [['water', 'Су'], ['oil', 'Май'], ['glycerin', 'Глиц.'], ['honey', 'Бал']], BP.liq, (k) => { BP.liq = k; bReset(); });
  const bw = document.createElement('div'); bw.className = 'ctl'; bw.innerHTML = '<div class="row"><span>Шарик материалы</span></div>'; sBall.append(bw);
  UI.segment(bw, [['steel', 'Болат'], ['glass', 'Шыны'], ['lead', 'Қорғ.'], ['wood', 'Ағаш']], BP.ball, (k) => { BP.ball = k; bReset(); });
  UI.slider(sBall, { label: 'Шарик радиусы r', min: 0.5, max: 8, step: 0.5, value: BP.r, unit: 'мм', onInput: (v) => { BP.r = v; bReset(); } });
  const dw = document.createElement('div'); dw.className = 'ctl'; dw.innerHTML = '<div class="row"><span>Кедергі моделі</span></div>'; sBall.append(dw);
  UI.segment(dw, [['stokes', 'Стокс F = 6πηrv'], ['sn', 'Re түзетуімен']], BP.drag, (k) => { BP.drag = k; bReset(); });
  const sS = UI.section(pnl, 'Уақыт'); UI.slider(sS, { label: 'Уақыт масштабы', min: 0.1, max: 10, step: 0.1, value: 1, unit: '×', onInput: (v) => { P.scale = v; } });
  const sC = UI.section(pnl, 'Басқару'), btnGo = UI.buttons(sC, [{ id: 'go', text: '▶ Іске қосу', cls: 'pri', onClick: () => { if (P.mode === 'tank') tRun = !tRun; else if (P.mode === 'ball') { if (bDone) bReset(); bRun = !bRun; } setBtn(); } }, { text: '↺ Бастапқы күй', onClick: () => { if (P.mode === 'tank') tReset(); else if (P.mode === 'ball') bReset(); else tracersInit(); setBtn(); } }]);
  const sTP = UI.section(pnl, 'Теория (құбыр)'), roTP = UI.readout(sTP, [['a', 'Көлденең қималар S₁ · S₂', 'см²'], ['b', 'Жылдамдықтар v₁ · v₂ = Q/S', 'м/с', true], ['c', 'Қысымдар p₁ · p₂', 'кПа', true], ['d', 'Δp = ρ(v₂²−v₁²)/2', 'кПа'], ['e', 'Толық арын p/ρg + v²/2g', 'м']]);
  const sXP = UI.section(pnl, 'Тәжірибе (құбыр)'), roXP = UI.readout(sXP, [['a', 'Пьезометрлер деңгейі (3 нүкте)', 'см', true], ['b', 'Мойында: S₂v₂ / S₁v₁', ''], ['c', 'Санмен: бөлшек өтетін уақыт', 'с'], ['d', 'Теория: V/Q', 'с'], ['e', 'Күйі', '']]);
  const sTT = UI.section(pnl, 'Теория (Торричелли)'), roTT = UI.readout(sTT, [['a', 'Тесік/ыдыс аудандарының қатынасы', ''], ['b', 'Ағу жылдамдығы v = √(2g·s)', 'м/с', true], ['c', 'Қашықтық l = 2√(y·(H−y))', 'м', true], ['d', 'Ең үлкен l (y = H/2)', 'м'], ['e', 'Босау уақыты T = √(2s₀/g)·S₀/S', 'с']]);
  const sXT = UI.section(pnl, 'Тәжірибе (Торричелли)'), roXT = UI.readout(sXT, [['a', 'Уақыт t', 'с'], ['b', 'Су деңгейі h (модель)', 'см', true], ['c', 'Су деңгейі h (формула)', 'см'], ['d', 'Санмен түсу қашықтығы l', 'м', true], ['e', 'Қате |l_сан − l_теор|', 'м']]);
  const sTB = UI.section(pnl, 'Теория (Стокс)'), roTB = UI.readout(sTB, [['a', 'Тығыздықтар ρ_ш · ρ_с', 'кг/м³'], ['b', 'Шекті жылдамдық v_ш = 2r²(ρ_ш−ρ_с)g/(9η)', 'мм/с', true], ['c', 'Релаксация уақыты τ = 2ρ_ш r²/(9η)', 'мс'], ['d', 'Рейнольдс саны Re = ρ_с v_ш 2r/η', '', true], ['e', 'Стокс заңы', '']]);
  const sXB = UI.section(pnl, 'Тәжірибе (Стокс)'), roXB = UI.readout(sXB, [['a', 'Уақыт t', 'с'], ['b', 'Жылдамдық |v|', 'мм/с', true], ['c', 'Жүрген жол', 'см'], ['d', 'Қазіргі Re', ''], ['e', 'mg · F_A · F_кедергі', 'мН'], ['f', 'Шекті жылдамдық (модель)', 'мм/с']]);
  UI.theory(pnl, 'Формулалар мен идея', `
    <p><b>Үздіксіздік теңдеуі:</b> сығылмайтын сұйық үшін шығын тұрақты, <span class="fm">Q = S₁v₁ = S₂v₂</span>. Құбыр тарылса жылдамдық артады: <span class="fm">v₂ = v₁·S₁/S₂</span>.</p>
    <p><b>Бернулли теңдеуі</b> (горизонталь құбыр, тұтқырлықсыз): <span class="fm">p + ρv²/2 = const</span>. Жылдамдық өскен жерде қысым төмендейді: <span class="fm">p₁ − p₂ = ρ(v₂² − v₁²)/2</span>. Пьезометр түтігіндегі баған биіктігі <span class="fm">h = p/ρg</span> (қиманың бойында <span class="fm">p + ρgy = const</span>, сондықтан деңгей құбырдың кез келген нүктесінен бірдей). Сары сызық — толық арын <span class="fm">p/ρg + v²/2g</span>: ол барлық қимада бірдей, ал пьезометр деңгейі одан жылдамдық арыны <span class="fm">v²/2g</span> шамасына төмен. Вентури шығынөлшегіші Δp-ны өлшеп, <span class="fm">Q = S₁√(2Δp / ρ(S₁²/S₂² − 1))</span> табады. Бөлшектер ағыс сызығымен орташа жылдамдықпен қозғалады (профиль жалпақ деп алынған).</p>
    <p><b>Торричелли формуласы:</b> тесік пен су бетінің арасындағы тереңдік <span class="fm">s</span> болса, <span class="fm">v = √(2gs)</span> (еркін түскен дененің жылдамдығындай). Көлденең шыққан ағын параболамен ұшады: <span class="fm">l = v·√(2y/g) = 2√(y·(H − y))</span>, мұнда y — тесік биіктігі, H — су бетінің биіктігі. Ең үлкен қашықтық <span class="fm">y = H/2</span> болғанда (<span class="fm">l = H</span>), ал y мен H − y симметриялы болғандықтан екі тесіктің қашықтығы бірдей болады. Деңгей: <span class="fm">dh/dt = −(S/S₀)√(2gh)</span> ⇒ <span class="fm">√h = √h₀ − (S/S₀)√(g/2)·t</span>, босау уақыты <span class="fm">T = (S₀/S)√(2h₀/g)</span>. Жуықтау: тесік ыдыстан әлдеқайда кіші (S ≪ S₀), ағын қысылуы ескерілмейді.</p>
    <p><b>Тұтқырлық (Стокс):</b> шағын шарик баяу қозғалғанда кедергі күші <span class="fm">F = 6πηrv</span>. Түсетін шарикке <span class="fm">mg</span> (төмен), <span class="fm">F_A = ρ_с g V</span> (жоғары) және <span class="fm">F</span> әсер етеді; күштер теңескенде жылдамдық тұрақтанады: <span class="fm">v_ш = 2r²(ρ_ш − ρ_с)g / (9η)</span>. Жылдамдық <span class="fm">v(t) = v_ш(1 − e^(−t/τ))</span> заңымен өседі, <span class="fm">τ = 2ρ_ш r² / (9η)</span>. Стокс заңы тек <span class="fm">Re = ρ_с v·2r/η ≲ 1</span> кезінде дәл; үлкен Re-де кедергі артады (модельде Шиллер–Науманн түзетуі: <span class="fm">F = 6πηrv(1 + 0,15 Re^0,687)</span>). Тығыздығы сұйықтан аз шарик жоғары қалқиды. Көрсету үшін шарик 8 есе үлкейтілген, қозғалыс есебі нақты радиуспен жүреді.</p>`);

  /* ---- құбыр ---- */
  let pipeSig = '';
  function pipeRebuild() { const p = pipeP(); pipeSig = ''; eng.updateMesh(pipeO.mesh, pipeGeo(p)); tracersInit(); }
  function posePipe(dt) {
    const p = pipeP(), S1 = Math.PI * p.r1 ** 2, S2 = Math.PI * p.r2 ** 2, v1 = p.Q / S1, v2 = p.Q / S2, vmax = v2;
    const sig = [p.r1, p.r2].join(); if (sig !== pipeSig) { pipeSig = sig; eng.updateMesh(pipeO.mesh, pipeGeo(p)); }
    bench.pos = [0, TB / 2, 0]; bench.scale = [2.3, TB, 0.5];
    stands.forEach((o, i) => { const hh = Y0 - 0.075 - TB; o.pos = [i ? 0.82 : -0.82, TB + hh / 2, 0]; o.scale = [0.07, hh, 0.12]; });
    /* бөлшектер */
    const step = dt * 1, n = Math.max(1, Math.ceil(step / 0.01));
    tracers.forEach((t, i) => {
      for (let k = 0; k < n; k++) t.x = X.tracerStep(t.x, p, step / n);
      if (t.x > XL) { t.x = -XL; t.f = 0.12 + 0.78 * rnd(seed++); t.th = 2 * Math.PI * rnd(seed++); }
      const r = X.radius(t.x, p) * t.f, o = trO[i], q = Math.min(1, X.speed(t.x, p) / vmax);
      o.pos = [t.x, Y0 + r * Math.cos(t.th), r * Math.sin(t.th)]; o.scale = [0.0085, 0.0085, 0.0085]; o.color = [0.31 + 0.69 * q, 0.55 - 0.1 * q + 0.1, 1 - 0.8 * q];
    });
    /* пьезометрлер */
    let bad = false;
    XP.forEach((x, i) => {
      const hd = X.head(x, p), top = Math.max(0, hd), v = X.speed(x, p), pr = X.pressure(x, p); if (hd < 0) bad = true;
      colG[i].pos = [x, Y0 + HC / 2, 0]; colG[i].scale = [0.02, HC, 0.02];
      colL[i].visible = top > 0.002; colL[i].pos = [x, Y0 + top / 2, 0]; colL[i].scale = [0.0165, Math.max(top, 1e-4), 0.0165]; colL[i].color = rgb(hd < 0 ? '#d96a6a' : '#4aa3e0');
      lCol[i].pos = [x, Y0 + Math.min(HC, top) + 0.1, 0]; lCol[i].set(`h = ${fmt(hd * 100, 1)} см`);
      lS[i].pos = [x, TB + 0.015, 0.2]; lS[i].set(`v = ${fmt(v, 2)} м/с<br>p = ${fmt(pr / 1000, 2)} кПа`);
    });
    const Ht = p.p1 / (RHO * G) + v1 * v1 / (2 * G);
    eLine.pos = [0, Y0 + Ht, 0]; eLine.scale = [2 * XL + 0.1, 0.006, 0.006]; lE.pos = [XL * 0.72, Y0 + Ht + 0.07, 0]; lE.set(`p/ρg + v²/2g = ${fmt(Ht * 100, 1)} см`);
    const pm = X.pressure(0, p), dp = X.dpVenturi(S1, S2, p.Q, RHO);
    roTP.set('a', `${fmt(S1 * 1e4, 1)} · ${fmt(S2 * 1e4, 1)}`); roTP.set('b', `${fmt(v1, 3)} · ${fmt(v2, 3)}`); roTP.set('c', `${fmt(p.p1 / 1000, 2)} · ${fmt(pm / 1000, 2)}`); roTP.set('d', fmt(dp / 1000, 3)); roTP.set('e', fmt(Ht, 4));
    const hs = XP.map((x) => X.head(x, p) * 100);
    roXP.set('a', hs.map((h) => fmt(h, 1)).join(' · ')); roXP.set('b', fmt((S2 * (p.Q / S2)) / (S1 * (p.Q / S1)), 4));
    let tt1 = 0, xx = -XL; while (xx < XL) { xx = X.tracerStep(xx, p, 0.005); tt1 += 0.005; }
    let Vol = 0; const nn = 4000, hx = 2 * XL / nn; for (let k = 0; k < nn; k++) { const xm = -XL + (k + 0.5) * hx; Vol += X.area(xm, p) * hx; }
    roXP.set('c', fmt(tt1, 3)); roXP.set('d', fmt(Vol / p.Q, 3)); roXP.set('e', bad ? 'p₂ < p_атм: ауа сорылады (p₁ арттырыңыз)' : 'қалыпты');
    chipT.set(`v₁ = <b>${fmt(v1, 2)}</b> → v₂ = <b>${fmt(v2, 2)}</b> м/с &nbsp; Δp = <b>${fmt(dp / 1000, 2)}</b> кПа`); chipS.set(bad ? 'p₂ < 0 (артық): модель шегінен тыс' : `S₁/S₂ = ${fmt(S1 / S2, 1)} · Q = ${fmt(PP.Q, 1)} л/с`);
  }

  /* ---- Торричелли ---- */
  const ratioT = () => (TK.d / 200) ** 2 / (RT * RT);
  const holeYs = () => (TK.mode === 'three' ? HOLES3 : [TK.yH]);
  function tReset() {
    if (TK.mode === 'one') { TK.yH = Math.min(TK.yH, TK.h0 - 0.05); slY.set(TK.yH, true); ts = TK.h0 - TK.yH; }
    tt = 0; tRun = true; tPhase = [0, 0.3, 0.6]; gTank.clear(); const T = TK.mode === 'one' ? X.drainTime(ts, ratioT()) : 30; gTank.setWindow(Math.max(2, T * 1.05));
    if (TK.mode === 'one') gTank.push(0, [TK.h0 * 100, TK.h0 * 100]); setBtn();
  }
  function poseTank(dt) {
    const three = TK.mode === 'three', ratio = ratioT(), hs = holeYs();
    if (tRun && dt > 0 && !three) { const n = Math.max(1, Math.ceil(dt / 0.02)); for (let i = 0; i < n; i++) ts = X.levelStep(ts, ratio, dt / n); tt += dt; const hh = hs[0] + ts; gTank.push(tt, [hh * 100, (hs[0] + X.levelAnalytic(TK.h0 - hs[0], ratio, tt)) * 100]); }
    else if (tRun && dt > 0) tt += dt;
    const h = three ? TK.h0 : hs[0] + ts;
    tBench.pos = [0.8, TB / 2, 0]; tBench.scale = [3.4, TB, 0.9];
    tBot.pos = [0, TB + 0.01, 0]; tBot.scale = [RT + 0.015, 0.02, RT + 0.015];
    tGlass.pos = [0, TB + HT / 2, 0]; tGlass.scale = [RT, HT, RT];
    tWater.pos = [0, TB + h / 2, 0]; tWater.scale = [RT * 0.975, Math.max(h, 1e-4), RT * 0.975]; tSurf.pos = [0, TB + h, 0]; tSurf.scale = [RT * 0.975, 0.006, RT * 0.975];
    lLev.pos = [-RT - 0.02, TB + h, 0.05]; lLev.set(`h = ${fmt(h, 2)} м`);
    rulerBar.pos = [RT + 0.8, TB + 0.003, 0.33]; rulerBar.scale = [1.6, 0.006, 0.035];
    ticks.forEach((o, i) => { const big = i % 5 === 0; o.pos = [RT + i * 0.1, TB + 0.008, 0.33 + (big ? 0 : 0.004)]; o.scale = [0.004, 0.006, big ? 0.035 : 0.022]; });
    lRul.forEach((l, i) => { l.pos = [RT + (i + 1) * 0.5, TB + 0.05, 0.4]; l.set(`${fmt((i + 1) * 0.5, 1)} м`); });
    const rH = TK.d / 200, rJ = rH * 0.85, out = [], num = [], thy = [];
    for (let k = 0; k < 3; k++) {
      const on = k < hs.length, y = on ? hs[k] : 0, s = on ? h - y : 0, active = on && s > 1e-4 && tRun, v = X.efflux(s);
      holeO[k].visible = on; holeO[k].R = AXX; holeO[k].pos = [RT, TB + y, 0]; holeO[k].scale = [rH * 1.25, 0.012, rH * 1.25];
      plugO[k].visible = on && !tRun && s > 1e-4; plugO[k].R = AXX; plugO[k].pos = [RT + 0.012, TB + y, 0]; plugO[k].scale = [rH * 1.1, 0.014, rH * 1.1];
      lHole[k].visible = on; lHole[k].pos = [-RT - 0.02, TB + y, 0.05 + 0.0]; lHole[k].set(`y = ${fmt(y, 2)} м`); lHole[k].pos = [RT + 0.09, TB + y + 0.035, 0.0];
      jetT[k].visible = active; mark[k].visible = active; lMark[k].visible = active; drop[k].forEach((o) => { o.visible = active; });
      if (active) {
        const tl = Math.sqrt(2 * y / G), pts = []; for (let i = 0; i <= 28; i++) { const q = jetPos(v, y, tl * i / 28); pts.push([RT + q[0], TB + q[1], 0]); }
        jetT[k].mesh && eng.updateMesh(jetT[k].mesh, PL.Geo.tube(pts, rJ, 8));
        tPhase[k] = (tPhase[k] + dt / tl) % 1;
        drop[k].forEach((o, i) => { const age = ((i / NDR + tPhase[k]) % 1) * tl, q = jetPos(v, y, age); o.pos = [RT + q[0], TB + q[1], 0]; const rr = rJ * 1.25; o.scale = [rr, rr, rr]; });
        const l = RT + X.jetLanding(v, y); mark[k].pos = [l, TB + 0.012, 0]; mark[k].scale = [0.02, 0.02, 0.02]; lMark[k].pos = [l, TB + 0.09, 0]; lMark[k].set(`${fmt(l - RT, 2)} м`);
        num.push(X.jetLanding(v, y)); thy.push(X.jetRange(y, h)); out.push(v);
      }
    }
    const s0 = three ? null : ts;
    roTT.set('a', fmt(ratio, 5));
    if (three) { roTT.set('b', hs.map((y) => fmt(X.efflux(Math.max(0, h - y)), 2)).join(' · ')); roTT.set('c', hs.map((y) => fmt(X.jetRange(y, h), 3)).join(' · ')); roTT.set('d', fmt(h, 3)); roTT.set('e', '— (деңгей тұрақты)'); }
    else { roTT.set('b', fmt(X.efflux(ts), 3)); roTT.set('c', fmt(X.jetRange(hs[0], h), 3)); roTT.set('d', fmt(h, 3)); roTT.set('e', `${fmt(X.drainTime(TK.h0 - hs[0], ratio), 2)} (қалды ${fmt(Math.max(0, X.drainTime(ts, ratio)), 2)})`); }
    roXT.set('a', fmt(tt, 2)); roXT.set('b', fmt(h * 100, 2)); roXT.set('c', three ? fmt(TK.h0 * 100, 2) : fmt((hs[0] + X.levelAnalytic(TK.h0 - hs[0], ratio, tt)) * 100, 2));
    roXT.set('d', num.length ? num.map((x) => fmt(x, 4)).join(' · ') : '—'); roXT.set('e', num.length ? num.map((x, i) => fmt(Math.abs(x - thy[i]), 5)).join(' · ') : '—');
    chipT.set(three ? `v = <b>${hs.map((y) => fmt(X.efflux(Math.max(0, h - y)), 2)).join(' · ')}</b> м/с` : `h = <b>${fmt(h, 2)}</b> м &nbsp; v = <b>${fmt(X.efflux(ts), 2)}</b> м/с`);
    chipS.set(three ? 'ең үлкен қашықтық — орташа тесік (y = H/2)' : (ts <= 1e-4 ? 'деңгей тесікке жетті — ағу тоқтады' : `l = 2√(y·(H−y)) = ${fmt(X.jetRange(hs[0], h), 2)} м`));
  }
  const jetPos = X.jetPos;

  /* ---- Стокс ---- */
  function bReset() {
    bp = bParams(); bs = X.ballInit(); bRun = false; bDone = false; gBall.clear();
    const vt = X.terminalNumeric(bp), sim = X.ballInit(); let guard = 0;
    while (Math.abs(sim.v) < 0.95 * Math.abs(vt) && sim.t < 60 && guard++ < 200000) X.ballStep(sim, bp, 5e-4);
    gW = Math.min(60, Math.max(0.02, 3 * sim.t)); gBall.setWindow(gW); gBall.push(0, [0, Math.abs(vt) * 100]); setBtn();
  }
  function poseBall(dt) {
    bp = bParams(); const rising = bp.rhoB < bp.rhoF, L = travel();
    if (bRun && dt > 0 && !bDone) {
      const vt = X.terminalNumeric(bp); let rem = dt;
      while (rem > 1e-12 && !bDone) {
        const c = bs.t < gW ? Math.min(rem, gW / 200) : rem; X.ballStep(bs, bp, c); rem -= c;
        if (bs.t <= gW + 1e-9) gBall.push(bs.t, [Math.abs(bs.v) * 100, Math.abs(vt) * 100]);
        if (Math.abs(bs.x) >= L) break;
      }
      if (Math.abs(bs.x) >= L) { bs.x = Math.sign(bs.x || 1) * L; bDone = true; bRun = false; setBtn(); }
    }
    bBench.pos = [0, TB / 2, 0]; bBench.scale = [0.6, TB, 0.6];
    bBot.pos = [0, TB + 0.015, 0]; bBot.scale = [RB + 0.01, 0.03, RB + 0.01];
    bGlass.pos = [0, TB + HB / 2, 0]; bGlass.scale = [RB, HB, RB];
    bLiq.pos = [0, TB + (HB - 0.03) / 2 + 0.0, 0]; bLiq.scale = [RB * 0.96, HB - 0.06, RB * 0.96]; bLiq.color = rgb(LQ[BP.liq].c); bLiq.alpha = LQ[BP.liq].a;
    bTicks.forEach((o, i) => { o.pos = [RB + 0.004, TB + 0.06 + i * 0.1, 0]; o.scale = [0.012, 0.004, 0.012]; });
    const yStart = rising ? bY.bot : bY.top, ypos = yStart - bs.x, rd = Math.min(bp.r * DISP, 0.045);
    ball.pos = [0, ypos, 0]; ball.scale = [rd, rd, rd]; ball.color = rgb(BC[BP.ball]);
    const V = X.vol(bp.r), mg = bp.rhoB * V * G, Fa = bp.rhoF * V * G, Fd = X.dragForce(bs.v, bp.r, bp.rhoF, bp.eta, bp.mode), k = 0.13 / mg;
    aMg.show(true); aMg.set([0.04, ypos, 0], [0, -mg * k, 0], 0.004); aFa.show(true); aFa.set([-0.07, ypos, 0], [0, Fa * k, 0], 0.004);
    const fdv = Fd * k, hasFd = Math.abs(Fd) > 1e-12; aFd.show(hasFd); if (hasFd) aFd.set([-0.04, ypos, 0], [0, Math.sign(Fd) * Math.max(Math.abs(fdv), 0.002), 0], 0.004);
    lMg.pos = [0.075, ypos - mg * k - 0.02, 0]; lMg.set(`mg`); lFa.pos = [-0.07, ypos + Fa * k + 0.02, 0]; lFa.set(`F_A`);
    lFd.visible = hasFd; lFd.pos = [-0.04, ypos + Math.sign(Fd) * Math.max(Math.abs(fdv), 0.002) + (Fd >= 0 ? 0.045 : -0.045), 0]; lFd.set('F');
    lBr.pos = [0, TB - 0.02, 0.2]; lBr.set(`${X.LIQ[BP.liq].name} (η = ${fmt(bp.eta, 3)} Па·с)`);
    const vtS = X.stokesTerminal(bp.r, bp.rhoB, bp.rhoF, bp.eta), vtN = X.terminalNumeric(bp), tau = X.stokesTau(bp.r, bp.rhoB, bp.eta), ReS = X.reynolds(bp.rhoF, vtS, bp.r, bp.eta), Re = X.reynolds(bp.rhoF, bs.v, bp.r, bp.eta);
    roTB.set('a', `${fmt(bp.rhoB, 0)} · ${fmt(bp.rhoF, 0)}`); roTB.set('b', fmt(vtS * 1000, 3)); roTB.set('c', fmt(tau * 1000, 2)); roTB.set('d', fmt(Math.abs(ReS), 3));
    roTB.set('e', Math.abs(ReS) < 1 ? 'орындалады (Re < 1)' : Math.abs(ReS) < 800 ? 'жуық: Re > 1, түзету керек' : 'орындалмайды (турбуленттік)');
    roXB.set('a', fmt(bs.t, 3)); roXB.set('b', fmt(Math.abs(bs.v) * 1000, 3)); roXB.set('c', fmt(Math.abs(bs.x) * 100, 2)); roXB.set('d', fmt(Math.abs(Re), 3));
    roXB.set('e', `${fmt(mg * 1000, 3)} · ${fmt(Fa * 1000, 3)} · ${fmt(Math.abs(Fd) * 1000, 3)}`); roXB.set('f', fmt(Math.abs(vtN) * 1000, 3));
    chipT.set(`|v| = <b>${fmt(Math.abs(bs.v) * 1000, 2)}</b> мм/с &nbsp; v_ш = <b>${fmt(Math.abs(vtN) * 1000, 2)}</b> мм/с`);
    chipS.set(`${rising ? '↑ қалқиды' : '↓ батады'} · Re = ${fmt(Math.abs(Re), 2)} · ${Math.abs(ReS) < 1 ? 'Стокс заңы орындалады' : Math.abs(ReS) < 800 ? 'Re > 1: Стокс жуық' : 'Re > 800: модель шегінен тыс'}${bDone ? ' · шарик шетіне жетті' : ''}`);
  }

  /* ---- жалпы ---- */
  function setBtn() { btnGo.go.textContent = P.mode === 'tank' ? (tRun ? '⏸ Ағуды тоқтату' : '▶ Тесікті ашу') : P.mode === 'ball' ? (bRun ? '⏸ Тоқтату' : '▶ Шарикті жіберу') : '▶ Іске қосу'; btnGo.go.style.display = P.mode === 'pipe' ? 'none' : ''; }
  function frame(cx, cy, halfW, halfH, yaw, pitch) {
    const asp = (eng.cssW || 900) / (eng.cssH || 600), tf = Math.tan(eng.fov / 2), dd = Math.max(halfW / (tf * Math.min(asp, 1.4)), halfH / tf);
    eng.flyTo([cx, cy, 0], dd, yaw, pitch);
  }
  function refresh() {
    ['pipe', 'tank', 'ball'].forEach((k) => objs[k].forEach((o) => { o.visible = k === P.mode; }));
    const pi = P.mode === 'pipe', tk = P.mode === 'tank', bl = P.mode === 'ball';
    sPipe.style.display = sTP.style.display = sXP.style.display = pi ? '' : 'none'; sTank.style.display = sTT.style.display = sXT.style.display = tk ? '' : 'none'; sBall.style.display = sTB.style.display = sXB.style.display = bl ? '' : 'none';
    slY.el.style.display = TK.mode === 'one' ? '' : 'none';
    gTank.box.style.display = tk && TK.mode === 'one' ? '' : 'none'; gBall.box.style.display = bl ? '' : 'none';
    sC.style.display = pi ? 'none' : ''; if (!bl) { aMg.show(false); aFa.show(false); aFd.show(false); }
    if (pi) { pipeSig = ''; tracersInit(); frame(0, Y0 + 0.5, 1.05, 0.78, 0.1, 0.05); }
    if (tk) { tReset(); frame(0.65, 0.62, 1.3, 0.85, 0.12, 0.1); }
    if (bl) { bReset(); frame(0, 0.42, 0.42, 0.52, 0.12, 0.06); }
    setBtn(); eng.snapCamera();
  }
  eng.onFrame = (dt) => {
    const d = Math.min(dt, 0.1) * P.scale;
    if (P.mode === 'pipe') posePipe(d); else if (P.mode === 'tank') poseTank(d); else poseBall(d);
    gTank.draw(); gBall.draw(); eng.shadowCenter = [0, 0.5, 0]; eng.shadowRadius = 6;
  };
  window.__hdy = { P, PP, TK, BP, get bs() { return bs; }, get bp() { return bp; }, get ts() { return ts; }, get tt() { return tt; }, setMode(m) { P.mode = m; refresh(); }, tReset, bReset, runBall() { bReset(); bRun = true; }, refresh };
  refresh(); eng.start();
})();
