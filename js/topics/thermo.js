/* Тақырып: Термодинамиканың заңдары — 1-заң (Q = ΔU + W: изотерма, изобара, изохора, адиабата), p–V және T–S циклдері
   (Карно, Отто, Дизель, төртбұрыш; ПӘК, η ≤ η_Карно), 2-заң: қайтымсыздық (жылу өткізу, газдың бос кеңеюі, S = k ln W).
   Барлық санақ — PL.X_thermo. */
(function () {
  'use strict';
  const { UI, Kit } = PL, T = PL.X_thermo, fmt = UI.fmt, rgb = PL.rgb, TAU = 2 * Math.PI, R = T.R, KB = T.KB;
  const shell = UI.shell({ title: 'Термодинамиканың заңдары', sub: 'Q = ΔU + W · адиабата · циклдер · энтропия · 8, 10-сынып' });
  const eng = UI.boot(shell, { skyTop: [0.10, 0.34, 0.88], skyBot: [0.74, 0.88, 1.0], fogK: 0.0032 });
  window.__eng = eng;
  const M = Kit.meshes(eng), ground = Kit.ground(eng, M, 4000, '#46b35a'), scenery = Kit.natureAuto(eng, M, { seed: 21 });
  scenery.update(1, [0, 0, 0], { x0: -5, x1: 5, zFront: 4, zBack: -4 });
  const P = { mode: 'law' }, TT = 0.62;
  const Gp = { law: [], cyc: [], ent: [], common: [], gas: [], heat: [] };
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
  const rnd = (() => { let s = 4242; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();

  function makeDial(groups) {
    const face = add(groups, M.cyl, { color: rgb('#f4f1e6'), spec: 0.3 }), rim = add(groups, M.cyl, { color: rgb('#59606c'), spec: 0.8 }), needle = add(groups, M.box, { color: rgb('#d11f2e'), emis: [0.4, 0.02, 0.04], shadow: false }), hub = add(groups, M.sphere, { color: rgb('#222'), spec: 0.5 });
    const ticks = []; for (let i = 0; i <= 8; i++) ticks.push(add(groups, M.box, { color: rgb('#222'), shadow: false }));
    return { place(x, y, z, r) {
      face.scale = [r, 0.03, r]; face.pos = [x, y, z + 0.03]; face.euler = [Math.PI / 2, 0, 0]; rim.scale = [r * 1.12, 0.05, r * 1.12]; rim.pos = [x, y, z]; rim.euler = [Math.PI / 2, 0, 0]; hub.scale = [0.025, 0.025, 0.025]; hub.pos = [x, y, z + 0.075];
      ticks.forEach((t, i) => { const a = (-135 + 270 * i / 8) * Math.PI / 180; t.scale = [0.012, r * 0.16, 0.01]; t.pos = [x + Math.sin(a) * r * 0.84, y + Math.cos(a) * r * 0.84, z + 0.065]; t.euler = [0, 0, -a]; }); this.c = [x, y, z + 0.08]; this.r = r;
    }, set(p, lo = 1e4, hi = 2e6) { const f = clamp(Math.log10(p / lo) / Math.log10(hi / lo), 0, 1), a = (-135 + 270 * f) * Math.PI / 180, L = this.r * 0.78; needle.scale = [0.016, L, 0.012]; needle.pos = [this.c[0] + Math.sin(a) * L / 2, this.c[1] + Math.cos(a) * L / 2, this.c[2]]; needle.euler = [0, 0, -a]; } };
  }
  const thermo = (groups) => { const tube = add(groups, M.cyl, { color: rgb('#e8f4ff'), alpha: 0.35, spec: 1, shin: 100, shadow: false }), col = add(groups, M.cyl, { color: rgb('#ff2a2a'), emis: [0.7, 0.05, 0.05], shadow: false }); return { set(x, y, z, H, f) { tube.scale = [0.03, H, 0.03]; tube.pos = [x, y + H / 2, z]; const h = Math.max(0.02, H * clamp(f, 0, 1)); col.scale = [0.016, h, 0.016]; col.pos = [x, y + h / 2, z]; } }; };

  /* ================= ОРТАҚ ЦИЛИНДР (1-заң және цикл) ================= */
  const CY = [Gp.law, Gp.cyc], YB = TT + 0.22, NMOL = 56;
  const heater = add(CY, M.box, { color: rgb('#2c3340'), spec: 0.5 }), hglow = add(CY, M.box, { color: rgb('#ff5a1f'), emis: [1, 0.2, 0.05], shadow: false });
  const bath = add(CY, M.box, { color: [0.0, 0.25, 0.9], emis: [0.02, 0.07, 0.25], alpha: 0.3, shadow: false }), jacket = add(CY, M.box, { color: rgb('#e6d9a8'), alpha: 0.5, spec: 0.2, shadow: false });
  const glass = add(CY, M.box, { color: rgb('#dff1ff'), alpha: 0.13, spec: 1, shin: 100, shadow: false }), baseSlab = add(CY, M.box, { color: rgb('#3a404a'), spec: 0.4 });
  const piston = add(CY, M.box, { color: rgb('#8c96a6'), spec: 0.8, shin: 60 });
  const wts = [0, 1, 2].map(() => add(CY, M.cyl, { color: rgb('#3a404a'), spec: 0.5 })), pins = [0, 1].map(() => add(CY, M.box, { color: rgb('#e23a3a'), emis: [0.3, 0.02, 0.02], spec: 0.5 }));
  const dial = makeDial(CY), thC = thermo(CY), lP = lab(CY, 'f'), lV = lab(CY, 'v'), lT = lab(CY, 'sm');
  const mol = []; for (let i = 0; i < NMOL; i++) mol.push({ o: add(CY, M.sphere, { color: [1, 0.6, 0.2], emis: [0.3, 0.15, 0.05], spec: 0.7, shadow: false }), x: rnd(), y: rnd(), z: rnd(), vx: rnd() - 0.5, vy: rnd() - 0.5, vz: rnd() - 0.5 });
  function layCyl() {
    layTable(0, 4.2, 3.0); heater.scale = [1.3, 0.1, 1.3]; heater.pos = [0, TT + 0.05, 0]; hglow.scale = [1.1, 0.02, 1.1]; hglow.pos = [0, TT + 0.108, 0]; baseSlab.scale = [0.92, 0.05, 0.92]; baseSlab.pos = [0, YB - 0.045, 0];
    glass.scale = [0.86, 2.55, 0.86]; glass.pos = [0, YB + 1.275, 0]; dial.place(1.4, TT + 1.45, 0.0, 0.34); bath.scale = [1.35, 1.35, 1.35]; bath.pos = [0, YB + 0.62, 0]; jacket.scale = [0.96, 2.6, 0.96]; jacket.pos = [0, YB + 1.28, 0];
    lP.pos = [1.4, TT + 1.0, 0]; lV.pos = [0, YB - 0.2, 0.7]; lT.pos = [-1.55, TT + 0.7, 0];
  }
  /* kind: 'T','p','V','Q'; heat: Q>0 — қыздыру, Q<0 — суыту; H — газ биіктігі */
  function drawCyl(dt, t, st, kind, heat, H, pr, tf) {
    const topY = YB + H; piston.scale = [0.84, 0.08, 0.84]; piston.pos = [0, topY + 0.04, 0];
    wts.forEach((w, i) => { w.visible = kind === 'p'; w.scale = [0.36 - i * 0.07, 0.1, 0.36 - i * 0.07]; w.pos = [0, topY + 0.13 + i * 0.1, 0]; });
    pins.forEach((pn, i) => { pn.visible = kind === 'V'; pn.scale = i ? [0.05, 0.05, 1.12] : [1.12, 0.05, 0.05]; pn.pos = [0, topY + 0.11, 0]; });
    bath.visible = kind === 'T'; jacket.visible = kind === 'Q'; heater.visible = hglow.visible = kind === 'p' || kind === 'V';
    if (kind === 'T') { const h = heat > 0; bath.color = h ? [0.9, 0.18, 0.05] : [0.0, 0.25, 0.9]; bath.emis = h ? [0.3, 0.05, 0.02] : [0.02, 0.07, 0.25]; }
    const gl = clamp(0.5 + heat * 0.5, 0, 1), c = heatL(gl); hglow.color = heat === 0 ? [0.1, 0.1, 0.1] : c; hglow.emis = heat === 0 ? [0, 0, 0] : c.map((x) => x * 0.9);
    const sp = 0.25 * Math.sqrt(Math.max(st.T, 30) / 300), cc = heatL(clamp((st.T - 150) / 900, 0, 1));
    mol.forEach((m) => {
      const n = Math.hypot(m.vx, m.vy, m.vz) || 1; m.x += m.vx / n * sp * dt * 1.4; m.y += m.vy / n * sp * dt * 1.4 / Math.max(0.4, H); m.z += m.vz / n * sp * dt * 1.4;
      if (m.x > 1) { m.x = 1; m.vx = -Math.abs(m.vx); } if (m.x < 0) { m.x = 0; m.vx = Math.abs(m.vx); } if (m.z > 1) { m.z = 1; m.vz = -Math.abs(m.vz); } if (m.z < 0) { m.z = 0; m.vz = Math.abs(m.vz); } if (m.y > 1) { m.y = 1; m.vy = -Math.abs(m.vy); } if (m.y < 0) { m.y = 0; m.vy = Math.abs(m.vy); }
      m.o.pos = [(m.x - 0.5) * 0.74, YB + 0.05 + m.y * (H - 0.08), (m.z - 0.5) * 0.74]; m.o.scale = [0.04, 0.04, 0.04]; m.o.color = cc; m.o.emis = cc.map((x) => x * 0.55);
    });
    dial.set(st.p, pr[0], pr[1]); thC.set(-1.5, TT + 0.05, 0.65, 1.7, tf);
    lP.set(`p = ${fmt(st.p / 1e3, st.p > 1e6 ? 0 : 1)} кПа`); lV.set(`V = ${fmt(st.V * 1e3, 2)} л`); lT.set(`T = ${fmt(st.T, 0)} К = ${fmt(st.T - 273.15, 0)} °C`);
  }

  /* ================= 1. БІРІНШІ ЗАҢ ================= */
  const PL1 = { proc: 'T', i: 3, nu: 1, T1: 300, p1: 100, r: { T: 1, p: 1, V: 1, Q: 1 }, auto: false, ph: 0 };
  const s1 = () => T.state(PL1.nu, PL1.T1, PL1.nu * R * PL1.T1 / (PL1.p1 * 1e3));
  const xOf = (s) => { const r = PL1.r[PL1.proc]; return PL1.proc === 'T' || PL1.proc === 'Q' ? r * s.V : r * s.T; };
  const legNow = () => { const s = s1(); return T.leg(PL1.proc, s, xOf(s), PL1.i); };
  const heatSign = (L) => (Math.abs(L.Q) < 1e-6 * Math.abs(L.W + 1) ? 0 : Math.sign(L.Q));

  /* ================= 2. ЦИКЛ ================= */
  const PC = { kind: 'carnot', Tmax: 600, Tmin: 300, r: 8, rc: 2, rV: 2.5, rp: 2, speed: 0.12, u: 0, play: true, nu: 0.1 }, KN = { carnot: 'Карно', otto: 'Отто (бензин қозғалтқышы)', diesel: 'Дизель', rect: 'Төртбұрыш' }, IC = 5;
  let cycCache = null, cycKey = '';
  const cycOpts = () => { const V1 = 0.002; return PC.kind === 'carnot' ? { nu: PC.nu, Th: PC.Tmax, Tc: PC.Tmin, V1, rV: PC.rV } : PC.kind === 'otto' ? { nu: PC.nu, T1: PC.Tmin, V1, r: PC.r, T3: Math.max(PC.Tmax, PC.Tmin * Math.pow(PC.r, T.gamma(IC) - 1) * 1.25) } : PC.kind === 'diesel' ? { nu: PC.nu, T1: PC.Tmin, V1, r: PC.r, rc: PC.rc } : { nu: PC.nu, T1: PC.Tmin, V1, rp: PC.rp, rV: PC.rV }; };
  function cycle() {
    const key = JSON.stringify([PC.kind, cycOpts()]); if (key === cycKey && cycCache) return cycCache; cycKey = key; const c = T.cycle(PC.kind, cycOpts(), IC);
    let S0 = 0, Vmax = 0, Smin = 1e9, Smax = -1e9, pmin = 1e12, pmax = 0; c.legs.forEach((L) => { L.Sarr = L.pts.map((q) => S0 + T.dSstate(IC, L.s1, q)); S0 += L.dS; Vmax = Math.max(Vmax, ...L.pts.map((q) => q.V)); L.Sarr.forEach((v) => { Smin = Math.min(Smin, v); Smax = Math.max(Smax, v); }); L.pts.forEach((q) => { pmin = Math.min(pmin, q.p); pmax = Math.max(pmax, q.p); }); });
    c.Vmax = Vmax; c.Smin = Smin; c.Smax = Smax; c.pmin = pmin; c.pmax = pmax; cycCache = c; return c;
  }
  function cycPos(c, u) { const f = (u % 1) * 4, li = Math.min(3, Math.floor(f)), L = c.legs[li], k = (f - li) * (L.pts.length - 1), k0 = Math.floor(k), k1 = Math.min(L.pts.length - 1, k0 + 1), w = k - k0, a = L.pts[k0], b = L.pts[k1]; return { st: { p: a.p + (b.p - a.p) * w, V: a.V + (b.V - a.V) * w, T: a.T + (b.T - a.T) * w }, li, L, k, S: L.Sarr[k0] + (L.Sarr[k1] - L.Sarr[k0]) * w }; }
  function cumul(c, u) {                                                          // қазірге дейінгі Q_кіру, Q_шығу, W
    const f = (u % 1) * 4, li = Math.min(3, Math.floor(f)); let Qin = 0, Qout = 0, W = 0;
    for (let j = 0; j < li; j++) { const L = c.legs[j]; W += L.W; if (L.Q > 0) Qin += L.Q; else Qout += L.Q; }
    const L = c.legs[li], kk = Math.round((f - li) * (L.pts.length - 1)), part = L.pts.slice(0, kk + 1), w = T.workNum(part), dUp = L.s1.nu * T.cv(IC) * (L.pts[kk].T - L.s1.T), q = dUp + w; W += w; if (q > 0) Qin += q; else Qout += q; return { Qin, Qout, W };
  }
  const etaForm = (c) => { const g = T.gamma(IC); return PC.kind === 'carnot' ? 1 - PC.Tmin / PC.Tmax : PC.kind === 'otto' ? 1 - Math.pow(PC.r, 1 - g) : PC.kind === 'diesel' ? 1 - (Math.pow(PC.rc, g) - 1) / (g * Math.pow(PC.r, g - 1) * (PC.rc - 1)) : NaN; };

  /* ================= 3. ЭНТРОПИЯ ================= */
  const PE = { sub: 'gas', N: 40, part: true, speed: 1, m1: 1, T1: 80, m2: 1, T2: 10, ts: 150 }, GCOND = 40;
  const boxW = 2.4, boxH = 1.25, boxD = 0.95, bx0 = -boxW / 2;
  const boxG = add([Gp.gas], M.box, { color: rgb('#dff1ff'), alpha: 0.14, spec: 1, shin: 100, shadow: false }), partM = add([Gp.gas], M.box, { color: rgb('#59606c'), spec: 0.6 }), baseG = add([Gp.gas], M.box, { color: rgb('#3a404a'), spec: 0.4 });
  const bl = []; for (let i = 0; i < 200; i++) bl.push({ o: add([Gp.gas], M.sphere, { color: [1, 0.6, 0.2], emis: [0.3, 0.15, 0.05], spec: 0.7, shadow: false }), y: rnd(), z: rnd(), vy: (rnd() - 0.5) * 1.2, vz: (rnd() - 0.5) * 1.2 });
  const lG1 = lab([Gp.gas], 'f'), lG2 = lab([Gp.gas], 'v'), lG3 = lab([Gp.gas], 'sm');
  const blkA = add([Gp.heat], M.box, { color: [1, 0.3, 0.1], emis: [0.3, 0.05, 0.02], alpha: 0.9, spec: 0.6, shin: 50 }), blkB = add([Gp.heat], M.box, { color: [0, 0.3, 1], emis: [0.02, 0.07, 0.25], alpha: 0.9, spec: 0.6, shin: 50 });
  const arS = add([Gp.heat], M.cyl, { color: rgb('#ffcf33'), emis: [0.6, 0.45, 0.05], shadow: false }), arH = add([Gp.heat], M.cone, { color: rgb('#ffcf33'), emis: [0.6, 0.45, 0.05], shadow: false });
  const thA = thermo([Gp.heat]), thB = thermo([Gp.heat]), lH1 = lab([Gp.heat], 'f'), lH2 = lab([Gp.heat], 'f'), lH3 = lab([Gp.heat], 'v'), lH4 = lab([Gp.heat], 'sm');
  let box = null, histG = [], gT = 0, cs = null, histH = [], hAcc = 0;
  const initGas = () => { box = T.createBox(PE.N, 17 + PE.N); histG = []; gT = 0; PE.part = true; for (let k = 0; k < 300; k++) T.boxStep(box, 0.02, true); gT = 0; box.t = 0; };
  const initHeat = () => { const C1 = PE.m1 * 4186, C2 = PE.m2 * 4186; cs = { T1: PE.T1 + 273.15, T2: PE.T2 + 273.15, C1, C2, S: 0, Q: 0, t: 0 }; histH = []; hAcc = 0; };
  const sizeOf = (m) => 0.72 * Math.cbrt(m);
  function layGas() { layTable(0, 4.2, 3.0); const y = TT + 0.05; baseG.scale = [boxW + 0.1, 0.05, boxD + 0.1]; baseG.pos = [0, y + 0.025, 0]; boxG.scale = [boxW, boxH, boxD]; boxG.pos = [0, y + 0.05 + boxH / 2, 0]; lG1.pos = [0, y + boxH + 0.72, 0]; lG2.pos = [0, y + boxH + 0.26, 0]; lG3.pos = [0, y + boxH + 0.5, 0]; }
  function updGas(dt, t) {
    const y = TT + 0.075; partM.visible = PE.part; partM.scale = [0.03, boxH, boxD]; partM.pos = [0, y + boxH / 2, 0];
    let sub = PE.speed * dt * 1.0; const steps = Math.max(1, Math.ceil(sub / 0.02)); for (let k = 0; k < steps; k++) T.boxStep(box, sub / steps, PE.part); gT += sub;
    const N = box.N, nl = T.countLeft(box); if (frameN % 4 === 0) { histG.push([gT, nl, PE.part ? 0 : 1]); if (histG.length > 600) histG.shift(); }
    for (let i = 0; i < 200; i++) {
      const b = bl[i]; if (i >= N) { b.o.visible = false; continue; } b.o.visible = true; b.y += b.vy * dt * PE.speed * 0.5; b.z += b.vz * dt * PE.speed * 0.5; if (b.y > 1) { b.y = 1; b.vy = -Math.abs(b.vy); } if (b.y < 0) { b.y = 0; b.vy = Math.abs(b.vy); } if (b.z > 1) { b.z = 1; b.vz = -Math.abs(b.vz); } if (b.z < 0) { b.z = 0; b.vz = Math.abs(b.vz); }
      const left = box.x[i] < 0.5, r = N > 120 ? 0.035 : 0.05; b.o.scale = [r, r, r]; b.o.pos = [bx0 + box.x[i] * boxW, y + 0.06 + b.y * (boxH - 0.12), (b.z - 0.5) * (boxD - 0.1)]; b.o.color = left ? [1, 0.55, 0.12] : [0.15, 0.75, 1]; b.o.emis = left ? [0.4, 0.2, 0.04] : [0.04, 0.25, 0.4];
    }
    lG1.set(PE.part ? 'Перегородка бар: барлық молекула сол жақта' : 'Перегородка алынды: газ бүкіл көлемге таралады'); lG2.set(`сол жақта n = ${nl}, оң жақта ${N - nl} (N = ${N})`); lG3.set(`S = k ln W = k ln C(N, n_сол) = ${fmt(T.lnC(N, nl), 2)} k`);
  }
  function layHeat() { layTable(0, 4.4, 3.0); lH1.pos = [-0.9, TT + 1.55, 0]; lH2.pos = [0.9, TT + 1.55, 0]; lH3.pos = [0, TT + 2.0, 0]; lH4.pos = [0, TT - 0.12, 0.9]; }
  function updHeat(dt, t) {
    const sub = dt * PE.ts, n = Math.max(1, Math.ceil(sub / 0.5)); for (let k = 0; k < n; k++) T.conductionStep(cs, sub / n, GCOND); hAcc += sub; if (hAcc > 0.3 * Math.max(1, PE.ts / 20)) { hAcc = 0; histH.push([cs.t, cs.T1 - 273.15, cs.T2 - 273.15, cs.S]); if (histH.length > 1500) histH.shift(); }
    const sA = sizeOf(PE.m1), sB = sizeOf(PE.m2), y = TT; blkA.scale = [sA, sA, sA]; blkA.pos = [-sA / 2 - 0.01, y + sA / 2, 0]; blkB.scale = [sB, sB, sB]; blkB.pos = [sB / 2 + 0.01, y + sB / 2, 0];
    const ca = heatL(clamp((cs.T1 - 273.15) / 100, 0, 1)), cb = heatL(clamp((cs.T2 - 273.15) / 100, 0, 1)); blkA.color = ca; blkA.emis = ca.map((v) => v * 0.45); blkB.color = cb; blkB.emis = cb.map((v) => v * 0.45);
    const q = GCOND * (cs.T1 - cs.T2), th = 0.03 + 0.1 * Math.sqrt(clamp(q / 2400, 0, 1)), ay = y + Math.max(sA, sB) + 0.35; arS.scale = [th * 0.6, 0.5, th * 0.6]; arS.euler = [0, 0, -Math.PI / 2]; arS.pos = [-0.12, ay, 0]; arH.scale = [th * 1.6, 0.2, th * 1.6]; arH.euler = [0, 0, -Math.PI / 2]; arH.pos = [0.25, ay, 0]; arS.visible = arH.visible = q > 20;
    thA.set(-sA - 0.2, y, 0.3, 1.1, (cs.T1 - 273.15) / 100); thB.set(sB + 0.2, y, 0.3, 1.1, (cs.T2 - 273.15) / 100);
    lH1.pos = [-sA / 2, y + sA + 0.15, 0]; lH2.pos = [sB / 2, y + sB + 0.15, 0]; lH1.set(`${fmt(cs.T1 - 273.15, 1)} °C`); lH2.set(`${fmt(cs.T2 - 273.15, 1)} °C`); lH3.pos = [0, ay + 0.35, 0]; lH3.set(q > 20 ? `Q: ыстық → суық · P = ${fmt(q, 0)} Вт` : 'жылулық тепе-теңдік'); lH4.set(`ΔS_жалпы = ${fmt(cs.S, 2)} Дж/К (өседі)`);
  }

  /* ================= 2D графиктер ================= */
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
  const pLaw = plotBox('p–V және энергия балансы', lg('#ff8a1f', 'процесс') + lg('#2f8bff', 'изотерма') + lg('#a05cff', 'адиабата') + lg('#17b26a', 'W'), 520, 176);
  const pCyc = plotBox('Цикл: p–V және T–S', lg('#ff4b3a', 'Q алынады') + lg('#2f8bff', 'Q беріледі') + lg('#a05cff', 'адиабата') + lg('#17b26a', 'W = аудан'), 520, 190);
  const pGas = plotBox('Сол жақтағы молекулалар саны n(t)', lg('#2f8bff', 'n(t)') + lg('#ff8a1f', 'S/S_max · N') + '<span style="opacity:.8">▨ N/2 ± √N/2</span>', 430, 180), pHeat = plotBox('T(t) және S_жалпы(t)', lg('#ff5a2a', 'T ыстық') + lg('#2f8bff', 'T суық') + lg('#17b26a', 'S_жалпы'), 430, 180);
  const colLeg = { T: '#2f8bff', p: '#ff8a1f', V: '#ff8a1f', Q: '#a05cff' };
  function drawLaw() {
    const { cx, w, h } = pLaw, s = s1(), L = legNow(), i = PL1.i, kind = PL1.proc; cx.clearRect(0, 0, w, h);
    const p1 = s.p / 1e3, V1 = s.V * 1e3, pm = (kind === 'Q' ? 3.8 : kind === 'T' ? 2.6 : 2.2) * p1, Vm = 2.2 * V1, a = panel(cx, 0, 0, 290, h, 'V, л', 'p, кПа', 0, Vm, 0, pm, [0, Vm / 2, Vm], [0, pm / 2, pm]);
    const ref = (k) => { const pts = []; for (let v = 0.38; v <= 2.1; v += 0.04) { const q = T.proc(k, s, v * s.V, i); pts.push([q.V * 1e3, q.p / 1e3]); } return pts; };
    cx.save(); cx.beginPath(); cx.rect(a.X(0), a.Y(pm), a.X(Vm) - a.X(0), a.Y(0) - a.Y(pm)); cx.clip(); if (kind !== 'T') poly(cx, a, ref('T'), '#2f8bff', 1.2, [3, 3]); if (kind !== 'Q') poly(cx, a, ref('Q'), '#a05cff', 1.2, [3, 3]);
    const s2 = L.s2, trav = T.path(kind, s, kind === 'T' || kind === 'Q' ? s2.V : s2.T, i, 60), x = kind === 'T' || kind === 'Q' ? 2 : 2, full = T.path(kind, s, kind === 'T' || kind === 'Q' ? (PL1.r[kind] >= 1 ? 2 : 0.4) * s.V : (PL1.r[kind] >= 1 ? 2 : 0.5) * s.T, i, 60);
    cx.fillStyle = 'rgba(23,178,106,.35)'; cx.beginPath(); cx.moveTo(a.X(trav[0].V * 1e3), a.Y(0)); trav.forEach((q) => cx.lineTo(a.X(q.V * 1e3), a.Y(q.p / 1e3))); cx.lineTo(a.X(trav[trav.length - 1].V * 1e3), a.Y(0)); cx.closePath(); cx.fill();
    poly(cx, a, full.map((q) => [q.V * 1e3, q.p / 1e3]), dark() ? '#ffb15a' : '#e8580a', 1.1, [2, 3]); poly(cx, a, trav.map((q) => [q.V * 1e3, q.p / 1e3]), dark() ? '#ffb15a' : '#e8580a', 2.8); cx.restore();
    cx.fillStyle = '#ffe14d'; cx.strokeStyle = dark() ? '#fff' : '#222'; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(a.X(s2.V * 1e3), a.Y(s2.p / 1e3), 4.5, 0, TAU); cx.fill(); cx.stroke();
    /* энергия бағандары */
    const bx = 300, bw = 210, vals = [['Q', L.Q, '#ff8a1f'], ['ΔU', L.dU, '#a05cff'], ['W', L.W, '#17b26a']], mx = Math.max(1, ...vals.map((v) => Math.abs(v[1]))), y0 = 18 + (h - 18 - 22) / 2, hh = (h - 18 - 22) / 2 - 12, css = PL.Theme.css;
    cx.strokeStyle = css('--line'); cx.beginPath(); cx.moveTo(bx, y0); cx.lineTo(bx + bw, y0); cx.stroke(); cx.font = '10px system-ui'; cx.fillStyle = css('--mut'); cx.textAlign = 'left'; cx.fillText('Q = ΔU + W', bx + 2, 12);
    vals.forEach(([nm, v, col], k) => { const x = bx + 14 + k * 64, bh = (Math.abs(v) / mx) * hh; cx.fillStyle = col; cx.fillRect(x, v >= 0 ? y0 - bh : y0, 44, Math.max(1, bh)); cx.fillStyle = css('--txt'); cx.textAlign = 'center'; cx.fillText(`${fmt(v, 0)}`, x + 22, v >= 0 ? y0 - bh - 3 : y0 + bh + 11); cx.fillStyle = css('--mut'); cx.fillText(nm, x + 22, h - 6); });
  }
  function drawCyc() {
    const { cx, w, h } = pCyc, c = cycle(), cp = cycPos(c, PC.u); cx.clearRect(0, 0, w, h);
    const Vm = c.Vmax * 1e3 * 1.08, pm = c.pmax / 1e3 * 1.1, a = panel(cx, 0, 0, 262, h, 'V, л', 'p, кПа', 0, Vm, 0, pm, [0, Vm / 2, Vm], [0, pm / 2, pm]), Sm0 = c.Smin, Sm1 = c.Smax, Tm = c.Tmax * 1.1, Tn = 0, dS = (Sm1 - Sm0) || 1, b = panel(cx, 266, 0, 252, h, 'S, Дж/К', 'T, К', Sm0 - 0.05 * dS, Sm1 + 0.05 * dS, Tn, Tm, [], [0, Tm / 2, Tm].map((v) => Math.round(v)));
    const lcol = (L) => (L.kind === 'Q' ? '#a05cff' : L.Q > 0 ? '#ff4b3a' : '#2f8bff');
    cx.fillStyle = 'rgba(23,178,106,.28)'; cx.beginPath(); let first = true; c.legs.forEach((L) => L.pts.forEach((q) => { const X = a.X(q.V * 1e3), Y = a.Y(q.p / 1e3); if (first) { cx.moveTo(X, Y); first = false; } else cx.lineTo(X, Y); })); cx.closePath(); cx.fill();
    cx.fillStyle = 'rgba(23,178,106,.28)'; cx.beginPath(); first = true; c.legs.forEach((L) => L.pts.forEach((q, k) => { const X = b.X(L.Sarr[k]), Y = b.Y(q.T); if (first) { cx.moveTo(X, Y); first = false; } else cx.lineTo(X, Y); })); cx.closePath(); cx.fill();
    c.legs.forEach((L) => { poly(cx, a, L.pts.map((q) => [q.V * 1e3, q.p / 1e3]), lcol(L), 2.6); poly(cx, b, L.pts.map((q, k) => [L.Sarr[k], q.T]), lcol(L), 2.6); });
    [[a, cp.st.V * 1e3, cp.st.p / 1e3], [b, cp.S, cp.st.T]].forEach(([ax, x, y]) => { cx.fillStyle = '#ffe14d'; cx.strokeStyle = dark() ? '#fff' : '#222'; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(ax.X(x), ax.Y(y), 4.8, 0, TAU); cx.fill(); cx.stroke(); });
    cx.fillStyle = PL.Theme.css('--mut'); cx.font = '9px system-ui'; cx.textAlign = 'center'; cx.fillText('1', a.X(c.legs[0].pts[0].V * 1e3) - 6, a.Y(c.legs[0].pts[0].p / 1e3) + 11); c.legs.forEach((L, k) => { const q = L.pts[L.pts.length - 1]; cx.fillText(String(((k + 1) % 4) + 1), a.X(q.V * 1e3) + 8, a.Y(q.p / 1e3) - 4); });
  }
  function drawGas() {
    const { cx, w, h } = pGas, N = box.N, css = PL.Theme.css; cx.clearRect(0, 0, w, h); const a2 = panel(cx, 0, 0, w, h, '', 'n (сол)', 0, 1, 0, N, [], [0, Math.round(N / 2), N]);
    const sg = Math.sqrt(N) / 2; cx.fillStyle = 'rgba(141,153,168,.22)'; cx.fillRect(a2.X(0), a2.Y(N / 2 + sg), a2.X(1) - a2.X(0), a2.Y(N / 2 - sg) - a2.Y(N / 2 + sg)); cx.strokeStyle = '#8d99a8'; cx.setLineDash([4, 3]); cx.beginPath(); cx.moveTo(a2.X(0), a2.Y(N / 2)); cx.lineTo(a2.X(1), a2.Y(N / 2)); cx.stroke(); cx.setLineDash([]);
    if (histG.length > 1) { const t0 = histG[0][0], t1 = histG[histG.length - 1][0] || 1, tt = (t) => (t - t0) / Math.max(1e-6, t1 - t0), Smax = T.lnC(N, Math.floor(N / 2)); poly(cx, a2, histG.map(([t, n]) => [tt(t), n]), '#2f8bff', 2); poly(cx, a2, histG.map(([t, n]) => [tt(t), (T.lnC(N, n) / Smax) * N]), dark() ? '#ffb15a' : '#e8580a', 1.8, [5, 3]); }
  }
  function drawHeat() {
    const { cx, w, h } = pHeat, tm = Math.max(10, cs.t * 1.05), Tmax = Math.max(PE.T1, PE.T2) + 5, css = PL.Theme.css; cx.clearRect(0, 0, w, h); const a2 = panel(cx, 0, 0, w, h, 't, с', 'T, °C', 0, tm, 0, Tmax, [0, Math.round(tm / 2), Math.round(tm)], [0, Math.round(Tmax / 2), Math.round(Tmax)]);
    const cc = T.conduction(PE.m1, PE.T1 + 273.15, PE.m2, PE.T2 + 273.15); poly(cx, a2, [[0, cc.Tf - 273.15], [tm, cc.Tf - 273.15]], '#8d99a8', 1.2, [4, 3]); if (histH.length > 1) { poly(cx, a2, histH.map(([t, T1]) => [t, T1]), '#ff5a2a', 2.4); poly(cx, a2, histH.map(([t, , T2]) => [t, T2]), '#2f8bff', 2.4); const Sm = Math.max(1e-9, cc.dS); poly(cx, a2, histH.map(([t, , , S]) => [t, (S / Sm) * Tmax * 0.9]), '#17b26a', 2, [5, 3]); }
    cx.fillStyle = css('--mut'); cx.font = '9px system-ui'; cx.textAlign = 'right'; cx.fillText(`S_жалпы → ${fmt(cc.dS, 1)} Дж/К (жасыл, масштабпен)`, w - 8, 14);
  }

  /* ================= ИНТЕРФЕЙС ================= */
  const chipT = UI.chip(shell.hud, '', 'big'), chipS = UI.chip(shell.hud, '');
  const pnl = shell.panel, sM = UI.section(pnl, 'Тәжірибе');
  UI.segment(sM, [['law', '1-заң: Q = ΔU + W'], ['cyc', 'Цикл'], ['ent', '2-заң: энтропия']], P.mode, (k) => { P.mode = k; refresh(); });
  const sL = UI.section(pnl, 'Бірінші заң: газға жылу беру');
  const spp = document.createElement('div'); spp.className = 'ctl'; spp.innerHTML = '<div class="row"><span>Процесс</span></div>'; sL.append(spp);
  UI.segment(spp, [['T', 'Изотерма'], ['p', 'Изобара'], ['V', 'Изохора'], ['Q', 'Адиабата']], PL1.proc, (k) => { PL1.proc = k; setLawUI(); });
  const spg = document.createElement('div'); spg.className = 'ctl'; spg.innerHTML = '<div class="row"><span>Газ</span></div>'; sL.append(spg);
  UI.segment(spg, [['3', 'Бір атомды (i = 3)'], ['5', 'Екі атомды (i = 5)'], ['6', 'Көп атомды (i = 6)']], '3', (k) => { PL1.i = Number(k); });
  const slr = { T: UI.slider(sL, { label: 'Көлем V / V₁', min: 0.4, max: 2, step: 0.01, value: 1, digits: 2, onInput: (v) => { PL1.r.T = v; } }), p: UI.slider(sL, { label: 'Температура T / T₁', min: 0.5, max: 2, step: 0.01, value: 1, digits: 2, onInput: (v) => { PL1.r.p = v; } }), V: UI.slider(sL, { label: 'Температура T / T₁', min: 0.5, max: 2, step: 0.01, value: 1, digits: 2, onInput: (v) => { PL1.r.V = v; } }), Q: UI.slider(sL, { label: 'Көлем V / V₁', min: 0.4, max: 2, step: 0.01, value: 1, digits: 2, onInput: (v) => { PL1.r.Q = v; } }) };
  UI.toggle(sL, 'Автоматты түрде өзгерту', false, (v) => { PL1.auto = v; });
  UI.slider(sL, { label: 'Газ мөлшері ν', min: 0.5, max: 3, step: 0.5, value: PL1.nu, unit: 'моль', onInput: (v) => { PL1.nu = v; } });
  UI.slider(sL, { label: 'Бастапқы температура T₁', min: 250, max: 500, step: 10, value: PL1.T1, unit: 'К', onInput: (v) => { PL1.T1 = v; } });
  UI.slider(sL, { label: 'Бастапқы қысым p₁', min: 50, max: 300, step: 10, value: PL1.p1, unit: 'кПа', onInput: (v) => { PL1.p1 = v; } });
  UI.buttons(sL, [{ text: '↺ Бастапқы күйге', cls: 'pri', onClick: () => { ['T', 'p', 'V', 'Q'].forEach((k) => { PL1.r[k] = 1; slr[k].set(1, true); }); } }]);
  UI.note(sL, 'Q — газ алған жылу, ΔU — ішкі энергия өзгерісі, W — газ істеген жұмыс (p–V астындағы аудан). Изотермада ΔU = 0, изохорада W = 0, адиабатада Q = 0 (изоляция). Адиабата изотермадан тік: сығылғанда газ қызады, кеңейгенде суиды.');
  const sC = UI.section(pnl, 'Цикл');
  const sck = document.createElement('div'); sck.className = 'ctl'; sck.innerHTML = '<div class="row"><span>Цикл түрі</span></div>'; sC.append(sck);
  UI.segment(sck, [['carnot', 'Карно'], ['otto', 'Отто'], ['diesel', 'Дизель'], ['rect', 'Төртбұрыш']], PC.kind, (k) => { PC.kind = k; PC.u = 0; const d = { carnot: { Tmax: 600, rV: 2.5 }, otto: { Tmax: 1800, r: 8 }, diesel: { r: 18, rc: 2 }, rect: { rV: 2, rp: 2 } }[k]; Object.keys(d).forEach((q) => { PC[q] = d[q]; cSl[q].set(d[q], true); }); setCycUI(); });
  const cSl = { Tmax: UI.slider(sC, { label: 'Ең жоғары температура T_max', min: 500, max: 2200, step: 25, value: PC.Tmax, unit: 'К', onInput: (v) => { PC.Tmax = v; } }), Tmin: UI.slider(sC, { label: 'Ең төмен температура T_min', min: 250, max: 400, step: 10, value: PC.Tmin, unit: 'К', onInput: (v) => { PC.Tmin = v; } }), r: UI.slider(sC, { label: 'Сығу дәрежесі r = V₁/V₂', min: 3, max: 20, step: 0.5, value: PC.r, onInput: (v) => { PC.r = v; } }), rc: UI.slider(sC, { label: 'Жану дәрежесі ρ = V₃/V₂', min: 1.2, max: 3, step: 0.05, value: PC.rc, digits: 2, onInput: (v) => { PC.rc = v; } }), rV: UI.slider(sC, { label: 'Көлемнің өсуі', min: 1.3, max: 4, step: 0.1, value: PC.rV, digits: 1, onInput: (v) => { PC.rV = v; } }), rp: UI.slider(sC, { label: 'Қысымның өсуі p₂/p₁', min: 1.3, max: 3, step: 0.1, value: PC.rp, digits: 1, onInput: (v) => { PC.rp = v; } }) };
  UI.slider(sC, { label: 'Цикл жылдамдығы', min: 0.02, max: 0.5, step: 0.01, value: PC.speed, digits: 2, unit: 'цикл/с', onInput: (v) => { PC.speed = v; } });
  UI.toggle(sC, 'Анимация', true, (v) => { PC.play = v; });
  UI.note(sC, 'Цикл ауданы p–V жазықтығында жұмысқа тең: W = ∮p dV = Q_кіру − |Q_шығу|. T–S жазықтығында аудан — таза жылу. ПӘК η = W/Q_кіру әрдайым Карно шегінен кіші: η ≤ 1 − T_min/T_max.');
  const sE = UI.section(pnl, 'Қайтымсыздық және энтропия');
  const sess = document.createElement('div'); sess.className = 'ctl'; sess.innerHTML = '<div class="row"><span>Тәжірибе</span></div>'; sE.append(sess);
  UI.segment(sess, [['gas', 'Газдың бос кеңеюі'], ['heat', 'Жылу өткізу']], PE.sub, (k) => { PE.sub = k; refresh(); });
  const eG = document.createElement('div'); sE.append(eG); const eH = document.createElement('div'); sE.append(eH);
  UI.slider(eG, { label: 'Молекула саны N', min: 4, max: 200, step: 2, value: PE.N, onInput: (v) => { PE.N = v; initGas(); } });
  UI.slider(eG, { label: 'Уақыт жылдамдығы', min: 0.2, max: 4, step: 0.1, value: PE.speed, digits: 1, unit: '×', onInput: (v) => { PE.speed = v; } });
  UI.buttons(eG, [{ text: '▯ Перегородканы алу', cls: 'pri', onClick: () => { PE.part = false; } }, { text: '▮ Перегородканы қою', onClick: () => { PE.part = true; } }, { text: '↺ Басынан', onClick: () => initGas() }]);
  UI.note(eG, 'Алғашқыда барлық молекула сол жақта (W = 1 күй). Перегородка алынғанда молекулалар өздігінен таралады: S = k ln W өседі. Кері процесс (бәрі қайта бір жақта) заңға қайшы емес, бірақ ықтималдығы 2^(−N): N = 4 болса жиі кездеседі, N = 100 болса — ешқашан.');
  UI.slider(eH, { label: 'Ыстық дененің массасы (су)', min: 0.2, max: 2, step: 0.1, value: PE.m1, unit: 'кг', onInput: (v) => { PE.m1 = v; initHeat(); } });
  UI.slider(eH, { label: 'Ыстық дененің температурасы', min: 40, max: 100, step: 1, value: PE.T1, unit: '°C', onInput: (v) => { PE.T1 = v; initHeat(); } });
  UI.slider(eH, { label: 'Суық дененің массасы (су)', min: 0.2, max: 2, step: 0.1, value: PE.m2, unit: 'кг', onInput: (v) => { PE.m2 = v; initHeat(); } });
  UI.slider(eH, { label: 'Суық дененің температурасы', min: 0, max: 30, step: 1, value: PE.T2, unit: '°C', onInput: (v) => { PE.T2 = v; initHeat(); } });
  UI.slider(eH, { label: 'Уақыт масштабы', min: 5, max: 600, step: 5, value: PE.ts, unit: '×', onInput: (v) => { PE.ts = v; } });
  UI.buttons(eH, [{ text: '↺ Қайта бастау', cls: 'pri', onClick: () => initHeat() }]);
  UI.note(eH, 'Жылу өздігінен тек ыстықтан суыққа ағады. Бұл кезде ыстық дененің энтропиясы азаяды (−Q/T₁), суықтікі артады (+Q/T₂), ал қосынды әрдайым оң: ΔS = Q(1/T₂ − 1/T₁) > 0. Қайтымды процесте ғана ΔS = 0.');
  const sTT = UI.section(pnl, 'Теория'), roT = UI.readout(sTT, [['a', '', ''], ['b', '', '', true], ['c', '', ''], ['d', '', ''], ['e', '', '']]);
  const sXX = UI.section(pnl, 'Тексеру'), roX = UI.readout(sXX, [['a', '', ''], ['b', '', '', true], ['c', '', ''], ['d', '', ''], ['e', '', '']]);
  const rowLab = (ro, labels) => { Object.keys(ro.cells).forEach((k, i) => { const td = ro.cells[k].parentElement.previousSibling; td.textContent = labels[i] || ''; ro.cells[k].parentElement.parentElement.style.display = labels[i] ? '' : 'none'; }); };
  UI.theory(pnl, 'Формулалар мен идея', `
    <p><b>Ішкі энергия</b> идеал газда тек температураға тәуелді: <span class="fm">U = (i/2) νRT</span> (i — еркіндік дәрежесі: бір атомды 3, екі атомды 5). Газды қыздырсақ, U өседі.</p>
    <p><b>Термодинамиканың 1-заңы:</b> газға берілген жылу ішкі энергияны өзгертіп, газ жұмыс істеуге жұмсалады: <span class="fm">Q = ΔU + W</span>, мұндағы W = ∫p dV. Изохорада W = 0, Q = (i/2)νRΔT; изобарада W = pΔV = νRΔT, Q = ((i+2)/2)νRΔT; изотермада ΔU = 0, Q = W = νRT ln(V₂/V₁).</p>
    <p><b>Адиабата</b> — жылу алмасусыз (Q = 0) процесс: <span class="fm">pV^γ = const</span>, <span class="fm">TV^(γ−1) = const</span>, γ = (i+2)/i. Жұмыс <span class="fm">W = −ΔU = (p₁V₁ − p₂V₂)/(γ−1)</span>. Адиабата p–V-да изотермадан γ есе тік: сығылғанда газ қызады (дизельде жанармай осылай тұтанады).</p>
    <p><b>Цикл</b> — газ бастапқы күйге оралатын процестер тізбегі. Бір цикл бойы ΔU = 0, сондықтан W = Q_кіру − |Q_шығу|; η = W/Q_кіру. Отто циклі: <span class="fm">η = 1 − r^(1−γ)</span>; Дизель: <span class="fm">η = 1 − (ρ^γ − 1)/(γ r^(γ−1)(ρ − 1))</span>; Карно: <span class="fm">η = 1 − T_min/T_max</span>.</p>
    <p><b>2-заң:</b> жылу өздігінен ыстықтан суыққа ғана ауысады; ПӘК-і 100 %-дық қозғалтқыш жоқ. Энтропия <span class="fm">dS = δQ/T</span> (қайтымды процесте); оқшауланған жүйеде S кемімейді: ΔS ≥ 0. Статистикалық мағынасы: <span class="fm">S = k ln W</span>, W — берілген макрокүйдің микрокүйлер саны. Газдың бос кеңеюінде ΔS = νR ln(V₂/V₁) > 0.</p>`);

  function setLawUI() { Object.keys(slr).forEach((k) => { slr[k].el.style.display = PL1.proc === k ? '' : 'none'; }); PL1.ph = 0; }
  function setCycUI() { const sh = { carnot: ['Tmax', 'Tmin', 'rV'], otto: ['Tmax', 'Tmin', 'r'], diesel: ['Tmin', 'r', 'rc'], rect: ['Tmin', 'rV', 'rp'] }[PC.kind]; Object.keys(cSl).forEach((k) => { cSl[k].el.style.display = sh.includes(k) ? '' : 'none'; }); }
  function refresh() {
    const m = P.mode, sub = PE.sub; Object.keys(Gp).forEach((k) => Gp[k].forEach((o) => { o.visible = false; })); Gp.common.forEach((o) => { o.visible = true; });
    if (m === 'ent') Gp[sub].forEach((o) => { o.visible = true; }); else Gp[m].forEach((o) => { o.visible = true; });
    sL.style.display = m === 'law' ? '' : 'none'; sC.style.display = m === 'cyc' ? '' : 'none'; sE.style.display = m === 'ent' ? '' : 'none'; eG.style.display = sub === 'gas' ? '' : 'none'; eH.style.display = sub === 'heat' ? '' : 'none';
    pLaw.box.style.display = m === 'law' ? '' : 'none'; pCyc.box.style.display = m === 'cyc' ? '' : 'none'; pGas.box.style.display = m === 'ent' && sub === 'gas' ? '' : 'none'; pHeat.box.style.display = m === 'ent' && sub === 'heat' ? '' : 'none';
    if (m === 'law') { layCyl(); setLawUI(); frame(-1.0, TT + 0.7, 3.3, 2.3, 0.2, 0.16); rowLab(roT, ['p, V, T (қазір)', 'Q = ΔU + W, Дж', 'W = ∫p dV, Дж', 'ΔU = (i/2)νRΔT, Дж', 'ΔS = νc_v ln(T₂/T₁) + νR ln(V₂/V₁), Дж/К']); rowLab(roX, ['W (p–V графигінің ауданы, сандық), Дж', 'Q − (ΔU + W) (0 болуы керек)', 'pV^γ (адиабатада тұрақты)', 'ΔS = ∫dQ/T (сандық), Дж/К', 'γ = (i+2)/i']); }
    if (m === 'cyc') { layCyl(); setCycUI(); frame(-1.0, TT + 0.7, 3.3, 2.3, 0.2, 0.16); rowLab(roT, ['Q_кіру (қыздырғыштан), Дж', 'Q_шығу (суытқышқа), Дж', 'W = Q_кіру − |Q_шығу|, Дж', 'η = W/Q_кіру', 'η_Карно = 1 − T_min/T_max']); rowLab(roX, ['W = цикл ауданы ∮p dV (сандық), Дж', 'ΣΔU (цикл бойы)', 'ΣΔS (цикл бойы), Дж/К', 'η / η_Карно', 'η (формула, цикл түріне сай)']); }
    if (m === 'ent' && sub === 'gas') { layGas(); frame(-0.9, TT + 0.35, 2.6, 1.7, 0.12, 0.22); rowLab(roT, ['N · n_сол · n_оң', 'W = C(N, n_сол) — микрокүй саны', 'S = k ln W, k бірлігінде', 'S_max = k ln C(N, N/2) · ΔS_бос кеңею = N k ln 2', 'ΔS (1 моль) = R ln 2, Дж/К']); rowLab(roX, ['орташа n = N/2 (тепе-теңдік)', 'ауытқу σ = √N/2', 'барлығы бір жақта: ықтималдық 2^(−N)', 'бұл күйде тұру уақыты, %', '']); }
    if (m === 'ent' && sub === 'heat') { layHeat(); frame(-0.7, TT + 0.2, 2.5, 1.5, 0.1, 0.22); rowLab(roT, ['T_f = (m₁T₁ + m₂T₂)/(m₁ + m₂), °C', 'Q = c m₁(T₁ − T_f), кДж', 'ΔS_ыстық = −… (азаяды), Дж/К', 'ΔS_суық (артады), Дж/К', 'ΔS_жалпы = Q(1/T₂ − 1/T₁) > 0, Дж/К']); rowLab(roX, ['қазір T_ыстық, °C', 'қазір T_суық, °C', 'берілген жылу ∫P dt, кДж', 'S_жалпы (∫dQ(1/T₂ − 1/T₁)), Дж/К', 'керісінше процесс ΔS, Дж/К (мүмкін емес)']); }
    eng.snapCamera();
  }

  let frameN = 0;
  eng.onFrame = (dt) => {
    dt = Math.min(dt, 0.05); frameN++; const m = P.mode, t = frameN / 60; eng.shadowCenter = [0, 0.8, 0]; eng.shadowRadius = 5;
    if (m === 'law') {
      if (PL1.auto) { PL1.ph += dt * 0.35; const f = 0.5 - 0.5 * Math.cos(PL1.ph), lo = PL1.proc === 'T' || PL1.proc === 'Q' ? 0.4 : 0.5, v = lo + (2 - lo) * f; PL1.r[PL1.proc] = v; slr[PL1.proc].set(v, true); }
      const s = s1(), L = legNow(), i = PL1.i, kind = PL1.proc, st = L.s2, H = 1.05 * st.V / s.V; drawCyl(dt, t, st, kind, heatSign(L), clamp(H, 0.25, 2.3), [1e4, 2e6], (st.T - 100) / 700); if (frameN % 3 === 0) drawLaw();
      const g = T.gamma(i), x = kind === 'T' || kind === 'Q' ? st.V : st.T, pts = T.path(kind, s, x, i, 4000), Wn = T.workNum(pts), Sn = T.entropyNum(kind, s, x, i, 4000);
      roT.set('a', `${fmt(st.p / 1e3, 1)} кПа · ${fmt(st.V * 1e3, 1)} л · ${fmt(st.T, 0)} К`); roT.set('b', `${fmt(L.Q, 0)} = ${fmt(L.dU, 0)} + ${fmt(L.W, 0)}`); roT.set('c', fmt(L.W, 0)); roT.set('d', fmt(L.dU, 0)); roT.set('e', fmt(L.dS, 3));
      roX.set('a', fmt(Wn, 0)); roX.set('b', (L.Q - L.dU - Wn).toExponential(1)); roX.set('c', kind === 'Q' ? `${fmt(st.p * Math.pow(st.V, g), 2)} (бастапқы ${fmt(s.p * Math.pow(s.V, g), 2)})` : '— (тек адиабатада)'); roX.set('d', fmt(Sn, 3)); roX.set('e', fmt(g, 3));
      chipT.set(`Q = <b>${fmt(L.Q, 0)}</b> Дж &nbsp; W = ${fmt(L.W, 0)} Дж`); chipS.set(`ΔU = ${fmt(L.dU, 0)} Дж · ${{ T: 'изотерма: ΔU = 0', p: 'изобара', V: 'изохора: W = 0', Q: 'адиабата: Q = 0' }[kind]}`);
    } else if (m === 'cyc') {
      if (PC.play) PC.u = (PC.u + dt * PC.speed) % 1; const c = cycle(), cp = cycPos(c, PC.u), cu = cumul(c, PC.u), L = cp.L, kind = L.kind, heat = kind === 'Q' ? 0 : Math.sign(L.Q) * 1;
      drawCyl(dt, t, cp.st, kind, heat, clamp(2.1 * cp.st.V / c.Vmax, 0.2, 2.3), [c.pmin * 0.5, c.pmax * 2], (cp.st.T - 100) / Math.max(700, c.Tmax * 0.9)); if (frameN % 3 === 0) drawCyc();
      const ef = etaForm(c); roT.set('a', fmt(c.Qin, 0)); roT.set('b', fmt(c.Qout, 0)); roT.set('c', fmt(c.W, 0)); roT.set('d', fmt(c.eta, 4)); roT.set('e', fmt(c.etaC, 4));
      roX.set('a', `${fmt(c.area, 0)} (≈ W)`); roX.set('b', (c.dU).toExponential(1)); roX.set('c', c.dS.toExponential(1)); roX.set('d', fmt(c.eta / c.etaC, 3)); roX.set('e', Number.isFinite(ef) ? fmt(ef, 4) : '—');
      chipT.set(`${KN[PC.kind]} &nbsp; η = <b>${fmt(c.eta * 100, 1)}</b> %`); chipS.set(`W = ${fmt(c.W, 0)} Дж · η_Карно = ${fmt(c.etaC * 100, 1)} % · бөлім ${cp.li + 1}: ${{ T: 'изотерма', p: 'изобара', V: 'изохора', Q: 'адиабата' }[kind]} (қазір Q = ${fmt(cu.Qin + cu.Qout, 0)} Дж, W = ${fmt(cu.W, 0)} Дж)`);
    } else if (PE.sub === 'gas') {
      updGas(dt, t); if (frameN % 3 === 0) drawGas(); const N = box.N, nl = T.countLeft(box), lw = T.lnC(N, nl), Smax = T.lnC(N, Math.floor(N / 2)), sg = Math.sqrt(N) / 2, hist = histG.filter((q) => q[2] === 1), meanN = hist.length ? hist.reduce((a, q) => a + q[1], 0) / hist.length : NaN, near = hist.length ? hist.filter((q) => q[1] === N || q[1] === 0).length / hist.length * 100 : 0;
      roT.set('a', `${N} · ${nl} · ${N - nl}`); roT.set('b', `10^${fmt(lw / Math.LN10, 2)}`); roT.set('c', fmt(lw, 2)); roT.set('d', `${fmt(Smax, 2)} · ${fmt(N * Math.LN2, 2)}`); roT.set('e', fmt(R * Math.LN2, 3));
      roX.set('a', Number.isFinite(meanN) ? `${fmt(meanN, 1)} (теория ${fmt(N / 2, 1)})` : '— (перегородканы алыңыз)'); roX.set('b', fmt(sg, 2)); roX.set('c', Math.pow(2, -N).toExponential(1)); roX.set('d', fmt(near, 1));
      chipT.set(`S = k ln W = <b>${fmt(lw, 2)}</b> k`); chipS.set(`n_сол = ${nl} / ${N} · ${PE.part ? 'перегородка бар' : 'перегородка алынған'}`);
    } else {
      updHeat(dt, t); if (frameN % 3 === 0) drawHeat(); const c = T.conduction(PE.m1, PE.T1 + 273.15, PE.m2, PE.T2 + 273.15), Tfc = c.Tf - 273.15;
      roT.set('a', fmt(Tfc, 2)); roT.set('b', fmt(c.Q / 1e3, 1)); roT.set('c', fmt(c.dS1, 1)); roT.set('d', fmt(c.dS2, 1)); roT.set('e', fmt(c.dS, 2));
      roX.set('a', fmt(cs.T1 - 273.15, 2)); roX.set('b', fmt(cs.T2 - 273.15, 2)); roX.set('c', fmt(cs.Q / 1e3, 1)); roX.set('d', fmt(cs.S, 2)); roX.set('e', fmt(-c.dS, 2));
      chipT.set(`ΔS<sub>жалпы</sub> = <b>${fmt(cs.S, 2)}</b> Дж/К`); chipS.set(`T₁ = ${fmt(cs.T1 - 273.15, 1)} °C · T₂ = ${fmt(cs.T2 - 273.15, 1)} °C · тепе-теңдік ${fmt(Tfc, 1)} °C`);
    }
  };
  initGas(); initHeat(); setLawUI(); setCycUI();
  window.__th = { P, PL1, PC, PE, T, cycle, legNow, get box() { return box; }, get cs() { return cs; }, setMode(m, sub) { P.mode = m; if (sub) PE.sub = sub; refresh(); }, refresh, initGas, initHeat };
  refresh(); eng.start();
})();
