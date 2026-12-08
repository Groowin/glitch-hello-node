/* Тақырып: Механикалық толқындар — көлденең және қума толқын, жіптегі тұрғын толқын (резонанс), толқын ваннасындағы интерференция */
(function () {
  'use strict';
  const { UI, Kit } = PL, X = PL.X_waves, fmt = UI.fmt, rgb = PL.rgb, TAU = X.TAU;
  const shell = UI.shell({ title: 'Механикалық толқындар', sub: 'v = λf · көлденең және қума · тұрғын толқын · интерференция · 9-сынып §29 · 11-сынып §12–13' });
  const eng = UI.boot(shell, { skyTop: [0.14, 0.4, 0.92], skyBot: [0.7, 0.88, 1.0], fogK: 0.003 });
  window.__eng = eng;
  const M = Kit.meshes(eng), ground = Kit.ground(eng, M, 4000, '#3fae52'), scenery = Kit.natureAuto(eng, M, { seed: 63 });
  scenery.update(1, [0, 0, 0], { x0: -7, x1: 7, zFront: 5, zBack: -5 });
  const P = { mode: 'trans', scale: 1 };
  const G = { bench: [], trans: [], long: [], stand: [], rig: [], ripple: [] };           // көрінетін топтар
  const add = (groups, geo, o) => { const ob = eng.add(geo, o); groups.forEach((g) => g.push(ob)); return ob; };
  const lab = (groups, cls) => { const l = eng.label('', [0, 0, 0], cls || 'sm'); groups.forEach((g) => g.push(l)); return l; };
  const AXX = PL.rotYto([1, 0, 0]);
  /* қанық түстер палитрасы (HSL → hex) */
  const hex = (h, s, l) => { h = ((h % 360) + 360) % 360 / 360; const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q, f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }; return '#' + [f(h + 1 / 3), f(h), f(h - 1 / 3)].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join(''); };
  const RAIN = Array.from({ length: 64 }, (_, i) => rgb(hex(i / 64 * 300, 0.92, 0.55)));
  const DENS = Array.from({ length: 64 }, (_, i) => { const u = i / 63; return rgb(u < 0.5 ? hex(222, 0.95, 0.42 + 0.46 * u * 2 * 0.9) : hex(2, 0.95, 0.88 - 0.46 * (u - 0.5) * 2 * 0.9)); });
  const C = { cream: '#f6efdc', grid: '#d8cba5', table: '#1b8fa8', tableEdge: '#0d6a80', rope: '#ff5a1f', blue: '#1f62e0', yellow: '#ffc21a', green: '#17b26a', red: '#ee2f3f', magenta: '#e0239a', steel: '#8d99a8' };

  /* ================= ЖАЛПЫ СТЕНД: экран, үстел, сызғыш ================= */
  const YB = 1.15, TT = 0.62;                                                         // жіптің бастапқы биіктігі, үстел беті
  const screen = add([G.bench], M.box, { color: rgb(C.cream), spec: 0.05 }), screenFrame = add([G.bench], M.box, { color: rgb('#2c3a8c'), spec: 0.2 });
  const gridH = [], gridV = [];
  for (let i = 0; i < 9; i++) gridH.push(add([G.bench], M.box, { color: rgb(C.grid), shadow: false }));
  for (let i = 0; i < 17; i++) gridV.push(add([G.bench], M.box, { color: rgb(C.grid), shadow: false }));
  const table = add([G.bench], M.box, { color: rgb(C.table), spec: 0.35, shin: 40 }), tableEdge = add([G.bench], M.box, { color: rgb(C.tableEdge), spec: 0.2 });
  const legs = [0, 1, 2, 3].map(() => add([G.bench], M.box, { color: rgb('#d97a1f'), spec: 0.15 }));
  const axisL = add([G.rig], M.box, { color: rgb('#2c3a8c'), shadow: false });                // x жолының нөл сызығы
  const rulerT = Array.from({ length: 9 }, () => add([G.rig], M.box, { color: rgb('#2c3a8c'), shadow: false })), rulerL = Array.from({ length: 5 }, () => lab([G.rig], 'n'));

  /* ================= ЖІП (көлденең + тұрғын) ================= */
  const NB = 61, rope = Kit.trail(eng, C.rope, 1, 0.25); G.rig.push(rope);
  const beads = Array.from({ length: NB }, (_, i) => add([G.rig], M.sphere, { color: RAIN[Math.round(i / (NB - 1) * 63)], spec: 0.6, shin: 60 }));
  const pBead = add([G.rig], M.sphere, { color: rgb('#111827'), emis: [0.02, 0.02, 0.04], spec: 0.5, shin: 60 });
  const vArrow = Kit.arrow(eng, M, C.magenta); vArrow.show(false);
  const drvBlock = add([G.rig], M.box, { color: rgb(C.yellow), spec: 0.4, shin: 40 }), drvRailA = add([G.rig], M.box, { color: rgb(C.steel), spec: 0.5 }), drvRailB = add([G.rig], M.box, { color: rgb(C.steel), spec: 0.5 }), drvBase = add([G.rig], M.box, { color: rgb('#2c3a8c'), spec: 0.2 });
  const lDrv = lab([G.rig], 'n');
  /* көлденең режим қосымшалары: қозғалатын жалау (бір қырдың жолы), λ жақшасы */
  const flag = add([G.trans], M.cone, { color: rgb(C.magenta), spec: 0.4 }), flagPole = add([G.trans], M.cyl, { color: rgb('#111827') });
  const brk = add([G.trans], M.box, { color: rgb(C.magenta), shadow: false }), brkA = add([G.trans], M.box, { color: rgb(C.magenta), shadow: false }), brkB = add([G.trans], M.box, { color: rgb(C.magenta), shadow: false });
  const lFlag = lab([G.trans], 'n'), lLam = lab([G.trans]), lP = lab([G.trans], 'n');
  /* тұрғын режим: оң ұш (бекітілген / бос / жұтқыш), түйін-шоқтық белгілері */
  const wallR = add([G.stand], M.box, { color: rgb(C.blue), spec: 0.3 }), wallC = add([G.stand], M.box, { color: rgb(C.steel), spec: 0.5 });
  const rodR = add([G.stand], M.cyl, { color: rgb(C.steel), spec: 0.6 }), ringR = add([G.stand], M.torus ? M.torus : M.sphere, { color: rgb(C.yellow), spec: 0.5 });
  const dashC = add([G.stand], M.cyl, { color: rgb(C.green), spec: 0.4 }), dashR = add([G.stand], M.cyl, { color: rgb(C.steel), spec: 0.6 });
  const nodeM = Array.from({ length: 12 }, () => add([G.stand], M.sphere, { color: rgb(C.red), emis: [0.3, 0.03, 0.05], shadow: false })), antiM = Array.from({ length: 12 }, () => add([G.stand], M.sphere, { color: rgb(C.green), emis: [0.03, 0.3, 0.12], shadow: false }));
  const lEnd = lab([G.stand], 'n'), lSt = lab([G.stand]);

  /* ================= ҚУМА ТОЛҚЫН (серіппе) ================= */
  const NR = 60, DX0 = 0.1, ringsM = Array.from({ length: NR }, (_, i) => add([G.long], M.cyl, { color: RAIN[Math.round(i / (NR - 1) * 63)], spec: 0.5, shin: 50 }));
  const cells = Array.from({ length: NR - 1 }, () => add([G.long], M.box, { color: DENS[32], emis: [0, 0, 0], shadow: false }));
  const hiRing = add([G.long], M.cyl, { color: rgb('#111827'), spec: 0.5 }), piston = add([G.long], M.box, { color: rgb(C.yellow), spec: 0.4, shin: 40 }), pistonRod = add([G.long], M.cyl, { color: rgb(C.steel), spec: 0.6 }), railsL = add([G.long], M.box, { color: rgb('#2c3a8c'), spec: 0.3 });
  const lDen = lab([G.long], 'n'), lComp = lab([G.long]), lRare = lab([G.long]), lPart = lab([G.long], 'n');
  const mkLegend = []; for (let i = 0; i < 6; i++) mkLegend.push(add([G.long], M.box, { color: DENS[Math.round(i / 5 * 63)], shadow: false }));

  /* ================= ТОЛҚЫН ВАННАСЫ ================= */
  const TW = 0.8, TD = 0.5, SX = -0.34, NX = 161, NZ = 101, YW = 0.0;
  const wpos = new Float32Array(NX * NZ * 3), wnor = new Float32Array(NX * NZ * 3), widx = new Uint32Array((NX - 1) * (NZ - 1) * 6);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const o = (j * NX + i) * 3; wpos[o] = -TW / 2 + TW * i / (NX - 1); wpos[o + 1] = YW; wpos[o + 2] = -TD / 2 + TD * j / (NZ - 1); wnor[o + 1] = 1; }
  { let q = 0; for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i, b = a + 1, c = a + NX, d = c + 1; widx[q++] = a; widx[q++] = c; widx[q++] = b; widx[q++] = b; widx[q++] = c; widx[q++] = d; } }
  const wmesh = eng.mesh({ pos: wpos, nor: wnor, idx: widx }, true), water = add([G.ripple], wmesh, { color: rgb('#0a8fe0'), spec: 0.95, shin: 160, shadow: false });
  const rBase = add([G.ripple], M.box, { color: rgb('#1b3fb3'), spec: 0.3, shin: 30 }), rTable = add([G.ripple], M.box, { color: rgb('#f2a01f'), spec: 0.2 });
  const rFr = [0, 1, 2, 3].map(() => add([G.ripple], M.box, { color: rgb('#e4571a'), spec: 0.25, shin: 30 }));
  const dips = [0, 1].map((i) => add([G.ripple], M.sphere, { color: rgb(i ? C.yellow : C.red), spec: 0.7, shin: 80 })), dipSt = [0, 1].map(() => add([G.ripple], M.cyl, { color: rgb(C.steel), spec: 0.5 })), dipBar = add([G.ripple], M.box, { color: rgb('#2c3a8c'), spec: 0.3 });
  const probeO = add([G.ripple], M.sphere, { color: rgb(C.magenta), emis: [0.3, 0.02, 0.2], spec: 0.6, shadow: false }), probeL = add([G.ripple], M.box, { color: rgb(C.magenta), shadow: false });
  const lines = Array.from({ length: 28 }, (_, i) => { const t = Kit.trail(eng, i < 14 ? '#ff8a00' : '#1d2dff', 1, 0.35); G.ripple.push(t); return t; });
  const lR = lab([G.ripple], 'n'), lS1 = lab([G.ripple], 'n'), lS2 = lab([G.ripple], 'n');

  /* ================= ПАРАМЕТРЛЕР, КҮЙ ================= */
  const PT = { lam: 1.5, f: 0.8, A: 0.12 }, LT = 6;                                   // көлденең: λ м, f Гц, A м, жіп ұзындығы
  const PL_ = { lam: 1.0, f: 1.0, A: 0.08 };                                          // қума
  const PS = { T: 8, a: 0.01, f: 0.5, gamma: 0.3, right: 'fixed', markers: true, vx: 3 };   // тұрғын: T Н, жетек амплитудасы м
  const MU = 0.5, LS = 4, NS = 200;
  const PR = { lam: 0.04, f: 8, d: 0.1, phase: 0, amp: 0.006, probeX: 0.12, nodal: true };
  let t = 0, pTrOn = true, run = true;
  let ss = null, ssAcc = 0, ssDt = 0, ssA = 0, ssPhi = 0, ssBuf = [], ssAmp = 0, ssT = 0;
  const vS = () => Math.sqrt(PS.T / MU);

  const chipT = UI.chip(shell.hud, '', 'big'), chipS = UI.chip(shell.hud, '');
  const graph = UI.graph(shell.stage, { title: 'y(t), см', window: 6, series: [{ name: 'таңдалған нүкте', color: '#2f6fff' }, { name: 'жетек / бір көз', color: '#ff7a00' }] });
  const pnl = shell.panel, sM = UI.section(pnl, 'Тәжірибе');
  UI.segment(sM, [['trans', 'Көлденең'], ['long', 'Қума'], ['stand', 'Тұрғын'], ['ripple', 'Ванна']], P.mode, (k) => { P.mode = k; refresh(); });
  const sTr = UI.section(pnl, 'Көлденең толқын (жіп)');
  UI.slider(sTr, { label: 'Толқын ұзындығы λ', min: 0.8, max: 3, step: 0.1, value: PT.lam, unit: 'м', onInput: (v) => { PT.lam = v; trReset(); } });
  UI.slider(sTr, { label: 'Жиілік f', min: 0.2, max: 2, step: 0.05, value: PT.f, unit: 'Гц', onInput: (v) => { PT.f = v; trReset(); } });
  UI.slider(sTr, { label: 'Амплитуда A', min: 0.04, max: 0.25, step: 0.01, value: PT.A, unit: 'м', onInput: (v) => { PT.A = v; } });
  const sLg = UI.section(pnl, 'Қума толқын (серіппе)');
  UI.slider(sLg, { label: 'Толқын ұзындығы λ', min: 0.8, max: 3, step: 0.1, value: PL_.lam, unit: 'м', onInput: (v) => { PL_.lam = v; lgReset(); } });
  UI.slider(sLg, { label: 'Жиілік f', min: 0.2, max: 2, step: 0.05, value: PL_.f, unit: 'Гц', onInput: (v) => { PL_.f = v; lgReset(); } });
  UI.slider(sLg, { label: 'Амплитуда A (шектелген: A·k < 0,85)', min: 0.02, max: 0.15, step: 0.01, value: PL_.A, unit: 'м', onInput: (v) => { PL_.A = v; } });
  const sSt = UI.section(pnl, 'Жіптегі тұрғын толқын');
  const rw = document.createElement('div'); rw.className = 'ctl'; rw.innerHTML = '<div class="row"><span>Оң ұш</span></div>'; sSt.append(rw);
  UI.segment(rw, [['fixed', 'Бекітілген'], ['free', 'Бос'], ['open', 'Жұтқыш']], PS.right, (k) => { PS.right = k; stReset(); });
  UI.slider(sSt, { label: 'Керу күші T (μ = 0,5 кг/м, L = 4 м)', min: 2, max: 50, step: 1, value: PS.T, unit: 'Н', onInput: (v) => { PS.T = v; stReset(); } });
  const slF = UI.slider(sSt, { label: 'Жетек жиілігі f', min: 0.1, max: 3, step: 0.01, value: PS.f, unit: 'Гц', onInput: (v) => { setF(v); } });
  UI.slider(sSt, { label: 'Жетек амплитудасы a', min: 0.005, max: 0.04, step: 0.005, value: PS.a, unit: 'м', onInput: (v) => { PS.a = v; } });
  UI.slider(sSt, { label: 'Өшу γ (y_t-ға кедергі)', min: 0.2, max: 1.5, step: 0.05, value: PS.gamma, unit: '1/с', onInput: (v) => { PS.gamma = v; } });
  UI.buttons(sSt, [1, 2, 3, 4].map((n) => ({ text: `n=${n}`, onClick: () => { if (PS.right === 'open') return; const v = vS(); const f = PS.right === 'fixed' ? X.fFixedFixed(n, v, LS) : X.fFixedFree(n, v, LS); slF.set(Math.min(3, f)); } })));
  UI.slider(sSt, { label: 'Көрсету: вертикаль үлкейту', min: 1, max: 6, step: 1, value: PS.vx, unit: '×', onInput: (v) => { PS.vx = v; } });
  UI.toggle(sSt, 'Түйін мен шоқтық белгілері', PS.markers, (c) => { PS.markers = c; });
  const sRp = UI.section(pnl, 'Толқын ваннасы: екі көз');
  UI.slider(sRp, { label: 'Толқын ұзындығы λ', min: 2, max: 6, step: 0.25, value: PR.lam * 100, unit: 'см', onInput: (v) => { PR.lam = v / 100; rpReset(); } });
  UI.slider(sRp, { label: 'Көздер аралығы d', min: 4, max: 16, step: 0.5, value: PR.d * 100, unit: 'см', onInput: (v) => { PR.d = v / 100; rpLines(); } });
  UI.slider(sRp, { label: 'Жиілік f', min: 4, max: 14, step: 0.5, value: PR.f, unit: 'Гц', onInput: (v) => { PR.f = v; rpReset(); } });
  const pw = document.createElement('div'); pw.className = 'ctl'; pw.innerHTML = '<div class="row"><span>Көздердің фазасы</span></div>'; sRp.append(pw);
  UI.segment(pw, [['0', 'Бірдей'], ['pi', 'Қарсы (π)']], '0', (k) => { PR.phase = k === 'pi' ? Math.PI : 0; rpLines(); });
  UI.slider(sRp, { label: 'Зонд орны x (максимум/минимумды тексеру)', min: 5, max: 38, step: 0.5, value: PR.probeX * 100, unit: 'см', onInput: (v) => { PR.probeX = v / 100; } });
  UI.toggle(sRp, 'Максимум (қызғылт сары) және минимум (көк) сызықтары', PR.nodal, (c) => { PR.nodal = c; rpLines(); });
  const sS = UI.section(pnl, 'Уақыт'); UI.slider(sS, { label: 'Уақыт масштабы', min: 0.1, max: 2, step: 0.1, value: 1, unit: '×', onInput: (v) => { P.scale = v; } });
  const sC = UI.section(pnl, 'Басқару'), btnGo = UI.buttons(sC, [{ id: 'go', text: '⏸ Тоқтату', cls: 'pri', onClick: () => { run = !run; setBtn(); } }, { text: '↺ Бастапқы күй', onClick: () => { resetAll(); } }]);
  const sTT = UI.section(pnl, 'Теория'), roT = UI.readout(sTT, [['a', '', ''], ['b', '', '', true], ['c', '', ''], ['d', '', ''], ['e', '', '']]);
  const sXX = UI.section(pnl, 'Тәжірибе'), roX = UI.readout(sXX, [['a', '', ''], ['b', '', '', true], ['c', '', ''], ['d', '', '']]);
  const rowLab = (ro, labels) => { ro.cells && Object.keys(ro.cells).forEach((k, i) => { const td = ro.cells[k].parentElement.previousSibling; td.textContent = labels[i] || ''; ro.cells[k].parentElement.parentElement.style.display = labels[i] ? '' : 'none'; }); };
  UI.theory(pnl, 'Формулалар мен идея', `
    <p><b>Толқын</b> — ортаның бөлшектері тербеліп, тербеліс (энергия) кеңістікте таралады, ал зат тасымалданбайды. Таралу жылдамдығы <span class="fm">v = λ·f = λ/T</span>. Бегуші толқын: <span class="fm">y(x,t) = A·sin(ωt − kx)</span>, <span class="fm">ω = 2πf</span>, <span class="fm">k = 2π/λ</span>. Толқын жылдамдығы <span class="fm">v</span> мен бөлшектің жылдамдығы <span class="fm">u_max = Aω</span> — екі бөлек шама. Жіпте <span class="fm">v = √(T/μ)</span>.</p>
    <p><b>Көлденең</b> толқында бөлшектер таралу бағытына перпендикуляр тербеледі (жіп, су беті — қырлар мен ойпаңдар). <b>Қума</b> толқында бөлшектер таралу бағытымен тербеледі: сығылу (қызыл) және сирену (көк) аймақтары пайда болады; жақын екі бөлшектің арақашықтығынан тығыздық есептеледі, сызықтық шекте <span class="fm">δρ/ρ = −∂ξ/∂x = −A·k·cos(ωt − kx)</span>. Қума толқын сұйықта, газда, қатты денеде таралады; көлденең толқын — тек қатты денеде және сұйық бетінде.</p>
    <p><b>Тұрғын толқын</b> — қарама-қарсы таралатын екі бірдей толқынның қосындысы: <span class="fm">y = 2A·sin(kx)·cos(ωt)</span>. Түйіндер (y = 0) бір-бірінен <span class="fm">λ/2</span> қашықтықта, шоқтықтар — түйіндердің ортасында. Бекітілген ұш — түйін (шағылғанда фаза π-ге өзгереді, импульс төңкеріледі), бос ұш — шоқтық. Екі ұшы бекітілген жіпте <span class="fm">L = nλ/2</span> ⇒ <span class="fm">f_n = n·v/(2L)</span> (резонанс); бір ұшы бос болса <span class="fm">f_n = (2n−1)v/(4L)</span>. Модель толқын теңдеуін <span class="fm">y_tt = v²y_xx − γy_t</span> тікелей шешеді (ақырлы айырымдар, дәл қадам), сондықтан резонанс амплитудасы өшуге байланысты шектелген: <span class="fm">A_шоқтық ≈ a/sinh(γL/2v)</span>. «Жұтқыш» ұшта шағылу жоқ — бегуші толқын.</p>
    <p><b>Интерференция:</b> екі когерентті көздің (жиілігі бірдей, фаза айырмасы тұрақты) толқындары қосылады. Бірдей фазада <span class="fm">Δ = r₁ − r₂ = m·λ</span> — максимум, <span class="fm">Δ = (m + ½)λ</span> — минимум (қарсы фазада керісінше). Максимум саны <span class="fm">2⌈d/λ⌉ − 1</span>. Түйін сызықтары — гиперболалар (көздер — фокустар). Су бетіндегі дөңгелек толқынның амплитудасы <span class="fm">1/√r</span> заңымен кемиді (энергия ағыны сақталады). Көрсету үшін су беті биіктігі 5 есе, жіптің тік ауытқуы (тұрғын режим) таңдалған есе үлкейтілген; ванна шеті толқынды жұтады деп алынған.</p>`);

  /* ---- жалпы стенд ---- */
  function poseBench(w) {
    screen.scale = [w + 1.4, 2.0, 0.06]; screen.pos = [0, YB + 0.1, -0.5]; screenFrame.scale = [w + 1.55, 2.15, 0.04]; screenFrame.pos = [0, YB + 0.1, -0.54];
    gridH.forEach((o, i) => { o.scale = [w + 1.4, 0.006, 0.01]; o.pos = [0, YB - 0.8 + i * 0.2 + 0.1, -0.465]; });
    gridV.forEach((o, i) => { o.scale = [0.006, 2.0, 0.01]; o.pos = [-(w + 1.4) / 2 + 0.35 + i * ((w + 0.7) / 16), YB + 0.1, -0.465]; });
    table.scale = [w + 1.6, 0.06, 1.1]; table.pos = [0, TT - 0.03, -0.05]; tableEdge.scale = [w + 1.66, 0.04, 1.16]; tableEdge.pos = [0, TT - 0.08, -0.05];
    legs.forEach((o, i) => { o.scale = [0.08, TT - 0.1, 0.08]; o.pos = [(i % 2 ? 1 : -1) * (w / 2 + 0.6), (TT - 0.1) / 2, (i < 2 ? 0.4 : -0.5)]; });
  }
  const ruler = (x0, L) => {
    axisL.scale = [L, 0.005, 0.012]; axisL.pos = [x0 + L / 2, YB, -0.44];
    rulerT.forEach((o, i) => { const x = x0 + i * L / 8; o.scale = [0.008, 0.06, 0.012]; o.pos = [x, YB, -0.44]; });
    rulerL.forEach((l, i) => { l.pos = [x0 + i * L / 4, YB - 0.14, -0.44]; l.set(`${fmt(i * L / 4, 1)} м`); });
  };
  const setBtn = () => { btnGo.go.textContent = run ? '⏸ Тоқтату' : '▶ Іске қосу'; };

  /* ---- көлденең толқын ---- */
  const trV = () => PT.lam * PT.f;
  const trAt = (xr, tt) => (xr <= trV() * tt ? X.disp(PT.A, X.wavenumber(PT.lam), X.omega(PT.f), Math.PI, xr, tt) : 0);   // y = A·sin(ωt − kx), x ≤ vt
  let trPrev = 0, trCross = [];
  function trReset() { t = 0; graph.clear(); trCross = []; trPrev = 0; }
  const XPB = 2.25;                                                                    // қызыл түйір (қара) орны, жіп басынан
  function poseTrans() {
    const x0 = -LT / 2; poseBench(LT); ruler(x0, LT);
    const k = X.wavenumber(PT.lam), w = X.omega(PT.f), v = trV(), pts = [];
    for (let i = 0; i < NB; i++) { const xr = i * LT / (NB - 1), y = trAt(xr, t); beads[i].pos = [x0 + xr, YB + y, 0]; beads[i].scale = [0.04, 0.04, 0.04]; beads[i].visible = true; }
    for (let i = 0; i <= 120; i++) { const xr = i * LT / 120; pts.push([x0 + xr, YB + trAt(xr, t), 0]); } rope.setPoints(pts, 0.016, 8);
    const y0 = trAt(0, t), yP = trAt(XPB, t), uP = trV() * 0 + (XPB <= v * t ? X.dispVel(PT.A, k, w, Math.PI, XPB, t) : 0);
    drvBlock.pos = [x0 - 0.1, YB + y0, 0]; drvBlock.scale = [0.16, 0.14, 0.2]; drvRailA.pos = [x0 - 0.1, YB, -0.1]; drvRailA.scale = [0.03, 0.8, 0.03]; drvRailB.pos = [x0 - 0.1, YB, 0.1]; drvRailB.scale = [0.03, 0.8, 0.03]; drvBase.pos = [x0 - 0.1, YB - 0.42, 0]; drvBase.scale = [0.26, 0.05, 0.3];
    lDrv.pos = [x0 - 0.1, YB + 0.5, 0]; lDrv.set('жетек');
    pBead.pos = [x0 + XPB, YB + yP, 0]; pBead.scale = [0.052, 0.052, 0.052]; lP.pos = [x0 + XPB, YB + yP + 0.2, 0]; lP.set(`бөлшек P: тек жоғары-төмен`);
    const ua = Math.max(-0.28, Math.min(0.28, uP * 0.25)); vArrow.show(Math.abs(ua) > 0.01); if (Math.abs(ua) > 0.01) vArrow.set([x0 + XPB + 0.07, YB + yP, 0], [0, ua, 0], 0.012);
    /* жалау: бірінші қыр (t = T/4-те шыққан) v жылдамдықпен */
    const T = 1 / PT.f, tc = t - T / 4, xc = v * tc, showF = tc > 0 && xc < LT;
    flag.visible = flagPole.visible = lFlag.visible = showF && P.mode === 'trans'; if (showF) { flagPole.pos = [x0 + xc, YB + PT.A + 0.12, 0]; flagPole.scale = [0.012, 0.24, 0.012]; flag.pos = [x0 + xc + 0.045, YB + PT.A + 0.2, 0]; flag.R = AXX; flag.scale = [0.05, 0.1, 0.05]; lFlag.pos = [x0 + xc, YB + PT.A + 0.42, 0]; lFlag.set(`қыр: x = v·Δt = ${fmt(xc, 2)} м`); }
    const showB = showF && xc - PT.lam >= 0 && P.mode === 'trans'; brk.visible = brkA.visible = brkB.visible = lLam.visible = showB;
    if (showB) { const xa = x0 + xc - PT.lam, xb = x0 + xc, yy = YB - PT.A - 0.28; brk.pos = [(xa + xb) / 2, yy, 0]; brk.scale = [PT.lam, 0.014, 0.014]; brkA.pos = [xa, yy, 0]; brkA.scale = [0.014, 0.12, 0.014]; brkB.pos = [xb, yy, 0]; brkB.scale = [0.014, 0.12, 0.014]; lLam.pos = [(xa + xb) / 2, yy - 0.12, 0]; lLam.set(`λ = ${fmt(PT.lam, 2)} м`); }
    return { y0, yP, uP, k, w, v, T };
  }
  function stepTrans(dt) {
    const prevT = t; t += dt; const yP = trAt(XPB, t), yPp = trAt(XPB, prevT);
    if (XPB <= trV() * prevT && yPp < 0 && yP >= 0) trCross.push(t - dt * yP / (yP - yPp) * 1);
    graph.push(t, [trAt(XPB, t) * 100, trAt(0, t) * 100]);
  }

  /* ---- қума толқын ---- */
  const lgK = () => X.wavenumber(PL_.lam), lgA = () => Math.min(PL_.A, 0.85 / lgK());
  const lgXi = (x0, tt) => (x0 <= PL_.lam * PL_.f * tt ? X.disp(lgA(), lgK(), X.omega(PL_.f), Math.PI, x0, tt) : 0);
  function lgReset() { t = 0; graph.clear(); }
  const HP = 21;                                                                        // индекс: көрсетілетін бөлшек (x₀ = 2.1 м)
  function poseLong() {
    const L = NR * DX0, x0 = -L / 2, yR = YB, pos = []; poseBench(L); ruler(x0, L);
    for (let i = 0; i < NR; i++) pos.push(x0 + i * DX0 + lgXi(i * DX0, t));
    ringsM.forEach((o, i) => { o.R = AXX; o.pos = [pos[i], yR, 0]; o.scale = [0.3, 0.028, 0.3]; });
    const maxC = [1, 1]; let rmax = 1, rmin = 1;
    cells.forEach((o, i) => { const gap = Math.max(pos[i + 1] - pos[i], 1e-4), rho = DX0 / gap; rmax = Math.max(rmax, rho); rmin = Math.min(rmin, rho); const u = Math.min(1, Math.max(0, (rho - 0.5) / 1.0)); o.color = DENS[Math.round(u * 63)]; o.pos = [(pos[i] + pos[i + 1]) / 2, yR - 0.5, 0]; o.scale = [gap, 0.09, 0.18]; });
    hiRing.R = AXX; hiRing.pos = [pos[HP], yR, 0]; hiRing.scale = [0.4, 0.045, 0.4]; lPart.pos = [pos[HP], yR + 0.38, 0]; lPart.set(`бөлшек: ξ = ${fmt((pos[HP] - (x0 + HP * DX0)) * 100, 1)} см`);
    const y0 = lgXi(0, t); piston.pos = [x0 - 0.12 + y0, yR, 0]; piston.scale = [0.06, 0.62, 0.46]; pistonRod.R = AXX; pistonRod.pos = [x0 - 0.5 + y0 / 2, yR, 0]; pistonRod.scale = [0.03, 0.76 + y0, 0.03]; railsL.pos = [x0 - 0.82, yR, 0]; railsL.scale = [0.1, 0.4, 0.4];
    lDen.pos = [x0 + L * 0.5, yR - 0.72, 0]; lDen.set('тығыздық ρ/ρ₀ (бөлшектер арақашықтығынан)'); lComp.pos = [x0 + L * 0.82, yR + 0.55, 0]; lComp.set('<b style="color:#ff2a2a">қызыл — сығылу</b>'); lRare.pos = [x0 + L * 0.18, yR + 0.55, 0]; lRare.set('<b style="color:#1f4fff">көк — сирену</b>');
    mkLegend.forEach((o, i) => { o.pos = [x0 + L * 0.5 - 0.5 + i * 0.2, yR - 0.82, 0]; o.scale = [0.18, 0.06, 0.18]; });
    return { pos, rmax, rmin, L, x0 };
  }
  function stepLong(dt) { t += dt; graph.push(t, [lgXi(HP * DX0, t) * 100, lgXi(0, t) * 100]); }

  /* ---- тұрғын толқын ---- */
  function stReset() { const v = vS(); ssDt = (LS / NS) / v; ss = X.stringInit(NS); ssAcc = 0; ssA = 0; ssPhi = 0; ssBuf = []; ssAmp = 0; ssT = 0; graph.clear(); t = 0; if (PS.right === 'open') { /* ашық ұш */ } }
  function setF(f) { if (!ss) { PS.f = f; return; } const w0 = X.omega(PS.f), w1 = X.omega(f), tn = ss.n * ssDt; ssPhi += (w0 - w1) * tn; PS.f = f; }
  const stProbe = () => { const lam = vS() / PS.f; return PS.right === 'fixed' ? Math.max(0, LS - lam / 4) : PS.right === 'free' ? LS : LS / 2; };
  function stSim(dt) {
    ssAcc += dt; const w = X.omega(PS.f), p = { gamma: PS.gamma, dt: ssDt, left: { type: 'drive', a: 0, w, phi: ssPhi }, right: PS.right }, ip = Math.round(stProbe() / (LS / NS));
    let guard = 0; while (ssAcc >= ssDt && guard++ < 400) {
      ssAcc -= ssDt; ssA += (PS.a - ssA) * Math.min(1, ssDt * 2); p.left.a = ssA; p.left.w = w; X.stringStep(ss, p);
      ssBuf.push(Math.abs(ss.y[ip])); const keep = Math.ceil(1.05 / PS.f / ssDt); if (ssBuf.length > keep) ssBuf.splice(0, ssBuf.length - keep);
    }
    ssT = ss.n * ssDt; ssAmp = 0; for (const a of ssBuf) if (a > ssAmp) ssAmp = a;
  }
  function stepStand(dt) { stSim(dt); t = ssT; const ip = Math.round(stProbe() / (LS / NS)); graph.push(t, [ss.y[ip] * 100, ss.y[0] * 100]); }
  function poseStand() {
    const x0 = -LS / 2, pts = [], dx = LS / NS, v = vS(), lam = v / PS.f; poseBench(LS); ruler(x0, LS);
    const VX = PS.vx; for (let i = 0; i <= NS; i += 2) pts.push([x0 + i * dx, YB + VX * ss.y[i], 0]); rope.setPoints(pts, 0.016, 8);
    for (let i = 0; i < NB; i++) { const j = Math.round(i / (NB - 1) * NS); beads[i].pos = [x0 + j * dx, YB + VX * ss.y[j], 0]; beads[i].scale = [0.04, 0.04, 0.04]; }
    const y0 = VX * ss.y[0], yN = VX * ss.y[NS], xe = x0 + LS;
    drvBlock.pos = [x0 - 0.1, YB + y0, 0]; drvBlock.scale = [0.16, 0.14, 0.2]; drvRailA.pos = [x0 - 0.1, YB, -0.1]; drvRailA.scale = [0.03, 0.8, 0.03]; drvRailB.pos = [x0 - 0.1, YB, 0.1]; drvRailB.scale = [0.03, 0.8, 0.03]; drvBase.pos = [x0 - 0.1, YB - 0.42, 0]; drvBase.scale = [0.26, 0.05, 0.3];
    lDrv.pos = [x0 - 0.1, YB + 0.5, 0]; lDrv.set('жетек');
    const fx = PS.right === 'fixed', fr = PS.right === 'free', op = PS.right === 'open';
    wallR.visible = fx; wallC.visible = false; rodR.visible = ringR.visible = fr; dashC.visible = dashR.visible = op;
    if (fx) { wallR.pos = [xe + 0.1, YB, 0]; wallR.scale = [0.2, 0.9, 0.3]; }
    if (fr) { rodR.pos = [xe, YB, 0]; rodR.scale = [0.016, 0.9, 0.016]; ringR.pos = [xe, YB + yN, 0]; ringR.scale = [0.05, 0.05, 0.05]; }
    if (op) { dashC.pos = [xe, YB - 0.28, 0]; dashC.scale = [0.1, 0.5, 0.1]; dashR.pos = [xe, YB + yN - 0.1 + 0.0, 0]; dashR.scale = [0.025, 0.45, 0.025]; }
    lEnd.pos = [xe + 0.2, YB + 0.55, 0]; lEnd.set(fx ? 'бекітілген ұш' : fr ? 'бос ұш (сырғанайтын сақина)' : 'жұтқыш (шағылу жоқ)');
    const marks = PS.markers && !op, nodes = [], antis = [];
    if (marks) { const sign = fx ? 0 : 0.5; for (let j = 0; j * lam / 2 + sign * lam / 2 <= LS + 1e-9; j++) nodes.push(LS - (j + sign) * lam / 2); for (let j = 0; (j + 0.5) * lam / 2 + sign * lam / 2 <= LS + 1e-9; j++) antis.push(LS - ((j + 0.5) + sign) * lam / 2); }
    nodeM.forEach((o, i) => { const on = marks && i < nodes.length && nodes[i] >= -1e-9; o.visible = on && P.mode === 'stand'; if (on) { o.pos = [x0 + nodes[i], YB - 0.34, 0.06]; o.scale = [0.07, 0.07, 0.07]; } });
    antiM.forEach((o, i) => { const on = marks && i < antis.length && antis[i] >= -1e-9; o.visible = on && P.mode === 'stand'; if (on) { o.pos = [x0 + antis[i], YB - 0.34, 0.06]; o.scale = [0.07, 0.07, 0.07]; } });
    lSt.pos = [0, YB + 0.62, 0]; lSt.set(marks ? '<b style="color:#ee2f3f">● түйін</b> &nbsp; <b style="color:#17b26a">● шоқтық</b>' : '');
    return { v, lam };
  }

  /* ---- толқын ваннасы ---- */
  const srcs = () => [{ x: -PR.d / 2, z: 0, A: PR.amp * 0.1, phi: 0 }, { x: PR.d / 2, z: 0, A: PR.amp * 0.1, phi: PR.phase }];
  const VH = 5;
  const rpk = () => X.wavenumber(PR.lam), rpw = () => X.omega(PR.f), rpv = () => PR.lam * PR.f;
  const m2w = (u, vv) => [vv + SX, u];                                                  // модуль (u,v) → әлемдік (x,z); көздер x = SX
  function rpReset() { t = 0; graph.clear(); rpLines(); }
  function rpLines() {
    const d = PR.d, lam = PR.lam, inPh = PR.phase === 0, on = PR.nodal; let ci = 0;
    const draw = (delta, idx, r) => {
      const l = lines[idx]; const pts = X.hyperbola(delta, d, 90, 0.8); if (!pts || !on) { l.setPoints([], r); return; }
      const out = []; pts.forEach(([u, vv]) => { const [wx, wz] = m2w(u, vv); if (Math.abs(wx) <= TW / 2 - 0.004 && Math.abs(wz) <= TD / 2 - 0.004 && vv >= -0.06) out.push([wx, 0.012, wz]); });
      l.setPoints(out.length > 1 ? out : [], r);
    };
    for (let i = 0; i < 28; i++) lines[i].setPoints([], 0.002);
    let a = 0, b = 14;
    for (let m = -13; m <= 13; m++) { const dMax = inPh ? m * lam : (m + 0.5) * lam, dMin = inPh ? (m + 0.5) * lam : m * lam; if (Math.abs(dMax) < d && a < 14) draw(dMax, a++, 0.0016); if (Math.abs(dMin) < d && b < 28) draw(dMin, b++, 0.0016); }
  }
  const sph = [0, 0, 0], one = [0, 0, 0];
  function poseRipple() {
    const k = rpk(), w = rpw(), v = rpv(), S = srcs().map((s) => { const [wx, wz] = m2w(s.x, 0); return { x: wz, z: wx - SX, A: s.A, phi: s.phi }; });   // модульдік координата: x=u(wz), z=v(wx−SX)
    const front = { v, lam: PR.lam, t }, o = sph;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const q = (j * NX + i) * 3, wx = wpos[q], wz = wpos[q + 2];
      X.rippleField(wz, wx - SX, t, S, k, w, front, o);
      wpos[q + 1] = YW + VH * o[0];
      const gx = VH * o[2], gz = VH * o[1], nl = Math.hypot(gx, 1, gz);                  // ∂h/∂wx = ∂h/∂v, ∂h/∂wz = ∂h/∂u
      wnor[q] = -gx / nl; wnor[q + 1] = 1 / nl; wnor[q + 2] = -gz / nl;
    }
    eng.updateMesh(wmesh, { pos: wpos, nor: wnor, idx: widx });
    water.pos = [0, 0.69, 0]; rBase.pos = [0, 0.63, 0]; rBase.scale = [TW + 0.06, 0.06, TD + 0.06]; rTable.pos = [0, 0.3, 0]; rTable.scale = [TW + 0.5, 0.6, TD + 0.5];
    const fw = 0.04, fh = 0.1, yF = 0.69 + fh / 2 - 0.02; rFr[0].pos = [0, yF, TD / 2 + fw / 2]; rFr[0].scale = [TW + 2 * fw, fh, fw]; rFr[1].pos = [0, yF, -TD / 2 - fw / 2]; rFr[1].scale = [TW + 2 * fw, fh, fw]; rFr[2].pos = [TW / 2 + fw / 2, yF, 0]; rFr[2].scale = [fw, fh, TD]; rFr[3].pos = [-TW / 2 - fw / 2, yF, 0]; rFr[3].scale = [fw, fh, TD];
    for (let i = 0; i < 2; i++) { const s = srcs()[i], ph = k * 0 - w * t + s.phi, dy = 0.004 * Math.sin(ph) * Math.min(1, Math.max(0, t * 4)); dips[i].pos = [SX, 0.69 + 0.025 + dy, s.x]; dips[i].scale = [0.011, 0.011, 0.011]; dipSt[i].pos = [SX, 0.69 + 0.09 + dy, s.x]; dipSt[i].scale = [0.0035, 0.14, 0.0035]; }
    dipBar.pos = [SX, 0.69 + 0.17, 0]; dipBar.scale = [0.014, 0.012, PR.d + 0.05];
    lines.forEach((l) => { l.pos = [0, 0.69, 0]; });
    const px = PR.probeX - TW / 2, pz = -0.0 + 0.0, pr = 0.0; probeO.pos = [px, 0.69 + 0.02, pz]; probeO.scale = [0.008, 0.008, 0.008]; probeL.pos = [px, 0.69 + 0.1, pz]; probeL.scale = [0.002, 0.2, 0.002];
    lS1.pos = [SX - 0.01, 0.69 + 0.17, -PR.d / 2 - 0.035]; lS1.set('S₁'); lS2.pos = [SX - 0.01, 0.69 + 0.17, PR.d / 2 + 0.035]; lS2.set('S₂');
    return { k, w, v, S, front };
  }
  function stepRipple(dt) {
    t += dt; const k = rpk(), w = rpw(), S = srcs(), px = PR.probeX - TW / 2, u = 0, vv = px - SX;
    const h = X.rippleHeight(u, vv, t, S, k, w) * Math.min(1, Math.max(0, (rpv() * t - Math.hypot(u, vv)) / PR.lam)), h1 = X.rippleHeight(u, vv, t, [S[0]], k, w);
    graph.push(t, [h * 1000 * 0.1, h1 * 1000 * 0.1]);
  }

  /* ---- интерфейс жаңарту ---- */
  function refresh() {
    ['trans', 'long', 'stand', 'ripple', 'bench', 'rig'].forEach((k) => G[k].forEach((o) => { o.visible = false; }));
    const m = P.mode, on = (arr) => arr.forEach((o) => { o.visible = true; });
    if (m !== 'ripple') on(G.bench); if (m === 'trans' || m === 'stand') on(G.rig); if (m === 'trans') on(G.trans); if (m === 'long') on(G.long); if (m === 'stand') on(G.stand); if (m === 'ripple') on(G.ripple);
    vArrow.show(m === 'trans'); [ 'trans', 'long', 'stand', 'ripple'].forEach((k, i) => {});
    sTr.style.display = m === 'trans' ? '' : 'none'; sLg.style.display = m === 'long' ? '' : 'none'; sSt.style.display = m === 'stand' ? '' : 'none'; sRp.style.display = m === 'ripple' ? '' : 'none';
    graph.box.style.display = '';
    graph.clear(); t = 0;
    const ylab = { trans: 'y(t), см · P нүктесі және жетек', long: 'ξ(t), см · бөлшек және поршень', stand: 'y(t), см · шоқтық және жетек', ripple: 'h(t), 0,1 мм · зонд (екі көз / бір көз)' }[m];
    graph.box.querySelector('.gt b').textContent = ylab;
    if (m === 'trans') { trReset(); frame(0, YB + 0.05, 3.5, 1.1, 0.1, 0.05); rowLab(roT, ['Толқын ұзындығы λ · жиілік f', 'Жылдамдық v = λf', 'Период T = 1/f · жиілік ω = 2πf', 'Бөлшектің ең үлкен жылдамдығы Aω', 'v мен Aω — әртүрлі шамалар']); rowLab(roX, ['Өлшенген период T (P нүктесінің нөлден өтуі)', 'v = λ/T (өлшенген)', 'P нүктесінің ауытқуы y', 'Жалау: x/Δt']); }
    if (m === 'long') { lgReset(); frame(0, YB - 0.1, 3.6, 1.15, 0.1, 0.05); rowLab(roT, ['Толқын ұзындығы λ · жиілік f', 'Жылдамдық v = λf', 'Сығылудың ең үлкен үлесі A·k (δρ/ρ)', 'Бөлшектің ең үлкен жылдамдығы Aω', '']); rowLab(roX, ['Өлшенген max ρ/ρ₀', 'Өлшенген min ρ/ρ₀', 'Бөлшек ауытқуы ξ', 'Таралу: фронт x']); }
    if (m === 'stand') { stReset(); frame(0, YB + 0.0, 2.9, 1.0, 0.1, 0.05); rowLab(roT, ['Жылдамдық v = √(T/μ)', 'Толқын ұзындығы λ = v/f', 'Резонанс жиіліктері f₁ · f₂ · f₃', 'Бақыланатын шоқтықтағы амплитуда (теория)', 'Жетек: f / f₁']); rowLab(roX, ['Бақыланатын нүктедегі амплитуда (өлшенген)', 'Өлшенген / теория', 'Жіптің энергиясы', 'Уақыт']); }
    if (m === 'ripple') { rpReset(); frame(0.02, 0.69, 0.62, 0.42, 0.0, 0.95); rowLab(roT, ['λ · f · v = λf', 'd / λ', 'Максимум сызықтары (теория) · минимум', 'Зонд: жол айырымы Δ = r₁ − r₂', 'Зондта: Δ/λ → шарт']); rowLab(roX, ['Зонд амплитудасы (екі көз)', 'Бір көздің амплитудасы', 'Қатынас (өлшенген) · 2|cos(πΔ/λ)| (теория)', '']); }
    setBtn(); eng.snapCamera();
  }
  function resetAll() { if (P.mode === 'trans') trReset(); else if (P.mode === 'long') lgReset(); else if (P.mode === 'stand') stReset(); else rpReset(); }
  function frame(cx, cy, halfW, halfH, yaw, pitch) {
    const asp = (eng.cssW || 900) / (eng.cssH || 600), tf = Math.tan(eng.fov / 2), dd = Math.max(halfW / (tf * Math.min(asp, 1.5)), halfH / tf);
    eng.flyTo([cx, cy, 0], dd, yaw, pitch);
  }

  let lastInfo = null;
  eng.onFrame = (dt) => {
    const d = Math.min(dt, 0.1) * P.scale, m = P.mode;
    if (run && d > 0) { if (m === 'trans') stepTrans(d); else if (m === 'long') stepLong(d); else if (m === 'stand') stepStand(d); else stepRipple(d); }
    if (m === 'trans') {
      const r = poseTrans(), T = 1 / PT.f; roT.set('a', `${fmt(PT.lam, 2)} м · ${fmt(PT.f, 2)} Гц`); roT.set('b', `${fmt(r.v, 3)} м/с`); roT.set('c', `${fmt(T, 3)} с · ${fmt(r.w, 3)} рад/с`); roT.set('d', `${fmt(PT.A * r.w, 3)} м/с`); roT.set('e', `${fmt(PT.A * r.w / r.v, 2)} = Aω / v`);
      const per = trCross.length >= 2 ? (trCross[trCross.length - 1] - trCross[trCross.length - 2]) : null; roX.set('a', per ? fmt(per, 4) + ' с' : '— (күтуде)'); roX.set('b', per ? fmt(PT.lam / per, 3) + ' м/с' : '—'); roX.set('c', `${fmt(r.yP * 100, 1)} см`); const tc = t - T / 4; roX.set('d', tc > 0 ? `${fmt(Math.min(r.v * tc, LT), 2)} м / ${fmt(tc, 2)} с` : '—');
      chipT.set(`v = λf = <b>${fmt(r.v, 2)}</b> м/с`); chipS.set(`λ = ${fmt(PT.lam, 2)} м · f = ${fmt(PT.f, 2)} Гц · T = ${fmt(T, 2)} с`);
    } else if (m === 'long') {
      const r = poseLong(), k = lgK(), w = X.omega(PL_.f), A = lgA(), v = PL_.lam * PL_.f; roT.set('a', `${fmt(PL_.lam, 2)} м · ${fmt(PL_.f, 2)} Гц`); roT.set('b', `${fmt(v, 3)} м/с`); roT.set('c', `${fmt(A * k, 3)} (A = ${fmt(A * 100, 1)} см)`); roT.set('d', `${fmt(A * w, 3)} м/с`);
      roX.set('a', fmt(r.rmax, 3)); roX.set('b', fmt(r.rmin, 3)); roX.set('c', `${fmt((r.pos[HP] - (r.x0 + HP * DX0)) * 100, 1)} см`); roX.set('d', `${fmt(Math.min(v * t, NR * DX0), 2)} м`);
      chipT.set(`v = λf = <b>${fmt(v, 2)}</b> м/с`); chipS.set(`қума: бөлшектер толқынмен бір сызықта тербеледі · A·k = ${fmt(A * k, 2)}`);
    } else if (m === 'stand') {
      if (!ss) stReset(); const r = poseStand(), v = r.v, lam = r.lam, f1 = PS.right === 'fixed' ? X.fFixedFixed(1, v, LS) : X.fFixedFree(1, v, LS), fn = (n) => (PS.right === 'fixed' ? X.fFixedFixed(n, v, LS) : X.fFixedFree(n, v, LS));
      const w = X.omega(PS.f), mod = Math.hypot(w * w, PS.gamma * w), arg = Math.atan2(-PS.gamma * w, w * w), kk = Math.sqrt(mod) / v, kr = kk * Math.cos(arg / 2), ki = kk * Math.sin(arg / 2);
      const csin = (a, b) => Math.hypot(Math.sin(a) * Math.cosh(b), Math.cos(a) * Math.sinh(b)), ccos = (a, b) => Math.hypot(Math.cos(a) * Math.cosh(b), Math.sin(a) * Math.sinh(b)), xp = stProbe(), s = LS - xp;
      let th = null; if (PS.right === 'fixed') th = PS.a * csin(kr * s, ki * s) / csin(kr * LS, ki * LS); else if (PS.right === 'free') th = PS.a * ccos(kr * s, ki * s) / ccos(kr * LS, ki * LS);
      roT.set('a', `${fmt(v, 2)} м/с`); roT.set('b', `${fmt(lam, 3)} м`); roT.set('c', PS.right === 'open' ? '—' : [1, 2, 3].map((n) => fmt(fn(n), 2)).join(' · ') + ' Гц'); roT.set('d', th != null ? `${fmt(th * 100, 2)} см` : '—'); roT.set('e', PS.right === 'open' ? '—' : fmt(PS.f / f1, 3));
      roX.set('a', `${fmt(ssAmp * 100, 2)} см`); roX.set('b', th ? fmt(ssAmp / th, 3) : '—'); const E = X.stringEnergy(ss, { dx: LS / NS, dt: ssDt, mu: MU, T: PS.T }); roX.set('c', `${fmt(E * 1000, 2)} мДж`); roX.set('d', `${fmt(ssT, 1)} с`);
      const nres = PS.right === 'open' ? 0 : (PS.right === 'fixed' ? PS.f / f1 : (PS.f / f1 + 1) / 2), isRes = PS.right !== 'open' && Math.abs(PS.f / f1 - Math.round(PS.f / f1)) < 0.02 * (PS.right === 'free' ? 1 : 1) && (PS.right === 'fixed' || Math.round(PS.f / f1) % 2 === 1);
      chipT.set(PS.right === 'open' ? `бегуші толқын: λ = <b>${fmt(lam, 2)}</b> м` : `L = <b>${fmt(LS / (lam / 2), 2)}</b>·λ/2 &nbsp; f = ${fmt(PS.f, 2)} Гц`); chipS.set(PS.right === 'open' ? `жұтқыш ұшта шағылу жоқ · көрсету ×${PS.vx}` : (isRes ? `<b>резонанс!</b> n = ${fmt(PS.right === 'fixed' ? Math.round(PS.f / f1) : (Math.round(PS.f / f1) + 1) / 2, 0)} · шоқтықтар тұрақты · көрсету ×${PS.vx}` : `резонанс емес: амплитуда аз · көрсету ×${PS.vx}`));
    } else {
      const r = poseRipple(), lam = PR.lam, d = PR.d, inPh = PR.phase === 0, px = PR.probeX - TW / 2, S = srcs(), s1 = { x: -d / 2, z: 0 }, s2 = { x: d / 2, z: 0 }, vv = px - SX;
      const delta = X.pathDiff(0, vv, s1, s2), dl = delta / lam, aTot = X.amplitudeAt(0, vv, S, r.k, r.w), a1 = X.amplitudeAt(0, vv, [S[0]], r.k, r.w);
      const q = inPh ? dl : dl - 0.5, nearest = Math.round(q), dev = Math.abs(q - nearest), kind = dev < 0.08 ? (inPh ? `максимум (m = ${nearest})` : `максимум`) : (Math.abs(q - Math.floor(q) - 0.5) < 0.08 ? 'минимум' : 'аралық');
      const kindFull = dev < 0.08 ? 'максимум' : Math.abs(Math.abs(q - nearest) - 0.5) < 0.08 ? 'минимум' : 'аралық';
      roT.set('a', `${fmt(lam * 100, 2)} см · ${fmt(PR.f, 1)} Гц · ${fmt(r.v * 100, 1)} см/с`); roT.set('b', fmt(d / lam, 2)); roT.set('c', `${X.countMaxima(d, lam, inPh)} · ${X.countMinima(d, lam, inPh)}`); roT.set('d', `${fmt(delta * 100, 2)} см`); roT.set('e', `${fmt(dl, 2)} → ${kindFull}`);
      roX.set('a', fmt(aTot * 10000, 3) + ' (·0,1 мм)'); roX.set('b', fmt(a1 * 10000, 3)); roX.set('c', `${fmt(aTot / a1, 2)} · ${fmt(2 * Math.abs(Math.cos(Math.PI * delta / lam + PR.phase / 2)), 2)}`);
      chipT.set(`d/λ = <b>${fmt(d / lam, 2)}</b> &nbsp; максимум: <b>${X.countMaxima(d, lam, inPh)}</b>`); chipS.set(`зонд: Δ = ${fmt(delta * 100, 1)} см = ${fmt(dl, 2)}λ → ${kindFull}`);
      lR.visible = false;
    }
    if ((eng.cssW || 900) < 600) { rulerL.forEach((l) => { l.visible = false; }); lP.visible = false; lLam.visible = false; }
    graph.draw(); eng.shadowCenter = [0, 0.8, 0]; eng.shadowRadius = 8;
  };
  window.__wav = { P, PT, PL_, PS, PR, get ss() { return ss; }, get t() { return t; }, setMode(m) { P.mode = m; refresh(); }, refresh, stReset, setF, vS };
  refresh(); eng.start();
})();
