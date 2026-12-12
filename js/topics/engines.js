/* Тақырып: Жылу қозғалтқыштары — 4 тактілі іштен жану қозғалтқышы (иінді-шатун, p–V, қуат, момент), бу турбинасы (Ранкин, T–s),
   ПӘК және Карно шегі. Барлық санақ — PL.X_engines. */
(function () {
  'use strict';
  const { UI, Kit } = PL, E = PL.X_engines, fmt = UI.fmt, rgb = PL.rgb, TAU = 2 * Math.PI;
  const shell = UI.shell({ title: 'Жылу қозғалтқыштары', sub: 'Отто циклі · Ранкин циклі · ПӘК ≤ Карно · 8, 10-сынып' });
  const eng = UI.boot(shell, { skyTop: [0.10, 0.34, 0.88], skyBot: [0.74, 0.88, 1.0], fogK: 0.0032 });
  window.__eng = eng;
  const M = Kit.meshes(eng), ground = Kit.ground(eng, M, 4000, '#46b35a'), scenery = Kit.natureAuto(eng, M, { seed: 21 });
  scenery.update(1, [0, 0, 0], { x0: -5, x1: 5, zFront: 4, zBack: -4 });
  const P = { mode: 'ice' }, TT = 0.62;
  const Gp = { ice: [], st: [], cmp: [], common: [] };
  const add = (groups, geo, o) => { const ob = eng.add(geo, o); groups.forEach((g) => g.push(ob)); return ob; };
  const lab = (groups, cls) => { const l = eng.label('', [0, 0, 0], cls || 'n'); groups.forEach((g) => g.push(l)); return l; };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const dark = () => PL.Theme.get() !== 'light';
  const STOPS = [[0, [0.10, 0.22, 0.95]], [0.22, [0.0, 0.70, 1.0]], [0.42, [0.10, 0.90, 0.55]], [0.6, [0.98, 0.90, 0.15]], [0.8, [1.0, 0.50, 0.08]], [1, [0.92, 0.07, 0.15]]];
  function heatS(f) { f = clamp(f, 0, 1); for (let i = 1; i < STOPS.length; i++) if (f <= STOPS[i][0]) { const [a, ca] = STOPS[i - 1], [b, cb] = STOPS[i], k = (f - a) / (b - a); return ca.map((v, j) => v + (cb[j] - v) * k); } return STOPS[STOPS.length - 1][1]; }
  const heatL = (f) => heatS(f).map((v) => Math.pow(v, 2.2));
  const table = add([Gp.common], M.box, { color: rgb('#1b8fa8'), spec: 0.35, shin: 40 }), tableEdge = add([Gp.common], M.box, { color: rgb('#0d6a80'), spec: 0.2 });
  const legs = [0, 1, 2, 3].map(() => add([Gp.common], M.box, { color: rgb('#d97a1f'), spec: 0.15 }));
  function layTable(cx, w, d) { table.scale = [w, 0.07, d]; table.pos = [cx, TT - 0.035, 0]; tableEdge.scale = [w + 0.07, 0.05, d + 0.07]; tableEdge.pos = [cx, TT - 0.095, 0]; legs.forEach((o, i) => { o.scale = [0.1, TT - 0.12, 0.1]; o.pos = [cx + (i % 2 ? 1 : -1) * (w / 2 - 0.15), (TT - 0.12) / 2, (i < 2 ? 1 : -1) * (d / 2 - 0.15)]; }); }
  function frame(cx, cy, halfW, halfH, yaw, pitch) { const asp = (eng.cssW || 900) / (eng.cssH || 600), tf = Math.tan(eng.fov / 2), dd = Math.max(halfW / (tf * Math.min(asp, 1.5)), halfH / tf); eng.flyTo([cx, cy, 0], dd, yaw, pitch); }
  const rnd = (() => { let s = 777; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();
  const D2R = Math.PI / 180;

  /* ================= 1. ІШТЕН ЖАНУ ҚОЗҒАЛТҚЫШЫ ================= */
  const PI_ = { rc: 10, qm: 1400, pin: 100, spark: 25, burn: 50, rpm: 3000, speed: 0.2, psi: 600, play: true, ideal: true };
  const KS = 9;                                                                       // метр → сахна масштабы
  const iceOpts = () => ({ rc: PI_.rc, qm: PI_.qm * 1e3, pIn: PI_.pin * 1e3, spark: PI_.spark, burn: PI_.burn, rpm: PI_.rpm });
  let iceKey = '', iceRes = null, idealRes = null;
  function iceCalc() { const key = JSON.stringify(iceOpts()); if (key !== iceKey) { iceKey = key; iceRes = E.ice(iceOpts()); const o = iceRes.o; idealRes = E.ice({ rc: o.rc, qm: o.qm, gamma: o.gamma, rpm: o.rpm, ivc: 540, evo: 180, spark: 0, burn: 0.2, blow: 0.2, pIn: 1e5, pEx: 1e5, step: 0.25 }); } return iceRes; }
  const G0 = E.geom(E.DEF), RK = G0.r * KS, LK = G0.l * KS, BW = E.DEF.bore * KS, Y0 = TT + 0.62;
  const iceG = [Gp.ice];
  const blockM = add(iceG, M.cyl, { color: rgb('#c9d6e8'), alpha: 0.16, spec: 1, shin: 80, shadow: false }), gasM = add(iceG, M.cyl, { color: [1, 0.5, 0.1], alpha: 0.6, emis: [0.3, 0.1, 0.02], shadow: false });
  const headM = add(iceG, M.box, { color: rgb('#4a5262'), spec: 0.6, shin: 40 }), pistonM = add(iceG, M.cyl, { color: rgb('#aeb8c8'), spec: 0.8, shin: 60 }), ring1 = add(iceG, M.cyl, { color: rgb('#59606c'), spec: 0.8 }), ring2 = add(iceG, M.cyl, { color: rgb('#59606c'), spec: 0.8 }), wrist = add(iceG, M.sphere, { color: rgb('#666e7c'), spec: 0.8 });
  const rodM = add(iceG, M.box, { color: rgb('#8a93a3'), spec: 0.7, shin: 50 }), crankDisk = add(iceG, M.cyl, { color: rgb('#d9772b'), spec: 0.5 }), arm = add(iceG, M.box, { color: rgb('#e2492f'), spec: 0.5 }), cweight = add(iceG, M.box, { color: rgb('#a63424'), spec: 0.4 }), pinM = add(iceG, M.cyl, { color: rgb('#59606c'), spec: 0.8 }), hub = add(iceG, M.cyl, { color: rgb('#59606c'), spec: 0.8 });
  const flyW = add(iceG, M.cyl, { color: rgb('#6a7585'), spec: 0.6 }), flyMark = add(iceG, M.box, { color: rgb('#ffd23f'), emis: [0.6, 0.45, 0.05], shadow: false }), flyMark2 = add(iceG, M.box, { color: rgb('#ffd23f'), emis: [0.6, 0.45, 0.05], shadow: false });
  const vIn = add(iceG, M.cyl, { color: rgb('#2f8bff'), spec: 0.8 }), vInS = add(iceG, M.cyl, { color: rgb('#8c96a6'), spec: 0.8 }), vEx = add(iceG, M.cyl, { color: rgb('#ff8a1f'), spec: 0.8 }), vExS = add(iceG, M.cyl, { color: rgb('#8c96a6'), spec: 0.8 });
  const portIn = add(iceG, M.box, { color: rgb('#2f8bff'), alpha: 0.22, shadow: false }), portEx = add(iceG, M.box, { color: rgb('#ff8a1f'), alpha: 0.22, shadow: false }), manIn = add(iceG, M.box, { color: rgb('#2f8bff'), alpha: 0.35, shadow: false }), manEx = add(iceG, M.box, { color: rgb('#ff8a1f'), alpha: 0.35, shadow: false }), plug = add(iceG, M.cyl, { color: rgb('#e8e8e8'), spec: 0.6 }), flash = add(iceG, M.sphere, { color: [1, 0.9, 0.4], emis: [1, 0.8, 0.2], shadow: false });
  const fIn = [], fEx = []; for (let i = 0; i < 6; i++) { fIn.push({ o: add(iceG, M.sphere, { color: [0.2, 0.6, 1], emis: [0.1, 0.3, 0.8], shadow: false }), ph: i / 6 }); fEx.push({ o: add(iceG, M.sphere, { color: [1, 0.5, 0.1], emis: [0.8, 0.3, 0.05], shadow: false }), ph: i / 6 }); }
  const dialI = makeDial(iceG), lStroke = lab(iceG, 'f'), lPT = lab(iceG, 'v'), lIn = lab(iceG, 'sm'), lEx = lab(iceG, 'sm');
  function makeDial(groups) {
    const face = add(groups, M.cyl, { color: rgb('#f4f1e6'), spec: 0.3 }), rim = add(groups, M.cyl, { color: rgb('#59606c'), spec: 0.8 }), needle = add(groups, M.box, { color: rgb('#d11f2e'), emis: [0.4, 0.02, 0.04], shadow: false }), hubD = add(groups, M.sphere, { color: rgb('#222'), spec: 0.5 });
    const ticks = []; for (let i = 0; i <= 8; i++) ticks.push(add(groups, M.box, { color: rgb('#222'), shadow: false }));
    return { place(x, y, z, r) { face.scale = [r, 0.03, r]; face.pos = [x, y, z + 0.03]; face.euler = [Math.PI / 2, 0, 0]; rim.scale = [r * 1.12, 0.05, r * 1.12]; rim.pos = [x, y, z]; rim.euler = [Math.PI / 2, 0, 0]; hubD.scale = [0.025, 0.025, 0.025]; hubD.pos = [x, y, z + 0.075];
      ticks.forEach((t, i) => { const a = (-135 + 270 * i / 8) * Math.PI / 180; t.scale = [0.012, r * 0.16, 0.01]; t.pos = [x + Math.sin(a) * r * 0.84, y + Math.cos(a) * r * 0.84, z + 0.065]; t.euler = [0, 0, -a]; }); this.c = [x, y, z + 0.08]; this.r = r; },
      set(p, lo, hi) { const f = clamp(Math.log10(p / lo) / Math.log10(hi / lo), 0, 1), a = (-135 + 270 * f) * Math.PI / 180, L = this.r * 0.78; needle.scale = [0.016, L, 0.012]; needle.pos = [this.c[0] + Math.sin(a) * L / 2, this.c[1] + Math.cos(a) * L / 2, this.c[2]]; needle.euler = [0, 0, -a]; } };
  }
  const ZR = 0.0;
  function layIce() {
    layTable(0, 5.2, 3.2); const xt = G0.x(0) * KS, hc = (G0.Vc / G0.A) * KS, yHead = Y0 + xt + 0.2 + hc, yBot = Y0 + (LK - RK) - 0.15;
    blockM.scale = [BW / 2 + 0.07, yHead - yBot, BW / 2 + 0.07]; blockM.pos = [0, (yHead + yBot) / 2, 0];
    headM.scale = [BW + 0.3, 0.3, BW + 0.3]; headM.pos = [0, yHead + 0.15, 0]; plug.scale = [0.05, 0.45, 0.05]; plug.pos = [0, yHead + 0.5, 0];
    hub.scale = [0.1, 0.4, 0.1]; hub.euler = [Math.PI / 2, 0, 0]; hub.pos = [0, Y0, 0.1]; crankDisk.scale = [RK * 1.55, 0.05, RK * 1.55]; crankDisk.euler = [Math.PI / 2, 0, 0]; crankDisk.pos = [0, Y0, -0.12];
    flyW.scale = [0.95, 0.16, 0.95]; flyW.euler = [Math.PI / 2, 0, 0]; flyW.pos = [0, Y0, -0.35];
    vIn.scale = [0.14, 0.04, 0.14]; vEx.scale = [0.14, 0.04, 0.14]; vInS.scale = [0.016, 0.7, 0.016]; vExS.scale = [0.016, 0.7, 0.016];
    manIn.scale = [0.6, 0.24, 0.3]; manIn.pos = [-0.5, yHead + 1.1, 0]; manEx.scale = [0.6, 0.24, 0.3]; manEx.pos = [0.5, yHead + 1.1, 0]; portIn.scale = [0.17, 1.0, 0.17]; portIn.pos = [-0.19, yHead + 0.65, 0]; portEx.scale = [0.17, 1.0, 0.17]; portEx.pos = [0.19, yHead + 0.65, 0];
    dialI.place(1.45, TT + 2.2, 0, 0.4); lStroke.pos = [0, yHead + 2.0, 0]; lPT.pos = [1.45, TT + 1.62, 0]; lIn.pos = [-0.7, yHead + 1.45, 0]; lEx.pos = [0.7, yHead + 1.45, 0];
    return { xt, hc, yHead, yBot };
  }
  const strokeName = (psi) => (psi < 180 ? 'ЖҰМЫС жүрісі (кеңею)' : psi < 360 ? 'ШЫҒАРУ жүрісі' : psi < 540 ? 'СОРУ жүрісі' : 'СЫҒУ жүрісі');
  const strokeCol = ['#ff8a1f', '#8d99a8', '#2f8bff', '#17b26a'];
  const pAt = (r, psi) => { const k = psi / r.o.step, k0 = Math.floor(k) % r.p.length, k1 = (k0 + 1) % (r.p.length - 1 || 1), w = k - Math.floor(k); return { p: r.p[k0] + (r.p[k1] - r.p[k0]) * w, T: r.T[k0] + (r.T[k1] - r.T[k0]) * w }; };
  let geo = null;
  function drawIce(dt) {
    const r = iceCalc(), o = r.o; if (PI_.play) PI_.psi = (PI_.psi + dt * PI_.speed * 360) % 720; const psi = PI_.psi, th = psi % 360, t = th * D2R, st = pAt(r, psi);
    const g = r.g, xk = g.x(th) * KS, yc = Y0 + xk, gm = geo;
    const gasTop = gm.yHead, crown = yc + 0.2, pistonH = 0.3;
    pistonM.scale = [BW / 2 - 0.01, pistonH, BW / 2 - 0.01]; pistonM.pos = [0, crown - pistonH / 2 + 0.0, 0]; ring1.scale = [BW / 2 + 0.005, 0.02, BW / 2 + 0.005]; ring1.pos = [0, crown - 0.05, 0]; ring2.scale = [BW / 2 + 0.005, 0.02, BW / 2 + 0.005]; ring2.pos = [0, crown - 0.11, 0];
    const wy = yc; wrist.scale = [0.07, 0.07, 0.07]; wrist.pos = [0, wy, 0];
    const cpx = RK * Math.sin(t), cpy = Y0 + RK * Math.cos(t), dx = cpx, dy = cpy - wy, len = Math.hypot(dx, dy);
    rodM.scale = [0.07, len, 0.05]; rodM.pos = [cpx / 2, (wy + cpy) / 2, 0.02]; rodM.euler = [0, 0, Math.atan2(-dx, dy)];
    pinM.scale = [0.06, 0.2, 0.06]; pinM.euler = [Math.PI / 2, 0, 0]; pinM.pos = [cpx, cpy, 0.08];
    arm.scale = [0.14, RK, 0.05]; arm.pos = [cpx / 2, Y0 + (cpy - Y0) / 2, 0.1]; arm.euler = [0, 0, -t]; cweight.scale = [0.38, RK * 0.95, 0.06]; cweight.pos = [-cpx * 0.55, Y0 - (cpy - Y0) * 0.55, 0.1]; cweight.euler = [0, 0, -t];
    flyMark.scale = [0.1, 0.4, 0.04]; flyMark.pos = [Math.sin(t) * 0.55, Y0 + Math.cos(t) * 0.55, -0.26]; flyMark.euler = [0, 0, -t]; flyMark2.scale = [0.1, 0.4, 0.04]; flyMark2.pos = [-Math.sin(t) * 0.55, Y0 - Math.cos(t) * 0.55, -0.26]; flyMark2.euler = [0, 0, -t];
    const hgt = Math.max(0.02, gasTop - crown), c = heatL(clamp((st.T - 300) / 2000, 0, 1)); gasM.scale = [BW / 2 - 0.02, hgt, BW / 2 - 0.02]; gasM.pos = [0, crown + hgt / 2, 0]; gasM.color = c; gasM.emis = c.map((v) => v * 0.45); gasM.alpha = 0.35 + 0.45 * clamp((st.p / 1e5 - 0.3) / 40, 0, 1);
    /* клапандар: көтерілу */
    const lift = (a, b, ps) => { if (ps < a || ps > b) return 0; return Math.sin(Math.PI * (ps - a) / (b - a)); };
    const li = lift(345, o.ivc, psi), le = lift(o.evo, 372, psi), yv = gm.yHead - 0.02;
    vIn.pos = [-0.19, yv - li * 0.11, 0]; vInS.pos = [-0.19, yv - li * 0.11 + 0.35, 0]; vEx.pos = [0.19, yv - le * 0.11, 0]; vExS.pos = [0.19, yv - le * 0.11 + 0.35, 0];
    vIn.emis = li > 0.05 ? [0.05, 0.2, 0.6] : [0, 0, 0]; vEx.emis = le > 0.05 ? [0.6, 0.25, 0.02] : [0, 0, 0];
    fIn.forEach((f) => { f.ph = (f.ph + dt * 0.8) % 1; const on = li > 0.15; f.o.visible = on; if (on) { const u = f.ph; f.o.pos = [-0.19 + (f.ph * 7 % 1 - 0.5) * 0.1, gm.yHead + 1.0 - (1.0 + (gm.yHead - crown) * 0.7) * u, (f.ph * 5 % 1 - 0.5) * 0.12]; f.o.scale = [0.04, 0.04, 0.04]; } });
    fEx.forEach((f) => { f.ph = (f.ph + dt * 0.8) % 1; const on = le > 0.15; f.o.visible = on; if (on) { const u = f.ph; f.o.pos = [0.19 + (f.ph * 7 % 1 - 0.5) * 0.1, gm.yHead - 0.1 + 1.2 * u, (f.ph * 5 % 1 - 0.5) * 0.12]; f.o.scale = [0.04, 0.04, 0.04]; } });
    const dwb = E.dwiebe(psi < 360 ? psi + 720 : psi, r.th0, o.burn), fl = clamp(dwb * 40, 0, 1) * (psi > 360 || psi < 120 ? 1 : 0); flash.visible = fl > 0.02; flash.scale = [0.1 + 0.25 * fl, 0.1 + 0.25 * fl, 0.1 + 0.25 * fl]; flash.pos = [0, gm.yHead - 0.12, 0];
    dialI.set(st.p, 0.3e5, 8e6);
    lStroke.set(`${strokeName(psi)} · θ = ${fmt(psi, 0)}°`); lPT.set(`p = ${fmt(st.p / 1e5, 2)} бар · T = ${fmt(st.T, 0)} К`); lIn.set('сору клапаны'); lEx.set('шығару клапаны');
    return { r, psi, st, th };
  }

  /* ================= 2. БУ ТУРБИНАСЫ (РАНКИН) ================= */
  const PS = { pb: 10, T3: 500, pc: 10, etaT: 1, mdot: 100, auto: 0 };
  let stKey = '', stRes = null;
  const rank = () => { const key = [PS.pb, PS.T3, PS.pc, PS.etaT].join(); if (key !== stKey) { stKey = key; stRes = E.rankine(PS.pb, PS.T3, PS.pc / 1000, PS.etaT, 1); } return stRes; };
  const SG = [Gp.st];
  const boiler = add(SG, M.box, { color: rgb('#a8472f'), spec: 0.25 }), boilerWater = add(SG, M.box, { color: [0.1, 0.45, 1], alpha: 0.55, emis: [0.02, 0.1, 0.3], shadow: false }), fire = add(SG, M.box, { color: [1, 0.35, 0.05], emis: [1, 0.4, 0.05], shadow: false }), chim = add(SG, M.cyl, { color: rgb('#59606c'), spec: 0.3 });
  const pipes = []; const addPipe = (a, b, col) => { const o = add(SG, M.cyl, { color: rgb(col || '#8c96a6'), spec: 0.7, shin: 50 }); pipes.push({ o, a, b }); };
  const turbCase = [0, 1, 2].map(() => add(SG, M.cyl, { color: rgb('#c9d6e8'), alpha: 0.28, spec: 1, shin: 80, shadow: false })), shaft = add(SG, M.cyl, { color: rgb('#59606c'), spec: 0.8 }), gen = add(SG, M.cyl, { color: rgb('#2d9a5b'), spec: 0.5 }), genCap = add(SG, M.cyl, { color: rgb('#1d6f3f'), spec: 0.5 });
  const blades = []; for (let st = 0; st < 3; st++) for (let k = 0; k < 8; k++) blades.push({ st, k, o: add(SG, M.box, { color: rgb('#e8e8f0'), spec: 0.8, shin: 60 }) });
  const cond = add(SG, M.box, { color: rgb('#4a6fa5'), alpha: 0.5, spec: 0.8, shadow: false }), condTubes = [0, 1, 2, 3].map(() => add(SG, M.cyl, { color: rgb('#1a88e0'), emis: [0.02, 0.15, 0.4], shadow: false })), pumpB = add(SG, M.cyl, { color: rgb('#3a404a'), spec: 0.6 }), pumpM = add(SG, M.cyl, { color: rgb('#d9772b'), spec: 0.4 });
  const NP = 80, part = []; for (let i = 0; i < NP; i++) part.push({ o: add(SG, M.sphere, { color: [0.1, 0.45, 1], emis: [0.05, 0.2, 0.5], shadow: false }), u: i / NP });
  const stL = [1, 2, 3, 4].map(() => lab(SG, 'f')), lPlant = lab(SG, 'v'), lGen = lab(SG, 'sm'), lBoil = lab(SG, 'sm'), lCond = lab(SG, 'sm');
  /* контур: [нүктелер], түр */
  const loop = [[-0.4, TT + 0.3, 0.0, 'w'], [-1.0, TT + 0.3, 0.0, 'w'], [-1.95, TT + 0.3, 0.0, 'w'], [-2.55, TT + 0.45, 0.0, 'w'], [-2.55, TT + 1.15, 0.0, 'b'], [-2.55, TT + 1.55, 0.0, 's'], [-2.55, TT + 2.15, 0.0, 's'], [-1.2, TT + 2.15, 0.0, 's'], [0.25, TT + 2.1, 0.0, 'e'], [0.65, TT + 2.1, 0.0, 'e'], [0.65, TT + 1.55, 0.0, 'e'], [0.65, TT + 1.0, 0.0, 'c'], [0.65, TT + 0.65, 0.0, 'c'], [0.25, TT + 0.3, 0.0, 'w']];
  const segLen = []; let totLen = 0; for (let i = 1; i < loop.length; i++) { const l = Math.hypot(loop[i][0] - loop[i - 1][0], loop[i][1] - loop[i - 1][1]); segLen.push(l); totLen += l; }
  const posOn = (u) => { let d = (u % 1) * totLen, i = 0; while (i < segLen.length - 1 && d > segLen[i]) { d -= segLen[i]; i++; } const a = loop[i], b = loop[i + 1], t = clamp(d / segLen[i], 0, 1); return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, z: 0, k: b[3] }; };
  function layStm() {
    layTable(-0.9, 6.9, 3.0);
    boiler.scale = [1.25, 1.5, 1.0]; boiler.pos = [-2.55, TT + 0.75, 0]; boilerWater.scale = [1.1, 0.7, 0.98]; boilerWater.pos = [-2.55, TT + 0.8, 0.03]; fire.scale = [0.8, 0.2, 0.05]; fire.pos = [-2.55, TT + 0.2, 0.53]; chim.scale = [0.12, 0.8, 0.12]; chim.pos = [-3.0, TT + 1.9, -0.25];
    addPipes();
    turbCase.forEach((c, i) => { const r = 0.3 + i * 0.12; c.scale = [r, 0.45, r]; c.euler = [0, 0, Math.PI / 2]; c.pos = [-1.0 + i * 0.45 + 0.1, TT + 2.1, 0]; });
    shaft.scale = [0.05, 1.9, 0.05]; shaft.euler = [0, 0, Math.PI / 2]; shaft.pos = [-0.15, TT + 2.1, 0]; gen.scale = [0.42, 0.8, 0.42]; gen.euler = [0, 0, Math.PI / 2]; gen.pos = [1.3, TT + 2.1, 0]; genCap.scale = [0.46, 0.06, 0.46]; genCap.euler = [0, 0, Math.PI / 2]; genCap.pos = [1.75, TT + 2.1, 0];
    cond.scale = [1.1, 0.8, 1.0]; cond.pos = [0.65, TT + 0.8, 0]; condTubes.forEach((c, i) => { c.scale = [0.05, 0.5, 0.05]; c.euler = [Math.PI / 2, 0, 0]; c.pos = [0.4 + i * 0.17, TT + 0.55 + (i % 2) * 0.35, 0]; });
    pumpB.scale = [0.17, 0.3, 0.17]; pumpB.euler = [0, 0, Math.PI / 2]; pumpB.pos = [-1.0, TT + 0.3, 0]; pumpM.scale = [0.14, 0.2, 0.14]; pumpM.euler = [0, 0, Math.PI / 2]; pumpM.pos = [-0.8, TT + 0.3, 0];
    lGen.pos = [1.4, TT + 2.75, 0]; lBoil.pos = [-2.55, TT + 1.75, 0.5]; lCond.pos = [0.65, TT + 0.0, 0.6]; lPlant.pos = [-0.9, TT + 3.15, 0];
    stL[0].pos = [-0.15, TT + 0.55, 0.3]; stL[1].pos = [-1.9, TT + 0.55, 0.3]; stL[2].pos = [-1.9, TT + 2.5, 0.3]; stL[3].pos = [1.0, TT + 1.4, 0.3];
  }
  function addPipes() {
    const pl = [[loop[0], loop[1]], [loop[1], loop[2]], [loop[2], loop[3]], [loop[5], loop[6]], [loop[6], loop[7]], [loop[8], loop[9]], [loop[9], loop[10]], [loop[10], loop[11]], [loop[12], loop[13]], [loop[13], loop[0]]];
    pipes.forEach((p) => { p.o.visible = false; }); pl.forEach((q, i) => { const p = pipes[i] || (pipes[i] = { o: add(SG, M.cyl, { color: rgb('#8c96a6'), spec: 0.7, shin: 50 }) }); p.o.visible = true; const [a, b] = q, dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy); p.o.scale = [0.045, len / 2, 0.045]; p.o.pos = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0]; p.o.euler = [0, 0, Math.atan2(-dx, dy)]; });
  }
  let rotA = 0;
  function drawStm(dt, t) {
    const R_ = rank(), s = R_.st; rotA += dt * 6;
    blades.forEach((b) => { const r = 0.23 + b.st * 0.12, a = rotA + b.k * TAU / 8 + b.st * 0.3; b.o.scale = [0.03, r * 0.9, 0.02]; b.o.pos = [-0.9 + b.st * 0.45 + 0.1, TT + 2.1 + Math.sin(a) * r * 0.5, Math.cos(a) * r * 0.5]; b.o.euler = [a, 0, 0]; });
    fire.emis = [1, 0.3 + 0.2 * Math.sin(t * 20), 0.05]; fire.scale = [0.8, 0.12 + 0.1 * (0.5 + 0.5 * Math.sin(t * 15)), 0.05];
    for (const q of part) {
      q.u = (q.u + dt * 0.055) % 1; const p = posOn(q.u), kind = p.k; q.o.pos = [p.x, p.y, (((q.u * 997) % 1) - 0.5) * 0.12]; q.o.scale = [0.045, 0.045, 0.045];
      let c, e;
      if (kind === 'w') { c = [0.1, 0.45, 1]; e = [0.05, 0.2, 0.5]; } else if (kind === 'b') { c = [0.35, 0.8, 1]; e = [0.1, 0.35, 0.5]; } else if (kind === 's') { const f = clamp((s[3].T - 150) / 450, 0, 1); c = heatL(0.45 + 0.4 * f).map((v) => 0.5 + 0.5 * v); e = [0.5, 0.35, 0.1]; q.o.scale = [0.06, 0.06, 0.06]; }
      else if (kind === 'e') { const w = s[4].x; c = [0.85 + 0.1 * (1 - w), 0.9, 1]; e = [0.3, 0.35, 0.45]; q.o.scale = [0.075 - 0.02 * w, 0.075 - 0.02 * w, 0.075 - 0.02 * w]; } else { c = [0.45, 0.7, 1]; e = [0.1, 0.25, 0.5]; }
      q.o.color = c; q.o.emis = e;
    }
    stL[0].set(`1 · су ${fmt(s[1].T, 0)} °C`); stL[1].set(`2 · ${fmt(PS.pb, 1)} МПа`); stL[2].set(`3 · бу ${fmt(s[3].T, 0)} °C`); stL[3].set(`4 · x = ${fmt(s[4].x, 2)} · ${fmt(s[4].T, 0)} °C`);
    lGen.set(`генератор ${fmt(PS.mdot * R_.wnet / 1000, 1)} МВт`); lBoil.set('қазан (отын жанады)'); lCond.set(`конденсатор ${fmt(PS.pc, 0)} кПа · ${fmt(R_.Tsatc, 0)} °C`); lPlant.set(`η = ${fmt(R_.eta * 100, 1)} % · η_Карно = ${fmt(R_.etaC * 100, 1)} %`);
    return R_;
  }

  /* ================= 3. САЛЫСТЫРУ: энергия ағыны ================= */
  const PM = { Th: 800, Tc: 300 };
  const CG = [Gp.cmp], colX = [-2.8, -1.4, 0, 1.4, 2.8], HB = 2.0;
  const cols = colX.map((x) => ({ ghost: add(CG, M.box, { color: [1, 0.6, 0.2], alpha: 0.12, emis: [0.1, 0.05, 0], shadow: false }), w: add(CG, M.box, { color: rgb('#17b26a'), spec: 0.5, emis: [0.02, 0.12, 0.05] }), q: add(CG, M.box, { color: rgb('#e2492f'), spec: 0.4, emis: [0.2, 0.03, 0.02] }), l1: lab(CG, 'f'), l2: lab(CG, 'sm') }));
  const lCmp = lab(CG, 'v');
  function layCmp() { layTable(0, 7.4, 2.6); lCmp.pos = [0, TT + 2.85, 0]; }
  function cmpData() {
    const r = iceCalc(), R_ = rank();
    return [
      { n: 'ІЖҚ (нақты)', eta: r.eta, qin: r.Qin, c: 0 }, { n: 'ІЖҚ: Карно шегі', eta: 1 - r.o.Tin / r.Tmax, c: 1, lim: true },
      { n: 'Бу (нақты, Ранкин)', eta: R_.eta, c: 2 }, { n: 'Бу: Карно шегі', eta: R_.etaC, c: 3, lim: true },
      { n: `Карно ${PM.Th}/${PM.Tc} К`, eta: 1 - PM.Tc / PM.Th, c: 4, lim: true },
    ];
  }
  function drawCmp() {
    const d = cmpData();
    d.forEach((x, i) => { const c = cols[i], xx = colX[i]; c.ghost.scale = [0.9, HB, 0.9]; c.ghost.pos = [xx, TT + HB / 2, 0]; const hw = Math.max(0.01, x.eta * HB), hq = Math.max(0.01, (1 - x.eta) * HB); c.w.scale = [0.82, hw, 0.82]; c.w.pos = [xx, TT + hw / 2, 0]; c.q.scale = [0.82, hq, 0.82]; c.q.pos = [xx, TT + hw + hq / 2, 0];
      c.w.color = x.lim ? rgb('#2f8bff') : rgb('#17b26a'); c.w.emis = x.lim ? [0.02, 0.06, 0.2] : [0.02, 0.12, 0.05]; c.l1.pos = [xx, TT + HB + 0.28, 0]; c.l1.set(`η = ${fmt(x.eta * 100, 1)} %`); c.l2.pos = [xx, TT - 0.12, 0.8]; c.l2.set(x.n); });
    lCmp.set('Бағанның биіктігі = жұмсалған жылу Q₁ (100 %); жасыл/көк = пайдалы жұмыс W; қызыл = Q₂ суытқышқа кеткен жылу');
    return d;
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  function plotBox(title, legend, w, h) {
    const box = document.createElement('div'); box.className = 'graphbox'; box.innerHTML = `<div class="gt"><b style="color:var(--txt)">${title}</b>${legend}</div>`;
    const cv = document.createElement('canvas'); cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px'; box.append(cv); shell.stage.append(box); const cx = cv.getContext('2d'); cx.scale(dpr, dpr);
    return { box, cx, w, h };
  }
  const nf = (v) => (Math.abs(v) >= 100 || v % 1 === 0 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(0) : v.toFixed(1));
  function panel(cx, ox, oy, w, h, xl, yl, xmin, xmax, ymin, ymax, xt, yt) {
    const css = PL.Theme.css, L = 34, B = 16, Tm = 6, Rm = 6; cx.strokeStyle = css('--line'); cx.fillStyle = css('--mut'); cx.font = '9px system-ui'; cx.lineWidth = 1;
    const X_ = (v) => ox + L + ((v - xmin) / (xmax - xmin)) * (w - L - Rm), Y_ = (v) => oy + h - B - ((v - ymin) / (ymax - ymin)) * (h - B - Tm);
    cx.beginPath(); cx.moveTo(ox + L, oy + Tm); cx.lineTo(ox + L, oy + h - B); cx.lineTo(ox + w - Rm, oy + h - B); cx.stroke(); cx.textAlign = 'right'; yt.forEach((v) => cx.fillText(nf(v), ox + L - 3, Y_(v) + 3)); cx.textAlign = 'center'; xt.forEach((v) => cx.fillText(nf(v), X_(v), oy + h - 5));
    cx.textAlign = 'left'; cx.fillText(yl, ox + L + 5, oy + Tm + 6); cx.textAlign = 'right'; cx.fillText(xl, ox + w - Rm, oy + h - B - 3); return { X: X_, Y: Y_, L, B, Tm, Rm, ox, oy, w, h };
  }
  const poly = (cx, a, pts, col, lw = 2, dash) => { cx.strokeStyle = col; cx.lineWidth = lw; cx.setLineDash(dash || []); cx.beginPath(); pts.forEach(([x, y], i) => (i ? cx.lineTo(a.X(x), a.Y(y)) : cx.moveTo(a.X(x), a.Y(y)))); cx.stroke(); cx.setLineDash([]); };
  const lg = (c, t) => `<span><i style="background:${c}"></i>${t}</span>`;

  /* ================= 2D графиктер ================= */
  const pIce = plotBox('p–V диаграммасы және p(θ) — 4 такт', lg('#ff8a1f', 'жұмыс') + lg('#8d99a8', 'шығару') + lg('#2f8bff', 'сору') + lg('#17b26a', 'сығу') + '<span style="opacity:.8">┄ идеал Отто</span>', 520, 190);
  const pSt = plotBox('T–s диаграммасы және энергия баланы (кДж/кг)', lg('#17b26a', 'цикл ауданы = w') + lg('#8d99a8', 'қаныққан күмбез'), 520, 190);
  function satByT(Tc) { let lo = 0.001, hi = 20; for (let i = 0; i < 60; i++) { const mid = Math.sqrt(lo * hi); if (E.sat(mid).T < Tc) lo = mid; else hi = mid; } return E.sat(Math.sqrt(lo * hi)); }
  function drawIcePlot(psi) {
    const { cx, w, h } = pIce, r = iceCalc(), css = PL.Theme.css; cx.clearRect(0, 0, w, h);
    const V0 = r.g.Vc * 1e6, V1 = (r.g.Vc + r.g.Vd) * 1e6, pm = Math.max(r.pmax, idealRes.pmax) / 1e5 * 1.08, a = panel(cx, 0, 0, 262, h, 'V, см³', 'p, бар', 0, V1 * 1.04, 0, pm, [0, Math.round(V1 / 2), Math.round(V1)], [0, Math.round(pm / 2), Math.round(pm)]);
    if (PI_.ideal) { const pts = []; for (let k = 0; k < idealRes.p.length; k++) pts.push([idealRes.V[k] * 1e6, idealRes.p[k] / 1e5]); poly(cx, a, pts, dark() ? 'rgba(255,255,255,.55)' : 'rgba(0,0,0,.45)', 1.2, [4, 3]); }
    for (let s = 0; s < 4; s++) { const pts = []; const k0 = Math.round(s * 180 / r.o.step), k1 = Math.round((s + 1) * 180 / r.o.step); for (let k = k0; k <= k1; k++) pts.push([r.V[k] * 1e6, r.p[k] / 1e5]); poly(cx, a, pts, strokeCol[s], 2.4); }
    const st = pAt(r, psi), Vn = r.g.V(psi % 360) * 1e6; cx.fillStyle = '#ffe14d'; cx.strokeStyle = dark() ? '#fff' : '#222'; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(a.X(Vn), a.Y(st.p / 1e5), 4.8, 0, TAU); cx.fill(); cx.stroke();
    const b = panel(cx, 266, 0, 252, h, 'θ, °', 'p, бар', 0, 720, 0, pm, [0, 180, 360, 540, 720], [0, Math.round(pm / 2), Math.round(pm)]);
    for (let s = 0; s < 4; s++) { cx.fillStyle = strokeCol[s] + '22'; cx.fillRect(b.X(s * 180), b.Y(pm), b.X(180) - b.X(0), b.Y(0) - b.Y(pm)); }
    const pp = []; for (let k = 0; k < r.p.length; k += 2) pp.push([r.ang[k], r.p[k] / 1e5]); poly(cx, b, pp, dark() ? '#ffb15a' : '#e8580a', 2); cx.fillStyle = '#ffe14d'; cx.beginPath(); cx.arc(b.X(psi), b.Y(st.p / 1e5), 4.8, 0, TAU); cx.fill(); cx.stroke();
    cx.fillStyle = css('--mut'); cx.font = '9px system-ui'; cx.textAlign = 'center'; ['жұмыс', 'шығару', 'сору', 'сығу'].forEach((n, i) => cx.fillText(n, b.X(i * 180 + 90), b.Y(0) - 24 - 0));
  }
  function tsPath(R_) {
    const s = R_.st, pb = PS.pb, Tb = R_.Tsatb, sb = E.sat(pb), pts = [[s[1].s, s[1].T], [s[2].s, s[2].T]];
    for (let k = 1; k <= 24; k++) { const T = s[2].T + (Tb - s[2].T) * k / 24, q = satByT(T); pts.push([q.sf, T]); }
    pts.push([sb.sg, Tb]); if (s[3].T > Tb + 0.5) for (let k = 1; k <= 24; k++) { const T = Tb + (s[3].T - Tb) * k / 24; pts.push([E.superheat(pb, T).s, T]); }
    pts.push([s[4].s, s[4].T]); const sc = E.sat(PS.pc / 1000); if (s[4].x >= 1 && s[4].T > sc.T + 0.5) pts.push([sc.sg, sc.T]); pts.push([s[1].s, s[1].T]); return pts;
  }
  function drawStPlot(R_) {
    const { cx, w, h } = pSt, css = PL.Theme.css; cx.clearRect(0, 0, w, h); const a = panel(cx, 0, 0, 330, h, 's, кДж/(кг·К)', 'T, °C', 0, 9.2, 0, 400, [0, 3, 6, 9], [0, 100, 200, 300, 400]), d = E.dome(70);
    const dm = d.liquid.concat(d.vapor.slice().reverse()); cx.fillStyle = dark() ? 'rgba(141,153,168,.18)' : 'rgba(141,153,168,.22)'; cx.beginPath(); dm.forEach(([s, T], i) => (i ? cx.lineTo(a.X(s), a.Y(T)) : cx.moveTo(a.X(s), a.Y(T)))); cx.closePath(); cx.fill(); poly(cx, a, d.liquid, '#8d99a8', 1.4); poly(cx, a, d.vapor, '#8d99a8', 1.4);
    const pts = tsPath(R_); cx.fillStyle = 'rgba(23,178,106,.32)'; cx.beginPath(); pts.forEach(([s, T], i) => (i ? cx.lineTo(a.X(s), a.Y(T)) : cx.moveTo(a.X(s), a.Y(T)))); cx.closePath(); cx.fill(); poly(cx, a, pts.concat([pts[0]]), dark() ? '#ffb15a' : '#e8580a', 2.4);
    const s = R_.st; [1, 2, 3, 4].forEach((i) => { const X = a.X(s[i].s), Y = a.Y(s[i].T); cx.fillStyle = '#ffe14d'; cx.strokeStyle = dark() ? '#fff' : '#222'; cx.lineWidth = 1.3; cx.beginPath(); cx.arc(X, Y, 4, 0, TAU); cx.fill(); cx.stroke(); cx.fillStyle = css('--txt'); cx.font = 'bold 10px system-ui'; cx.textAlign = 'left'; cx.fillText(String(i), X + 6, Y - 5 + (i === 1 ? 14 : i === 2 ? 10 : 0)); });
    const vals = [['q кіру', R_.qin, '#ff4b3a'], ['w турб.', R_.wt, '#17b26a'], ['w сорғы', -R_.wp, '#ff8a1f'], ['q шығу', -R_.qout, '#2f8bff']], mx = Math.max(1, ...vals.map((v) => Math.abs(v[1]))), bx = 340, y0 = 18 + (h - 18 - 20) * 0.45, hh = (h - 18 - 20) * 0.45 - 4, y1 = y0;
    cx.strokeStyle = css('--line'); cx.beginPath(); cx.moveTo(bx, y0); cx.lineTo(bx + 176, y0); cx.stroke(); cx.fillStyle = css('--mut'); cx.font = '10px system-ui'; cx.textAlign = 'left'; cx.fillText('w_таза = q_кіру − q_шығу', bx + 2, 12);
    vals.forEach(([nm, v, col], k) => { const x = bx + 6 + k * 43, bh = (Math.abs(v) / mx) * hh * (v >= 0 ? 1 : 0.62) * (v >= 0 ? 1 : 1); cx.fillStyle = col; const hb = (Math.abs(v) / mx) * hh * 0.98; cx.fillRect(x, v >= 0 ? y0 - hb : y0, 34, Math.max(1, hb)); cx.fillStyle = css('--txt'); cx.textAlign = 'center'; cx.fillText(fmt(Math.abs(v), 0), x + 17, v >= 0 ? y0 - hb - 3 : y0 + hb + 11); cx.fillStyle = css('--mut'); cx.fillText(nm, x + 17, h - 6); });
  }

  /* ================= ИНТЕРФЕЙС ================= */
  const chipT = UI.chip(shell.hud, '', 'big'), chipS = UI.chip(shell.hud, '');
  const pnl = shell.panel, sM = UI.section(pnl, 'Тәжірибе');
  UI.segment(sM, [['ice', 'Іштен жану қозғалтқышы'], ['st', 'Бу турбинасы'], ['cmp', 'ПӘК салыстыру']], P.mode, (k) => { P.mode = k; refresh(); });
  const sI = UI.section(pnl, '4 тактілі қозғалтқыш');
  const slI = {
    rc: UI.slider(sI, { label: 'Сығу дәрежесі r = V₁/V₂', min: 6, max: 18, step: 0.5, value: PI_.rc, digits: 1, onInput: (v) => { PI_.rc = v; layIceNow(); } }),
    qm: UI.slider(sI, { label: 'Отын мөлшері (жылу бөлінуі)', min: 400, max: 2200, step: 50, value: PI_.qm, unit: 'кДж/кг', onInput: (v) => { PI_.qm = v; } }),
    pin: UI.slider(sI, { label: 'Дроссель: сору қысымы', min: 30, max: 100, step: 5, value: PI_.pin, unit: 'кПа', onInput: (v) => { PI_.pin = v; } }),
    spark: UI.slider(sI, { label: 'Оталдыруды ЖӨН-ға дейін алға жылжыту', min: 0, max: 50, step: 1, value: PI_.spark, unit: '°', onInput: (v) => { PI_.spark = v; } }),
    burn: UI.slider(sI, { label: 'Жану ұзақтығы', min: 20, max: 90, step: 5, value: PI_.burn, unit: '°', onInput: (v) => { PI_.burn = v; } }),
    rpm: UI.slider(sI, { label: 'Айналым жиілігі (қуатты есептеу үшін)', min: 1000, max: 7000, step: 100, value: PI_.rpm, unit: 'айн/мин', onInput: (v) => { PI_.rpm = v; } }),
    speed: UI.slider(sI, { label: 'Анимация жылдамдығы', min: 0.03, max: 1, step: 0.01, value: PI_.speed, digits: 2, unit: 'айн/с', onInput: (v) => { PI_.speed = v; } }),
  };
  UI.toggle(sI, 'Идеал Отто циклін көрсету (┄)', true, (v) => { PI_.ideal = v; });
  UI.buttons(sI, [{ text: '⏯ Тоқтату / жалғастыру', cls: 'pri', onClick: () => { PI_.play = !PI_.play; } }, { text: '⏭ +45°', onClick: () => { PI_.psi = (PI_.psi + 45) % 720; } }, { text: '⏮ −45°', onClick: () => { PI_.psi = (PI_.psi + 675) % 720; } }]);
  UI.note(sI, 'Бір цикл 2 айналым (720°): сору → сығу → жұмыс жүрісі → шығару. Газ күйі жабық аймақта 1-заңнан есептеледі: dp/dθ = [−γp dV/dθ + (γ−1) dQ/dθ]/V, жану Вибе заңымен (dQ/dθ). V(θ) — иінді-шатун механизмінің дәл геометриясы. Дроссельді жапсаңыз, сору мен шығару ілмегі үлкейіп, ПӘК төмендейді.');
  const sS = UI.section(pnl, 'Бу электр станциясы (Ранкин циклі)');
  const slS = {
    pb: UI.slider(sS, { label: 'Қазандағы қысым p₃', min: 1, max: 15, step: 0.5, value: PS.pb, digits: 1, unit: 'МПа', onInput: (v) => { PS.pb = v; } }),
    T3: UI.slider(sS, { label: 'Бу температурасы T₃ (аса қыздыру)', min: 250, max: 600, step: 10, value: PS.T3, unit: '°C', onInput: (v) => { PS.T3 = v; } }),
    pc: UI.slider(sS, { label: 'Конденсатордағы қысым p₁', min: 5, max: 100, step: 1, value: PS.pc, unit: 'кПа', onInput: (v) => { PS.pc = v; } }),
    etaT: UI.slider(sS, { label: 'Турбинаның изоэнтроптық ПӘК-і', min: 0.6, max: 1, step: 0.01, value: PS.etaT, digits: 2, onInput: (v) => { PS.etaT = v; } }),
    mdot: UI.slider(sS, { label: 'Бу шығыны ṁ', min: 10, max: 300, step: 10, value: PS.mdot, unit: 'кг/с', onInput: (v) => { PS.mdot = v; } }),
  };
  UI.note(sS, 'Су → (сорғы, p↑) → қазан (қыздыру, қайнау, аса қыздыру) → турбина (бу кеңейеді, жұмыс істейді) → конденсатор (жылу суытқышқа кетеді). Қасиеттер — IAPWS су буы кестелері бойынша (логарифмдік интерполяция). η_турбина = 1 болса — идеал Ранкин (s₃ = s₄).');
  const sC = UI.section(pnl, 'Карно шегімен салыстыру');
  UI.slider(sC, { label: 'Карно машинасы: T ыстық', min: 400, max: 2000, step: 20, value: PM.Th, unit: 'К', onInput: (v) => { PM.Th = v; } });
  UI.slider(sC, { label: 'Карно машинасы: T суық', min: 250, max: 400, step: 5, value: PM.Tc, unit: 'К', onInput: (v) => { PM.Tc = v; } });
  UI.note(sC, 'Әр баған — берілген жылудың 100 %-ы. Нақты қозғалтқыштың ПӘК-і өз температуралар аралығындағы Карно шегінен әрқашан төмен, ал Q₂ ешқашан нөлге тең емес (Кельвин–Планк): жылуды түгел жұмысқа айналдыратын қозғалтқыш жоқ. Мәндерді «Іштен жану» және «Бу турбинасы» бөлімдерінде өзгертіңіз.');
  const sTT = UI.section(pnl, 'Теория'), roT = UI.readout(sTT, [['a', '', ''], ['b', '', '', true], ['c', '', ''], ['d', '', ''], ['e', '', ''], ['f', '', '']]);
  const sXX = UI.section(pnl, 'Тексеру'), roX = UI.readout(sXX, [['a', '', ''], ['b', '', '', true], ['c', '', ''], ['d', '', ''], ['e', '', ''], ['f', '', '']]);
  const rowLab = (ro, labels) => { Object.keys(ro.cells).forEach((k, i) => { const td = ro.cells[k].parentElement.previousSibling; td.textContent = labels[i] || ''; ro.cells[k].parentElement.parentElement.style.display = labels[i] ? '' : 'none'; }); };
  UI.theory(pnl, 'Формулалар мен идея', `
    <p><b>Жылу қозғалтқышы</b> — отынның жылуын жұмысқа айналдыратын машина. Қыздырғыштан Q₁ жылу алып, W жұмыс істейді де, суытқышқа Q₂ жылу береді: <span class="fm">W = Q₁ − Q₂</span>, <span class="fm">η = W/Q₁ = 1 − Q₂/Q₁</span>.</p>
    <p><b>Карно теоремасы:</b> T₁ және T₂ температуралар аралығында жұмыс істейтін кез келген қозғалтқыштың ПӘК-і <span class="fm">η ≤ 1 − T₂/T₁</span>. Q₂ = 0 болуы мүмкін емес (2-заң).</p>
    <p><b>Поршеньді қозғалтқыш (Отто).</b> Сығу: адиабата pV^γ = const; жану: жылу бөлінеді (изохора түріне жуық); кеңею: адиабата; шығару. Идеал ПӘК: <span class="fm">η = 1 − 1/r^(γ−1)</span>, r = V₁/V₂ — сығу дәрежесі. Жұмыс — p–V ілмегінің ауданы: <span class="fm">W = ∮p dV</span>. Цилиндр көлемі иінді-шатун геометриясынан: <span class="fm">V(θ) = V_c + A(r + l − r cosθ − √(l² − r² sin²θ))</span>.</p>
    <p><b>Қуат пен момент:</b> 4 тактілі қозғалтқышта цикл 2 айналымда болады: <span class="fm">P = W·n/2</span> (n — айн/с), <span class="fm">M = W/(4π)</span>, <span class="fm">P = M·ω</span>. Орташа индикаторлық қысым <span class="fm">p_i = W/V_d</span>.</p>
    <p><b>Ранкин циклі (бу турбинасы).</b> 1→2 сорғы (су сығылады, w_p = v·Δp өте аз); 2→3 қазан (қыздыру + қайнау + аса қыздыру: q₁ = h₃ − h₂); 3→4 турбинада кеңею (w_т = h₃ − h₄, идеалда s₃ = s₄); 4→1 конденсатор (q₂ = h₄ − h₁). <span class="fm">η = (w_т − w_p)/q₁</span>. T–s диаграммасында цикл ауданы — таза жұмыс. ПӘК жоғарылайды: p₃, T₃ артса және p₁ азайса; бірақ p₃ артқанда бу ылғалдырақ (x₄ кемиді) — турбина қалақтарына зиян.</p>`);

  function layIceNow() { geo = layIce(); }
  function refresh() {
    const m = P.mode; Object.keys(Gp).forEach((k) => Gp[k].forEach((o) => { o.visible = false; })); Gp.common.forEach((o) => { o.visible = true; }); Gp[m].forEach((o) => { o.visible = true; });
    sI.style.display = m === 'ice' ? '' : 'none'; sS.style.display = m === 'st' ? '' : 'none'; sC.style.display = m === 'cmp' ? '' : 'none';
    pIce.box.style.display = m === 'ice' ? '' : 'none'; pSt.box.style.display = m === 'st' ? '' : 'none';
    if (m === 'ice') { layIceNow(); frame(-1.3, TT + 1.85, 3.5, 2.7, 0.25, 0.06); rowLab(roT, ['V_d = πD²S/4 · V_c = V_d/(r−1), см³', 'W = ∮p dV (бір цикл), Дж', 'Q₁ (жану жылуы), Дж · η = W/Q₁', 'p_i = W/V_d, бар · p_max, бар', 'P = W·n/2 (n = айн/мин), кВт', 'M = W/(4π), Н·м']); rowLab(roX, ['W_кеңею + W_сығу (жабық аймақ), Дж', 'W_сорғы (сору + шығару), Дж', 'η / η_Отто = 1 − r^(1−γ)', 'Q₂ = Q₁ − W, Дж (пайдаланылған газ)', 'Поршеньнің орташа жылдамдығы 2Sn, м/с', 'идеал Отто үшін W, Дж (┄)']); }
    if (m === 'st') { layStm(); frame(-1.7, TT + 1.0, 4.4, 2.6, 0.08, 0.08); rowLab(roT, ['w_т = h₃ − h₄, кДж/кг', 'η = w_таза/q₁', 'w_сорғы = v·Δp, кДж/кг', 'q₁ = h₃ − h₂, кДж/кг', 'q₂ = h₄ − h₁, кДж/кг', 'P = ṁ·w_таза, МВт']); rowLab(roX, ['q₁ − q₂ − w_таза (0 болуы керек)', 'x₄ (4-күйдегі құрғақтық) · T_қанығу', 'η / η_Карно(T₃, T₁)', 's₄ − s₃ (турбинадағы энтропия өсімі ≥ 0), кДж/(кг·К)', 'Бу шығыны 3600/w, кг/(кВт·сағ)', 'Орташа T (q₁/Δs), °C']); }
    if (m === 'cmp') { layCmp(); frame(0, TT + 1.15, 4.2, 2.1, 0.1, 0.14); rowLab(roT, ['ІЖҚ: η (нақты) · η_Карно', 'Бу турбинасы: η (нақты) · η_Карно', 'Карно машинасы: η = 1 − T₂/T₁', 'ІЖҚ: W / Q₁ / Q₂, Дж', 'Бу: w / q₁ / q₂, кДж/кг', '']); rowLab(roX, ['ІЖҚ: η / η_Карно', 'Бу: η / η_Карно', 'Q₂ > 0 әрқашан (Кельвин–Планк): ІЖҚ Q₂/Q₁', 'Бу: q₂/q₁', '', '']); }
    eng.snapCamera();
  }
  let frameN = 0;
  eng.onFrame = (dt) => {
    dt = Math.min(dt, 0.05); frameN++; const m = P.mode, t = frameN / 60; eng.shadowCenter = [0, 0.8, 0]; eng.shadowRadius = 6;
    if (m === 'ice') {
      const { r, psi, st } = drawIce(dt), o = r.o; if (frameN % 3 === 0) drawIcePlot(psi);
      const Vd = r.g.Vd * 1e6, Vc = r.g.Vc * 1e6;
      roT.set('a', `${fmt(Vd, 1)} · ${fmt(Vc, 1)}`); roT.set('b', fmt(r.W, 0)); roT.set('c', `${fmt(r.Qin, 0)} · ${fmt(r.eta * 100, 1)} %`); roT.set('d', `${fmt(r.imep / 1e5, 2)} · ${fmt(r.pmax / 1e5, 1)} (θ = ${fmt(r.angPmax, 0)}°)`); roT.set('e', fmt(r.power / 1e3, 2)); roT.set('f', fmt(r.torque, 1));
      roX.set('a', fmt(r.Wcomp + r.Wexp, 0)); roX.set('b', fmt(r.Wpump, 1)); roX.set('c', `${fmt(r.eta / r.etaOtto, 3)} (η_Отто = ${fmt(r.etaOtto * 100, 1)} %)`); roX.set('d', `${fmt(r.Qin - r.W, 0)} (${fmt((1 - r.eta) * 100, 0)} %)`); roX.set('e', fmt(r.vMean, 1)); roX.set('f', fmt(idealRes.W, 0));
      chipT.set(`η = <b>${fmt(r.eta * 100, 1)}</b> % &nbsp; W = ${fmt(r.W, 0)} Дж`); chipS.set(`P = ${fmt(r.power / 1e3, 1)} кВт · M = ${fmt(r.torque, 0)} Н·м (${fmt(o.rpm, 0)} айн/мин) · p_max = ${fmt(r.pmax / 1e5, 0)} бар`);
    } else if (m === 'st') {
      const R_ = drawStm(dt, t); if (frameN % 3 === 0) drawStPlot(R_); const s = R_.st, Tmean = R_.qin / (s[3].s - s[2].s) - 273.15;
      roT.set('a', fmt(R_.wt, 0)); roT.set('b', `${fmt(R_.eta * 100, 2)} %`); roT.set('c', fmt(R_.wp, 1)); roT.set('d', fmt(R_.qin, 0)); roT.set('e', fmt(R_.qout, 0)); roT.set('f', fmt(PS.mdot * R_.wnet / 1000, 1));
      roX.set('a', (R_.qin - R_.qout - R_.wnet).toExponential(1)); roX.set('b', `${fmt(R_.x4, 3)} · ${fmt(R_.Tsatc, 1)} °C`); roX.set('c', fmt(R_.eta / R_.etaC, 3)); roX.set('d', fmt(R_.sGenTurb, 3)); roX.set('e', fmt(R_.steamRate, 2)); roX.set('f', fmt(Tmean, 0));
      chipT.set(`η = <b>${fmt(R_.eta * 100, 1)}</b> % &nbsp; w = ${fmt(R_.wnet, 0)} кДж/кг`); chipS.set(`P = ${fmt(PS.mdot * R_.wnet / 1000, 1)} МВт · x₄ = ${fmt(R_.x4, 2)} · η_Карно = ${fmt(R_.etaC * 100, 1)} %${R_.x4 < 0.85 ? ' · бу тым ылғалды!' : ''}`);
    } else {
      const d = drawCmp(), r = iceCalc(), R_ = rank();
      roT.set('a', `${fmt(d[0].eta * 100, 1)} % · ${fmt(d[1].eta * 100, 1)} %`); roT.set('b', `${fmt(d[2].eta * 100, 1)} % · ${fmt(d[3].eta * 100, 1)} %`); roT.set('c', `${fmt(d[4].eta * 100, 1)} %`); roT.set('d', `${fmt(r.W, 0)} / ${fmt(r.Qin, 0)} / ${fmt(r.Qin - r.W, 0)}`); roT.set('e', `${fmt(R_.wnet, 0)} / ${fmt(R_.qin, 0)} / ${fmt(R_.qout, 0)}`); roT.set('f', '');
      roX.set('a', fmt(d[0].eta / d[1].eta, 3)); roX.set('b', fmt(d[2].eta / d[3].eta, 3)); roX.set('c', fmt((r.Qin - r.W) / r.Qin, 3)); roX.set('d', fmt(R_.qout / R_.qin, 3)); roX.set('e', ''); roX.set('f', '');
      chipT.set(`ІЖҚ ${fmt(d[0].eta * 100, 0)} % · бу ${fmt(d[2].eta * 100, 0)} %`); chipS.set(`Карно шегі: ІЖҚ ${fmt(d[1].eta * 100, 0)} % · бу ${fmt(d[3].eta * 100, 0)} % · η < η_Карно`);
    }
  };
  window.__en = { P, PI_, PS, PM, E, iceCalc, rank, setMode(m) { P.mode = m; refresh(); }, refresh };
  refresh(); eng.start();
})();
