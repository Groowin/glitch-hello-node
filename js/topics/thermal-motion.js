/* Тақырып: Жылулық қозғалыс және температура — газ молекулалары (молекулалық динамика), Максвелл үлестірімі, p = nkT,
   Броун қозғалысы және диффузия. Барлық санақ — қатты серпімді сфералардың нақты динамикасы (PL.X_thermal_motion). */
(function () {
  'use strict';
  const { UI, Kit } = PL, X = PL.X_thermal_motion, fmt = UI.fmt, rgb = PL.rgb, KB = X.KB, VU = X.VU;
  const shell = UI.shell({ title: 'Жылулық қозғалыс және температура', sub: '⟨Eк⟩ = 3/2·kT · p = nkT · Максвелл үлестірімі · Броун · диффузия · 8-сынып §1–2 · 10-сынып §17–18' });
  const eng = UI.boot(shell, { skyTop: [0.1, 0.36, 0.9], skyBot: [0.72, 0.88, 1.0], fogK: 0.0035 });
  window.__eng = eng;
  const M = Kit.meshes(eng), ground = Kit.ground(eng, M, 4000, '#46b35a'), scenery = Kit.natureAuto(eng, M, { seed: 81 });
  scenery.update(1, [0, 0, 0], { x0: -4, x1: 4, zFront: 4, zBack: -4 });
  const P = { mode: 'gas', scale: 1 }, SC = 0.4, TT = 0.62, YB = 0.82, DT = 0.004;           // SC: 1 нм → 0,4 бірлік
  const G = { gas: [], brown: [], diff: [], common: [] };
  const add = (groups, geo, o) => { const ob = eng.add(geo, o); groups.forEach((g) => g.push(ob)); return ob; };
  const lab = (groups, cls) => { const l = eng.label('', [0, 0, 0], cls || 'n'); groups.forEach((g) => g.push(l)); return l; };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const hexC = (h, s, l) => { h = ((h % 360) + 360) % 360 / 360; const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q, f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }; return '#' + [f(h + 1 / 3), f(h), f(h - 1 / 3)].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join(''); };
  const HEAT = Array.from({ length: 64 }, (_, i) => rgb(hexC(235 - 235 * (i / 63), 0.95, 0.5)));      // көк (баяу) → қызыл (жылдам)
  const DSP = { H2: 0.29, He: 0.26, N2: 0.37, Ar: 0.34, CO2: 0.33 };                                    // кинетикалық диаметр, нм
  const C = { frame: '#2c3a8c', table: '#1b8fa8', edge: '#0d6a80', wood: '#d97a1f', piston: '#ff8a00', red: '#ff3547', blue: '#1f6bff', mag: '#e0239a', pale: '#9fd0ff', yellow: '#ffc21a' };

  /* ================= ОРТАҚ САХНА: үстел, шыны қорап, поршень ================= */
  const table = add([G.common], M.box, { color: rgb(C.table), spec: 0.35, shin: 40 }), tableEdge = add([G.common], M.box, { color: rgb(C.edge), spec: 0.2 });
  const legs = [0, 1, 2, 3].map(() => add([G.common], M.box, { color: rgb(C.wood), spec: 0.15 }));
  const base = add([G.common], M.box, { color: rgb('#e4eefc'), spec: 0.3, shin: 30 });
  const back = add([G.common], M.box, { color: rgb('#a9dcff'), alpha: 0.16, shadow: false }), left = add([G.common], M.box, { color: rgb('#a9dcff'), alpha: 0.12, shadow: false });
  const edges = Array.from({ length: 12 }, () => add([G.common], M.box, { color: rgb(C.frame), spec: 0.4, shadow: false }));
  const pist = add([G.gas], M.box, { color: rgb(C.piston), alpha: 0.4, shadow: false }), rod = add([G.gas], M.box, { color: rgb('#8d99a8'), spec: 0.8 }), knob = add([G.gas], M.sphere, { color: rgb(C.piston), spec: 0.6 });
  const divider = add([G.diff], M.box, { color: rgb('#ffffff'), alpha: 0.22, shadow: false });
  const lBox = lab([G.common]), lV = lab([G.common]), lPist = lab([G.gas]);
  const molA = []; for (let i = 0; i < 401; i++) molA.push(eng.add(M.sphere, { color: HEAT[20], spec: 0.55, shin: 60, shadow: false }));
  const tracer = add([G.brown], M.sphere, { color: rgb(C.mag), spec: 0.9, shin: 90 }), tracerHalo = add([G.brown], M.sphere, { color: rgb(C.mag), alpha: 0.18, shadow: false });
  const trail = Kit.trail(eng, C.yellow, 1, 0.6); G.brown.push(trail);
  const lTr = lab([G.brown]), lKick = lab([G.brown]);

  /* ================= ҚАЗІРГІ ЖАҒДАЙ ================= */
  let g = null, mode0 = null, Tcur = 300, run = true, tFrame = 0;
  const PA = { sp: 'N2', T: 300, Lx: 6, thermo: true, equal: false, N: 300 };
  const PB = { T: 300, M: 8, R: 1.0 };
  const PC = { T: 300 };
  const W = { p: 0, pT: 0, sumP: 0, tW: 0, coll0: 0, t0: 0, hist: null };                        // қысымның жылжымалы терезесі
  let tag = [], pts = [], lagP = [], ke = { s: 0, n: 0 }, trailTick = 0, msdFit = null, tUp = 0, U = null, fl = null;
  const Lbox = () => g.L;

  function retemp(Tn) { const lam = Math.sqrt(Tn / Tcur); X.scaleVelocities(g, lam); if (g.nb) { g.VX[0] *= lam; g.VY[0] *= lam; g.VZ[0] *= lam; } Tcur = Tn; }
  function build() {
    const m = P.mode; mode0 = m; ke = { s: 0, n: 0 }; pts = []; lagP = []; msdFit = null; tUp = 0; trailTick = 0; W.hist = null; resetWin();
    if (m === 'gas') { Tcur = PA.T; g = X.createGas({ N: PA.N, species: PA.sp, T: PA.T, L: [PA.Lx, 6, 6], d: DSP[PA.sp], seed: 5, start: PA.equal ? 'equal' : 'maxwell' }); }
    else if (m === 'brown') { Tcur = PB.T; g = X.createGas({ N: 400, species: 'N2', T: PB.T, L: [6.6, 6.6, 6.6], d: 0.37, seed: 9, tracer: { M: PB.M, R: PB.R } }); for (let i = 0; i < 1500; i++) X.step(g, DT); g.x0 = [g.X[0], g.Y[0], g.Z[0]]; g.t = 0; }
    else { Tcur = PC.T; g = X.createGas({ N: 350, species: 'N2', T: PC.T, L: [10, 5, 5], d: 0.37, seed: 21 }); tag = []; for (let i = 0; i < g.N; i++) tag.push(g.X[i] < 5); U = new Float64Array(g.N); fl = new Float64Array(g.N).fill(1); }
    X.resetImpulse(g); g.nColl = 0; W.coll0 = 0; W.t0 = g.t;
  }
  function resetWin() { W.sumP = 0; W.tW = 0; }
  const nmol = () => g.N - g.nb;
  const volumeNm3 = () => g.L[0] * g.L[1] * g.L[2];
  const nNm3 = () => nmol() / volumeNm3();

  /* ---- орналасу ---- */
  const X0 = { gas: -3.0, brown: -3.3, diff: -5.0 };
  function layout() {
    const L = g.L, x0 = X0[P.mode] * SC, w = L[0] * SC, h = L[1] * SC, dz = L[2] * SC, cx = x0 + w / 2, cy = YB + h / 2, z0 = -dz / 2, tw = Math.max(w, 2.4) + 1.1;
    table.scale = [tw, 0.07, dz + 0.9]; table.pos = [cx, TT - 0.035, 0]; tableEdge.scale = [tw + 0.07, 0.05, dz + 0.97]; tableEdge.pos = [cx, TT - 0.095, 0]; legs.forEach((o, i) => { o.scale = [0.09, TT - 0.12, 0.09]; o.pos = [cx + (i % 2 ? 1 : -1) * (tw / 2 - 0.1), (TT - 0.12) / 2, (i < 2 ? 1 : -1) * (dz / 2 + 0.3)]; });
    base.scale = [w + 0.16, 0.08, dz + 0.16]; base.pos = [cx, YB - 0.04, 0]; back.scale = [w, h, 0.02]; back.pos = [cx, cy, z0 - 0.01]; left.scale = [0.02, h, dz]; left.pos = [x0 - 0.01, cy, 0];
    const e = 0.022, E = [[w, e, e, cx, YB, z0], [w, e, e, cx, YB + h, z0], [w, e, e, cx, YB, z0 + dz], [w, e, e, cx, YB + h, z0 + dz], [e, h, e, x0, cy, z0], [e, h, e, x0 + w, cy, z0], [e, h, e, x0, cy, z0 + dz], [e, h, e, x0 + w, cy, z0 + dz], [e, e, dz, x0, YB, 0], [e, e, dz, x0 + w, YB, 0], [e, e, dz, x0, YB + h, 0], [e, e, dz, x0 + w, YB + h, 0]];
    edges.forEach((o, i) => { o.scale = [E[i][0], E[i][1], E[i][2]]; o.pos = [E[i][3], E[i][4], E[i][5]]; });
    pist.scale = [0.04, h, dz]; pist.pos = [x0 + w + 0.02, cy, 0]; rod.scale = [0.56, 0.035, 0.035];
    rod.pos = [x0 + w + 0.3, cy, 0]; knob.pos = [x0 + w + 0.58, cy, 0]; knob.scale = [0.08, 0.08, 0.08];
    divider.scale = [0.015, h, dz]; divider.pos = [x0 + 5 * SC, cy, 0];
    lBox.pos = [cx, YB + h + 0.25, 0]; lV.pos = [cx, YB - 0.28, dz / 2 + 0.2];
    lPist.pos = [x0 + w + 0.62, cy + 0.35, 0]; lPist.set('поршень');
    return { x0, cx, cy, w, h, dz, z0 };
  }
  function placeMolecules(lo) {
    const N = g.N, rd = (g.d / 2) * SC;
    for (let i = 0; i < molA.length; i++) molA[i].visible = i < N && P.mode !== null;
    for (let i = g.nb; i < N; i++) { const o = molA[i]; o.pos = [lo.x0 + g.X[i] * SC, YB + g.Y[i] * SC, lo.z0 + g.Z[i] * SC]; const k = P.mode === 'gas' ? 1.1 : 1.0; o.scale = [rd * k, rd * k, rd * k]; }
    if (g.nb) { const t = molA[0], R = g.rad[0] * SC; molA[0].visible = false; tracer.pos = [lo.x0 + g.X[0] * SC, YB + g.Y[0] * SC, lo.z0 + g.Z[0] * SC]; tracer.scale = [R, R, R]; tracerHalo.pos = tracer.pos; tracerHalo.scale = [R * 1.35, R * 1.35, R * 1.35]; void t; }
  }
  function colorMolecules() {
    const m = P.mode, vr = X.vrms(g.m0, Math.max(Tcur, 1)) / VU;
    for (let i = g.nb; i < g.N; i++) {
      const o = molA[i];
      if (m === 'gas') { const v = Math.sqrt(g.VX[i] ** 2 + g.VY[i] ** 2 + g.VZ[i] ** 2); o.color = HEAT[clamp(Math.round((v / (2.1 * vr)) * 63), 0, 63)]; }
      else if (m === 'brown') o.color = HEATBROWN;
      else o.color = tag[i] ? RED : BLUE;
    }
  }
  const HEATBROWN = rgb('#8fc8ff'), RED = rgb(C.red), BLUE = rgb(C.blue);

  /* ================= 2D ГРАФИКТЕР ================= */
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  function plotBox(title, legend) {
    const box = document.createElement('div'); box.className = 'graphbox'; box.innerHTML = `<div class="gt"><b style="color:var(--txt)">${title}</b>${legend}</div>`;
    const cv = document.createElement('canvas'); cv.width = 330 * dpr; cv.height = 150 * dpr; cv.style.width = '330px'; cv.style.height = '150px'; box.append(cv); shell.stage.append(box); const cx = cv.getContext('2d'); cx.scale(dpr, dpr);
    return { box, cx, w: 330, h: 150, title: box.querySelector('.gt b') };
  }
  const pH = plotBox('Жылдамдық үлестірімі (молекула саны)', '<span><i style="background:#2f6fff"></i>өлшенген</span><span><i style="background:#ee2f3f"></i>Максвелл</span>');
  const pM = plotBox('⟨r²⟩(t), нм² · Броун бөлшегі', '<span><i style="background:#e0239a"></i>өлшенген</span><span><i style="background:#17b26a"></i>6Dt (Энског)</span>');
  const pD = plotBox('Белгіленген молекулалардың тығыздығы c(x)', '<span><i style="background:#ff3547"></i>қызыл үлесі</span><span><i style="background:#111"></i>диффузия теңдеуі</span>');
  const axes = (p, xl, yl, xmax, ymax, xticks, yfmt) => {
    const { cx, w, h } = p, css = PL.Theme.css, L = 40, R = 8, Tm = 8, B = 18; cx.clearRect(0, 0, w, h); cx.strokeStyle = css('--line'); cx.fillStyle = css('--mut'); cx.font = '10px system-ui'; cx.lineWidth = 1;
    cx.beginPath(); cx.moveTo(L, Tm); cx.lineTo(L, h - B); cx.lineTo(w - R, h - B); cx.stroke(); cx.textAlign = 'right'; cx.fillText(yfmt(ymax), L - 3, Tm + 8); cx.fillText('0', L - 3, h - B); cx.textAlign = 'center';
    xticks.forEach((v) => cx.fillText(fmtT(v), L + (v / xmax) * (w - L - R), h - 5)); cx.textAlign = 'left'; cx.fillText(xl, w - R - 62, Tm + 8); void yl;
    return { X: (v) => L + (v / xmax) * (w - L - R), Y: (v) => h - B - (v / ymax) * (h - B - Tm), L, R, B, Tm };
  };
  const fmtT = (v) => (Math.abs(v) >= 100 ? v.toFixed(0) : v % 1 === 0 ? v.toFixed(0) : v.toFixed(1));
  const dark = () => PL.Theme.get() !== 'light';
  function drawHist() {
    const m0 = g.m0, vr = X.vrms(m0, Tcur), vmax = Math.ceil((3.4 * vr) / 100) * 100, nb = 26, dv = vmax / nb, sp = X.speeds(g), h = X.histogram(sp, nb, vmax), n = sp.length;
    if (!W.hist || W.hist.length !== nb || W.vmax !== vmax) { W.hist = Float64Array.from(h); W.vmax = vmax; } else for (let k = 0; k < nb; k++) W.hist[k] = 0.9 * W.hist[k] + 0.1 * h[k];
    const pk = X.maxwellPdf(X.vmp(m0, Tcur), m0, Tcur) * n * dv, ymax = Math.max(pk * 1.25, 1), a = axes(pH, 'v, м/с', '', vmax, ymax, [0, vmax / 2, vmax], (v) => v.toFixed(0)), cx = pH.cx;
    for (let k = 0; k < nb; k++) { const x0 = a.X(k * dv), x1 = a.X((k + 1) * dv), y = a.Y(W.hist[k]); cx.fillStyle = dark() ? '#5b8cff' : '#2f6fff'; cx.fillRect(x0 + 1, y, x1 - x0 - 1.5, a.Y(0) - y); }
    cx.strokeStyle = dark() ? '#ff6a76' : '#d6192b'; cx.lineWidth = 2; cx.beginPath(); for (let i = 0; i <= 120; i++) { const v = (i / 120) * vmax, y = a.Y(X.maxwellPdf(v, m0, Tcur) * n * dv); i ? cx.lineTo(a.X(v), y) : cx.moveTo(a.X(v), y); } cx.stroke();
    cx.setLineDash([3, 3]); cx.lineWidth = 1.4; [[X.vmp(m0, Tcur), '#17b26a'], [X.vmean(m0, Tcur), '#e0a000'], [vr, '#ee2f3f']].forEach(([v, c]) => { cx.strokeStyle = c; cx.beginPath(); cx.moveTo(a.X(v), a.Y(ymax)); cx.lineTo(a.X(v), a.Y(0)); cx.stroke(); }); cx.setLineDash([]);
    cx.fillStyle = '#17b26a'; cx.fillText('v_ықт', a.X(X.vmp(m0, Tcur)) - 24, a.Y(ymax) + 10); cx.fillStyle = '#e0a000'; cx.fillText('v̄', a.X(X.vmean(m0, Tcur)) + 2, a.Y(ymax) + 22); cx.fillStyle = '#ee2f3f'; cx.fillText('v_rms', a.X(vr) + 2, a.Y(ymax) + 10);
  }
  function msdCalc() { // уақыт бойынша орташаланған ⟨r²⟩(τ): lagP — 0,3 пс аралықпен
    const n = lagP.length, nl = Math.min(50, n - 1), out = []; for (let l = 1; l <= nl; l++) { let s = 0, c = 0; for (let a = 0; a + l < n; a++) { const p = lagP[a], q = lagP[a + l]; s += (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2; c++; } out.push([l * 0.3, s / c]); } return out;
  }
  function drawMsd() {
    const m = msdCalc(), Dth = X.dTracer(g.m0, 0.37, nNm3(), Tcur, PB.M, PB.R), tmax = 15, ymax = Math.max(1.2, 6 * Dth * tmax * 1.5, ...m.filter((p) => p[0] <= tmax).map((p) => p[1] * 1.1)), a = axes(pM, 't, пс', '', tmax, ymax, [0, 5, 10, 15], (v) => v.toFixed(1)), cx = pM.cx;
    cx.strokeStyle = '#17b26a'; cx.lineWidth = 1.6; cx.setLineDash([4, 3]); cx.beginPath(); cx.moveTo(a.X(0), a.Y(0)); cx.lineTo(a.X(tmax), a.Y(6 * Dth * tmax)); cx.stroke(); cx.setLineDash([]);
    cx.strokeStyle = dark() ? '#ff6ac1' : '#e0239a'; cx.lineWidth = 2; cx.beginPath(); let f = true; m.forEach(([t, v]) => { if (t > tmax) return; f ? (cx.moveTo(a.X(t), a.Y(v)), f = false) : cx.lineTo(a.X(t), a.Y(v)); }); cx.stroke();
    const kT = KB * Tcur, tb = Array.from({ length: 31 }, (_, i) => (i / 30) * 4), vb = (3 * kT) / g.m[0] * 1e-6;
    cx.strokeStyle = '#8d99a8'; cx.lineWidth = 1; cx.beginPath(); tb.forEach((t, i) => { const y = vb * t * t; i ? cx.lineTo(a.X(t), a.Y(Math.min(y, ymax))) : cx.moveTo(a.X(t), a.Y(y)); }); cx.stroke();
    return m;
  }
  function drawProfile(tNow) {
    const nS = 10, Lx = g.L[0], cnt = new Float64Array(nS), red = new Float64Array(nS); for (let i = 0; i < g.N; i++) { const k = clamp(Math.floor((g.X[i] / Lx) * nS), 0, nS - 1); cnt[k]++; if (tag[i]) red[k]++; }
    const a = axes(pD, 'x, нм', '', Lx, 1.0, [0, 5, 10], (v) => v.toFixed(1)), cx = pD.cx;
    for (let k = 0; k < nS; k++) { const f = cnt[k] ? red[k] / cnt[k] : 0, x0 = a.X((k / nS) * Lx), x1 = a.X(((k + 1) / nS) * Lx), y = a.Y(f); cx.fillStyle = `rgb(${Math.round(255 * f + 31 * (1 - f))},${Math.round(53 * f + 107 * (1 - f))},${Math.round(71 * f + 255 * (1 - f))})`; cx.fillRect(x0 + 1, y, x1 - x0 - 2, a.Y(0) - y); }
    const D = X.dSelf(g.m0, 0.37, nNm3(), Tcur), tau = (D * g.m0) / (KB * Tcur) * 1e6, te = Math.max(0, tNow - tau); cx.strokeStyle = dark() ? '#f2f2f2' : '#111'; cx.lineWidth = 2; cx.beginPath();
    for (let i = 0; i <= 100; i++) { const x = (i / 100) * Lx; let c = 0.5; for (let n = 1; n < 400; n += 2) c += ((2 / (n * Math.PI)) * Math.sin((n * Math.PI) / 2)) * Math.exp(-D * ((n * Math.PI) / Lx) ** 2 * te) * Math.cos((n * Math.PI * x) / Lx); i ? cx.lineTo(a.X(x), a.Y(clamp(c, 0, 1))) : cx.moveTo(a.X(x), a.Y(clamp(c, 0, 1))); }
    cx.stroke();
  }

  /* ================= ИНТЕРФЕЙС ================= */
  const chipT = UI.chip(shell.hud, '', 'big'), chipS = UI.chip(shell.hud, '');
  const pnl = shell.panel, sM = UI.section(pnl, 'Тәжірибе');
  UI.segment(sM, [['gas', 'Газ қорабы'], ['brown', 'Броун'], ['diff', 'Диффузия']], P.mode, (k) => { P.mode = k; refresh(); });
  const sG = UI.section(pnl, 'Газ: температура, көлем, зат');
  const slT = UI.slider(sG, { label: 'Температура T', min: 100, max: 1000, step: 10, value: PA.T, unit: 'К', onInput: (v) => { PA.T = v; if (P.mode === 'gas' && g) { retemp(v); resetWin(); W.hist = null; } } });
  const slV = UI.slider(sG, { label: 'Көлем: x-өлшемі (поршень)', min: 3, max: 9, step: 0.1, value: PA.Lx, unit: 'нм', onInput: (v) => { PA.Lx = v; resetWin(); } });
  const sp = document.createElement('div'); sp.className = 'ctl'; sp.innerHTML = '<div class="row"><span>Газ</span></div>'; sG.append(sp);
  UI.segment(sp, [['H2', 'H₂'], ['He', 'He'], ['N2', 'N₂'], ['Ar', 'Ar'], ['CO2', 'CO₂']], PA.sp, (k) => { PA.sp = k; build(); });
  UI.toggle(sG, 'T = const (жылу резервуары)', PA.thermo, (v) => { PA.thermo = v; });
  UI.buttons(sG, [{ text: '⚡ Бәрі бірдей жылдамдықпен бастау', cls: 'pri', onClick: () => { PA.equal = true; build(); PA.equal = false; } }, { text: '↺ Қайта', onClick: () => build() }]);
  const sB = UI.section(pnl, 'Броун бөлшегі');
  UI.slider(sB, { label: 'Температура T', min: 100, max: 1000, step: 10, value: PB.T, unit: 'К', onInput: (v) => { PB.T = v; if (P.mode === 'brown' && g) { retemp(v); lagP = []; msdFit = null; } } });
  UI.slider(sB, { label: 'Бөлшектің массасы M/m', min: 2, max: 30, step: 1, value: PB.M, unit: '×', onInput: (v) => { PB.M = v; build(); } });
  UI.slider(sB, { label: 'Бөлшектің радиусы R', min: 0.6, max: 1.4, step: 0.1, value: PB.R, unit: 'нм', onInput: (v) => { PB.R = v; build(); } });
  UI.buttons(sB, [{ text: '↺ Қайта', onClick: () => build() }]);
  const sD = UI.section(pnl, 'Диффузия: белгіленген молекулалар');
  UI.slider(sD, { label: 'Температура T', min: 100, max: 1000, step: 10, value: PC.T, unit: 'К', onInput: (v) => { PC.T = v; build(); } });
  UI.buttons(sD, [{ text: '↺ Қайта бастау', cls: 'pri', onClick: () => build() }]);
  UI.note(sD, 'Барлық молекула бірдей (N₂); қызыл — t=0-де сол жақ жартыда болған, көк — оң жақта. Араласу тек жылулық қозғалыстан.');
  UI.legend(sG, [['#2f6fff', 'баяу'], ['#18c26a', 'орташа'], ['#ee2f3f', 'жылдам']]);
  const sS = UI.section(pnl, 'Уақыт'); UI.slider(sS, { label: 'Уақыт масштабы (пс/с)', min: 1, max: 20, step: 1, value: 6, unit: 'пс/с', onInput: (v) => { P.scale = v / 6; } });
  const btnRun = UI.buttons(sS, [{ id: 'go', text: '⏸ Тоқтату', cls: 'pri', onClick: () => { run = !run; btnRun.go.textContent = run ? '⏸ Тоқтату' : '▶ Жалғастыру'; } }]);
  const sTT = UI.section(pnl, 'Теория'), roT = UI.readout(sTT, [['a', '', ''], ['b', '', '', true], ['c', '', ''], ['d', '', ''], ['e', '', '']]);
  const sXX = UI.section(pnl, 'Тәжірибе'), roX = UI.readout(sXX, [['a', '', ''], ['b', '', '', true], ['c', '', ''], ['d', '', ''], ['e', '', '']]);
  const rowLab = (ro, labels) => { Object.keys(ro.cells).forEach((k, i) => { const td = ro.cells[k].parentElement.previousSibling; td.textContent = labels[i] || ''; ro.cells[k].parentElement.parentElement.style.display = labels[i] ? '' : 'none'; }); };
  UI.theory(pnl, 'Формулалар мен идея', `
    <p><b>Жылулық қозғалыс</b> — заттың молекулаларының үздіксіз, ретсіз қозғалысы. Температура — осы қозғалыстың өлшемі: бір молекуланың орташа кинетикалық энергиясы <span class="fm">⟨E_к⟩ = (3/2)·k·T</span>, мұндағы <span class="fm">k = 1,38·10⁻²³ Дж/К</span> (Больцман тұрақтысы), <span class="fm">T</span> — абсолют температура (Кельвин). Сондықтан <span class="fm">v_rms = √(3kT/m)</span>: температура 4 есе өссе, жылдамдық 2 есе өседі; бірдей T-да жеңіл молекула (H₂) ауыр молекуладан (CO₂) тезірек қозғалады, бірақ ⟨E_к⟩ бірдей.</p>
    <p><b>Максвелл үлестірімі.</b> Молекулалардың бәрі бірдей жылдамдықпен қозғалмайды. Соқтығыстардан кейін жылдамдықтардың үлестірімі <span class="fm">f(v) = 4π(m/2πkT)^{3/2}·v²·e^{−mv²/2kT}</span> түріне келеді; <span class="fm">v_ықт = √(2kT/m)</span> (ең ықтимал), <span class="fm">v̄ = √(8kT/πm)</span>, <span class="fm">v_rms = √(3kT/m)</span>. «Бәрі бірдей жылдамдықпен бастау» батырмасын басып, үлестірімнің Максвеллге қалай жақындайтынын көр: ол тек молекулалардың өзара соқтығысынан болады.</p>
    <p><b>Қысым.</b> Газдың қысымы — молекулалардың қабырғаға берген соққыларының орташа әсері: <span class="fm">p = (1/3)·n·m·⟨v²⟩ = n·k·T</span> (идеал газ). Бұл Бойль (T = const: V ↓ ⇒ p ↑), Шарль (V = const: T ↑ ⇒ p ↑) заңдарын түсіндіреді. Молекулалардың өз көлемі есепке алынса (қатты сфералар), <span class="fm">p = nkT·Z(η)</span>, <span class="fm">Z = (1+η+η²−η³)/(1−η)³</span>, <span class="fm">η = nπd³/6</span>. Сахнадағы газ тығыздығы қалыпты жағдайдан ~55 есе жоғары (молекулалардың соқтығысуын көру үшін), сондықтан қысым ~6 МПа.</p>
    <p><b>Броун қозғалысы.</b> Үлкен бөлшек ретсіз қозғалатын молекулалардан әр жақтан әр түрлі соққы алады, сондықтан ол ретсіз жылжиды. Оның орташа квадраттық ығысуы уақытқа түзу пропорционал: <span class="fm">⟨r²⟩ = 6D·t</span> (Эйнштейн), ал қысқа уақытта (баллистикалық кезең) <span class="fm">⟨r²⟩ = (3kT/M)·t²</span>. Броун бөлшегінің де орташа кинетикалық энергиясы <span class="fm">3kT/2</span>, ауыр бөлшек баяу қозғалады. Сахнада коэффициент <span class="fm">D</span> қатты сфералар газы үшін Чепмен–Энског теориясымен салыстырылады.</p>
    <p><b>Диффузия</b> — молекулалардың өз қозғалысынан араласуы: <span class="fm">D = 3/(8nd²g)·√(kT/πm)</span>. Қызыл молекулалар кеңістікке тарап, тығыздық профилі <span class="fm">∂c/∂t = D·∂²c/∂x²</span> теңдеуінің шешіміне (қара сызық) жақындайды. Температура жоғары болса, диффузия жылдамырақ (D ∝ √T). Ескерту: молекулалық динамика ~10³ молекулаға ғана жүргізіледі, сондықтан профильде статистикалық тербелістер бар; еркін жүріс уақытынан қысқа мерзімде (≲ 3 пс) қозғалыс диффузиялық емес, баллистикалық, теория осы кідірісті ескереді.</p>`);

  function refresh() {
    const m = P.mode; ['gas', 'brown', 'diff'].forEach((k) => G[k].forEach((o) => { o.visible = k === m; })); G.common.forEach((o) => { o.visible = true; });
    sG.style.display = m === 'gas' ? '' : 'none'; sB.style.display = m === 'brown' ? '' : 'none'; sD.style.display = m === 'diff' ? '' : 'none';
    pH.box.style.display = m === 'gas' ? '' : 'none'; pM.box.style.display = m === 'brown' ? '' : 'none'; pD.box.style.display = m === 'diff' ? '' : 'none';
    build(); const lo = layout();
    divider.visible = false; trail.visible = m === 'brown'; tracer.visible = tracerHalo.visible = m === 'brown'; lTr.visible = lKick.visible = m === 'brown'; lPist.visible = m === 'gas';
    if (m === 'gas') { rowLab(roT, ['⟨Eк⟩ = 3kT/2 · T', 'v_rms · v̄ · v_ықт (теория)', 'n = N/V · p = nkT (идеал)', 'p = nkT·Z(η) (қатты сфера)', 'Орташа еркін жол λ = 1/(√2·πd²n)']); rowLab(roX, ['T = (2/3)⟨Eк⟩/k (өлшенген)', 'v_rms · v̄ (өлшенген)', 'p (қабырғаға импульс) · p/nkT', 'Соқтығыс / молекула / пс · λ (өлшенген)', 'η (толу коэффициенті)']); frame(lo.cx + 0.25, lo.cy, lo.w / 2 + 1.5, lo.h / 2 + 0.8, 0.2, 0.18); }
    if (m === 'brown') { rowLab(roT, ['Тең бөлу: ⟨Eк⟩ = 3kT/2', 'Баллистикалық: v_rms = √(3kT/M)', 'Энског: D = D₁₂ (нм²/пс)', 'Эйнштейн: ⟨r²⟩ = 6Dt', 'Еркін жол / соқтығыс жиілігі']); rowLab(roX, ['⟨Eк⟩ (бөлшек, орташа)', 'v_rms (бөлшек, өлшенген)', 'D = көлбеу/6 (өлшенген)', 'Бөлшек жолы · таза ығысу', '']); frame(lo.cx + 0.1, lo.cy, lo.w / 2 + 1.2, lo.h / 2 + 0.8, 0.25, 0.2); }
    if (m === 'diff') { rowLab(roT, ['D = 3/(8nd²g)·√(kT/πm)', 'τ = D·m/kT (баллистикалық кідіріс)', 'Араласу уақыты ~ L²/(π²D)', 'Теория F_R(t−τ): оң жартыдағы қызыл үлесі', '']); rowLab(roX, ['F_R (өлшенген): қызылдың оң жартыдағы үлесі', 'Сол жақтағы қызыл үлесі', 'D = ⟨x²⟩/(2t) (ашылмаған ығысудан)', 'Уақыт t', '']); frame(lo.cx + 0.2, lo.cy, lo.w / 2 + 1.0, lo.h / 2 + 0.8, 0.0, 0.17); }
    eng.snapCamera();
  }
  function frame(cx, cy, halfW, halfH, yaw, pitch) { const asp = (eng.cssW || 900) / (eng.cssH || 600), tf = Math.tan(eng.fov / 2), dd = Math.max(halfW / (tf * Math.min(asp, 1.5)), halfH / tf); eng.flyTo([cx, cy, 0], dd, yaw, pitch); }

  /* ================= ҚАДАМ ЖӘНЕ КАДР ================= */
  function simulate(dtSim) {
    const m = P.mode; let n = Math.min(80, Math.round(dtSim / DT)); if (n < 1) n = 1;
    if (m === 'gas') {
      const diff = PA.Lx - g.L[0]; g.uw = Math.abs(diff) < 0.003 ? 0 : Math.sign(diff) * Math.min(0.06, Math.abs(diff) / (n * DT)); if (g.uw !== 0) { resetWin(); X.resetImpulse(g); }
    }
    for (let i = 0; i < n; i++) {
      if (m === 'diff') { const X0s = Float64Array.from(g.X), V0 = Float64Array.from(g.VX); X.step(g, DT); for (let k = 0; k < g.N; k++) { U[k] += fl[k] * V0[k] * DT; if (Math.abs(g.X[k] - (X0s[k] + V0[k] * DT)) > 1e-9) fl[k] *= -1; } }
      else X.step(g, DT);
      if (m === 'brown' && i % 2 === 0) { ke.s += X.tracerKE(g); ke.n++; }
    }
    if (m === 'gas' && PA.thermo) X.scaleToT(g, Tcur);
    if (m === 'gas') { Tcur = PA.thermo ? Tcur : X.temperature(g); if (g.uw === 0) { W.tW = g.tImp; if (W.tW > 3) { W.p = X.pressureWall(g); W.pT = Tcur; X.resetImpulse(g); } } }
    if (m === 'brown') { tUp += n * DT; if (tUp >= 0.3) { tUp -= 0.3; lagP.push([g.X[0], g.Y[0], g.Z[0]]); if (lagP.length > 240) lagP.shift(); } if (++trailTick % 2 === 0) { pts.push([g.X[0], g.Y[0], g.Z[0]]); if (pts.length > 1200) pts.shift(); } }
  }
  const dtPS = (dt) => dt * 6 * P.scale;                                                    // базалық: 6 пс/с
  let frameN = 0;
  eng.onFrame = (dt) => {
    if (!g) return; const m = P.mode; if (run) simulate(dtPS(Math.min(dt, 0.05))); frameN++;
    const lo = layout(); placeMolecules(lo); colorMolecules();
    const L = g.L, nn = nNm3(), kT = KB * Tcur, vr = X.vrms(g.m0, Tcur), vmn = X.vmean(g.m0, Tcur), vmp = X.vmp(g.m0, Tcur);
    lBox.set(m === 'gas' ? `${fmt(L[0], 1)} × ${fmt(L[1], 0)} × ${fmt(L[2], 0)} нм` : m === 'brown' ? `${fmt(L[0], 1)} нм қорап · ${nmol()} молекула` : `${fmt(L[0], 0)} × ${fmt(L[1], 0)} × ${fmt(L[2], 0)} нм · ${nmol()} N₂`); lV.set(m === 'gas' ? `V = ${fmt(volumeNm3(), 0)} нм³ · N = ${nmol()}` : '');
    if (m === 'gas') {
      const Tm = X.temperature(g), eta = X.packing(g), nS = X.pressureKinetic(g), pideal = nn * 1e27 * KB * Tm, pz = pideal * X.zCS(eta), tt = Math.max(g.t - W.t0, 1e-9), rate = (2 * g.nColl) / (nmol() * tt), mfpM = vmn / VU / (rate || 1e-9), sps = X.speeds(g);
      void nS; const vrm = Math.sqrt(sps.reduce((a, b) => a + b * b, 0) / sps.length), vav = sps.reduce((a, b) => a + b, 0) / sps.length;
      roT.set('a', `${fmt(1.5 * kT * 1e21, 3)}·10⁻²¹ Дж · T = ${fmt(Tcur, 0)} К`); roT.set('b', `${fmt(vr, 0)} · ${fmt(vmn, 0)} · ${fmt(vmp, 0)} м/с`); roT.set('c', `${fmt(nn, 2)} нм⁻³ · ${fmt(pideal / 1e6, 2)} МПа`); roT.set('d', `${fmt((nn * 1e27 * kT * X.zCS(eta)) / 1e6, 2)} МПа (Z = ${fmt(X.zCS(eta), 3)})`); roT.set('e', `${fmt(X.meanFreePath(g), 2)} нм`);
      roX.set('a', `${fmt(Tm, 1)} К · ⟨Eк⟩ = ${fmt(X.meanKE(g) * 1e21, 3)}·10⁻²¹ Дж`); roX.set('b', `${fmt(vrm, 0)} · ${fmt(vav, 0)} м/с`); roX.set('c', W.p > 0 ? `${fmt(W.p / 1e6, 2)} МПа · p/nkT = ${fmt(W.p / (nn * 1e27 * kT), 3)}` : '— (өлшеніп жатыр)'); roX.set('d', g.nColl > 50 ? `${fmt(rate, 3)} 1/пс · λ ≈ ${fmt(mfpM, 2)} нм (қабырға әсері ~10 %)` : '—'); roX.set('e', fmt(eta, 4)); void pz;
      chipT.set(`T = <b>${fmt(Tm, 0)}</b> К &nbsp; ⟨E<sub>к</sub>⟩ = <b>${fmt(X.meanKE(g) * 1e21, 2)}</b>·10⁻²¹ Дж`); chipS.set(`v<sub>rms</sub> = ${fmt(vrm, 0)} м/с · p ≈ ${fmt((W.p || pideal) / 1e6, 1)} МПа · ${PA.sp === 'H2' ? 'H₂' : PA.sp === 'N2' ? 'N₂' : PA.sp === 'CO2' ? 'CO₂' : PA.sp}`);
      lPist.set(g.uw !== 0 ? (g.uw > 0 ? 'поршень →' : '← поршень') : 'поршень'); drawHist();
    } else if (m === 'brown') {
      const Dth = X.dTracer(g.m0, 0.37, nn, Tcur, PB.M, PB.R), kt15 = 1.5 * kT, vtr = Math.sqrt((3 * kT) / g.m[0]), msd = frameN % 6 === 0 ? drawMsd() : null;
      if (msd && msd.length > 15) { const w = msd.filter((p) => p[0] >= 5 && p[0] <= 12); if (w.length > 3) { let sx = 0, sy = 0, sxx = 0, sxy = 0; w.forEach(([t, y]) => { sx += t; sy += y; sxx += t * t; sxy += t * y; }); const c = w.length; msdFit = ((c * sxy - sx * sy) / (c * sxx - sx * sx)) / 6; } }
      const mfp = 1 / (nn * Math.PI * (0.37 / 2 + PB.R) ** 2), freq = nn * Math.PI * (0.37 / 2 + PB.R) ** 2 * X.vmean(g.m0, Tcur) / VU * 1.2;
      let path = 0; for (let i = 1; i < pts.length; i++) path += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); const net = Math.sqrt(X.tracerR2(g));
      roT.set('a', `${fmt(kt15 * 1e21, 3)}·10⁻²¹ Дж`); roT.set('b', `${fmt(vtr, 0)} м/с (молекула v_rms = ${fmt(vr, 0)})`); roT.set('c', `${fmt(Dth, 4)} нм²/пс`); roT.set('d', `6D = ${fmt(6 * Dth, 3)} нм²/пс`); roT.set('e', `${fmt(mfp, 2)} нм · ~${fmt(freq, 1)} 1/пс`);
      roX.set('a', ke.n > 20 ? `${fmt((ke.s / ke.n) * 1e21, 3)}·10⁻²¹ Дж` : '—'); roX.set('b', ke.n > 20 ? `${fmt(Math.sqrt((2 * ke.s) / ke.n / g.m[0]), 0)} м/с` : '—'); roX.set('c', msdFit != null ? `${fmt(msdFit, 4)} нм²/пс (t = 5–12 пс)` : '— (≥ 40 пс деректі күт)'); roX.set('d', `${fmt(path, 1)} нм · ${fmt(net, 2)} нм`);
      chipT.set(`Броун бөлшегі: M = <b>${fmt(PB.M, 0)}m</b>, R = ${fmt(PB.R, 1)} нм`); chipS.set(`D<sub>теория</sub> = ${fmt(Dth, 3)} нм²/пс${msdFit != null ? ` · D<sub>өлш</sub> = ${fmt(msdFit, 3)}` : ''}`);
      const pp = pts.map((p) => [lo.x0 + p[0] * SC, YB + p[1] * SC, lo.z0 + p[2] * SC]); if (frameN % 3 === 0) trail.setPoints(pp.length > 400 ? pp.filter((_, i) => i % Math.ceil(pp.length / 400) === 0) : pp, 0.012, 6);
      lTr.pos = [tracer.pos[0], tracer.pos[1] + g.rad[0] * SC + 0.22, tracer.pos[2]]; lTr.set('Броун бөлшегі'); lKick.pos = [lo.cx, YB - 0.28, lo.dz / 2 + 0.2]; lKick.set('сары сызық — бөлшектің жолы');
    } else {
      const D = X.dSelf(g.m0, 0.37, nn, Tcur), tau = (D * g.m0) / kT * 1e6, tNow = g.t, Lx = L[0]; let cR = 0, nR = 0, cL = 0, nL = 0, q = 0;
      for (let i = 0; i < g.N; i++) { if (tag[i]) { nL++; if (g.X[i] > Lx / 2) cR++; else cL++; } q += U[i] * U[i]; } const fR = nL ? cR / nL : 0, fL = nL ? cL / nL : 0, Dm = tNow > 6 ? q / g.N / (2 * tNow) : null;
      roT.set('a', `${fmt(D, 3)} нм²/пс`); roT.set('b', `${fmt(tau, 2)} пс`); roT.set('c', `${fmt((Lx * Lx) / (Math.PI * Math.PI * D), 0)} пс`); roT.set('d', `${fmt(X.fracRight(D, Math.max(0, tNow - tau), Lx), 3)}`);
      roX.set('a', fmt(fR, 3)); roX.set('b', fmt(fL, 3)); roX.set('c', Dm != null ? `${fmt(Dm, 3)} нм²/пс (t>6 пс-тан, орташа)` : '—'); roX.set('d', `${fmt(tNow, 1)} пс`);
      chipT.set(`F<sub>R</sub> = <b>${fmt(fR, 2)}</b> → 0,50`); chipS.set(`D = ${fmt(D, 2)} нм²/пс · t = ${fmt(tNow, 0)} пс`); if (frameN % 3 === 0) drawProfile(tNow);
    }
    eng.shadowCenter = [0, 0.8, 0]; eng.shadowRadius = 8;
  };
  window.__tm = { P, PA, PB, PC, get g() { return g; }, X, setMode(m) { P.mode = m; refresh(); }, refresh, build, W, get lagP() { return lagP; }, get fit() { return msdFit; }, get ke() { return ke; }, stepN(n, mm) { P.mode = mm || P.mode; for (let i = 0; i < n; i++) eng.onFrame(0.05); } };
  refresh(); eng.start();
})();
