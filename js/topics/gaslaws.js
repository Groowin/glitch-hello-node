/* Тақырып: Идеал газ және газ заңдары — поршенді цилиндр (изотерма / изобара / изохора, p–V, p–T, V–T графиктері, жұмыс),
   Менделеев–Клапейрон теңдеуі (массасы, қоспа, Дальтон, нақты газ), Гей-Люссак тәжірибесі және абсолют нөл.
   Макро: PL.X_gaslaws. Микро: PL.X_thermal_motion (нүктелік молекулалардың серпімді соқтығысы, поршень қабырғасы, термостат). */
(function () {
  'use strict';
  const { UI, Kit } = PL, G = PL.X_gaslaws, TM = PL.X_thermal_motion, fmt = UI.fmt, rgb = PL.rgb, TAU = 2 * Math.PI, R = G.R, KB = G.KB;
  const shell = UI.shell({ title: 'Идеал газ және газ заңдары', sub: 'pV = νRT · изопроцестер · p–V графигі · абсолют нөл · 10-сынып' });
  const eng = UI.boot(shell, { skyTop: [0.10, 0.34, 0.88], skyBot: [0.74, 0.88, 1.0], fogK: 0.0032 });
  window.__eng = eng;
  const M = Kit.meshes(eng), ground = Kit.ground(eng, M, 4000, '#46b35a'), scenery = Kit.natureAuto(eng, M, { seed: 20 });
  scenery.update(1, [0, 0, 0], { x0: -5, x1: 5, zFront: 4, zBack: -4 });
  const P = { mode: 'iso' }, TT = 0.62;
  const Gp = { iso: [], mc: [], abs: [], common: [] };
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

  /* ---- манометр (логарифмдік шкала 10 кПа … 2 МПа) ---- */
  function makeDial(groups) {
    const face = add(groups, M.cyl, { color: rgb('#f4f1e6'), spec: 0.3 }), rim = add(groups, M.cyl, { color: rgb('#59606c'), spec: 0.8 }), needle = add(groups, M.box, { color: rgb('#d11f2e'), emis: [0.4, 0.02, 0.04], shadow: false }), hub = add(groups, M.sphere, { color: rgb('#222'), spec: 0.5 });
    const ticks = []; for (let i = 0; i <= 8; i++) ticks.push(add(groups, M.box, { color: rgb('#222'), shadow: false }));
    return { face, rim, needle, hub, ticks, place(x, y, z, r) {
      face.scale = [r, 0.03, r]; face.pos = [x, y, z + 0.03]; face.euler = [Math.PI / 2, 0, 0]; rim.scale = [r * 1.12, 0.05, r * 1.12]; rim.pos = [x, y, z + 0.0]; rim.euler = [Math.PI / 2, 0, 0]; hub.scale = [0.025, 0.025, 0.025]; hub.pos = [x, y, z + 0.075];
      ticks.forEach((t, i) => { const a = (-135 + 270 * i / 8) * Math.PI / 180; t.scale = [0.012, r * 0.16, 0.01]; t.pos = [x + Math.sin(a) * r * 0.84, y + Math.cos(a) * r * 0.84, z + 0.065]; t.euler = [0, 0, -a]; }); this.c = [x, y, z + 0.08]; this.r = r;
    }, set(p) { const f = clamp(Math.log10(p / 1e4) / Math.log10(200), 0, 1), a = (-135 + 270 * f) * Math.PI / 180, L = this.r * 0.78; needle.scale = [0.016, L, 0.012]; needle.pos = [this.c[0] + Math.sin(a) * L / 2, this.c[1] + Math.cos(a) * L / 2, this.c[2]]; needle.euler = [0, 0, -a]; } };
  }
  const thermo = (groups) => { const tube = add(groups, M.cyl, { color: rgb('#e8f4ff'), alpha: 0.35, spec: 1, shin: 100, shadow: false }), col = add(groups, M.cyl, { color: rgb('#ff2a2a'), emis: [0.7, 0.05, 0.05], shadow: false }); return { tube, col, set(x, y, z, H, f) { tube.scale = [0.03, H, 0.03]; tube.pos = [x, y + H / 2, z]; const h = Math.max(0.02, H * clamp(f, 0, 1)); col.scale = [0.016, h, 0.016]; col.pos = [x, y + h / 2, z]; } }; };

  /* ================= 1. ПОРШЕНДІ ЦИЛИНДР: ИЗОПРОЦЕСТЕР ================= */
  const PI = { proc: 'T', sp: 'He', nu: 1, T1: 300, p1: 100, rT: 1, rP: 1, rV: 1, auto: false, ph: 0 }, LX0 = 11, SCm = 0.1, NMOL = 96, DT = 0.004, YB = TT + 0.22, WB = 8;
  const v1 = () => G.vIdeal(PI.nu, PI.T1, PI.p1 * 1e3), s1 = () => G.state(PI.nu, PI.T1, v1());
  const curState = () => { const s = s1(); return PI.proc === 'T' ? G.proc('T', s, PI.rT * s.V) : G.proc(PI.proc, s, (PI.proc === 'p' ? PI.rP : PI.rV) * s.T); };
  const endState = () => { const s = s1(); return PI.proc === 'T' ? G.proc('T', s, (PI.rT >= 1 ? 2 : 0.25) * s.V) : G.proc(PI.proc, s, (PI.proc === 'p' ? PI.rP : PI.rV) >= 1 ? 2 * s.T : 0.5 * s.T); };
  const heater = add([Gp.iso], M.box, { color: rgb('#2c3340'), spec: 0.5 }), hglow = add([Gp.iso], M.box, { color: rgb('#ff5a1f'), emis: [1, 0.2, 0.05], shadow: false });
  const bath = add([Gp.iso], M.box, { color: [0.0, 0.25, 0.9], emis: [0.02, 0.07, 0.25], alpha: 0.28, shadow: false }), thermost = add([Gp.iso], M.box, { color: rgb('#59606c'), spec: 0.5 });
  const glass = add([Gp.iso], M.box, { color: rgb('#dff1ff'), alpha: 0.13, spec: 1, shin: 100, shadow: false }), baseSlab = add([Gp.iso], M.box, { color: rgb('#3a404a'), spec: 0.4 });
  const piston = add([Gp.iso], M.box, { color: rgb('#8c96a6'), spec: 0.8, shin: 60 }), rod = add([Gp.iso], M.cyl, { color: rgb('#59606c'), spec: 0.6 }), knob = add([Gp.iso], M.sphere, { color: rgb('#d97a1f'), spec: 0.5 });
  const wts = [0, 1, 2].map(() => add([Gp.iso], M.cyl, { color: rgb('#3a404a'), spec: 0.5 })), pins = [0, 1].map(() => add([Gp.iso], M.box, { color: rgb('#e23a3a'), emis: [0.3, 0.02, 0.02], spec: 0.5 }));
  const dial = makeDial([Gp.iso]), thI = thermo([Gp.iso]), lP = lab([Gp.iso], 'f'), lV = lab([Gp.iso], 'v'), lT = lab([Gp.iso], 'sm');
  const molI = []; for (let i = 0; i < NMOL; i++) molI.push(add([Gp.iso], M.sphere, { color: [1, 0.6, 0.2], emis: [0.3, 0.15, 0.05], spec: 0.7, shadow: false }));
  let gas = null, Lt = LX0, Wd = { p: 0, V: 0, T: 0, n: 0, hold: 0 }, Tcur = 300;
  function initGas() { gas = TM.createGas({ N: NMOL, species: PI.sp, T: PI.T1, L: [LX0, WB, WB], d: 0, seed: 11 }); Tcur = PI.T1; Wd = { p: 0, V: 0, T: 0, n: 0, zs: [], ps: [], z: 1 }; TM.resetImpulse(gas); }
  function layIso() {
    layTable(0, 4.2, 3.0); heater.scale = [1.3, 0.1, 1.3]; heater.pos = [0, TT + 0.05, 0]; hglow.scale = [1.1, 0.02, 1.1]; hglow.pos = [0, TT + 0.108, 0]; baseSlab.scale = [0.92, 0.05, 0.92]; baseSlab.pos = [0, YB - 0.045, 0];
    glass.scale = [0.86, 2.55, 0.86]; glass.pos = [0, YB + 1.275, 0]; dial.place(1.4, TT + 1.45, 0.0, 0.34); thermost.scale = [0.3, 0.3, 0.5]; thermost.pos = [-1.35, TT + 0.2, 0]; bath.scale = [1.35, 1.35, 1.35]; bath.pos = [0, YB + 0.62, 0];
    lP.pos = [1.4, TT + 1.0, 0]; lV.pos = [0, YB - 0.2, 0.7]; lT.pos = [-1.55, TT + 0.7, 0];
  }
  /* Андерсен термостаты: молекулалардың бір бөлігі (жиілік 0,4 пс⁻¹) жылу резервуарынан жаңа Максвелл жылдамдығын алады —
     поршень сығуынан пайда болған анизотропия (⟨vₓ²⟩ ≠ ⟨vᵧ²⟩) жойылады, T тұрақты ұсталады */
  const mdR = TM.rng(31);
  function andersen(dtSim) { const sg = Math.sqrt(KB * Math.max(Tcur, 1) / gas.m[0]) / TM.VU, pr = Math.min(1, 0.4 * dtSim); for (let i = 0; i < gas.N; i++) if (mdR() < pr) { gas.VX[i] = sg * TM.gauss(mdR); gas.VY[i] = sg * TM.gauss(mdR); gas.VZ[i] = sg * TM.gauss(mdR); } }
  function simulateIso(dtSim) {
    const cs = curState(), V = cs.V, Lx = LX0 * V / v1(); let n = Math.min(60, Math.max(1, Math.round(dtSim / DT)));
    const diff = Lx - gas.L[0]; gas.uw = Math.abs(diff) < 0.004 ? 0 : Math.sign(diff) * Math.min(0.08, Math.abs(diff) / (n * DT)); if (gas.uw !== 0) { TM.resetImpulse(gas); Wd.zs = []; Wd.ps = []; }
    for (let i = 0; i < n; i++) TM.step(gas, DT);
    if (gas.uw === 0) gas.L[0] = Lx;
    Tcur += (cs.T - Tcur) * Math.min(1, dtSim * 0.25); andersen(dtSim); TM.scaleToT(gas, Tcur);
    if (gas.uw === 0 && gas.tImp > 12) { const pw = TM.pressureWall(gas), V = TM.volume(gas), Tm = TM.temperature(gas); (Wd.zs = Wd.zs || []).push(pw * V / (gas.N * KB * Tm)); (Wd.ps = Wd.ps || []).push(pw); if (Wd.zs.length > 8) { Wd.zs.shift(); Wd.ps.shift(); } const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length; Wd.z = avg(Wd.zs); Wd.p = avg(Wd.ps); Wd.V = V; Wd.T = Tm; Wd.n = gas.N; Wd.k = Wd.zs.length; TM.resetImpulse(gas); }
  }
  function updIso(dt, t) {
    const cs = curState(), V = cs.V, Lx = gas.L[0], H = Lx * SCm, topY = YB + H, kind = PI.proc;
    piston.scale = [0.84, 0.08, 0.84]; piston.pos = [0, topY + 0.04, 0];
    const showW = kind === 'p', showH = kind === 'T', showL = kind === 'V', hot = cs.T - PI.T1;
    wts.forEach((w, i) => { w.visible = showW; w.scale = [0.36 - i * 0.07, 0.1, 0.36 - i * 0.07]; w.pos = [0, topY + 0.13 + i * 0.1, 0]; }); rod.visible = knob.visible = showH; rod.scale = [0.04, 0.62, 0.04]; rod.pos = [0, topY + 0.4, 0]; knob.scale = [0.1, 0.1, 0.1]; knob.pos = [0, topY + 0.74, 0];
    pins.forEach((pn, i) => { pn.visible = showL; pn.scale = i ? [0.05, 0.05, 1.12] : [1.12, 0.05, 0.05]; pn.pos = [0, topY + 0.11, 0]; });
    bath.visible = thermost.visible = kind === 'T'; heater.visible = hglow.visible = kind !== 'T';
    const gl = clamp(0.5 + hot / PI.T1 * 1.2, 0, 1), c = heatL(gl); hglow.color = c; hglow.emis = c.map((x) => x * 0.9);
    const vr = G.vrms(G.SPEC[PI.sp].M, Math.max(50, Tcur));
    for (let i = 0; i < NMOL; i++) { const o = molI[i], sp = Math.hypot(gas.VX[i], gas.VY[i], gas.VZ[i]) * 1000, cc = heatL(clamp(sp / vr / 2.3, 0, 1)); o.pos = [(gas.Y[i] - WB / 2) * SCm, YB + gas.X[i] * SCm, (gas.Z[i] - WB / 2) * SCm]; o.scale = [0.04, 0.04, 0.04]; o.color = cc; o.emis = cc.map((x) => x * 0.55); }
    dial.set(cs.p); thI.set(-1.5, TT + 0.05, 0.65, 1.7, (Tcur - 100) / 600);
    lP.set(`p = ${fmt(cs.p / 1e3, 1)} кПа`); lV.set(`V = ${fmt(V * 1e3, 1)} л`); lT.set(`T = ${fmt(Tcur, 0)} К = ${fmt(Tcur - 273.15, 0)} °C`);
    const msg = { T: 'изотерма: T = const (су ваннасы)', p: 'изобара: p = const (жүк тұрақты)', V: 'изохора: V = const (поршень бекітілген)' }[kind]; lP.set(`p = ${fmt(cs.p / 1e3, 1)} кПа`);
  }

  /* ================= 2. МЕНДЕЛЕЕВ–КЛАПЕЙРОН (+ДАЛЬТОН) ================= */
  const PM = { g1: 'N2', m1: 28, two: false, g2: 'He', m2: 4, V: 20, T: 300 };
  const tank = add([Gp.mc], M.cyl, { color: rgb('#aebccc'), alpha: 0.22, spec: 1, shin: 90, shadow: false }), capT = add([Gp.mc], M.sphere, { color: rgb('#aebccc'), alpha: 0.22, spec: 1, shin: 90, shadow: false }), capB = add([Gp.mc], M.sphere, { color: rgb('#aebccc'), alpha: 0.22, spec: 1, shin: 90, shadow: false });
  const valve = add([Gp.mc], M.cyl, { color: rgb('#d9a227'), spec: 0.8 }), wheel = add([Gp.mc], M.box, { color: rgb('#d11f2e'), spec: 0.4 }), stand = add([Gp.mc], M.cyl, { color: rgb('#3a404a'), spec: 0.5 });
  const dialM = makeDial([Gp.mc]), thM = thermo([Gp.mc]), lM1 = lab([Gp.mc], 'f'), lM2 = lab([Gp.mc], 'v'), lM3 = lab([Gp.mc], 'sm');
  const dots = []; for (let i = 0; i < 160; i++) dots.push({ o: add([Gp.mc], M.sphere, { color: [1, 0.6, 0.2], emis: [0.4, 0.2, 0.05], shadow: false }), x: (rnd() - 0.5) * 0.7, y: rnd(), z: (rnd() - 0.5) * 0.7, vx: rnd() - 0.5, vy: rnd() - 0.5, vz: rnd() - 0.5 });
  const tankH = () => 0.75 + 1.1 * Math.cbrt(PM.V / 50);
  function layMc() { layTable(0, 4.0, 3.0); stand.scale = [0.7, 0.06, 0.7]; stand.pos = [0, TT + 0.03, 0]; dialM.place(1.35, TT + 1.15, 0.0, 0.42); lM1.pos = [1.35, TT + 0.62, 0]; lM2.pos = [0, TT + 2.7, 0]; lM3.pos = [-1.45, TT + 1.1, 0]; }
  const nu1 = () => G.nuOf(PM.m1 * 1e-3, G.SPEC[PM.g1].M), nu2 = () => (PM.two ? G.nuOf(PM.m2 * 1e-3, G.SPEC[PM.g2].M) : 0);
  function updMc(dt, t) {
    const H = tankH(), y0 = TT + 0.06, nT = nu1() + nu2(), pT = G.pIdeal(nT, PM.T, PM.V * 1e-3), Rr = 0.46; tank.scale = [Rr, H, Rr]; tank.pos = [0, y0 + H / 2 + 0.08, 0]; capT.scale = [Rr, 0.2, Rr]; capT.pos = [0, y0 + H + 0.08, 0]; capB.scale = [Rr, 0.2, Rr]; capB.pos = [0, y0 + 0.08, 0];
    valve.scale = [0.06, 0.18, 0.06]; valve.pos = [0, y0 + H + 0.3, 0]; wheel.scale = [0.22, 0.03, 0.04]; wheel.pos = [0, y0 + H + 0.42, 0];
    const n1 = clamp(Math.round(nu1() * 9), 3, 100), n2 = PM.two ? clamp(Math.round(nu2() * 9), 3, 60) : 0, vs = 0.35 * Math.sqrt(PM.T / 300);
    dots.forEach((d, i) => {
      const k = i < n1 ? 1 : i < n1 + n2 ? 2 : 0; d.o.visible = k > 0; if (!k) return; const M0 = k === 1 ? G.SPEC[PM.g1].M : G.SPEC[PM.g2].M, sp = vs * Math.sqrt(0.028 / M0) * 1.2 + 0.05;
      const n = Math.hypot(d.vx, d.vy, d.vz) || 1; d.x += d.vx / n * sp * dt; d.y += d.vy / n * sp * dt; d.z += d.vz / n * sp * dt; const hh = H - 0.1, lim = 0.36;
      if (d.x > lim) { d.x = lim; d.vx = -Math.abs(d.vx); } if (d.x < -lim) { d.x = -lim; d.vx = Math.abs(d.vx); } if (d.z > lim) { d.z = lim; d.vz = -Math.abs(d.vz); } if (d.z < -lim) { d.z = -lim; d.vz = Math.abs(d.vz); }
      const yy = d.y * hh; if (yy > hh) { d.y = 1; d.vy = -Math.abs(d.vy); } if (yy < 0) { d.y = 0; d.vy = Math.abs(d.vy); } if (rnd() < dt * 2) { d.vx += rnd() - 0.5; d.vy += rnd() - 0.5; d.vz += rnd() - 0.5; }
      d.o.pos = [d.x, y0 + 0.2 + d.y * hh, d.z]; const s = k === 1 ? 0.045 : 0.034; d.o.scale = [s, s, s]; const c = k === 1 ? [1, 0.55, 0.15] : [0.2, 0.8, 1]; d.o.color = c; d.o.emis = c.map((x) => x * 0.4);
    });
    dialM.set(pT); thM.set(-1.45, TT + 0.05, 0.4, 1.7, (PM.T - 150) / 500); lM1.set(`p = ${fmt(pT / 1e3, 1)} кПа`); lM2.set(`${G.SPEC[PM.g1].name} ${PM.m1} г${PM.two ? ` + ${G.SPEC[PM.g2].name} ${PM.m2} г` : ''} · V = ${PM.V} л`); lM3.set(`T = ${PM.T} К`);
  }

  /* ================= 3. ГЕЙ-ЛЮССАК ТӘЖІРИБЕСІ ================= */
  const PA = { t: 20, sel: 'A', auto: null, noise: 0.003 }, DS = { A: { l0: 1.0, nu: 0.5, pts: [], rnd: G.rng(101) }, B: { l0: 1.5, nu: 0.75, pts: [], rnd: G.rng(202) } };
  let tBath = 20;
  const bathA = add([Gp.abs], M.box, { color: [0, 0.3, 1], emis: [0.03, 0.1, 0.3], alpha: 0.34, spec: 0.5, shadow: false }), bathW = add([Gp.abs], M.box, { color: rgb('#dff1ff'), alpha: 0.14, spec: 1, shin: 100, shadow: false });
  const capi = add([Gp.abs], M.cyl, { color: rgb('#ffffff'), alpha: 0.55, spec: 1, shin: 100, shadow: false }), plug = add([Gp.abs], M.cyl, { color: rgb('#c7ced8'), spec: 1, shin: 120 }), gasC = add([Gp.abs], M.cyl, { color: rgb('#ffb04a'), emis: [0.3, 0.15, 0.03], alpha: 0.75, shadow: false }), endC = add([Gp.abs], M.sphere, { color: rgb('#eaf6ff'), alpha: 0.35, shadow: false });
  const ruler = add([Gp.abs], M.box, { color: rgb('#f4f1e6'), spec: 0.2 }), rticks = []; for (let i = 0; i <= 34; i++) rticks.push(add([Gp.abs], M.box, { color: rgb('#222'), shadow: false }));
  const thA = thermo([Gp.abs]), lA1 = lab([Gp.abs], 'f'), lA2 = lab([Gp.abs], 'v'), lA3 = lab([Gp.abs], 'sm'), ice = [0, 1, 2, 3].map(() => add([Gp.abs], M.box, { color: [0.55, 0.85, 1], emis: [0.1, 0.2, 0.3], alpha: 0.8, shadow: false }));
  const X0 = -1.45, LS = 1.15;                                                          // түтіктің жабық ұшы, l = 1 бірлікке сәйкес ұзындық
  const lNow = (ds) => G.lenAt(DS[ds].l0, tBath);
  function layAbs() {
    layTable(0, 4.4, 3.0); const y = TT + 0.42; bathW.scale = [3.5, 0.7, 0.9]; bathW.pos = [0.25, y, 0]; capi.scale = [0.075, 3.3, 0.075]; capi.euler = [0, 0, Math.PI / 2]; capi.pos = [0.2, y, 0]; endC.scale = [0.075, 0.075, 0.075]; endC.pos = [X0 - 0.01, y, 0];
    ruler.scale = [3.3, 0.18, 0.02]; ruler.pos = [0.2, y + 0.62, -0.46]; rticks.forEach((r, i) => { const big = i % 5 === 0; r.scale = [0.008, big ? 0.1 : 0.06, 0.01]; r.pos = [X0 + i * LS / 10 * 1.0, y + 0.62 + (big ? 0.03 : 0.045), -0.445]; r.visible = i * LS / 10 <= 3.15; });
    lA1.pos = [0, y + 1.1, 0]; lA2.pos = [0.2, y - 0.62, 0.7]; lA3.pos = [1.7, y + 0.2, 0.62];
  }
  function updAbs(dt, t) {
    const y = TT + 0.42, ds = DS[PA.sel], l = lNow(PA.sel), xe = X0 + LS * l; bathA.scale = [3.46, 0.64, 0.86]; bathA.pos = [0.25, y, 0];
    const ct = clamp(tBath / 100, 0, 1); bathA.color = [0.03 + 0.7 * ct, 0.2 - 0.08 * ct, 0.75 - 0.6 * ct]; bathA.alpha = 0.26; bathA.emis = [0.02 + 0.25 * ct, 0.05, 0.2 - 0.15 * ct];
    gasC.scale = [0.055, xe - X0, 0.055]; gasC.euler = [0, 0, Math.PI / 2]; gasC.pos = [(X0 + xe) / 2, y, 0]; plug.scale = [0.06, 0.2, 0.06]; plug.euler = [0, 0, Math.PI / 2]; plug.pos = [xe + 0.1, y, 0];
    thA.set(1.7, y - 0.28, 0.2, 0.95, tBath / 110); ice.forEach((b, i) => { b.visible = tBath < 12; const s = 0.14; b.scale = [s, s, s]; b.pos = [-1.0 + i * 0.5, y + 0.2 + 0.015 * Math.sin(t * 1.5 + i), 0.25]; b.euler = [0.3 * i, i, 0.2]; });
    lA1.set(`газ бағанының ұзындығы l = ${fmt(l, 3)} (шартты бірлік)`); lA2.set(`су ваннасы: t = ${fmt(tBath, 1)} °C = ${fmt(tBath + 273.15, 1)} K`); lA3.set(`p = const (сынап тығыны)`);
  }
  function addPoint() { const ds = DS[PA.sel]; ds.pts.push([tBath, G.measure(ds.l0, tBath, PA.noise, ds.rnd)]); }
  const fits = () => { const o = {}; ['A', 'B'].forEach((k) => { const p = DS[k].pts; o[k] = p.length >= 2 ? G.fitLine(p.map(([t, l]) => [t, l])) : null; }); return o; };

  /* ================= 2D графиктер ================= */
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  function plotBox(title, legend, w, h) {
    const box = document.createElement('div'); box.className = 'graphbox'; box.innerHTML = `<div class="gt"><b style="color:var(--txt)">${title}</b>${legend}</div>`;
    const cv = document.createElement('canvas'); cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px'; box.append(cv); shell.stage.append(box); const cx = cv.getContext('2d'); cx.scale(dpr, dpr);
    return { box, cx, w, h };
  }
  const nf = (v) => (Math.abs(v) >= 100 || v % 1 === 0 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(0) : v.toFixed(1));
  function panel(cx, ox, oy, w, h, xl, yl, xmax, ymax, xt, yt, xmin = 0) {
    const css = PL.Theme.css, L = 30, B = 16, Tm = 6, Rm = 6; cx.strokeStyle = css('--line'); cx.fillStyle = css('--mut'); cx.font = '9px system-ui'; cx.lineWidth = 1;
    const X_ = (v) => ox + L + ((v - xmin) / (xmax - xmin)) * (w - L - Rm), Y_ = (v) => oy + h - B - (v / ymax) * (h - B - Tm);
    cx.beginPath(); cx.moveTo(ox + L, oy + Tm); cx.lineTo(ox + L, oy + h - B); cx.lineTo(ox + w - Rm, oy + h - B); cx.stroke(); cx.textAlign = 'right'; yt.forEach((v) => cx.fillText(nf(v), ox + L - 3, Y_(v) + 3)); cx.textAlign = 'center'; xt.forEach((v) => cx.fillText(nf(v), X_(v), oy + h - 5));
    cx.textAlign = 'left'; cx.fillText(yl, ox + L + 5, oy + Tm + 6); cx.textAlign = 'right'; cx.fillText(xl, ox + w - Rm, oy + h - B - 3); return { X: X_, Y: Y_ };
  }
  const poly = (cx, a, pts, col, lw = 2, dash) => { cx.strokeStyle = col; cx.lineWidth = lw; cx.setLineDash(dash || []); cx.beginPath(); pts.forEach(([x, y], i) => (i ? cx.lineTo(a.X(x), a.Y(y)) : cx.moveTo(a.X(x), a.Y(y)))); cx.stroke(); cx.setLineDash([]); };
  const lg = (c, t) => `<span><i style="background:${c}"></i>${t}</span>`;
  const pIso = plotBox('p–V · p–T · V–T', lg('#ff8a1f', 'процесс') + lg('#2f8bff', 'изотермалар') + lg('#17b26a', 'жұмыс W'), 500, 168), pMc = plotBox('Қысым (кПа)', '', 330, 170), pAbs = plotBox('l(t): абсолют нөлге экстраполяция', lg('#ff8a1f', 'A') + lg('#2f8bff', 'B') + '<span style="opacity:.8">-- түзу</span>', 430, 230);
  function drawIso() {
    const { cx } = pIso, s = s1(), cs = curState(), en = endState(), kind = PI.proc, p1 = s.p / 1e3, V1 = s.V * 1e3, T1 = s.T; cx.clearRect(0, 0, pIso.w, pIso.h);
    const pm = (kind === 'T' ? 4.4 : 2.2) * p1, Vm = 2.2 * V1, Tm = 2.2 * T1, pw = 160, ph = pIso.h, path = G.curve(kind, s, kind === 'T' ? en.V : en.T, 60);
    const a1 = panel(cx, 0, 0, pw, ph, 'V, л', 'p, кПа', Vm, pm, [0, Vm / 2, Vm], [0, pm / 2, pm]), a2 = panel(cx, 168, 0, pw, ph, 'T, К', 'p, кПа', Tm, pm, [0, Tm / 2, Tm], [0, pm / 2, pm]), a3 = panel(cx, 336, 0, pw, ph, 'T, К', 'V, л', Tm, Vm, [0, Tm / 2, Tm], [0, Vm / 2, Vm]);
    const pts = (f) => path.map(f); /* изотермалар */
    [0.5, 1, 1.6].forEach((k) => { const iso = []; for (let v = 0.25; v <= 2.2; v += 0.05) { const V = v * V1; iso.push([V, G.pIdeal(s.nu, k * T1, V * 1e-3) / 1e3]); } cx.save(); cx.beginPath(); cx.rect(a1.X(0), a1.Y(pm), a1.X(Vm) - a1.X(0), a1.Y(0) - a1.Y(pm)); cx.clip(); poly(cx, a1, iso.filter((q) => q[1] <= pm * 1.2), '#2f8bff', k === 1 ? 1.4 : 0.9, [3, 3]); cx.restore(); });
    /* жұмыс = p–V астындағы аудан */
    const trav = G.curve(kind, s, kind === 'T' ? cs.V : cs.T, 60); if (trav.length > 1) { cx.fillStyle = 'rgba(23,178,106,.35)'; cx.beginPath(); cx.moveTo(a1.X(trav[0].V * 1e3), a1.Y(0)); trav.forEach((q) => cx.lineTo(a1.X(q.V * 1e3), a1.Y(q.p / 1e3))); cx.lineTo(a1.X(trav[trav.length - 1].V * 1e3), a1.Y(0)); cx.closePath(); cx.fill(); }
    const oc = dark() ? '#ffb15a' : '#e8580a';
    poly(cx, a1, pts((q) => [q.V * 1e3, q.p / 1e3]), oc, 1.2, [2, 3]); poly(cx, a2, pts((q) => [q.T, q.p / 1e3]), oc, 1.2, [2, 3]); poly(cx, a3, pts((q) => [q.T, q.V * 1e3]), oc, 1.2, [2, 3]);
    poly(cx, a1, trav.map((q) => [q.V * 1e3, q.p / 1e3]), oc, 2.6); poly(cx, a2, trav.map((q) => [q.T, q.p / 1e3]), oc, 2.6); poly(cx, a3, trav.map((q) => [q.T, q.V * 1e3]), oc, 2.6);
    const dot = (a, x, y) => { cx.fillStyle = '#ffe14d'; cx.strokeStyle = dark() ? '#fff' : '#222'; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(a.X(x), a.Y(y), 4.5, 0, TAU); cx.fill(); cx.stroke(); };
    dot(a1, cs.V * 1e3, cs.p / 1e3); dot(a2, cs.T, cs.p / 1e3); dot(a3, cs.T, cs.V * 1e3);
  }
  function drawMc() {
    const { cx, w, h } = pMc, css = PL.Theme.css, nT = nu1() + nu2(), pT = G.pIdeal(nT, PM.T, PM.V * 1e-3) / 1e3; cx.clearRect(0, 0, w, h);
    let bars, S1 = G.SPEC[PM.g1], vd = G.pVdw(nu1(), PM.T, PM.V * 1e-3, S1.a, S1.b) / 1e3, id1 = G.pIdeal(nu1(), PM.T, PM.V * 1e-3) / 1e3;
    if (PM.two) bars = [['p₁', G.pIdeal(nu1(), PM.T, PM.V * 1e-3) / 1e3, '#ff8a1f'], ['p₂', G.pIdeal(nu2(), PM.T, PM.V * 1e-3) / 1e3, '#17b6e0'], ['p₁+p₂', pT, '#2f8bff']]; else bars = [['идеал', id1, '#2f8bff'], ['ван дер Ваальс', vd, '#ff8a1f']];
    const ymax = Math.max(...bars.map((b) => b[1])) * 1.2 || 1, L = 46, B = 30, Tm = 10, bw = (w - L - 20) / bars.length; cx.strokeStyle = css('--line'); cx.fillStyle = css('--mut'); cx.font = '10px system-ui'; cx.beginPath(); cx.moveTo(L, Tm); cx.lineTo(L, h - B); cx.lineTo(w - 8, h - B); cx.stroke();
    cx.textAlign = 'right'; [0, 0.5, 1].forEach((f) => cx.fillText(nf(ymax / 1.2 * f * 1.2 / 1.2 * 1), L - 4, h - B - f * (h - B - Tm) / 1.2 + 3));
    bars.forEach(([nm, v, col], i) => { const x = L + 10 + i * bw, hh = (v / ymax) * (h - B - Tm); cx.fillStyle = col; cx.fillRect(x, h - B - hh, bw - 22, hh); cx.fillStyle = css('--txt'); cx.textAlign = 'center'; cx.fillText(fmt(v, v < 100 ? 1 : 0), x + (bw - 22) / 2, h - B - hh - 4); cx.fillStyle = css('--mut'); cx.fillText(nm, x + (bw - 22) / 2, h - 12); });
  }
  function drawAbs() {
    const { cx, w, h } = pAbs, a = panel(cx, 0, 0, w, h, 't, °C', 'l', 100, 2.8, [-273, -200, -100, 0, 100], [0, 1, 2], -300), css = PL.Theme.css; const F = fits();
    cx.strokeStyle = '#8d99a8'; cx.setLineDash([4, 3]); cx.beginPath(); cx.moveTo(a.X(-273.15), a.Y(0)); cx.lineTo(a.X(-273.15), a.Y(2.8)); cx.stroke(); cx.setLineDash([]); cx.fillStyle = css('--mut'); cx.font = '9px system-ui'; cx.textAlign = 'left'; cx.fillText('−273,15 °C', a.X(-273.15) + 3, a.Y(2.6));
    [['A', '#ff8a1f'], ['B', '#2f8bff']].forEach(([k, col]) => {
      poly(cx, a, [[-300, G.lenAt(DS[k].l0, -300)], [100, G.lenAt(DS[k].l0, 100)]].map(([t, l]) => [t, Math.max(0, l)]), col, 0.8, [1, 4]); const f = F[k]; if (f) { poly(cx, a, [[f.zero, 0], [100, f.k * 100 + f.b]], col, 1.6, [5, 3]); cx.fillStyle = col; cx.beginPath(); cx.arc(a.X(f.zero), a.Y(0), 3.5, 0, TAU); cx.fill(); cx.textAlign = 'center'; cx.fillText(`${fmt(f.zero, 0)} °C`, a.X(f.zero) + (k === 'A' ? -4 : 4), a.Y(0) - (k === 'A' ? 6 : 16)); }
      DS[k].pts.forEach(([t, l]) => { cx.fillStyle = col; cx.beginPath(); cx.arc(a.X(t), a.Y(l), 3.2, 0, TAU); cx.fill(); });
    });
  }

  /* ================= ИНТЕРФЕЙС ================= */
  const chipT = UI.chip(shell.hud, '', 'big'), chipS = UI.chip(shell.hud, '');
  const pnl = shell.panel, sM = UI.section(pnl, 'Тәжірибе');
  UI.segment(sM, [['iso', 'Изопроцестер'], ['mc', 'Менделеев–Клапейрон'], ['abs', 'Абсолют нөл']], P.mode, (k) => { P.mode = k; refresh(); });
  const sI = UI.section(pnl, 'Поршенді цилиндр');
  const spp = document.createElement('div'); spp.className = 'ctl'; spp.innerHTML = '<div class="row"><span>Процесс</span></div>'; sI.append(spp);
  UI.segment(spp, [['T', 'Изотермалық'], ['p', 'Изобаралық'], ['V', 'Изохоралық']], PI.proc, (k) => { PI.proc = k; setProcUI(); });
  const spg = document.createElement('div'); spg.className = 'ctl'; spg.innerHTML = '<div class="row"><span>Газ (молекулалық динамика үшін)</span></div>'; sI.append(spg);
  UI.segment(spg, [['He', 'He'], ['N2', 'N₂'], ['CO2', 'CO₂']], PI.sp, (k) => { PI.sp = k; initGas(); });
  const slRT = UI.slider(sI, { label: 'Көлем V / V₁', min: 0.25, max: 2, step: 0.01, value: PI.rT, digits: 2, onInput: (v) => { PI.rT = v; } }), slRP = UI.slider(sI, { label: 'Температура T / T₁', min: 0.5, max: 2, step: 0.01, value: PI.rP, digits: 2, onInput: (v) => { PI.rP = v; } }), slRV = UI.slider(sI, { label: 'Температура T / T₁', min: 0.5, max: 2, step: 0.01, value: PI.rV, digits: 2, onInput: (v) => { PI.rV = v; } });
  UI.toggle(sI, 'Автоматты түрде өзгерту', false, (v) => { PI.auto = v; });
  UI.slider(sI, { label: 'Газ мөлшері ν', min: 0.5, max: 3, step: 0.5, value: PI.nu, unit: 'моль', onInput: (v) => { PI.nu = v; } });
  UI.slider(sI, { label: 'Бастапқы температура T₁', min: 200, max: 500, step: 10, value: PI.T1, unit: 'К', onInput: (v) => { PI.T1 = v; initGas(); } });
  UI.slider(sI, { label: 'Бастапқы қысым p₁', min: 50, max: 300, step: 10, value: PI.p1, unit: 'кПа', onInput: (v) => { PI.p1 = v; } });
  UI.buttons(sI, [{ text: '↺ Бастапқы күйге', cls: 'pri', onClick: () => { PI.rT = PI.rP = PI.rV = 1; slRT.set(1, true); slRP.set(1, true); slRV.set(1, true); } }]);
  UI.note(sI, 'Үш процесс: изотермада pV = const (Бойль–Мариотт), изобарада V/T = const (Гей-Люссак), изохорада p/T = const (Шарль). Жасыл аудан — газ жұмысы W = ∫p dV. Цилиндрдегі молекулалар — нақты серпімді соқтығысатын нүктелік бөлшектер: қысымды олардың қабырғаға соққысынан өлшейміз.');
  const sC = UI.section(pnl, 'Газ: Менделеев–Клапейрон');
  const sg1 = document.createElement('div'); sg1.className = 'ctl'; sg1.innerHTML = '<div class="row"><span>Газ 1</span></div>'; sC.append(sg1);
  const GL = [['H2', 'H₂'], ['He', 'He'], ['N2', 'N₂'], ['O2', 'O₂'], ['Ar', 'Ar'], ['CO2', 'CO₂']];
  UI.segment(sg1, GL, PM.g1, (k) => { PM.g1 = k; });
  UI.slider(sC, { label: 'Газ 1 массасы m₁', min: 1, max: 100, step: 1, value: PM.m1, unit: 'г', onInput: (v) => { PM.m1 = v; } });
  UI.toggle(sC, 'Екінші газ қосу (Дальтон заңы)', false, (v) => { PM.two = v; sg2.style.display = slm2.el.style.display = v ? '' : 'none'; });
  const sg2 = document.createElement('div'); sg2.className = 'ctl'; sg2.innerHTML = '<div class="row"><span>Газ 2</span></div>'; sC.append(sg2); UI.segment(sg2, GL, PM.g2, (k) => { PM.g2 = k; }); const slm2 = UI.slider(sC, { label: 'Газ 2 массасы m₂', min: 1, max: 50, step: 1, value: PM.m2, unit: 'г', onInput: (v) => { PM.m2 = v; } }); sg2.style.display = slm2.el.style.display = 'none';
  UI.slider(sC, { label: 'Ыдыс көлемі V', min: 1, max: 50, step: 1, value: PM.V, unit: 'л', onInput: (v) => { PM.V = v; } });
  UI.slider(sC, { label: 'Температура T', min: 200, max: 600, step: 10, value: PM.T, unit: 'К', onInput: (v) => { PM.T = v; } });
  UI.note(sC, 'pV = (m/M)RT. Қысым (манометр) шкаласы логарифмдік. Төмен қысымда нақты газ идеалға өте жақын; қысым артып, температура төмендегенде ван дер Ваальс түзетулері (a — тартылыс, b — молекулалардың өз көлемі) айырма береді.');
  const sA = UI.section(pnl, 'Гей-Люссак тәжірибесі');
  const sds = document.createElement('div'); sds.className = 'ctl'; sds.innerHTML = '<div class="row"><span>Газ мөлшері (екі түтік)</span></div>'; sA.append(sds);
  UI.segment(sds, [['A', 'A: ν = 0,5 моль'], ['B', 'B: ν = 0,75 моль']], PA.sel, (k) => { PA.sel = k; });
  const slt = UI.slider(sA, { label: 'Ванна температурасы', min: 0, max: 100, step: 1, value: PA.t, unit: '°C', onInput: (v) => { PA.t = v; } });
  UI.slider(sA, { label: 'Өлшеу қателігі σ (l-ға қатысты)', min: 0, max: 1, step: 0.1, value: 0.3, unit: '%', onInput: (v) => { PA.noise = v / 100; } });
  UI.buttons(sA, [{ text: '＋ Өлшеуді жазу', cls: 'pri', onClick: () => addPoint() }, { text: '⚡ Автоөлшеу 0→100 °C', onClick: () => { PA.auto = { i: 0, wait: 0 }; DS[PA.sel].pts = []; } }, { text: '✕ Тазалау', onClick: () => { DS.A.pts = []; DS.B.pts = []; PA.auto = null; } }]);
  UI.note(sA, 'Сынап тығыны газды қысымын тұрақты (атмосфералық) етіп ұстайды. Ванна температурасын өзгертіп, газ бағанының ұзындығын (көлемін) өлшейміз; нүктелер арқылы түзу жүргізіп, оны l = 0 дейін созамыз: ол t = −273 °C-қа келеді. ν әртүрлі болса да, екі түзу бір нүктеде қиылысады.');
  const sTT = UI.section(pnl, 'Теория'), roT = UI.readout(sTT, [['a', '', ''], ['b', '', '', true], ['c', '', ''], ['d', '', ''], ['e', '', '']]);
  const sXX = UI.section(pnl, 'Тәжірибе'), roX = UI.readout(sXX, [['a', '', ''], ['b', '', '', true], ['c', '', ''], ['d', '', ''], ['e', '', '']]), hX = sXX.querySelector('h3');
  const rowLab = (ro, labels) => { Object.keys(ro.cells).forEach((k, i) => { const td = ro.cells[k].parentElement.previousSibling; td.textContent = labels[i] || ''; ro.cells[k].parentElement.parentElement.style.display = labels[i] ? '' : 'none'; }); };
  UI.theory(pnl, 'Формулалар мен идея', `
    <p><b>Идеал газ</b> — молекулалары өзара әрекеттеспейтін (соқтығысудан басқа) және өз көлемі болмайтын нүктелік бөлшектер. Төмен қысымдағы нақты газдар (ауа, гелий) осыған өте жақын.</p>
    <p><b>МКТ-ның негізгі теңдеуі:</b> <span class="fm">p = (1/3) n m₀ ⟨v²⟩ = (2/3) n ⟨Eк⟩</span>, мұнда n = N/V — молекулалар концентрациясы. Температура — орташа кинетикалық энергияның өлшемі: <span class="fm">⟨Eк⟩ = (3/2) kT</span>, сондықтан <span class="fm">p = nkT</span>.</p>
    <p><b>Менделеев–Клапейрон теңдеуі:</b> <span class="fm">pV = νRT = (m/M)RT</span>, R = 8,31 Дж/(моль·К). Осыдан газ тығыздығы <span class="fm">ρ = pM/(RT)</span>. Қалыпты жағдайда (273,15 К, 101325 Па) 1 моль газ 22,4 л алады.</p>
    <p><b>Изопроцестер</b> (ν = const): <b>изотерма</b> T = const: <span class="fm">pV = const</span> (Бойль–Мариотт), графигі p–V жазықтығында гипербола. <b>Изобара</b> p = const: <span class="fm">V/T = const</span> (Гей-Люссак). <b>Изохора</b> V = const: <span class="fm">p/T = const</span> (Шарль). Температураны тек Кельвинмен алу керек: T = t + 273,15.</p>
    <p><b>Жұмыс.</b> Газ кеңейгенде істейтін жұмыс p–V графигінің астындағы аудан: <span class="fm">W = ∫p dV</span>. Изобарада W = pΔV = νRΔT, изотермада W = νRT·ln(V₂/V₁), изохорада W = 0. Қайтарымы: Q = ΔU + W, мұнда ΔU = (i/2)νRΔT (термодинамика — келесі тақырып).</p>
    <p><b>Абсолют нөл.</b> Тұрақты қысымда газ көлемі t-ға сызықты тәуелді: <span class="fm">V = V₀(1 + t/273,15)</span>. Түзуді V = 0 дейін созсақ, t = −273,15 °C шығады: бұл абсолют нөл, мұнда идеал газ қысымы (немесе көлемі) нөлге тең болар еді. Шын газдар одан бұрын сұйылады.</p>
    <p><b>Дальтон заңы:</b> газ қоспасының қысымы парциал қысымдардың қосындысы: <span class="fm">p = p₁ + p₂ + …</span>, pᵢ = νᵢRT/V.</p>`);

  function setProcUI() { slRT.el.style.display = PI.proc === 'T' ? '' : 'none'; slRP.el.style.display = PI.proc === 'p' ? '' : 'none'; slRV.el.style.display = PI.proc === 'V' ? '' : 'none'; PI.ph = 0; }
  function refresh() {
    const m = P.mode; ['iso', 'mc', 'abs'].forEach((k) => Gp[k].forEach((o) => { o.visible = k === m; })); Gp.common.forEach((o) => { o.visible = true; });
    sI.style.display = m === 'iso' ? '' : 'none'; sC.style.display = m === 'mc' ? '' : 'none'; sA.style.display = m === 'abs' ? '' : 'none'; pIso.box.style.display = m === 'iso' ? '' : 'none'; pMc.box.style.display = m === 'mc' ? '' : 'none'; pAbs.box.style.display = m === 'abs' ? '' : 'none'; hX.textContent = 'Тәжірибе';
    if (m === 'iso') { layIso(); setProcUI(); frame(-0.25, TT + 1.15, 3.3, 2.5, 0.2, 0.18); rowLab(roT, ['p, V, T (қазір)', 'заң: pV · V/T · p/T (қазір ↔ бастапқы)', 'газ жұмысы W = ∫p dV, Дж', 'ΔU = (i/2)νRΔT, Дж', 'Q = ΔU + W, Дж']); rowLab(roX, ['MD: N молекула · T_MD, К', 'MD: pV/(NkT) (идеал газда = 1)', 'MD: p_MD, МПа · NkT/V_MD, МПа', 'MD: ⟨Eк⟩/(3kT/2)', '']); }
    if (m === 'mc') { layMc(); frame(0.3, TT + 1.15, 2.3, 1.8, 0.18, 0.2); rowLab(roT, ['ν = m/M, моль · N = νN_A', 'p = νRT/V, кПа', 'ρ = m/V = pM/(RT), кг/м³', 'n = N/V, м⁻³', '⟨Eк⟩ = 3kT/2, Дж · v_rms (газ 1), м/с']); }
    if (m === 'abs') { layAbs(); frame(0.2, TT - 0.05, 2.5, 1.45, 0.08, 0.32); rowLab(roT, ['l(t) = l₀(1 + t/273,15)', 'l(t қазір), теория', 'T = t + 273,15, К', 'l/T = l₀/273,15 (тұрақты)', 'абсолют нөл: t₀ = −273,15 °C']); rowLab(roX, ['өлшеулер: A · B', 't₀ (A деректерінен), °C', 't₀ (B деректерінен), °C', 'орташа t₀ · айырма −273,15-тен', 'l/T соңғы өлшем (тұрақты болуы керек)']); }
    eng.snapCamera();
  }

  let frameN = 0, tAuto = 0;
  eng.onFrame = (dt) => {
    dt = Math.min(dt, 0.05); frameN++; const m = P.mode, t = frameN / 60; eng.shadowCenter = [0, 0.8, 0]; eng.shadowRadius = 5;
    if (m === 'iso') {
      if (PI.auto) { PI.ph += dt * 0.35; const f = 0.5 - 0.5 * Math.cos(PI.ph), lo = PI.proc === 'T' ? 0.25 : 0.5, hi = 2, v = lo + (hi - lo) * f; if (PI.proc === 'T') { PI.rT = v; slRT.set(v, true); } else if (PI.proc === 'p') { PI.rP = v; slRP.set(v, true); } else { PI.rV = v; slRV.set(v, true); } }
      simulateIso(dt * 6); updIso(dt, t); if (frameN % 3 === 0) drawIso();
      const s = s1(), cs = curState(), kind = PI.proc, x = kind === 'T' ? cs.V : cs.T, i = G.SPEC[PI.sp].i, W = G.work(kind, s, x), dUv = G.dU(i, s.nu, s.T, cs.T), Q = dUv + W;
      roT.set('a', `${fmt(cs.p / 1e3, 1)} кПа · ${fmt(cs.V * 1e3, 1)} л · ${fmt(cs.T, 0)} К`); roT.set('b', kind === 'T' ? `pV = ${fmt(cs.p * cs.V, 0)} Дж (бастапқы ${fmt(s.p * s.V, 0)})` : kind === 'p' ? `V/T = ${fmt(cs.V / cs.T * 1e3, 4)} л/К (бастапқы ${fmt(s.V / s.T * 1e3, 4)})` : `p/T = ${fmt(cs.p / cs.T, 1)} Па/К (бастапқы ${fmt(s.p / s.T, 1)})`);
      roT.set('c', fmt(W, 0)); roT.set('d', fmt(dUv, 0)); roT.set('e', fmt(Q, 0));
      const nM = gas.N, Tm = TM.temperature(gas), pk = Wd.p ? Wd.p : 0, nkTV = Wd.V ? nM * KB * Wd.T / Wd.V : 0;
      roX.set('a', `${nM} · ${fmt(Tm, 0)}`); roX.set('b', Wd.p ? `${fmt(Wd.z, 3)} (${Wd.k} орташалау)` : '…'); roX.set('c', Wd.p ? `${fmt(pk / 1e6, 2)} · ${fmt(nkTV / 1e6, 2)}` : '…'); roX.set('d', fmt(TM.meanKE(gas) / G.ekMean(Tm), 3));
      chipT.set(`p = <b>${fmt(cs.p / 1e3, 1)}</b> кПа &nbsp; V = ${fmt(cs.V * 1e3, 1)} л`); chipS.set(`T = ${fmt(cs.T, 0)} К · ${{ T: 'изотерма: pV = const', p: 'изобара: V/T = const', V: 'изохора: p/T = const' }[kind]}`);
    } else if (m === 'mc') {
      updMc(dt, t); if (frameN % 3 === 0) drawMc(); const a = G.SPEC[PM.g1], V = PM.V * 1e-3, n1 = nu1(), n2 = nu2(), nT = n1 + n2, pT = G.pIdeal(nT, PM.T, V), mT = PM.m1 * 1e-3 + (PM.two ? PM.m2 * 1e-3 : 0);
      roT.set('a', `${fmt(nT, 3)} · ${(G.nMol(nT)).toExponential(2)}`); roT.set('b', fmt(pT / 1e3, 1)); roT.set('c', `${fmt(mT / V, 3)} (= ${fmt(G.density(pT, mT / nT, PM.T), 3)})`); roT.set('d', (G.nMol(nT) / V).toExponential(2)); roT.set('e', `${G.ekMean(PM.T).toExponential(2)} · ${fmt(G.vrms(a.M, PM.T), 0)}`);
      if (PM.two) { rowLab(roX, ['p₁ = ν₁RT/V, кПа', 'p₂ = ν₂RT/V, кПа', 'p₁ + p₂ = p (Дальтон), кПа', 'p₂/p₁ = ν₂/ν₁', '']); hX.textContent = 'Дальтон заңы'; const pp = G.dalton([n1, n2], PM.T, V); roX.set('a', fmt(pp.p[0] / 1e3, 1)); roX.set('b', fmt(pp.p[1] / 1e3, 1)); roX.set('c', fmt(pp.total / 1e3, 1)); roX.set('d', fmt(pp.p[1] / pp.p[0], 3)); }
      else { rowLab(roX, ['p ван дер Ваальс (газ 1), кПа', 'Z = pV/(νRT) (нақты газ)', 'идеалдан айырма, %', 'T_сыни (газ 1), К', '']); hX.textContent = 'Нақты газбен салыстыру'; const pv = G.pVdw(n1, PM.T, V, a.a, a.b), pid = G.pIdeal(n1, PM.T, V), Z = G.zOf(pv, V, n1, PM.T); roX.set('a', fmt(pv / 1e3, 1)); roX.set('b', fmt(Z, 4)); roX.set('c', fmt((pv / pid - 1) * 100, 2)); roX.set('d', fmt(G.vdwCrit(a.a, a.b).T, 1)); }
      chipT.set(`p = <b>${fmt(pT / 1e3, 1)}</b> кПа`); chipS.set(`ν = ${fmt(nT, 2)} моль · V = ${PM.V} л · T = ${PM.T} К`);
    } else {
      tBath += (PA.t - tBath) * Math.min(1, dt * 2.2); if (PA.auto) { const a = PA.auto, tg = a.i * 12.5; PA.t = tg; slt.set(tg, true); if (Math.abs(tBath - tg) < 0.15) { a.wait += dt; if (a.wait > 0.5) { addPoint(); a.i++; a.wait = 0; if (a.i > 8) PA.auto = null; } } else a.wait = 0; }
      updAbs(dt, t); if (frameN % 3 === 0) drawAbs(); const F = fits(), ds = DS[PA.sel], l = lNow(PA.sel), T = tBath + 273.15, fz = (k) => (F[k] ? fmt(F[k].zero, 1) : '—'), last = ds.pts[ds.pts.length - 1];
      roT.set('a', `l = ${fmt(ds.l0, 2)}·(1 + t/273,15)`); roT.set('b', fmt(l, 4)); roT.set('c', fmt(T, 2)); roT.set('d', fmt(ds.l0 / 273.15, 5)); roT.set('e', '−273,15');
      roX.set('a', `${DS.A.pts.length} · ${DS.B.pts.length}`); roX.set('b', fz('A')); roX.set('c', fz('B')); roX.set('d', F.A && F.B ? `${fmt((F.A.zero + F.B.zero) / 2, 1)} · ${fmt((F.A.zero + F.B.zero) / 2 + 273.15, 1)} К` : F.A || F.B ? `${fmt((F.A || F.B).zero + 273.15, 1)} К (бір түзу)` : '—'); roX.set('e', last ? fmt(last[1] / (last[0] + 273.15), 5) : '—');
      chipT.set(`t = <b>${fmt(tBath, 1)}</b> °C &nbsp; l = ${fmt(l, 3)}`); chipS.set(`T = ${fmt(T, 1)} К · l/T = ${fmt(l / T, 5)} (тұрақты)`);
    }
  };
  initGas(); setProcUI();
  window.__gl = { P, PI, PM, PA, DS, G, TM, get gas() { return gas; }, curState, s1, setMode(m) { P.mode = m; refresh(); }, refresh, addPoint, fits, set tb(v) { tBath = v; PA.t = v; }, simulateIso, initGas, get Wd() { return Wd; } };
  refresh(); eng.start();
})();
