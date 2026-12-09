/* Тақырып: Жылу алмасу — жылуөткізгіштік (Ингенхауз тәжірибесі: өзектегі T(x,t) жылу теңдеуімен), конвекция (бүйірінен қыздырылатын
   қуыс, Буссинеск теңдеулері), сәулелену (Планк, Вин, Стефан–Больцман, қара дененің түсі) және термос. Барлық санақ — PL.X_heat. */
(function () {
  'use strict';
  const { UI, Kit } = PL, X = PL.X_heat, fmt = UI.fmt, rgb = PL.rgb, TAU = 2 * Math.PI;
  const shell = UI.shell({ title: 'Жылу алмасу', sub: 'өткізгіштік · конвекция · сәулелену · термос · 8-сынып' });
  const eng = UI.boot(shell, { skyTop: [0.10, 0.34, 0.88], skyBot: [0.74, 0.88, 1.0], fogK: 0.0032 });
  window.__eng = eng;
  const M = Kit.meshes(eng), ground = Kit.ground(eng, M, 4000, '#46b35a'), scenery = Kit.natureAuto(eng, M, { seed: 17 });
  scenery.update(1, [0, 0, 0], { x0: -5, x1: 5, zFront: 4, zBack: -4 });
  const P = { mode: 'cond' }, TT = 0.62;
  const G = { cond: [], conv: [], rad: [], ther: [], common: [] };
  const add = (groups, geo, o) => { const ob = eng.add(geo, o); groups.forEach((g) => g.push(ob)); return ob; };
  const lab = (groups, cls) => { const l = eng.label('', [0, 0, 0], cls || 'n'); groups.forEach((g) => g.push(l)); return l; };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const dark = () => PL.Theme.get() !== 'light';

  /* ---- түстер: көк (суық) → жасыл → сары → қызыл (ыстық) ---- */
  const STOPS = [[0, [0.10, 0.22, 0.95]], [0.22, [0.0, 0.70, 1.0]], [0.42, [0.10, 0.90, 0.55]], [0.6, [0.98, 0.90, 0.15]], [0.8, [1.0, 0.50, 0.08]], [1, [0.92, 0.07, 0.15]]];
  function heatS(f) { f = clamp(f, 0, 1); for (let i = 1; i < STOPS.length; i++) if (f <= STOPS[i][0]) { const [a, ca] = STOPS[i - 1], [b, cb] = STOPS[i], k = (f - a) / (b - a); return ca.map((v, j) => v + (cb[j] - v) * k); } return STOPS[STOPS.length - 1][1]; }
  const toLin = (c) => c.map((v) => Math.pow(v, 2.2));
  const heatL = (f) => toLin(heatS(f));
  const hexS = (c) => '#' + c.map((v) => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0')).join('');
  const C = { table: '#1b8fa8', edge: '#0d6a80', wood: '#d97a1f', frame: '#2c3a8c', steel: '#b9c3d1', hot: '#ff4a2a', cold: '#2f8bff', wax: '#ffe9a8', mag: '#e0239a' };

  /* ================= ОРТАҚ: үстел ================= */
  const table = add([G.common], M.box, { color: rgb(C.table), spec: 0.35, shin: 40 }), tableEdge = add([G.common], M.box, { color: rgb(C.edge), spec: 0.2 });
  const legs = [0, 1, 2, 3].map(() => add([G.common], M.box, { color: rgb(C.wood), spec: 0.15 }));
  function layTable(cx, w, d) {
    table.scale = [w, 0.07, d]; table.pos = [cx, TT - 0.035, 0]; tableEdge.scale = [w + 0.07, 0.05, d + 0.07]; tableEdge.pos = [cx, TT - 0.095, 0];
    legs.forEach((o, i) => { o.scale = [0.1, TT - 0.12, 0.1]; o.pos = [cx + (i % 2 ? 1 : -1) * (w / 2 - 0.15), (TT - 0.12) / 2, (i < 2 ? 1 : -1) * (d / 2 - 0.15)]; });
  }
  function frame(cx, cy, halfW, halfH, yaw, pitch) { const asp = (eng.cssW || 900) / (eng.cssH || 600), tf = Math.tan(eng.fov / 2), dd = Math.max(halfW / (tf * Math.min(asp, 1.5)), halfH / tf); eng.flyTo([cx, cy, 0], dd, yaw, pitch); }

  /* ================= 1. ӨТКІЗГІШТІК: Ингенхауз тәжірибесі ================= */
  const PC = { Th: 100, h: 0, scale: 120, thermal: true };
  const ROD = [{ k: 'cu', z: -0.9 }, { k: 'al', z: -0.3 }, { k: 'fe', z: 0.3 }, { k: 'glass', z: 0.9 }];
  const NR = 120, LR = 0.3, DR = 0.014, SEGR = 20, UX = 10, YR = TT + 0.62, PINX = [0.04, 0.08, 0.12, 0.16, 0.2, 0.24, 0.28], XIN = -0.6;      // UX: 1 м = 10 бірлік
  function rodGeo(xs, r) {
    const n = xs.length, pos = [], nor = [], idx = [];
    for (let i = 0; i < n; i++) for (let j = 0; j <= SEGR; j++) { const a = (j / SEGR) * TAU, c = Math.cos(a), s = Math.sin(a); pos.push(xs[i], r * c, r * s); nor.push(0, c, s); }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < SEGR; j++) { const a = i * (SEGR + 1) + j, b = a + SEGR + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const c0 = pos.length / 3; pos.push(xs[n - 1], 0, 0); nor.push(1, 0, 0); for (let j = 0; j <= SEGR; j++) { const a = (j / SEGR) * TAU; pos.push(xs[n - 1], r * Math.cos(a), r * Math.sin(a)); nor.push(1, 0, 0); }
    for (let j = 0; j < SEGR; j++) idx.push(c0, c0 + 1 + j, c0 + 2 + j);
    return { pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint32Array(idx), col: new Float32Array(pos.length), n };
  }
  const xsRod = [XIN * UX / 6 * 1, ...Array.from({ length: NR + 1 }, (_, i) => (i * LR / NR) * UX)]; xsRod[0] = XIN * UX * 0.1 * 10 / 10;      // 1-сақина — ыстық суда (x = −0,6 бірлік)
  xsRod[0] = -0.6;
  const bath = add([G.cond], M.box, { color: rgb('#ff7b3b'), emis: [0.20, 0.05, 0.0], alpha: 0.5, shadow: false, spec: 0.6, shin: 60 }), plate = add([G.cond], M.box, { color: rgb('#30343c'), spec: 0.4 }), plateGlow = add([G.cond], M.box, { color: rgb('#ff3b1f'), emis: [1.2, 0.18, 0.05], shadow: false });
  const bathRim = [0, 1, 2, 3].map(() => add([G.cond], M.box, { color: rgb('#cfe6f5'), alpha: 0.35, shadow: false, spec: 0.8 }));
  const steam = Array.from({ length: 9 }, () => add([G.cond], M.sphere, { color: rgb('#ffffff'), alpha: 0.2, shadow: false }));
  const rods = ROD.map((r) => {
    const mat = X.MAT[r.k], geo = rodGeo(xsRod, DR * UX / 2), mesh = eng.mesh(geo, true), ob = add([G.cond], mesh, { color: [1, 1, 1], spec: 0.55, shin: 70, vcEmis: 0.38 });
    ob.pos = [0, YR, r.z]; const front = add([G.cond], M.cyl, { color: rgb('#ffffff'), emis: [1.2, 1.2, 1.2], shadow: false }); front.euler = [0, 0, Math.PI / 2];
    const pins = PINX.map((px) => ({ x: px, stick: add([G.cond], M.cyl, { color: rgb(C.steel), spec: 0.8, shin: 80 }), wax: add([G.cond], M.sphere, { color: rgb(C.wax), emis: [0.12, 0.1, 0.03], spec: 0.5, shin: 40 }), fallen: false, tFall: null, y: 0, vy: 0, tilt: 0 }));
    return { def: r, mat, alpha: X.alphaOf(mat), geo, mesh, ob, front, pins, state: null, name: lab([G.cond], 'sm') };
  });
  const lBath = lab([G.cond]);
  let tSim = 0;
  function initCond() { tSim = 0; rods.forEach((R) => { R.state = X.rodInit(NR, LR, 20); R.pins.forEach((p) => { p.fallen = false; p.tFall = null; p.vy = 0; p.tilt = 0; p.y = YR - 0.07 - 0.17; }); }); }
  function tAt(R, x) { const T = R.state.T, g = clamp(x / R.state.dx, 0, NR), i = Math.min(NR - 1, Math.floor(g)); return T[i] + (T[i + 1] - T[i]) * (g - i); }
  function frontX(R) { const T = R.state.T; if (T[0] < 60 + 1e-9) return 0; for (let i = 0; i < NR; i++) if (T[i + 1] < 60) return (i + (T[i] - 60) / (T[i] - T[i + 1])) * R.state.dx; return LR; }
  function stepCond(dtSim) {
    let left = dtSim; const b = (R) => 4 * PC.h / (R.mat.rho * R.mat.c * DR);
    while (left > 1e-9) { const dt = Math.min(left, tSim < 20 ? 0.25 : 1.5), th = tSim < 3 ? 1 : 0.5; rods.forEach((R) => X.rodStep(R.state, dt, { alpha: R.alpha, Th: PC.Th, Tc: null, Ta: 20, b: b(R), theta: th })); tSim += dt; left -= dt; }
  }
  function updateCond(dt) {
    const mixHot = clamp((PC.Th - 20) / 1, 1, 1e9);
    rods.forEach((R) => {
      const T = R.state.T, col = R.geo.col, base = toLin(R.mat.col), n = R.geo.n;
      for (let i = 0; i < n; i++) {
        const Tv = i === 0 ? PC.Th : T[i - 1], f = clamp((Tv - 20) / Math.max(mixHot, 80), 0, 1), hc = heatL(f), k = PC.thermal ? 0.92 : 0.0, cc = base.map((v, j) => v + (hc[j] - v) * k);
        for (let j = 0; j <= SEGR; j++) { const o = (i * (SEGR + 1) + j) * 3; col[o] = cc[0]; col[o + 1] = cc[1]; col[o + 2] = cc[2]; }
      }
      const cap = n * (SEGR + 1); for (let j = 0; j <= SEGR + 1; j++) { const o = (cap + j) * 3, f = clamp((T[NR] - 20) / Math.max(mixHot, 80), 0, 1), hc = heatL(f), cc = base.map((v, q) => v + (hc[q] - v) * (PC.thermal ? 0.92 : 0)); col[o] = cc[0]; col[o + 1] = cc[1]; col[o + 2] = cc[2]; }
      eng.updateMesh(R.mesh, R.geo);
      const z = R.def.z, fx = frontX(R); R.front.visible = fx > 0.002 && fx < LR - 0.002; R.front.pos = [fx * UX, YR, z]; R.front.scale = [DR * UX / 2 * 1.45, 0.012, DR * UX / 2 * 1.45];
      R.pins.forEach((p) => {
        const px = p.x * UX, Tp = tAt(R, p.x);
        if (!p.fallen && Tp >= X.T_WAX) { p.fallen = true; p.tFall = tSim; p.vy = 0; }
        if (!p.fallen) {
          p.stick.pos = [px, YR - 0.07 - 0.17 - 0.01, z]; p.stick.scale = [0.018, 0.34, 0.018]; p.stick.euler = [0, 0, 0]; p.stick.visible = true;
          const q = clamp((Tp - 35) / 25, 0, 1); p.wax.pos = [px, YR - 0.078, z]; p.wax.scale = [0.052, 0.052 * (1 - 0.25 * q), 0.052]; p.wax.color = rgb(q > 0.01 ? '#ffd27a' : C.wax); p.wax.emis = [0.12 + 0.6 * q, 0.1 + 0.25 * q, 0.03]; p.wax.visible = true;
        } else {
          p.vy += 11 * dt; p.y -= p.vy * dt; const floor = TT + 0.0185; p.tilt = Math.min(Math.PI / 2, p.tilt + dt * 5.2); if (p.y <= floor + (p.tilt < Math.PI / 2 ? 0.15 : 0)) { p.y = Math.max(floor, p.y); p.vy = 0; if (p.y <= floor + 1e-6) p.tilt = Math.PI / 2; }
          p.stick.pos = [px + (p.tilt / (Math.PI / 2)) * 0.12, p.y, z]; p.stick.euler = [0, 0, p.tilt]; p.wax.pos = [px, YR - 0.07, z]; p.wax.scale = [0.03, 0.012, 0.03]; p.wax.color = rgb('#ffbd45'); p.wax.emis = [0.5, 0.2, 0.02];
        }
      });
    });
  }
  /* ---- Ингенхауз тәжірибесі: орналасу ---- */
  function layCond() {
    layTable(0.95, 5.4, 3.8);
    bath.scale = [1.25, 0.78, 2.6]; bath.pos = [-0.68, TT + 0.39, 0]; plate.scale = [1.4, 0.12, 2.75]; plate.pos = [-0.68, TT + 0.06, 0]; plateGlow.scale = [1.3, 0.02, 2.6]; plateGlow.pos = [-0.68, TT + 0.125, 0];
    const rims = [[1.25, 0.04, 0.04, -0.68, TT + 0.78, 1.3], [1.25, 0.04, 0.04, -0.68, TT + 0.78, -1.3], [0.04, 0.04, 2.6, -0.06, TT + 0.78, 0], [0.04, 0.04, 2.6, -1.3, TT + 0.78, 0]];
    bathRim.forEach((o, i) => { o.scale = rims[i].slice(0, 3); o.pos = rims[i].slice(3); });
    rods.forEach((R) => { R.name.pos = [3.18, YR + 0.2, R.def.z]; R.name.set(R.mat.name); R.name.visible = (eng.cssW || 1000) >= 600; });
    lBath.pos = [-0.68, TT + 1.15, -1.1]; lBath.set(`Ыстық су ${fmt(PC.Th, 0)} °C`);
  }
  /* ---- 2D графиктер ---- */
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  function plotBox(title, legend) {
    const box = document.createElement('div'); box.className = 'graphbox'; box.innerHTML = `<div class="gt"><b style="color:var(--txt)">${title}</b>${legend}</div>`;
    const cv = document.createElement('canvas'); cv.width = 340 * dpr; cv.height = 156 * dpr; cv.style.width = '340px'; cv.style.height = '156px'; box.append(cv); shell.stage.append(box); const cx = cv.getContext('2d'); cx.scale(dpr, dpr);
    return { box, cx, w: 340, h: 156, title: box.querySelector('.gt b'), gt: box.querySelector('.gt') };
  }
  const nf = (v) => (Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(0) : v % 1 === 0 ? v.toFixed(0) : v.toFixed(1));
  function axes(p, xl, x0, x1, y0, y1, xticks, yticks, ys = 1) {
    const { cx, w, h } = p, css = PL.Theme.css, L = 40, R = 8, Tm = 8, B = 18; cx.clearRect(0, 0, w, h); cx.strokeStyle = css('--line'); cx.fillStyle = css('--mut'); cx.font = '10px system-ui'; cx.lineWidth = 1;
    const X_ = (v) => L + ((v - x0) / (x1 - x0)) * (w - L - R), Y_ = (v) => h - B - ((v - y0) / (y1 - y0)) * (h - B - Tm);
    cx.beginPath(); cx.moveTo(L, Tm); cx.lineTo(L, h - B); cx.lineTo(w - R, h - B); cx.stroke(); cx.textAlign = 'right'; yticks.forEach((v) => cx.fillText(ys === 1 ? nf(v) : (v / ys).toFixed(v / ys >= 10 ? 0 : 1).replace(/\.0$/, ''), L - 3, Y_(v) + 3)); cx.textAlign = 'center'; xticks.forEach((v) => cx.fillText(nf(v), X_(v), h - 5));
    cx.textAlign = 'left'; cx.fillText(xl, w - R - 70, h - 5 - 12); return { X: X_, Y: Y_, L, R, B, Tm };
  }
  const pCond = plotBox('T(x) — өзек бойымен, °C', ROD.map((r) => `<span><i style="background:${hexS(X.MAT[r.k].col.map((v) => Math.min(1, v * 1.05)))}"></i>${X.MAT[r.k].name}</span>`).join(''));
  const MATC = { cu: '#e8782a', al: '#6f86a8', fe: '#4a5568', glass: '#17b2a0' };
  pCond.gt.innerHTML = `<b style="color:var(--txt)">T(x), °C</b>` + ROD.map((r) => `<span><i style="background:${MATC[r.k]}"></i>${X.MAT[r.k].name}</span>`).join('') + '<span style="opacity:.8">··· теория</span>';
  function drawCond() {
    const a = axes(pCond, 'x, см', 0, 30, 20, Math.max(PC.Th, 80), [0, 10, 20, 30], [20, 60, Math.round(PC.Th)]), cx = pCond.cx;
    cx.strokeStyle = '#ffb020'; cx.setLineDash([4, 3]); cx.lineWidth = 1.2; cx.beginPath(); cx.moveTo(a.X(0), a.Y(60)); cx.lineTo(a.X(30), a.Y(60)); cx.stroke(); cx.setLineDash([]); cx.fillStyle = '#ffb020'; cx.fillText('балауыз 60 °C', a.X(14), a.Y(60) - 3);
    rods.forEach((R) => {
      cx.strokeStyle = MATC[R.def.k]; cx.lineWidth = 2.2; cx.beginPath(); for (let i = 0; i <= NR; i += 2) { const x = a.X(i * LR / NR * 100), y = a.Y(R.state.T[i]); i ? cx.lineTo(x, y) : cx.moveTo(x, y); } cx.stroke();
      if (PC.h === 0 && tSim > 1) { cx.setLineDash([2, 3]); cx.lineWidth = 1.2; cx.beginPath(); for (let i = 0; i <= 60; i++) { const xm = (i / 60) * LR, y = a.Y(X.semiInf(xm, tSim, R.alpha, 20, PC.Th)); i ? cx.lineTo(a.X(xm * 100), y) : cx.moveTo(a.X(xm * 100), y); } cx.stroke(); cx.setLineDash([]); }
    });
  }

  /* ================= 2. КОНВЕКЦИЯ: бүйірінен қыздырылатын қуыс ================= */
  const PV = { fluid: 'air', dT: 10, Lcm: 5, speed: 0.06, particles: true }, NV = 51, SV = 3.0, YV = TT + 0.12;
  const fieldGeo = (() => { const pos = [], nor = [], idx = []; for (let j = 0; j < NV; j++) for (let i = 0; i < NV; i++) { pos.push(-SV / 2 + (i / (NV - 1)) * SV, YV + (j / (NV - 1)) * SV, 0); nor.push(0, 0, 1); }
    for (let j = 0; j < NV - 1; j++) for (let i = 0; i < NV - 1; i++) { const a = j * NV + i; idx.push(a, a + 1, a + NV + 1, a, a + NV + 1, a + NV); }
    return { pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint32Array(idx), col: new Float32Array(NV * NV * 3) }; })();
  const fieldMesh = eng.mesh(fieldGeo, true), field = add([G.conv], fieldMesh, { color: [1, 1, 1], spec: 0.1, vcEmis: 0.5, shadow: false });
  const tBack = add([G.conv], M.box, { color: rgb('#eef4fb'), spec: 0.05, shadow: false }), tFront = add([G.conv], M.box, { color: rgb('#bfe3ff'), alpha: 0.10, shadow: false, spec: 0.9, shin: 90 });
  const tEdges = Array.from({ length: 12 }, () => add([G.conv], M.box, { color: rgb(C.frame), spec: 0.4, shadow: false }));
  const heater = add([G.conv], M.box, { color: rgb('#ff4a2a'), emis: [0.9, 0.12, 0.04], spec: 0.5 }), fins = Array.from({ length: 7 }, () => add([G.conv], M.box, { color: rgb('#ff6a3a'), emis: [0.6, 0.1, 0.03], spec: 0.6 }));
  const cooler = add([G.conv], M.box, { color: rgb('#3a8dff'), emis: [0.05, 0.2, 0.7], spec: 0.5 }), ice = Array.from({ length: 8 }, () => add([G.conv], M.box, { color: rgb('#e8f6ff'), emis: [0.2, 0.3, 0.4], spec: 0.8 }));
  const NPART = 170, parts = Array.from({ length: NPART }, () => ({ x: Math.random(), y: Math.random(), ob: add([G.conv], M.sphere, { color: rgb('#ffffff'), emis: [0.55, 0.55, 0.55], spec: 0.8, shadow: false }) }));
  const lHot = lab([G.conv], 'f'), lCold = lab([G.conv], 'v'), lTank = lab([G.conv]);
  let cav = null, UF = null, VF = null, histNu = [], tAccum = 0;
  function Rav() { const f = X.FLUID[PV.fluid], Ra = X.rayleigh(9.81, f.beta, PV.dT, PV.Lcm / 100, f.nu, f.alpha); return { Ra, clamped: Ra > 2e5 || Ra < 1e3, use: clamp(Ra, 1e3, 2e5), f, Pr: f.nu / f.alpha }; }
  function initConv() { const r = Rav(); cav = X.createCavity({ N: NV, Ra: r.use, Pr: r.Pr, theta0: 0.5 }); UF = new Float64Array(NV * NV); VF = new Float64Array(NV * NV); histNu = []; parts.forEach((p) => { p.x = 0.03 + Math.random() * 0.94; p.y = 0.03 + Math.random() * 0.94; }); tAccum = 0; }
  function updateConvParams() { if (!cav) return; const r = Rav(); cav.Ra = r.use; cav.Pr = r.Pr; }
  function stepConv(dtFrame) {
    const target = PV.speed * dtFrame; let adv = 0, n = 0; while (adv < target && n < 30) { adv += X.cavityStep(cav, null, 1e-5); n++; }
    X.cavityVelocityField(cav, UF, VF);
    if (adv > 0) parts.forEach((p) => { const k = Math.max(1, Math.ceil(adv * 60 * 0.3 / 0.004 / 40)), hh = adv / k; for (let s = 0; s < k; s++) {
      const u1 = X.sampleField(cav, UF, p.x, p.y), v1 = X.sampleField(cav, VF, p.x, p.y), xm = p.x + 0.5 * hh * u1, ym = p.y + 0.5 * hh * v1, u2 = X.sampleField(cav, UF, xm, ym), v2 = X.sampleField(cav, VF, xm, ym);
      p.x = clamp(p.x + hh * u2, 0.012, 0.988); p.y = clamp(p.y + hh * v2, 0.012, 0.988); } });
    return adv;
  }
  function updateConv() {
    const col = fieldGeo.col, th = cav.th; for (let k = 0; k < NV * NV; k++) { const c = heatL(th[k]); col[3 * k] = c[0]; col[3 * k + 1] = c[1]; col[3 * k + 2] = c[2]; } eng.updateMesh(fieldMesh, fieldGeo);
    parts.forEach((p) => { p.ob.visible = PV.particles; p.ob.pos = [-SV / 2 + p.x * SV, YV + p.y * SV, 0.05]; p.ob.scale = [0.028, 0.028, 0.028]; });
  }
  function layConv() {
    layTable(0, 6.2, 2.6); const y0 = YV, cy = y0 + SV / 2;
    tBack.scale = [SV + 0.04, SV + 0.04, 0.03]; tBack.pos = [0, cy, -0.02]; tFront.scale = [SV, SV, 0.02]; tFront.pos = [0, cy, 0.3];
    const e = 0.03, E = [[SV, e, e, 0, y0, -0.02], [SV, e, e, 0, y0 + SV, -0.02], [SV, e, e, 0, y0, 0.3], [SV, e, e, 0, y0 + SV, 0.3], [e, SV, e, -SV / 2, cy, -0.02], [e, SV, e, SV / 2, cy, -0.02], [e, SV, e, -SV / 2, cy, 0.3], [e, SV, e, SV / 2, cy, 0.3], [e, e, 0.32, -SV / 2, y0, 0.14], [e, e, 0.32, SV / 2, y0, 0.14], [e, e, 0.32, -SV / 2, y0 + SV, 0.14], [e, e, 0.32, SV / 2, y0 + SV, 0.14]];
    tEdges.forEach((o, i) => { o.scale = E[i].slice(0, 3); o.pos = E[i].slice(3); });
    heater.scale = [0.28, SV, 0.64]; heater.pos = [-SV / 2 - 0.16, cy, 0.14]; fins.forEach((o, i) => { o.scale = [0.3, 0.07, 0.7]; o.pos = [-SV / 2 - 0.42, y0 + 0.25 + i * (SV - 0.5) / 6, 0.14]; });
    cooler.scale = [0.28, SV, 0.64]; cooler.pos = [SV / 2 + 0.16, cy, 0.14]; ice.forEach((o, i) => { o.scale = [0.24, 0.3, 0.3]; o.pos = [SV / 2 + 0.44, y0 + 0.2 + i * (SV - 0.4) / 7, 0.14 + (i % 2 ? 0.14 : -0.14)]; o.euler = [0.4 * i, 0.6, 0.3 * i]; });
    lHot.pos = [-SV / 2 - 0.16, y0 + SV + 0.28, 0.14]; lCold.pos = [SV / 2 + 0.16, y0 + SV + 0.28, 0.14]; lTank.pos = [0, y0 - 0.2, 0.3];
    lHot.set(`ыстық: T<sub>h</sub> = ${fmt(20 + PV.dT, 0)} °C`); lCold.set('суық: T<sub>c</sub> = 20 °C'); lTank.set(`${X.FLUID[PV.fluid].name} · L = ${fmt(PV.Lcm, 0)} см`);
  }
  const pConv = plotBox('θ(x) орта биіктікте (y = L/2)', '<span><i style="background:#ff6a1a"></i>санақ</span><span><i style="background:#8d99a8"></i>таза өткізгіштік</span>');
  function drawConv() {
    const a = axes(pConv, 'x/L', 0, 1, 0, 1, [0, 0.5, 1], [0, 0.5, 1]), cx = pConv.cx, N = cav.N, j = (N - 1) >> 1;
    cx.strokeStyle = '#8d99a8'; cx.setLineDash([4, 3]); cx.lineWidth = 1.4; cx.beginPath(); cx.moveTo(a.X(0), a.Y(1)); cx.lineTo(a.X(1), a.Y(0)); cx.stroke(); cx.setLineDash([]);
    cx.strokeStyle = dark() ? '#ff9a4a' : '#e8580a'; cx.lineWidth = 2.4; cx.beginPath(); for (let i = 0; i < N; i++) { const x = a.X(i / (N - 1)), y = a.Y(cav.th[j * N + i]); i ? cx.lineTo(x, y) : cx.moveTo(x, y); } cx.stroke();
    cx.fillStyle = PL.Theme.css('--mut'); cx.fillText('шекара қабаттары + изотермиялық ядро', a.X(0.2), a.Y(0.07));
  }
  const NUREF = [[3, 1.118], [4, 2.243], [5, 4.519], [6, 8.800]];
  function nuRef(Ra) { const l = Math.log10(Ra); if (l <= 3) return 1.118 * Math.pow(Ra / 1e3, 0.0); let i = 1; while (i < NUREF.length - 1 && l > NUREF[i][0]) i++; const [l0, n0] = NUREF[i - 1], [l1, n1] = NUREF[i], k = (l - l0) / (l1 - l0); return Math.exp(Math.log(n0) + (Math.log(n1) - Math.log(n0)) * k); }

  /* ================= 3. СӘУЛЕЛЕНУ: абсолют қара дене ================= */
  const PR = { T: 1500, R: 0.5, ir: false }, DRAW = { T: 0, bb: null };
  const ped = add([G.rad], M.cyl, { color: rgb('#59606c'), spec: 0.5 }), sph = add([G.rad], M.sphere, { color: rgb('#303236'), spec: 0.35, shin: 50 }), halo = add([G.rad], M.sphere, { color: rgb('#ffaa55'), alpha: 0.16, shadow: false }), halo2 = add([G.rad], M.sphere, { color: rgb('#ffaa55'), alpha: 0.08, shadow: false });
  const NPH = 44, photons = Array.from({ length: NPH }, (_, i) => { const u = Math.random() * 2 - 1, a = Math.random() * TAU, s = Math.sqrt(1 - u * u); return { d: [s * Math.cos(a), u * 0.8 + 0.2, s * Math.sin(a)], ph: i / NPH, ob: add([G.rad], M.sphere, { color: rgb('#ffffff'), shadow: false, emis: [1, 1, 1] }) }; });
  const lSph = lab([G.rad]), lIR = lab([G.rad], 'v');
  const YS = TT + 1.1;
  function layRad() { layTable(0, 4.6, 3.4); ped.scale = [0.28, 0.5, 0.28]; ped.pos = [0, TT + 0.25, 0]; sph.pos = [0, YS + (PR.R - 0.4) * 0.6, 0]; const r = 0.28 + PR.R * 0.62; sph.scale = [r, r, r]; ped.scale = [0.26, sph.pos[1] - r * 0.7 - TT, 0.26]; ped.pos = [0, TT + ped.scale[1] / 2, 0]; lSph.pos = [0, sph.pos[1] + r + 0.45, 0]; lIR.pos = [0, TT + 0.1, 1.2]; }
  function updateRad(t) {
    const T = PR.T, bb = X.blackbodyColor(T), r = sph.scale[0], vis = bb.glow > 0.04;
    if (DRAW.T !== T) { DRAW.T = T; DRAW.bb = bb; } const c = bb.rgb, g = bb.glow;
    if (PR.ir) { const f = clamp(Math.log(T / 250) / Math.log(40), 0, 1), hc = heatL(f); sph.color = hc.map((v) => v * 0.9); sph.emis = hc.map((v) => v * 0.55); }
    else if (vis) { const lin = c.map((v) => Math.pow(v, 2.2)); sph.color = lin.map((v) => v * (0.25 + 0.75 * g)); sph.emis = lin.map((v) => v * (0.15 + 1.35 * g)); }
    else { sph.color = [0.18 + 0.1 * (T - 250) / 550, 0.16, 0.16]; sph.emis = [0.02 * (T - 250) / 550, 0, 0]; }
    const gl = PR.ir ? 0 : g, lc = c.map((v) => Math.pow(v, 2.2)); halo.visible = halo2.visible = gl > 0.05; halo.color = halo2.color = lc; halo.emis = lc.map((v) => v * 0.8); halo2.emis = lc.map((v) => v * 0.6);
    halo.scale = [r * (1.12 + 0.2 * gl), r * (1.12 + 0.2 * gl), r * (1.12 + 0.2 * gl)]; halo2.scale = [r * (1.5 + 0.6 * gl), r * (1.5 + 0.6 * gl), r * (1.5 + 0.6 * gl)]; halo.pos = halo2.pos = sph.pos;
    const lam = X.wienLambda(T), irf = 1 - X.visibleFraction(T) - X.fracBelow(380e-9 * T), phc = vis ? c.map((v) => Math.pow(v, 2.2)) : [0.9, 0.12, 0.45]; void irf;
    photons.forEach((p) => { p.ph = (p.ph + 0.0035 * (0.5 + Math.min(2, Math.log10(T / 250)))) % 1; const d = r * 1.05 + p.ph * 2.6, s = (1 - p.ph) * (vis ? 0.05 : 0.035) + 0.01; p.ob.pos = [sph.pos[0] + p.d[0] * d, sph.pos[1] + p.d[1] * d, sph.pos[2] + p.d[2] * d]; p.ob.scale = [s, s, s]; p.ob.color = phc; p.ob.emis = phc.map((v) => v * (1.3 - p.ph)); p.ob.visible = true; });
    void lam; void t;
  }
  const pRad = plotBox('Планк: M<sub>λ</sub>(λ)', '<span><i style="background:#ee2f3f"></i>M<sub>λ</sub></span><span><i style="background:#8d99a8"></i>λ<sub>max</sub> = b/T</span>');
  function drawRad() {
    const T = PR.T, lamMax = X.wienLambda(T) * 1e6, xmax = Math.max(2.5, 4.4 * lamMax), npt = 260; let ymax = 0; const ys = []; for (let i = 0; i <= npt; i++) { const l = (i / npt) * xmax; ys.push(l < 1e-3 ? 0 : X.planckM(l * 1e-6, T) * 1e-6); ymax = Math.max(ymax, ys[i]); }
    const mag = Math.pow(10, Math.floor(Math.log10(ymax))), ytop = Math.ceil(ymax * 1.1 / mag * 2) / 2 * mag, ex = Math.floor(Math.log10(ytop)); pRad.title.innerHTML = `Планк: M<sub>λ</sub>, ×10<sup>${ex}</sup> Вт/(м²·мкм)`;
    const xt = xmax > 12 ? [0, 10, 20, 30, 40].filter((v) => v <= xmax) : xmax > 6 ? [0, 2, 4, 6, 8, 10].filter((v) => v <= xmax) : xmax > 3 ? [0, 1, 2, 3, 4, 5].filter((v) => v <= xmax) : [0, 0.5, 1, 1.5, 2, 2.5], a = axes(pRad, 'λ, мкм', 0, xmax, 0, ytop, xt, [0, ytop / 2, ytop], Math.pow(10, ex)), cx = pRad.cx, css = PL.Theme.css;
    for (let i = 0; i < npt; i++) { const l0 = (i / npt) * xmax, l1 = ((i + 1) / npt) * xmax, lm = (l0 + l1) / 2 * 1000, v = lm >= 380 && lm <= 780; let col; if (v) { const w = X.wavelengthRGB(lm); col = `rgb(${w.map((q) => Math.round(255 * q)).join(',')})`; } else col = lm < 380 ? 'rgba(150,90,220,.55)' : 'rgba(190,60,70,.5)';
      cx.fillStyle = col; const y0 = a.Y(ys[i]), y1 = a.Y(ys[i + 1]); cx.beginPath(); cx.moveTo(a.X(l0), a.Y(0)); cx.lineTo(a.X(l0), y0); cx.lineTo(a.X(l1), y1); cx.lineTo(a.X(l1), a.Y(0)); cx.fill(); }
    cx.strokeStyle = dark() ? '#ff6a76' : '#c4162a'; cx.lineWidth = 2; cx.beginPath(); ys.forEach((y, i) => { const x = a.X((i / npt) * xmax); i ? cx.lineTo(x, a.Y(y)) : cx.moveTo(x, a.Y(y)); }); cx.stroke();
    cx.setLineDash([3, 3]); cx.strokeStyle = '#8d99a8'; cx.lineWidth = 1.4; cx.beginPath(); cx.moveTo(a.X(lamMax), a.Y(ytop)); cx.lineTo(a.X(lamMax), a.Y(0)); cx.stroke(); cx.setLineDash([]); cx.fillStyle = css('--txt'); cx.fillText('λmax', a.X(lamMax) + 3, a.Y(ytop) + 11);
  }

  /* ================= 4. ТЕРМОС ================= */
  const PT = { scale: 10, run: true }, TH = { t: 0, V: null, T: [], hist: [[], [], []], half: [null, null, null], T0: 90 };
  const VX = [-1.9, 0, 1.9], VNAME = ['glass', 'mirror', 'flask'], VR = [0.52, 0.52, 0.5], VH = [1.2, 1.2, 1.5];
  const vess = VNAME.map((k, i) => {
    const R = VR[i], H = VH[i], o = { k, x: VX[i], R, H };
    o.liq = add([G.ther], M.cyl, { color: [1, 0, 0], emis: [0.1, 0.05, 0.02], spec: 0.5, shin: 60, shadow: false });
    if (k === 'glass') { o.wall = add([G.ther], M.cyl, { color: rgb('#bfe6ff'), alpha: 0.2, spec: 1, shin: 100, shadow: false }); }
    if (k === 'mirror') { o.wall = add([G.ther], M.cyl, { color: rgb('#d8dde6'), alpha: 0.5, spec: 1, shin: 120, shadow: false, emis: [0.04, 0.05, 0.06] }); o.skin = add([G.ther], M.cyl, { color: rgb('#f2f5fa'), alpha: 0.25, spec: 1, shin: 200, shadow: false }); }
    if (k === 'flask') { o.wall = add([G.ther], M.cyl, { color: rgb('#b8c2d0'), alpha: 0.38, spec: 1, shin: 120, shadow: false }); o.inner = add([G.ther], M.cyl, { color: rgb('#c4a8ff'), alpha: 0.18, spec: 1, shin: 100, shadow: false }); o.lid = add([G.ther], M.cyl, { color: rgb('#2a2f3a'), spec: 0.5 }); o.lid2 = add([G.ther], M.cyl, { color: rgb('#ff3a4a'), spec: 0.5 }); }
    o.arrC = Kit.arrow(eng, M, '#ff9a1f'); o.arrR = Kit.arrow(eng, M, '#e0239a'); o.lab = lab([G.ther]); o.lab2 = lab([G.ther], 'sm');
    o.steam = [0, 1, 2].map(() => add([G.ther], M.sphere, { color: rgb('#ffffff'), alpha: 0.2, shadow: false }));
    return o;
  });
  const pTh = plotBox('T(t) · шыны / айна / термос, °C', '<span><i style="background:#2f8bff"></i>шыны</span><span><i style="background:#9aa4b3"></i>айна</span><span><i style="background:#ee2f3f"></i>термос</span>');
  function initTher() { TH.V = X.vessels(0.5); TH.t = 0; TH.T = [363.15, 363.15, 363.15]; TH.hist = [[], [], []]; TH.half = [null, null, null]; TH.last = 0; }
  const VKEY = ['glass', 'mirror', 'flask'];
  function stepTher(dtSim) { let left = dtSim; while (left > 1e-9) { const dt = Math.min(left, 10); VKEY.forEach((k, i) => { TH.T[i] = X.coolStep(TH.T[i], dt, TH.V[k]); }); TH.t += dt; left -= dt;
    if (TH.t - TH.last >= 60) { TH.last = TH.t; TH.T.forEach((T, i) => { TH.hist[i].push([TH.t, T - 273.15]); if (TH.hist[i].length > 800) TH.hist[i].shift(); }); }
    TH.T.forEach((T, i) => { if (TH.half[i] == null && T - 273.15 <= 20 + 35) TH.half[i] = TH.t; }); } }
  const powers = (i) => { const v = TH.V[VKEY[i]], T = TH.T[i]; return { cond: v.G * (T - v.Ta), rad: X.stefan(v.eps, v.A, T, v.Ta) }; };
  function drawTher() {
    const tmax = 8, a = axes(pTh, 't, сағ', 0, tmax, 20, 95, [0, 2, 4, 6, 8], [20, 40, 60, 80]), cx = pTh.cx;
    const cols = ['#2f8bff', dark() ? '#c3cad6' : '#6b7584', '#ee2f3f'];
    [0, 1, 2].forEach((i) => { cx.strokeStyle = cols[i]; cx.lineWidth = 2.2; cx.beginPath(); cx.moveTo(a.X(0), a.Y(TH.T0)); TH.hist[i].forEach(([t, T]) => cx.lineTo(a.X(t / 3600), a.Y(T))); cx.stroke(); cx.fillStyle = cols[i]; cx.beginPath(); cx.arc(a.X(TH.t / 3600), a.Y(TH.T[i] - 273.15), 3.2, 0, TAU); cx.fill(); });
    cx.setLineDash([3, 3]); cx.strokeStyle = '#8d99a8'; cx.beginPath(); cx.moveTo(a.X(0), a.Y(20)); cx.lineTo(a.X(tmax), a.Y(20)); cx.stroke(); cx.setLineDash([]);
  }
  function layTher() {
    layTable(0, 6.0, 2.4);
    vess.forEach((o, i) => {
      const x = o.x, R = o.R, H = o.H, y0 = TT, lh = i === 2 ? 1.05 : 0.9, rl = i === 2 ? 0.3 : 0.44;
      o.liq.scale = [rl, lh, rl]; o.liq.pos = [x, y0 + 0.1 + lh / 2, 0];
      if (i === 0) { o.wall.scale = [R, H, R]; o.wall.pos = [x, y0 + H / 2, 0]; }
      if (i === 1) { o.wall.scale = [R, H, R]; o.wall.pos = [x, y0 + H / 2, 0]; o.skin.scale = [R * 1.02, H * 1.01, R * 1.02]; o.skin.pos = o.wall.pos; }
      if (i === 2) { o.wall.scale = [R, H, R]; o.wall.pos = [x, y0 + H / 2, 0]; o.inner.scale = [R * 0.78, H * 0.96, R * 0.78]; o.inner.pos = [x, y0 + H / 2, 0]; o.lid.scale = [R * 0.8, 0.12, R * 0.8]; o.lid.pos = [x, y0 + H + 0.06, 0]; o.lid2.scale = [R * 0.5, 0.18, R * 0.5]; o.lid2.pos = [x, y0 + H + 0.2, 0]; }
      o.lab.pos = [x, y0 - 0.16, 0.7]; o.lab.set(['Қарапайым шыны', 'Күмістелген ыдыс', 'Термос'][i]);
    });
  }

  /* ================= ИНТЕРФЕЙС ================= */
  const chipT = UI.chip(shell.hud, '', 'big'), chipS = UI.chip(shell.hud, '');
  const pnl = shell.panel, sM = UI.section(pnl, 'Жылу алмасу түрі');
  UI.segment(sM, [['cond', 'Өткізгіштік'], ['conv', 'Конвекция'], ['rad', 'Сәулелену'], ['ther', 'Термос']], P.mode, (k) => { P.mode = k; refresh(); });
  const sC = UI.section(pnl, 'Ингенхауз тәжірибесі');
  UI.slider(sC, { label: 'Ыстық су температурасы', min: 60, max: 100, step: 1, value: PC.Th, unit: '°C', onInput: (v) => { PC.Th = v; layCond(); } });
  UI.slider(sC, { label: 'Бүйірден жылу жоғалту h (ауа)', min: 0, max: 30, step: 1, value: PC.h, unit: 'Вт/(м²·К)', onInput: (v) => { PC.h = v; } });
  UI.slider(sC, { label: 'Уақыт масштабы', min: 10, max: 2000, step: 10, value: PC.scale, unit: '×', onInput: (v) => { PC.scale = v; } });
  UI.toggle(sC, 'Термокамера түсі', PC.thermal, (v) => { PC.thermal = v; });
  UI.buttons(sC, [{ text: '↺ Қайта бастау', cls: 'pri', onClick: () => initCond() }]);
  UI.note(sC, 'Төрт өзек бірдей (L = 30 см, d = 1,4 см) және бір ыстық суға батырылған. Балауыз 60 °C-та балқиды да, түйреуіш құлайды. Тұрақты жылу ағыны Q = kAΔT/L; жылу өту жылдамдығын α = k/(ρc) анықтайды.');
  const sV = UI.section(pnl, 'Конвекция: бүйірінен қыздырылатын қуыс');
  const spf = document.createElement('div'); spf.className = 'ctl'; spf.innerHTML = '<div class="row"><span>Сұйық</span></div>'; sV.append(spf);
  UI.segment(spf, [['air', 'Ауа'], ['water', 'Су']], PV.fluid, (k) => { PV.fluid = k; updateConvParams(); if (P.mode === 'conv') layConv(); });
  const slDT = UI.slider(sV, { label: 'Температура айырымы ΔT', min: 1, max: 40, step: 1, value: PV.dT, unit: 'К', onInput: (v) => { PV.dT = v; updateConvParams(); if (P.mode === 'conv') layConv(); } });
  const slL = UI.slider(sV, { label: 'Қуыс өлшемі L', min: 1, max: 12, step: 0.5, value: PV.Lcm, unit: 'см', onInput: (v) => { PV.Lcm = v; updateConvParams(); if (P.mode === 'conv') layConv(); } });
  UI.slider(sV, { label: 'Уақыт жылдамдығы', min: 0.01, max: 0.3, step: 0.01, value: PV.speed, unit: 'L²/α /с', onInput: (v) => { PV.speed = v; } });
  UI.toggle(sV, 'Ағын бөлшектері', PV.particles, (v) => { PV.particles = v; });
  UI.buttons(sV, [{ text: '↺ Бастапқы күй (тыныш сұйық)', cls: 'pri', onClick: () => initConv() }]);
  UI.note(sV, 'Ыстық қабырға жанындағы сұйық кеңейіп жеңілдейді де көтеріледі, суық қабырғада суып төмен түседі — тұйық айналым. Ra = gβΔT·L³/(να) — бұл айналымның күші.');
  const sR = UI.section(pnl, 'Сәулелену: қара дене');
  UI.slider(sR, { label: 'Температура T', min: 250, max: 10000, step: 10, value: PR.T, unit: 'К', onInput: (v) => { PR.T = v; } });
  UI.slider(sR, { label: 'Дене радиусы R', min: 0.1, max: 1, step: 0.05, value: PR.R, unit: 'м', onInput: (v) => { PR.R = v; layRad(); } });
  UI.toggle(sR, 'Инфрақызыл камера', PR.ir, (v) => { PR.ir = v; });
  const slT = sR.querySelector('input[type=range]');
  const setT = (v) => { PR.T = v; slT.value = v; slT.dispatchEvent(new Event('input')); };
  UI.buttons(sR, [{ text: 'Адам 310 К', onClick: () => setT(310) }, { text: 'Плита 700 К', onClick: () => setT(700) }, { text: 'Қыл 2800 К', onClick: () => setT(2800) }, { text: '☀ Күн 5778 К', cls: 'pri', onClick: () => setT(5778) }]);
  UI.note(sR, 'Кез келген дене сәуле шығарады: 300 К-де — инфрақызыл (көзге көрінбейді), ≈800 К-ден бастап қызыл жарқырайды, 5800 К-де ақ. Қуат T⁴-ке пропорционал.');
  const sT = UI.section(pnl, 'Термос: үш ыдыс');
  UI.slider(sT, { label: 'Уақыт масштабы', min: 1, max: 60, step: 1, value: PT.scale, unit: 'мин/с', onInput: (v) => { PT.scale = v; } });
  const btnT = UI.buttons(sT, [{ id: 'go', text: '⏸ Тоқтату', cls: 'pri', onClick: () => { PT.run = !PT.run; btnT.go.textContent = PT.run ? '⏸ Тоқтату' : '▶ Жалғастыру'; } }, { text: '↺ Қайта (90 °C)', onClick: () => initTher() }]);
  UI.note(sT, 'Үшеуінде де 0,5 л шай 90 °C. Шыны: конвекция + сәулелену. Айна: сәулелену ≈18 есе аз. Термос: вакуум конвекция мен өткізгіштікті жояды, күміс қабат сәулеленуді азайтады.');
  UI.legend(sT, [['#ff9a1f', 'конвекция + өткізгіштік'], ['#e0239a', 'сәулелену']]);
  const sTT = UI.section(pnl, 'Теория'), roT = UI.readout(sTT, [['a', '', ''], ['b', '', '', true], ['c', '', ''], ['d', '', ''], ['e', '', '']]);
  const sXX = UI.section(pnl, 'Тәжірибе'), roX = UI.readout(sXX, [['a', '', ''], ['b', '', '', true], ['c', '', ''], ['d', '', ''], ['e', '', '']]);
  const rowLab = (ro, labels) => { Object.keys(ro.cells).forEach((k, i) => { const td = ro.cells[k].parentElement.previousSibling; td.textContent = labels[i] || ''; ro.cells[k].parentElement.parentElement.style.display = labels[i] ? '' : 'none'; }); };
  UI.theory(pnl, 'Формулалар мен идея', `
    <p><b>Жылу алмасу</b> — ыстық денеден суық денеге жылудың берілуі. Үш түрі бар. <b>Жылуөткізгіштік</b> — заттың бөлшектері қозғалмай-ақ, соқтығысу арқылы энергияны бір-біріне беруі (қатты денелерде басым). Фурье заңы: <span class="fm">P = kAΔT/L</span>, k — жылуөткізгіштік коэффициенті (мыс 401, шыны 1, ауа 0,026 Вт/(м·К)).</p>
    <p><b>Өзектегі температура</b> жылу теңдеуімен анықталады: <span class="fm">∂T/∂t = α·∂²T/∂x²</span>, α = k/(ρc). Ыстық ұшы T<sub>h</sub>-та тұрған өзек үшін <span class="fm">T = T₀ + (T<sub>h</sub>−T₀)·erfc(x / 2√(αt))</span>. Сондықтан балауыз түйреуіштердің құлау қашықтығы <span class="fm">x ∝ √(αt)</span>: уақыт 4 есе өссе, жылу 2 есе ғана алысқа жетеді. Мыс алюминийден √(α<sub>Cu</sub>/α<sub>Al</sub>) ≈ 1,1 есе, болаттан ≈ 3 есе жылдам.</p>
    <p><b>Конвекция</b> — сұйық пен газдың өздерінің ағуымен жылу тасымалдауы. Ыстық қабырға жанындағы қабат кеңейіп жеңілдейді (Архимед күші) де жоғары көтеріледі. Күш пен тұтқырлық қатынасы <span class="fm">Ra = gβΔT·L³/(να)</span>. Нуссельт саны <span class="fm">Nu = qL/(kΔT)</span> конвекция жылуды таза өткізгіштікпен салыстырғанда неше есе көп тасымалдайтынын көрсетеді (Ra → 0 болса Nu → 1). Бұл жерде Навье–Стокс және жылу теңдеуі (Буссинеск жуықтауы) шынымен шешіледі, нәтиже де Nu бойынша эталонмен (де Вал Дэвис, 1983) салыстырылған.</p>
    <p><b>Сәулелену</b> — электромагниттік толқындармен жылу беру, ортасыз-ақ (вакуумда да) өтеді. Кез келген дене T ≠ 0 болса сәуле шығарады. Стефан–Больцман: <span class="fm">M = εσT⁴</span>, σ = 5,67·10⁻⁸ Вт/(м²К⁴). Вин: <span class="fm">λ<sub>max</sub> = b/T</span>, b = 2,898·10⁻³ м·К — дене ыстық болған сайын максимум қысқа толқынға жылжиды. Спектрдің өзі Планк формуласымен беріледі. Таза қуат <span class="fm">P = εσA(T⁴ − T<sub>орта</sub>⁴)</span>.</p>
    <p><b>Термос</b> (Дьюар ыдысы) жылу алмасудың үш түрін де тежейді: қос қабырға арасындағы вакуум — өткізгіштік пен конвекцияны, айналы күміс қабат — сәулеленуді, тығын — жоғарыдан жылу кетуін. Салқындау моделі: <span class="fm">C·dT/dt = −G(T−T<sub>орта</sub>) − εσA(T⁴−T<sub>орта</sub>⁴)</span>.</p>`);

  function refresh() {
    const m = P.mode; ['cond', 'conv', 'rad', 'ther'].forEach((k) => G[k].forEach((o) => { o.visible = k === m; })); G.common.forEach((o) => { o.visible = true; });
    sC.style.display = m === 'cond' ? '' : 'none'; sV.style.display = m === 'conv' ? '' : 'none'; sR.style.display = m === 'rad' ? '' : 'none'; sT.style.display = m === 'ther' ? '' : 'none';
    pCond.box.style.display = m === 'cond' ? '' : 'none'; pConv.box.style.display = m === 'conv' ? '' : 'none'; pRad.box.style.display = m === 'rad' ? '' : 'none'; pTh.box.style.display = m === 'ther' ? '' : 'none';
    if (m === 'cond') { layCond(); frame(0.95, TT + 0.55, 2.9, 1.35, 0.32, 0.36); rowLab(roT, ['α = k/(ρc): Cu · Al · болат · шыны, м²/с', 'x(60 °C) = 2√(αt)·erfc⁻¹(θ), см (Cu · Al · болат · шыны)', 'Фурье: P = kAΔT/L (стационар), Вт (Cu · Al · болат · шыны)', 'Құлау ретімен: x ∝ √t', '']);
      rowLab(roX, ['x(60 °C) санақ, см (Cu · Al · болат · шыны)', 'құлаған түйреуіштер /7 (Cu · Al · болат · шыны)', 'жылу ағыны P(0), Вт (Cu · Al · болат · шыны)', 'энергия: ∫(T−T₀)dx → ρc·A үшін', '']); }
    if (m === 'conv') { layConv(); frame(0, YV + SV / 2, 3.5, 2.5, 0.0, 0.1); rowLab(roT, ['Ra = gβΔT·L³/(να) · Pr', 'α/L (жылдамдық масштабы), мм/с', 'Nu эталон (де Вал Дэвис, Pr = 0,71)', 'q = Nu·k·ΔT/L, Вт/м²', '']); rowLab(roX, ['Nu ыстық қабырға (санақ)', 'Nu суық қабырға (энергия балансы)', 'Nu орта қимада ∫(uθ−θ_x)dy', '|u|_max · |v|_max, мм/с', 'жылу өту уақыты L²/α, с']); }
    if (m === 'rad') { layRad(); frame(0, TT + 1.2, 2.5, 1.7, 0.2, 0.18); rowLab(roT, ['M = σT⁴, Вт/м²', 'λ_max = b/T', 'P = σT⁴·4πR², Вт', 'көрінетін үлес (380–780 нм)', 'Жердің T_тепе-теңдік (Күн 5778 К)']); rowLab(roX, ['∫M_λ dλ (Планк, сан.), Вт/м²', 'Планк максимумы λ (сан.)', 'T бастапқыдан 2 есе ⇒ M ×', 'көрінетін үлес (Планк интегралы)', 'түсі (CIE → sRGB)']); }
    if (m === 'ther') { layTher(); frame(0, TT + 0.35, 3.4, 2.0, 0.12, 0.2); rowLab(roT, ['C = mc_су, Дж/К', 'шыны: P_конв + P_сәуле (қазір), Вт', 'айна: P_конв + P_сәуле, Вт', 'термос: P_өткізгіш + P_сәуле, Вт', 'айна/шыны сәулелену: ε = 0,05/0,90']); rowLab(roX, ['T қазір: шыны · айна · термос, °C', 'ΔT екі есе азайған уақыт, мин', 'шыны', 'айна', 'термос']); }
    eng.snapCamera();
  }

  let frameN = 0;
  const f3 = (a, d = 1) => a.map((v) => fmt(v, d)).join(' · ');
  eng.onFrame = (dt) => {
    dt = Math.min(dt, 0.05); frameN++; const m = P.mode; eng.shadowCenter = [0, 0.8, 0]; eng.shadowRadius = m === 'cond' ? 6 : 5;
    if (m === 'cond') {
      stepCond(dt * PC.scale); updateCond(dt); if (frameN % 3 === 0) drawCond();
      steam.forEach((s, i) => { const ph = ((frameN * 0.006 + i / steam.length) % 1); s.pos = [-0.68 + Math.sin(i * 2.1 + frameN * 0.01) * 0.4, TT + 0.85 + ph * 0.7, Math.cos(i * 1.7) * 0.9]; const k = 0.1 + ph * 0.16; s.scale = [k, k * 0.8, k]; s.alpha = 0.22 * (1 - ph) * clamp((PC.Th - 40) / 60, 0, 1); });
      const fr = rods.map((R) => frontX(R)), a = rods.map((R) => R.alpha), A = Math.PI * (DR / 2) ** 2, th = (PC.Th > 20) ? (60 - 20) / (PC.Th - 20) : 1;
      const xt = rods.map((R) => (PC.h === 0 && tSim > 0 && PC.Th > 60 ? Math.min(LR, X.waxFront(tSim, R.alpha, 20, PC.Th)) * 100 : NaN));
      roT.set('a', a.map((v) => v.toExponential(1).replace('e-', '·10⁻').replace('+', '')).join(' · ')); roT.set('b', PC.h === 0 && PC.Th > 60 ? f3(xt, 1) : 'h = 0 болғанда'); roT.set('c', f3(rods.map((R) => X.conductionPower(R.mat.k, A, PC.Th - 20, LR)), 2));
      roT.set('d', `θ = (60−20)/(T_h−20) = ${fmt(th, 2)}`);
      roX.set('a', f3(fr.map((v) => v * 100), 1)); roX.set('b', rods.map((R) => R.pins.filter((p) => p.fallen).length).join(' · ')); roX.set('c', f3(rods.map((R) => X.rodFlux(R.state, 0, R.mat.k, A)), 2));
      let E = 0; { const R = rods[0], T = R.state.T; for (let i = 0; i <= NR; i++) E += (T[i] - 20) * (i === 0 || i === NR ? 0.5 : 1) * R.state.dx; roX.set('d', PC.h === 0 && tSim > 0 ? `Cu: ${fmt(E, 2)} К·м (теория ${fmt((PC.Th - 20) * 2 * Math.sqrt(rods[0].alpha * tSim / Math.PI), 2)})` : '—'); }
      const tmin = tSim / 60; chipT.set(`t = <b>${tmin < 120 ? fmt(tmin, 1) + ' мин' : fmt(tmin / 60, 2) + ' сағ'}</b> &nbsp; T<sub>h</sub> = ${fmt(PC.Th, 0)} °C`); chipS.set(`60 °C фронты: Cu ${fmt(fr[0] * 100, 1)} · Al ${fmt(fr[1] * 100, 1)} · болат ${fmt(fr[2] * 100, 1)} · шыны ${fmt(fr[3] * 100, 1)} см`);
    } else if (m === 'conv') {
      stepConv(dt); updateConv(); if (frameN % 3 === 0) { drawConv(); const nh = X.cavityNuWall(cav, 'hot'); histNu.push(nh); }
      const r = Rav(), f = r.f, kf = PV.fluid === 'air' ? 0.0257 : 0.598, vs = f.alpha / (PV.Lcm / 100) * 1000, mx = X.cavityMax(cav), nh = X.cavityNuWall(cav, 'hot'), nc = X.cavityNuWall(cav, 'cold'), nm = X.cavityNuAt(cav, (cav.N - 1) >> 1);
      roT.set('a', `${r.Ra.toExponential(2).replace('e+', '·10^')} · ${fmt(r.Pr, 2)}${r.clamped ? ' (сан. шектеу: ' + r.use.toExponential(0).replace('e+', '·10^') + ')' : ''}`); roT.set('b', fmt(vs, 3)); roT.set('c', PV.fluid === 'air' ? `${fmt(nuRef(r.use), 2)} (Ra = ${r.use.toExponential(1).replace('e+', '·10^')})` : 'эталон Pr = 0,71 үшін'); roT.set('d', `${fmt(nh * kf * PV.dT / (PV.Lcm / 100), 1)} (таза өткізгіштік: ${fmt(kf * PV.dT / (PV.Lcm / 100), 1)})`);
      roX.set('a', fmt(nh, 3)); roX.set('b', fmt(nc, 3)); roX.set('c', fmt(nm, 3)); roX.set('d', `${fmt(Math.abs(mx.umax) * vs, 2)} · ${fmt(Math.abs(mx.vmax) * vs, 2)}`); roX.set('e', fmt((PV.Lcm / 100) ** 2 / f.alpha, 0));
      chipT.set(`Nu = <b>${fmt(nh, 2)}</b> &nbsp; Ra = ${r.Ra.toExponential(1).replace('e+', '·10<sup>') + '</sup>'}`); chipS.set(`t = ${fmt(cav.t, 3)} (L²/α) · ${fmt(cav.t * (PV.Lcm / 100) ** 2 / f.alpha, 0)} с · |v|<sub>max</sub> ≈ ${fmt(Math.abs(mx.vmax) * vs, 1)} мм/с`);
    } else if (m === 'rad') {
      updateRad(frameN); if (frameN % 2 === 0) drawRad(); const T = PR.T, bb = X.blackbodyColor(T), A = 4 * Math.PI * PR.R * PR.R, lam = X.wienLambda(T), vis = X.visibleFraction(T), Ti = T * 2;
      roT.set('a', `${fmt(X.exitance(T), 0)}`); roT.set('b', lam < 2e-6 ? `${fmt(lam * 1e9, 0)} нм` : `${fmt(lam * 1e6, 2)} мкм`); roT.set('c', `${(X.exitance(T) * A).toExponential(2).replace('e+', '·10^')}`); roT.set('d', `${fmt(vis * 100, 1)} %`); roT.set('e', `${fmt(X.planetTeq(5778, 6.957e8, 1.496e11, 0), 1)} К (альбедо 0,3: ${fmt(X.planetTeq(5778, 6.957e8, 1.496e11, 0.3), 0)} К)`);
      if (DRAW.nT !== T) { let best = 0, lb = 0; for (let l = 0.05e-6; l < 60e-6; l *= 1.004) { const v = X.planckM(l, T); if (v > best) { best = v; lb = l; } } DRAW.nT = T; DRAW.num = X.bandPower(0.02e-6, 400e-6 * Math.min(1, 1500 / T) + 40e-6, T, 6000); DRAW.lb = lb; DRAW.vf = X.bandPower(380e-9, 780e-9, T, 800) / X.exitance(T); }
      roX.set('a', `${fmt(DRAW.num, 0)}`); roX.set('b', DRAW.lb < 2e-6 ? `${fmt(DRAW.lb * 1e9, 0)} нм` : `${fmt(DRAW.lb * 1e6, 2)} мкм`); roX.set('c', `${fmt(X.exitance(Ti) / X.exitance(T), 1)}`); roX.set('d', `${fmt(DRAW.vf * 100, 1)} %`); roX.set('e', bb.glow > 0.04 ? `rgb(${bb.rgb.map((v) => Math.round(255 * Math.pow(v, 1 / 2.2) * 1)).join(', ')})` : 'көрінбейді (ИҚ)');
      chipT.set(`T = <b>${fmt(T, 0)}</b> К &nbsp; ${fmt(T - 273.15, 0)} °C`); chipS.set(`M = ${fmt(X.exitance(T) / 1000, 1)} кВт/м² · λ<sub>max</sub> = ${lam < 2e-6 ? fmt(lam * 1e9, 0) + ' нм' : fmt(lam * 1e6, 1) + ' мкм'}`);
      lSph.set(bb.glow > 0.04 || PR.ir ? `${fmt(T, 0)} К` : `${fmt(T, 0)} К — көзге қара, бірақ жылу береді`); lIR.set(PR.ir ? 'ИҚ-камера: түс = температура' : ''); lIR.visible = PR.ir;
    } else {
      if (PT.run) stepTher(dt * PT.scale * 60); drawTher(); const Pw = [0, 1, 2].map(powers), TC = TH.T.map((v) => v - 273.15);
      vess.forEach((o, i) => { const f = clamp((TC[i] - 20) / 70, 0, 1), c = heatL(f); o.liq.color = c; o.liq.emis = c.map((v) => v * 0.4);
        const pc = Pw[i].cond, pr = Pw[i].rad, g = (q) => 0.2 * Math.log1p(q); o.arrC.set([o.x - o.R - 0.06, TT + 0.55, 0], [-g(pc), 0.45 * g(pc), 0], 0.03); o.arrR.set([o.x + o.R + 0.06, TT + 0.55, 0], [g(pr), 0, 0], 0.03);
        o.lab2.pos = [o.x, TT + (i === 2 ? 2.0 : 1.75), 0]; o.lab2.set(`${fmt(TC[i], 1)} °C`);
        o.steam.forEach((s, q) => { const ph = ((frameN * 0.007 + q / 3 + i * 0.3) % 1), k = 0.1 + ph * 0.18, aa = clamp((TC[i] - 30) / 60, 0, 1) * 0.28 * (1 - ph); const top = TT + (i === 2 ? 1.75 : 1.28); s.pos = [o.x + Math.sin(q * 2.1 + frameN * 0.02) * 0.1, top + ph * 0.6, 0]; s.scale = [k, k * 0.9, k]; s.alpha = i === 2 ? 0 : aa; s.visible = i !== 2 && TC[i] > 30; }); });
      const v = TH.V; roT.set('a', fmt(v.glass.C, 0)); roT.set('b', `${fmt(Pw[0].cond, 1)} + ${fmt(Pw[0].rad, 1)}`); roT.set('c', `${fmt(Pw[1].cond, 1)} + ${fmt(Pw[1].rad, 1)}`); roT.set('d', `${fmt(Pw[2].cond, 2)} + ${fmt(Pw[2].rad, 2)}`); roT.set('e', `ε_эфф(термос) = ${fmt(v.flask.eps, 4)}`);
      roX.set('a', f3(TC, 1)); roX.set('b', TH.half.map((h) => (h == null ? '—' : fmt(h / 60, 0))).join(' · ')); roX.set('c', `${fmt(TC[0], 1)} °C`); roX.set('d', `${fmt(TC[1], 1)} °C`); roX.set('e', `${fmt(TC[2], 1)} °C`);
      const th = TH.t / 3600; chipT.set(`t = <b>${fmt(th, 2)}</b> сағ`); chipS.set(`шыны ${fmt(TC[0], 1)} · айна ${fmt(TC[1], 1)} · термос ${fmt(TC[2], 1)} °C`);
    }
  };
  initCond(); initConv(); initTher();
  window.__ht = { P, PC, PV, PR, PT, rods, TH, get cav() { return cav; }, X, setMode(m) { P.mode = m; refresh(); }, refresh, initCond, initConv, initTher, stepCond, stepConv, stepTher, get tSim() { return tSim; }, setT(v) { PR.T = v; } };
  refresh(); eng.start();
})();
