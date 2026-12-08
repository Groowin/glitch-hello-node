/* Тақырып: Дыбыс — камертон (жиілік, амплитуда, дыбыс деңгейі), жаңғырық мен эхолот, резонанс түтігі (ауа бағанасы) */
(function () {
  'use strict';
  const { UI, Kit } = PL, X = PL.X_sound, W = PL.X_waves, fmt = UI.fmt, rgb = PL.rgb, TAU = Math.PI * 2;
  const shell = UI.shell({ title: 'Дыбыс', sub: 'v = λf · дыбыс деңгейі · жаңғырық t = 2d/v · резонанс L = (2n−1)λ/4 · 9-сынып §30' });
  const eng = UI.boot(shell, { skyTop: [0.14, 0.4, 0.92], skyBot: [0.7, 0.88, 1.0], fogK: 0.003 });
  window.__eng = eng;
  const M = Kit.meshes(eng), ground = Kit.ground(eng, M, 4000, '#3fae52'), scenery = Kit.natureAuto(eng, M, { seed: 71 });
  const P = { mode: 'fork', scale: 1 };
  const G = { bench: [], fork: [], echoA: [], echoW: [], tube: [] };
  const add = (groups, geo, o) => { const ob = eng.add(geo, o); groups.forEach((g) => g.push(ob)); return ob; };
  const lab = (groups, cls) => { const l = eng.label('', [0, 0, 0], cls || 'sm'); groups.forEach((g) => g.push(l)); return l; };
  const dynMesh = (groups, hex, alpha, emis = 0.3) => { const col = rgb(hex), mesh = eng.mesh({ pos: new Float32Array(0), nor: new Float32Array(0), idx: new Uint32Array(0) }, true); const ob = eng.add(mesh, { color: col, emis: col.map((v) => v * emis), alpha, spec: 0.2, shadow: false }); groups.forEach((g) => g.push(ob)); ob.mesh = mesh; return ob; };
  const AXX = PL.rotYto([1, 0, 0]);
  const hex = (h, s, l) => { h = ((h % 360) + 360) % 360 / 360; const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q, f = (t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }; return '#' + [f(h + 1 / 3), f(h), f(h - 1 / 3)].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join(''); };
  const RAIN = Array.from({ length: 64 }, (_, i) => rgb(hex(i / 64 * 300, 0.92, 0.55)));
  const DENS = Array.from({ length: 64 }, (_, i) => { const u = i / 63; return rgb(u < 0.5 ? hex(222, 0.95, 0.42 + 0.46 * u * 2 * 0.9) : hex(2, 0.95, 0.88 - 0.46 * (u - 0.5) * 2 * 0.9)); });
  const C = { cream: '#f6efdc', grid: '#d8cba5', table: '#1b8fa8', tableEdge: '#0d6a80', blue: '#1f62e0', yellow: '#ffc21a', green: '#17b26a', red: '#ee2f3f', magenta: '#e0239a', steel: '#b7c6dc', wood: '#e8a23a', navy: '#2c3a8c' };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const dbColor = (db) => rgb(db < 60 ? '#17b26a' : db < 85 ? '#ffc21a' : db < 100 ? '#ff7a00' : '#ee2f3f');

  /* ================= АУДИО (Web Audio) ================= */
  const Snd = { ctx: null, osc: null, gain: null, on: false,
    start(f, g) { try { this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)(); this.osc = this.ctx.createOscillator(); this.gain = this.ctx.createGain(); this.osc.type = 'sine'; this.osc.frequency.value = f; this.gain.gain.value = 0; this.osc.connect(this.gain).connect(this.ctx.destination); this.osc.start(); this.on = true; this.set(f, g); } catch (e) { this.on = false; } },
    set(f, g) { if (!this.on) return; const t = this.ctx.currentTime; this.osc.frequency.setTargetAtTime(f, t, 0.02); this.gain.gain.setTargetAtTime(clamp(g, 0, 0.5), t, 0.05); },
    stop() { if (!this.on) return; try { this.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.03); const o = this.osc; setTimeout(() => { try { o.stop(); } catch (e) { /* ілеспе */ } }, 200); } catch (e) { /* ілеспе */ } this.on = false; } };
  const gainFromDb = (db) => clamp((db - 35) / 70, 0, 1) * 0.35;

  /* ================= ЖАЛПЫ СТЕНД ================= */
  const TT = 0.62;
  const screen = add([G.bench], M.box, { color: rgb(C.cream), spec: 0.05 }), screenFrame = add([G.bench], M.box, { color: rgb(C.navy), spec: 0.2 });
  const gridH = Array.from({ length: 11 }, () => add([G.bench], M.box, { color: rgb(C.grid), shadow: false })), gridV = Array.from({ length: 21 }, () => add([G.bench], M.box, { color: rgb(C.grid), shadow: false }));
  const table = add([G.bench], M.box, { color: rgb(C.table), spec: 0.35, shin: 40 }), tableEdge = add([G.bench], M.box, { color: rgb(C.tableEdge), spec: 0.2 });
  const legs = [0, 1, 2, 3].map(() => add([G.bench], M.box, { color: rgb('#d97a1f'), spec: 0.15 }));
  function poseBench(w, h, cy, zs) {
    const z0 = zs != null ? zs : -0.5;
    screen.scale = [w, h, 0.06]; screen.pos = [0, cy, z0]; screenFrame.scale = [w + 0.15, h + 0.15, 0.04]; screenFrame.pos = [0, cy, z0 - 0.04];
    gridH.forEach((o, i) => { o.scale = [w, 0.006, 0.01]; o.pos = [0, cy - h / 2 + (i + 0.5) * h / 11, z0 + 0.035]; });
    gridV.forEach((o, i) => { o.scale = [0.006, h, 0.01]; o.pos = [-w / 2 + (i + 0.5) * w / 21, cy, z0 + 0.035]; });
    table.scale = [w + 0.2, 0.06, 1.1]; table.pos = [0, TT - 0.03, -0.05]; tableEdge.scale = [w + 0.26, 0.04, 1.16]; tableEdge.pos = [0, TT - 0.08, -0.05];
    legs.forEach((o, i) => { o.scale = [0.08, TT - 0.1, 0.08]; o.pos = [(i % 2 ? 1 : -1) * (w / 2 - 0.05), (TT - 0.1) / 2, (i < 2 ? 0.4 : -0.5)]; });
  }
  /* камертон (екі режимде де қолданылады): құрастыру функциясы */
  function makeFork(groups) {
    const o = {
      prongA: add(groups, M.box, { color: rgb(C.steel), spec: 0.9, shin: 120 }), prongB: add(groups, M.box, { color: rgb(C.steel), spec: 0.9, shin: 120 }), bend: add(groups, M.box, { color: rgb(C.steel), spec: 0.9, shin: 120 }),
      stem: add(groups, M.cyl, { color: rgb('#9fb0c4'), spec: 0.9, shin: 100 }), box: add(groups, M.box, { color: rgb(C.wood), spec: 0.3 }), boxHole: add(groups, M.box, { color: rgb('#8a4a12'), spec: 0.1 }),
      pose(x, yb, ph, amp) {                                                              // yb — сабақ түбінің биіктігі, ph — фаза, amp — көрсету ауытқуы
        const gap = 0.07, d = amp * Math.sin(ph), ph0 = yb + 0.12;
        this.prongA.pos = [x - gap / 2 - d, ph0 + 0.25, 0]; this.prongA.scale = [0.026, 0.5, 0.04]; this.prongB.pos = [x + gap / 2 + d, ph0 + 0.25, 0]; this.prongB.scale = [0.026, 0.5, 0.04];
        this.bend.pos = [x, ph0 - 0.005, 0]; this.bend.scale = [gap + 0.018, 0.03, 0.03]; this.stem.pos = [x, yb + 0.06, 0]; this.stem.scale = [0.014, 0.12, 0.014];
        this.box.pos = [x, yb - 0.065, 0]; this.box.scale = [0.3, 0.13, 0.15]; this.boxHole.pos = [x + 0.151, yb - 0.065, 0]; this.boxHole.scale = [0.004, 0.09, 0.09];
      } };
    return o;
  }

  /* ================= 1. КАМЕРТОН ================= */
  const NC = 120, XC0 = -1.95, DXC = 4.0 / NC, YR = [1.0, 1.15], XF = -2.3, MIC = [-0.6, 0.6];
  const PF = { f: 440, xi: 1.0, T: 20, slow: 200, sound: false };                       // f Гц, ξ₀ мкм, T °C, баяулату
  const forkO = makeFork([G.fork]);
  const col = [0, 1].map((r) => Array.from({ length: NC }, (_, i) => add([G.fork], M.sphere, { color: RAIN[Math.round(i / (NC - 1) * 63)], spec: 0.5, shin: 50 })));
  const cellsF = Array.from({ length: NC - 1 }, () => add([G.fork], M.box, { color: DENS[32], shadow: false }));
  const micO = MIC.map((x, i) => ({ head: add([G.fork], M.sphere, { color: rgb(i ? C.blue : C.magenta), spec: 0.7, shin: 80 }), pole: add([G.fork], M.cyl, { color: rgb(C.navy), spec: 0.3 }), l: lab([G.fork], 'n') }));
  const meterBg = add([G.fork], M.box, { color: rgb('#2c3a8c'), spec: 0.2 }), meterFill = add([G.fork], M.box, { color: rgb(C.green), emis: [0.08, 0.2, 0.1], shadow: false }), lMeter = lab([G.fork], 'n'), lWave = lab([G.fork], 'n'), lForkL = lab([G.fork], 'n'), lSlowF = lab([G.fork], 'n');
  let tF = 0;                                                                           // нақты уақыт
  const vF = () => X.speedAir(PF.T), rhoF = () => X.rhoAir(PF.T);
  function forkState() { const f = PF.f, v = vF(), lam = v / f, w = TAU * f, k = TAU / lam, xi = PF.xi * 1e-6, p = X.pressureAmp(rhoF(), v, w, xi), I = X.intensity(p, rhoF(), v), L = X.levelFromP(p); return { f, v, lam, w, k, xi, p, I, L, T: 1 / f }; }
  function poseFork() {
    const s = forkState(), ts = tF / PF.slow, dispK = Math.min(1, Math.sqrt(PF.xi / 20)), A = (0.12 + 0.55 * dispK) / s.k;   // көрсету үшін ауытқу (k·A < 0,7)
    poseBench(5.4, 2.4, 1.3); const pos = [[], []];
    for (let r = 0; r < 2; r++) for (let i = 0; i < NC; i++) { const x0 = XC0 + i * DXC, front = (x0 - XC0) <= s.v * ts; const d = front ? A * Math.sin(s.w * ts - s.k * (x0 - XC0) + Math.PI) : 0; pos[r].push(x0 + d); col[r][i].pos = [x0 + d, YR[r], 0.0]; col[r][i].scale = [0.021, 0.021, 0.021]; }
    cellsF.forEach((o, i) => { const gap = Math.max(pos[0][i + 1] - pos[0][i], 1e-4), rho = DXC / gap, u = clamp((rho - 0.3) / 1.4, 0, 1); o.color = DENS[Math.round(u * 63)]; o.pos = [(pos[0][i] + pos[0][i + 1]) / 2, 0.83, 0]; o.scale = [gap, 0.12, 0.2]; });
    forkO.pose(XF, TT + 0.2, s.w * ts, 0.014 * Math.max(0.35, dispK)); lForkL.pos = [XF, TT + 1.0, 0]; lForkL.set(`камертон ${fmt(s.f, 0)} Гц`);
    MIC.forEach((x, i) => { const m = micO[i]; m.pole.pos = [x, 0.8, 0.12]; m.pole.scale = [0.012, 0.36, 0.012]; m.head.pos = [x, 0.99, 0.12]; m.head.scale = [0.05, 0.05, 0.05]; m.l.pos = [x, 1.42, 0.12]; m.l.set(`M${i + 1} · x = ${fmt(x - XC0, 2)} м`); });
    const frac = clamp((s.L - 20) / 100, 0.02, 1); meterBg.pos = [2.35, 1.35, 0]; meterBg.scale = [0.14, 1.2, 0.05]; meterFill.pos = [2.35, 0.75 + 1.2 * frac / 2, 0.04]; meterFill.scale = [0.1, 1.2 * frac, 0.04]; meterFill.color = dbColor(s.L); lMeter.pos = [2.35, 2.12, 0]; lMeter.set(`<b>${fmt(s.L, 0)} дБ</b>`);
    lWave.pos = [0.2, 1.65, 0]; lWave.set(`λ = ${fmt(s.lam, 2)} м — бір период ішіндегі жол`); lSlowF.pos = [0.2, 2.22, 0]; lSlowF.set(`баяулату ×${PF.slow}: көрсетуде дыбыс ${fmt(s.v / PF.slow, 2)} м/с`);
    return s;
  }
  function stepFork(dt) { tF += dt; const s = forkState(); const ts = tF / PF.slow; const ph = (x) => (x <= s.v * ts ? s.p * Math.sin(s.w * ts - s.k * x + Math.PI) : 0); graphF.push(ts, [ph(MIC[0] - XC0), ph(MIC[1] - XC0)]); }
  function primeG() { const s = forkState(); graphF.push(-1, [s.p, -s.p]); }
  const graphF = UI.graph(shell.stage, { title: 'p(t), Па · M₁ және M₂ микрофондары', window: 0.012, series: [{ name: 'M₁', color: '#e0239a' }, { name: 'M₂', color: '#1f62e0' }] });

  /* ================= 2. ЖАҢҒЫРЫҚ / ЭХОЛОТ ================= */
  const PE = { D: 170, T: 15, medium: 'air', depth: 750, shout: 0 };
  const SC = 0.04;                                                                      // 1 м → 0.04 бірлік (ауа сахнасы)
  let tE = 0, echoSeen = null;
  const cliff = add([G.echoA], M.box, { color: rgb('#d1572b'), spec: 0.1 }), cliffS = [0, 1, 2].map((i) => add([G.echoA], M.box, { color: rgb(['#f0a23a', '#a8421f', '#ffcf5a'][i]), spec: 0.1 }));
  const person = { body: add([G.echoA], M.cyl, { color: rgb(C.blue), spec: 0.3 }), head: add([G.echoA], M.sphere, { color: rgb('#ffcf9a'), spec: 0.2 }), hat: add([G.echoA], M.cone, { color: rgb(C.yellow), spec: 0.3 }) };
  const ringI = dynMesh([G.echoA], '#0a9cff', 0.9, 0.3), ringE = dynMesh([G.echoA], '#ff4a00', 0.9, 0.2);
  const ballTo = add([G.echoA], M.sphere, { color: rgb(C.yellow), emis: [0.4, 0.3, 0.02], shadow: false }), ballBack = add([G.echoA], M.sphere, { color: rgb('#ff7a00'), emis: [0.4, 0.15, 0.02], shadow: false });
  const lWatch = lab([G.echoA], 'n'), lCliff = lab([G.echoA], 'n'), lDist = lab([G.echoA], 'n');
  const distBar = add([G.echoA], M.box, { color: rgb(C.magenta), shadow: false });
  /* су сахнасы (эхолот) */
  const sea = add([G.echoW], M.box, { color: rgb('#1d7bff'), alpha: 0.38, shadow: false }), surf = add([G.echoW], M.box, { color: rgb('#58c4ff'), emis: [0.1, 0.18, 0.28], alpha: 0.6, shadow: false }), bed = add([G.echoW], M.box, { color: rgb('#f2c14e'), spec: 0.1 });
  const ship = { hull: add([G.echoW], M.box, { color: rgb('#e8343a'), spec: 0.4, shin: 40 }), cab: add([G.echoW], M.box, { color: rgb(C.cream), spec: 0.2 }), fun: add([G.echoW], M.cyl, { color: rgb(C.yellow), spec: 0.3 }), tr: add([G.echoW], M.cone, { color: rgb(C.magenta), spec: 0.5 }) };
  const beam = add([G.echoW], M.cone, { color: rgb('#ffe066'), alpha: 0.18, shadow: false });
  const fish = Array.from({ length: 5 }, (_, i) => add([G.echoW], M.sphere, { color: rgb(['#ff7a00', '#ffc21a', '#e0239a', '#17b26a', '#ff5a1f'][i]), spec: 0.5 })), mounds = Array.from({ length: 6 }, (_, i) => add([G.echoW], M.cone, { color: rgb(['#17b26a', '#e0239a', '#8a3ffc', '#17b26a', '#ff7a00', '#e0239a'][i]), spec: 0.2 }));
  const discTo = add([G.echoW], M.cyl, { color: rgb(C.yellow), emis: [0.4, 0.3, 0.02], alpha: 0.85, shadow: false }), discBack = add([G.echoW], M.cyl, { color: rgb('#ff7a00'), emis: [0.4, 0.15, 0.02], alpha: 0.85, shadow: false });
  const lWatchW = lab([G.echoW], 'n'), lDepth = lab([G.echoW], 'n'), lShip = lab([G.echoW], 'n');
  const echoV = () => (PE.medium === 'air' ? X.speedAir(PE.T) : X.MEDIA.sea.v);
  const echoLen = () => (PE.medium === 'air' ? PE.D : PE.depth);
  function ringGeo(cx, r, w, a0, a1) {                                                  // жердегі сақина доғасы [a0,a1] бұрышы бойынша
    const pos = [], nor = [], idx = [], y = 0.03; if (r < 0.01 || a1 <= a0) return { pos: new Float32Array(0), nor: new Float32Array(0), idx: new Uint32Array(0) };
    const n = Math.max(8, Math.round(140 * (a1 - a0) / TAU)); for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, ca = Math.cos(a), sa = Math.sin(a); pos.push(cx + (r - w / 2) * ca, y, (r - w / 2) * sa, cx + (r + w / 2) * ca, y, (r + w / 2) * sa); nor.push(0, 1, 0, 0, 1, 0); }
    for (let i = 0; i < n; i++) { const q = i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    return { pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint32Array(idx) };
  }
  const EMPTY = { pos: new Float32Array(0), nor: new Float32Array(0), idx: new Uint32Array(0) };
  function poseEcho() {
    const v = echoV(), d = echoLen(), tEcho = X.echoTime(d, v);
    if (PE.medium === 'air') {
      const dd = d * SC, vt = v * tE * SC, xc = dd;
      cliff.pos = [dd + 0.4, 1.6, 0]; cliff.scale = [0.8, 3.2, 10]; [0, 1, 2].forEach((i) => { cliffS[i].pos = [dd - 0.02, 0.5 + i * 0.9, 0]; cliffS[i].scale = [0.06, 0.28, 10.02]; });
      person.body.pos = [0, 0.5, 0]; person.body.scale = [0.26, 1.0, 0.26]; person.head.pos = [0, 1.2, 0]; person.head.scale = [0.3, 0.3, 0.3]; person.hat.pos = [0, 1.45, 0]; person.hat.scale = [0.3, 0.24, 0.3];
      const rI = vt, c = dd / Math.max(rI, 1e-6), HZ = 5, th0 = Math.atan(HZ / Math.max(dd, 0.05));
      let a0 = 0, a1 = TAU; if (c < 1) { a0 = Math.acos(c); a1 = TAU - a0; }
      eng.updateMesh(ringI.mesh, rI > 0.02 && rI < 2 * dd + 4 ? ringGeo(0, rI, 0.07 + 0.012 * rI, a0, a1) : EMPTY);
      const thE = vt > dd ? Math.min(th0, Math.acos(Math.min(1, dd / vt))) : 0;           // шағылған майдан: кескін көзі 2d қашықтықта, жартас ені ±8
      eng.updateMesh(ringE.mesh, thE > 0 ? ringGeo(2 * dd, vt, 0.07 + 0.012 * vt, Math.PI - thE, Math.PI + thE) : EMPTY);
      const xb1 = Math.min(vt, dd), xb2 = vt > dd ? Math.max(0, 2 * dd - vt) : -9;
      ballTo.visible = vt <= dd; ballTo.pos = [vt, 0.45, 0]; ballTo.scale = [0.1, 0.1, 0.1]; ballBack.visible = vt > dd && vt <= 2 * dd; ballBack.pos = [xb2, 0.45, 0]; ballBack.scale = [0.1, 0.1, 0.1]; void xb1;
      lWatch.pos = [0, 1.9, 0]; lWatch.set(`<b>t = ${fmt(tE, 2)} с</b>${tE >= tEcho ? '<br><span style="color:#d95a00">жаңғырық естілді</span>' : ''}`);
      lCliff.pos = [dd, 3.5, 0]; lCliff.set('жартас (шағылдырғыш)');
      distBar.pos = [dd / 2, 0.05, 1.0]; distBar.scale = [dd, 0.02, 0.03]; lDist.pos = [dd / 2, 0.25, 1.0]; lDist.set(`d = ${fmt(d, 0)} м`);
    }
    else {
      const Hd = 3.6, sy = Hd / d, vt = v * tE * sy, X0 = 0;
      sea.pos = [0, -Hd / 2, 0]; sea.scale = [60, Hd, 6]; surf.pos = [0, 0, 0]; surf.scale = [60, 0.05, 6]; bed.pos = [0, -Hd - 0.12, 0]; bed.scale = [60, 0.24, 6];
      ship.hull.pos = [0, 0.3, 0]; ship.hull.scale = [2.4, 0.4, 0.9]; ship.cab.pos = [-0.3, 0.7, 0]; ship.cab.scale = [0.9, 0.45, 0.65]; ship.fun.pos = [-0.5, 1.1, 0]; ship.fun.scale = [0.15, 0.45, 0.15]; ship.tr.pos = [0, -0.12, 0]; ship.tr.scale = [0.22, 0.22, 0.22];
      beam.pos = [0, -Hd / 2, 0]; beam.scale = [Hd * 0.4, Hd, Hd * 0.4]; beam.R = null;
      fish.forEach((f, i) => { f.pos = [-4 + i * 2 + (i % 2) * 0.5, -0.6 - (i % 3) * 0.55, (i - 2) * 0.35]; f.scale = [0.32, 0.14, 0.08]; });
      mounds.forEach((m, i) => { m.pos = [-5 + i * 2, -Hd + 0.15, (i % 2 ? 0.8 : -0.6)]; m.scale = [0.5, 0.5 + (i % 3) * 0.15, 0.5]; });
      discTo.visible = vt <= Hd; discTo.pos = [0, -vt, 0]; discTo.scale = [0.4 + vt * 0.28, 0.04, 0.4 + vt * 0.28]; discBack.visible = vt > Hd && vt <= 2 * Hd; discBack.pos = [0, -(2 * Hd - vt), 0]; discBack.scale = [0.4 + (2 * Hd - vt) * 0.28 + 1.0, 0.04, 0.4 + (2 * Hd - vt) * 0.28 + 1.0];
      lWatchW.pos = [3.0, 0.7, 0]; lWatchW.set(`<b>t = ${fmt(tE, 2)} с</b>${tE >= tEcho ? '<br><span style="color:#d95a00">қайтқан сигнал келді</span>' : ''}`); lDepth.pos = [4.6, -Hd / 2, 0]; lDepth.set(`тереңдік h = ${fmt(d, 0)} м<br>(сахна масштабы: ${fmt(Hd / d * 100, 2)} см/м)`); lShip.pos = [0, 1.7, 0]; lShip.set('кеме · эхолот');
    }
    return { v, d, tEcho };
  }
  function stepEcho(dt) { tE += dt; if (tE > X.echoTime(echoLen(), echoV()) + 1.5) tE = 0; }
  function shout() { tE = 0; }

  /* ================= 3. РЕЗОНАНС ТҮТІГІ ================= */
  const PT = { f: 440, L: 0.4, r: 0.02, T: 20, eps: 2, gamma: 60, sound: false };       // L м, r м, ε = PT.eps·1e-7, γ 1/с
  const NT = 100, YW = TT + 0.5, NP = 40;
  let fd = null, fdAcc = 0, fdDt = 0, fdPh = 0, scanRes = null, tTube = 0;
  const vT = () => X.speedAir(PT.T), rhoT = () => X.rhoAir(PT.T), epsT = () => PT.eps * 1e-7, Leff = () => PT.L + X.endCorr(PT.r);
  const outer = add([G.tube], M.cyl, { color: rgb('#cfe6f2'), alpha: 0.14, shadow: false }), water = add([G.tube], M.cyl, { color: rgb('#18a4ff'), alpha: 0.55, shadow: false }), baseCyl = add([G.tube], M.cyl, { color: rgb(C.navy), spec: 0.3 });
  const tubeG = add([G.tube], M.cyl, { color: rgb('#e8f3ff'), alpha: 0.2, shadow: false }), tubeRing = add([G.tube], M.cyl, { color: rgb(C.yellow), spec: 0.4 });
  const forkT = makeFork([G.tube]);
  const partT = Array.from({ length: NP }, (_, i) => add([G.tube], M.sphere, { color: RAIN[Math.round(i / (NP - 1) * 63)], spec: 0.5, shin: 50 }));
  const cellsT = Array.from({ length: NP - 1 }, () => add([G.tube], M.box, { color: DENS[32], shadow: false }));
  const envP = Kit.trail(eng, '#ee2f3f', 1, 0.4), envX = Kit.trail(eng, '#17b26a', 1, 0.4); G.tube.push(envP, envX);
  const mT = add([G.tube], M.box, { color: rgb(C.navy), spec: 0.2 }), mTF = add([G.tube], M.box, { color: rgb(C.green), emis: [0.08, 0.2, 0.1], shadow: false });
  const lT = [lab([G.tube], 'n'), lab([G.tube], 'n'), lab([G.tube], 'n'), lab([G.tube], 'n'), lab([G.tube], 'n')];
  const curve = document.createElement('div'); curve.className = 'graphbox'; curve.innerHTML = '<div class="gt"><b style="color:var(--txt)">Дыбыс деңгейі L(ұзындық), дБ</b><span><i style="background:#ee2f3f"></i>қысым (жабық ұш)</span></div>'; const cvc = document.createElement('canvas'); const dpr = Math.min(window.devicePixelRatio || 1, 2); cvc.width = 330 * dpr; cvc.height = 140 * dpr; cvc.style.width = '330px'; cvc.style.height = '140px'; curve.append(cvc); shell.stage.append(curve); const cx = cvc.getContext('2d'); cx.scale(dpr, dpr);
  function drawCurve() {
    if (P.mode !== 'tube') return; const w = 330, h = 140, Lm = 6, Rm = 8, Tm = 8, Bm = 18, pw = w - Lm - 28 - Rm, ph = h - Tm - Bm, Lmax = 1.0; cx.clearRect(0, 0, w, h);
    const css = PL.Theme.css; cx.strokeStyle = css('--line'); cx.fillStyle = css('--mut'); cx.font = '10px system-ui'; cx.lineWidth = 1; const x0 = Lm + 28; cx.beginPath(); cx.moveTo(x0, Tm); cx.lineTo(x0, Tm + ph); cx.lineTo(x0 + pw, Tm + ph); cx.stroke();
    const v = vT(), rho = rhoT(), dbOf = (L) => X.levelFromP(X.tubePressure(PT.f, L + X.endCorr(PT.r), v, PT.gamma, epsT(), rho, L + X.endCorr(PT.r))), pts = []; let mn = 1e9, mx = -1e9;
    for (let i = 0; i <= 300; i++) { const L = 0.02 + (Lmax - 0.02) * i / 300, db = dbOf(L); pts.push([L, db]); mn = Math.min(mn, db); mx = Math.max(mx, db); }
    const lo = Math.floor(mn / 10) * 10, hi = Math.ceil(mx / 10) * 10 + 0.001, X_ = (L) => x0 + (L - 0.02) / (Lmax - 0.02) * pw, Y_ = (d) => Tm + ph - (d - lo) / (hi - lo) * ph;
    cx.textAlign = 'right'; cx.fillText(hi.toFixed(0), x0 - 3, Tm + 8); cx.fillText(lo.toFixed(0), x0 - 3, Tm + ph); cx.textAlign = 'center'; [0.2, 0.4, 0.6, 0.8, 1.0].forEach((L) => cx.fillText(L.toFixed(1), X_(L), h - 4)); cx.textAlign = 'left'; cx.fillText('L, м', x0 + pw - 26, Tm + 8);
    cx.strokeStyle = PL.Theme.get() === 'light' ? '#c4202f' : '#ff6a76'; cx.lineWidth = 1.8; cx.beginPath(); pts.forEach(([L, d], i) => { i ? cx.lineTo(X_(L), Y_(d)) : cx.moveTo(X_(L), Y_(d)); }); cx.stroke();
    cx.setLineDash([3, 3]); cx.strokeStyle = '#ff7a00'; cx.beginPath(); cx.moveTo(X_(PT.L), Tm); cx.lineTo(X_(PT.L), Tm + ph); cx.stroke(); cx.setLineDash([]); const dn = dbOf(PT.L); cx.fillStyle = '#ff7a00'; cx.beginPath(); cx.arc(X_(PT.L), Y_(dn), 4, 0, TAU); cx.fill();
  }
  function fdReset() {
    const v = vT(), Le = Leff(), dx = Le / NT; fdDt = dx / v; fd = W.stringInit(NT); fdAcc = 0; fdPh = 0; const p = { gamma: PT.gamma, dt: fdDt, left: { type: 'flux', dx, eps: epsT(), w: TAU * PT.f, phi: 0 }, right: 'fixed' };
    const steps = Math.min(40000, Math.round(0.2 / fdDt)); for (let i = 0; i < steps; i++) W.stringStep(fd, p); tTube = fd.n * fdDt;
  }
  const SLOWT = 300;
  function stepTube(dt) {
    if (!fd) fdReset(); fdAcc += dt / SLOWT; const dx = Leff() / NT, p = { gamma: PT.gamma, dt: fdDt, left: { type: 'flux', dx, eps: epsT(), w: TAU * PT.f, phi: 0 }, right: 'fixed' }; let g = 0;
    while (fdAcc >= fdDt && g++ < 200) { fdAcc -= fdDt; W.stringStep(fd, p); }
  }
  const SK = 2.0, RK = 3.0;                                                              // көрсету масштабы: ұзындық ×2, радиус ×3 (көрнекілік үшін)
  function poseTube() {
    poseBench(4.4, 4.4, 2.5); const v = vT(), rho = rhoT(), lam = v / PT.f, Le = Leff(), xo = X.endCorr(PT.r), tubeBot = TT + 0.4, yTop = tubeBot + PT.L * SK, rd = PT.r * SK * RK;
    const ph = TAU * PT.f * (fd ? fd.n * fdDt : 0);
    outer.pos = [0, TT + 0.55, 0]; outer.scale = [rd + 0.13, 1.1, rd + 0.13]; water.pos = [0, TT + 0.2, 0]; water.scale = [rd + 0.12, 0.4, rd + 0.12]; baseCyl.pos = [0, TT + 0.025, 0]; baseCyl.scale = [rd + 0.2, 0.05, rd + 0.2];
    tubeG.pos = [0, tubeBot + (yTop - tubeBot) / 2, 0]; tubeG.scale = [rd, yTop - tubeBot, rd]; tubeRing.pos = [0, yTop, 0]; tubeRing.scale = [rd + 0.015, 0.014, rd + 0.015];
    /* FD күйінен ауа бөлшектері: x — виртуалды ашық ұштан (жоғары) жабық ұшқа (су беті) дейін, көрсету үшін ауытқу үлкейтілген */
    const dxs = Le / NT, ref = X.tubeAmp(PT.f, Le, v, PT.gamma, epsT(), 0.0) , samples = []; let mxA = 1e-30;
    for (let i = 0; i <= 80; i++) { const a = Math.abs(X.tubeAmp(PT.f, Le, v, PT.gamma, epsT(), Le * i / 80)); samples.push(a); if (a > mxA) mxA = a; } void ref;
    const sd = 0.5 * (PT.L * SK / NP) / mxA;                                              // ең үлкен ауытқу ≈ 0,5 бөлшек аралығы
    const pos = [];
    for (let i = 0; i < NP; i++) { const xx = (i + 0.5) / NP * PT.L + xo, j = clamp(Math.round(xx / dxs), 0, NT), xi = fd.y[j]; const yy = yTop - (xx - xo) * SK - xi * sd; pos.push(yy); partT[i].pos = [0, yy, 0.0]; partT[i].scale = [rd * 0.8, 0.014, 0.014]; partT[i].scale = [0.016, 0.016, 0.016]; }
    cellsT.forEach((o, i) => { const gap = Math.max(pos[i] - pos[i + 1], 1e-5), rhoRel = (PT.L * SK / NP) / gap, u = clamp((rhoRel - 0.3) / 1.4, 0, 1); o.color = DENS[Math.round(u * 63)]; o.pos = [rd * 0.5 + 0.09, (pos[i] + pos[i + 1]) / 2, 0]; o.scale = [0.1, gap, 0.1]; });
    /* орамалар (аналитикалық): ξ — жасыл (сол жақта), p — қызыл (оң жақта); жабық ұшта ξ-түйін, p-шоқтық */
    const ep = [], ex = [], pm = X.tubePressure(PT.f, Le, v, PT.gamma, epsT(), rho, Le), pref = Math.max(pm, 1e-12);
    for (let i = 0; i <= 40; i++) { const xx = xo + PT.L * i / 40, y = yTop - (xx - xo) * SK; ep.push([rd / 2 + 0.28 + 0.35 * X.tubePressure(PT.f, Le, v, PT.gamma, epsT(), rho, xx) / pref, y, 0]); ex.push([-rd / 2 - 0.28 - 0.35 * Math.abs(X.tubeAmp(PT.f, Le, v, PT.gamma, epsT(), xx)) / mxA, y, 0]); }
    envP.setPoints(ep, 0.012, 6); envX.setPoints(ex, 0.012, 6);
    forkT.pose(0, yTop + 0.12, ph, 0.02); forkT.box.visible = false; forkT.boxHole.visible = false; const db = X.levelFromP(pm);
    const frac = clamp((db - 40) / 80, 0.02, 1); mT.pos = [1.8, 1.7, 0]; mT.scale = [0.16, 2.2, 0.06]; mTF.pos = [1.8, 0.6 + 2.2 * frac / 2, 0.05]; mTF.scale = [0.11, 2.2 * frac, 0.05]; mTF.color = dbColor(db);
    lT[0].pos = [1.8, 2.95, 0]; lT[0].set(`<b>${fmt(db, 0)} дБ</b>`); lT[1].pos = [0.0, yTop + 0.85, 0]; lT[1].set(`камертон ${fmt(PT.f, 0)} Гц`); lT[2].pos = [rd / 2 + 0.55, (yTop + tubeBot) / 2, 0]; lT[2].set(`L = ${fmt(PT.L * 100, 1)} см`); lT[3].pos = [-rd / 2 - 0.9, yTop + 0.2, 0]; lT[3].set('<span style="color:#0c8f52">ξ: түйін жабық ұшта</span>'); lT[4].pos = [rd / 2 + 1.0, yTop + 0.2, 0]; lT[4].set('<span style="color:#c4202f">p: шоқтық жабық ұшта</span>');
    return { v, rho, lam, db, Le, yTop };
  }

  /* ================= ИНТЕРФЕЙС ================= */
  const chipT = UI.chip(shell.hud, '', 'big'), chipS = UI.chip(shell.hud, '');
  const pnl = shell.panel, sM = UI.section(pnl, 'Тәжірибе');
  UI.segment(sM, [['fork', 'Камертон'], ['echo', 'Жаңғырық'], ['tube', 'Резонанс']], P.mode, (k) => { P.mode = k; refresh(); });
  const sF = UI.section(pnl, 'Камертон және дыбыс толқыны');
  const slFf = UI.slider(sF, { label: 'Жиілік f', min: 200, max: 1000, step: 1, value: PF.f, unit: 'Гц', onInput: (v) => { PF.f = v; tF = 0; graphF.clear(); primeG(); } });
  UI.buttons(sF, [[-9, 'До'], [-5, 'Соль'], [0, 'Ля'], [3, 'До²'], [7, 'Ми²']].map(([n, tx]) => ({ text: tx, onClick: () => { slFf.set(Math.round(X.noteFreq(n))); } })));
  UI.slider(sF, { label: 'Ауа бөлшегінің ауытқуы ξ₀ (қатты/әлсіз дыбыс)', min: 0.05, max: 20, step: 0.05, value: PF.xi, unit: 'мкм', onInput: (v) => { PF.xi = v; } });
  UI.slider(sF, { label: 'Ауа температурасы t', min: -20, max: 40, step: 1, value: PF.T, unit: '°C', onInput: (v) => { PF.T = v; tF = 0; graphF.clear(); primeG(); } });
  const sl = document.createElement('div'); sl.className = 'ctl'; sl.innerHTML = '<div class="row"><span>Көрсету: баяулату</span></div>'; sF.append(sl);
  UI.segment(sl, [['100', '×100'], ['200', '×200'], ['500', '×500']], '200', (k) => { PF.slow = Number(k); tF = 0; graphF.clear(); primeG(); });
  const sE = UI.section(pnl, 'Жаңғырық және эхолот');
  const ew = document.createElement('div'); ew.className = 'ctl'; ew.innerHTML = '<div class="row"><span>Орта</span></div>'; sE.append(ew);
  UI.segment(ew, [['air', 'Ауа (жартас)'], ['water', 'Су (эхолот)']], PE.medium, (k) => { PE.medium = k; refresh(); });
  const slD = UI.slider(sE, { label: 'Жартасқа дейінгі қашықтық d', min: 10, max: 300, step: 5, value: PE.D, unit: 'м', onInput: (v) => { PE.D = v; shout(); reframeEcho(); } });
  UI.slider(sE, { label: 'Ауа температурасы t', min: -20, max: 40, step: 1, value: PE.T, unit: '°C', onInput: (v) => { PE.T = v; shout(); } });
  UI.slider(sE, { label: 'Теңіз тереңдігі h', min: 20, max: 2000, step: 10, value: PE.depth, unit: 'м', onInput: (v) => { PE.depth = v; shout(); } });
  UI.buttons(sE, [{ text: '📢 Айқайлау / сигнал беру', cls: 'pri', onClick: shout }]);
  const sT = UI.section(pnl, 'Резонанс түтігі (бір ұшы су бетімен жабық)');
  const slTf = UI.slider(sT, { label: 'Камертон жиілігі f', min: 256, max: 1024, step: 1, value: PT.f, unit: 'Гц', onInput: (v) => { PT.f = v; fdReset(); scanRes = null; } });
  UI.buttons(sT, [[-9, 'До'], [0, 'Ля'], [3, 'До²'], [12, 'Ля²']].map(([n, tx]) => ({ text: tx, onClick: () => { slTf.set(Math.round(X.noteFreq(n))); } })));
  const slL = UI.slider(sT, { label: 'Ауа бағанасының ұзындығы L', min: 0.05, max: 1.0, step: 0.005, value: PT.L, unit: 'м', onInput: (v) => { PT.L = v; fdReset(); } });
  UI.slider(sT, { label: 'Түтік радиусы r', min: 1, max: 4, step: 0.5, value: PT.r * 100, unit: 'см', onInput: (v) => { PT.r = v / 100; fdReset(); scanRes = null; } });
  UI.slider(sT, { label: 'Ауа температурасы t', min: -20, max: 40, step: 1, value: PT.T, unit: '°C', onInput: (v) => { PT.T = v; fdReset(); scanRes = null; } });
  UI.slider(sT, { label: 'Камертонның қуаты ε (×10⁻⁷)', min: 0.5, max: 6, step: 0.1, value: PT.eps, unit: '', onInput: (v) => { PT.eps = v; fdReset(); } });
  UI.buttons(sT, [{ text: '🔎 Резонанстарды іздеу (L₁, L₂, L₃)', cls: 'pri', onClick: () => { doScan(); } }]);
  UI.buttons(sT, [1, 2, 3].map((n) => ({ text: `L${n}-ге қою`, onClick: () => { const lam = vT() / PT.f, L = X.closedLen(n, lam, PT.r); if (L >= 0.05 && L <= 1.0) slL.set(Math.round(L * 1000) / 1000); } })));
  const sSnd = UI.section(pnl, 'Дыбыс (құлаққап/динамик)'), sndB = UI.buttons(sSnd, [{ id: 'snd', text: '🔊 Дыбысты қосу', onClick: () => { toggleSound(); } }]);
  UI.note(sSnd, 'Браузер дыбысты тек батырма басқаннан кейін қосады. Дыбыс деңгейі теориядағы дБ-ге сәйкес бейнеленген (қарапайым сызықтық сәйкестік), толық дәл акустикалық калибровка емес.');
  const sS = UI.section(pnl, 'Уақыт'); UI.slider(sS, { label: 'Уақыт масштабы', min: 0.1, max: 2, step: 0.1, value: 1, unit: '×', onInput: (v) => { P.scale = v; } });
  const sTT = UI.section(pnl, 'Теория'), roT = UI.readout(sTT, [['a', '', ''], ['b', '', '', true], ['c', '', ''], ['d', '', ''], ['e', '', '']]);
  const sXX = UI.section(pnl, 'Тәжірибе'), roX = UI.readout(sXX, [['a', '', ''], ['b', '', '', true], ['c', '', ''], ['d', '', '']]);
  const rowLab = (ro, labels) => { Object.keys(ro.cells).forEach((k, i) => { const td = ro.cells[k].parentElement.previousSibling; td.textContent = labels[i] || ''; ro.cells[k].parentElement.parentElement.style.display = labels[i] ? '' : 'none'; }); };
  UI.theory(pnl, 'Формулалар мен идея', `
    <p><b>Дыбыс</b> — ортада (ауада, суда, қатты денеде) таралатын қума механикалық толқын; вакуумда таралмайды. Адам құлағы шамамен <span class="fm">16 Гц – 20 кГц</span> жиіліктерді естиді. Жиілік <span class="fm">f</span> — дыбыстың <b>биіктігін</b> (тоны), амплитуда — <b>қаттылығын</b> анықтайды. Толқын ұзындығы <span class="fm">λ = v/f</span>.</p>
    <p><b>Жылдамдық</b> ортаға тәуелді: ауада <span class="fm">v = 331,3·√(1 + t/273,15) ≈ 331 + 0,6t</span> (20 °C-та ≈ 343 м/с), суда ≈ 1480 м/с, болатта ≈ 5100 м/с. Ауа қыздырылса, дыбыс тез таралады. Жазық толқында ауа бөлшегінің ауытқуы <span class="fm">ξ = ξ₀ sin(ωt − kx)</span>, қысымның өзгерісі <span class="fm">Δp_max = ρ·v·ω·ξ₀</span>, қарқындылық <span class="fm">I = Δp_max²/(2ρv)</span>, дыбыс деңгейі <span class="fm">L = 10·lg(I/I₀)</span>, <span class="fm">I₀ = 10⁻¹² Вт/м²</span> (есту шегі, 0 дБ). Амплитуда екі есе өссе, деңгей +6 дБ; қарқындылық 10 есе өссе, +10 дБ.</p>
    <p><b>Жаңғырық</b> — дыбыс кедергіден шағылып қайтады. Дыбыс <span class="fm">2d</span> жол жүреді, сондықтан <span class="fm">t = 2d/v</span>, ал <span class="fm">d = v·t/2</span>. Құлақ 0,1 с-тан кем кідірісті ажырата алмайды, сондықтан айқын жаңғырық үшін <span class="fm">d ≥ v·0,1/2 ≈ 17 м</span>. Эхолот осы формуламен теңіз тереңдігін өлшейді (су ішінде v ≈ 1500 м/с). Сахнада сақина — толқын майданы; шағылған толқын — жартастағы «айна кескіндегі» (2d қашықтықтағы) көздің сақинасы.</p>
    <p><b>Резонанс түтігі:</b> бір ұшы жабық (су беті), екіншісі ашық түтіктегі ауа бағанасында тұрғын толқын пайда болады: жабық ұшта ауытқу түйіні (қысым шоқтығы), ашық ұшта ауытқу шоқтығы. Резонанс шарты <span class="fm">L + 0,6r = (2n − 1)·λ/4</span>, жиіліктері <span class="fm">f_n = (2n − 1)·v/(4(L + 0,6r))</span> (тек тақ гармоникалар). <span class="fm">0,6r</span> — ашық ұштың түзетуі. Ұшты түзету екі резонанстың айырымында жойылады: <span class="fm">λ = 2(L₂ − L₁)</span>, <span class="fm">v = λf</span>. Модель ауа бағанасы үшін <span class="fm">y_tt = v²y_xx − γy_t</span> толқын теңдеуін шешеді (ашық ұштағы камертон — нүктелік көз), аналитикалық шешіммен сәйкес. Көрсету: камертон мен ауа бөлшектерінің қозғалысы баяулатылған (дыбыс 340 м/с-пен таралады және 440 Гц-те тербеліс көзге көрінбейді), бөлшек ауытқуы көрінуі үшін үлкейтілген.</p>`);

  let lastDb = 60, lastF = 440;
  function toggleSound() { if (Snd.on) { Snd.stop(); } else { Snd.start(P.mode === 'tube' ? PT.f : PF.f, 0.05); } sndB.snd.textContent = Snd.on ? '🔇 Дыбысты өшіру' : '🔊 Дыбысты қосу'; }
  function doScan() { const v = vT(), rho = rhoT(); const Ls = X.scanResonances(PT.f, v, PT.r, PT.gamma, epsT(), rho, 0.02, 1.0, 4000); scanRes = Ls.slice(0, 3); }

  function reframeEcho() { if (P.mode !== 'echo') return; if (PE.medium === 'air') { const dd = PE.D * SC; frame(dd / 2 + 0.4, 0.3, (dd / 2 + 2.0) * 1.2, 2.0, 0.1, 0.55); } else frame(0, -1.5, 6.0, 3.0, 0.0, 0.03); }
  function frame(cx0, cy, halfW, halfH, yaw, pitch) { const asp = (eng.cssW || 900) / (eng.cssH || 600), tf = Math.tan(eng.fov / 2), dd = Math.max(halfW / (tf * Math.min(asp, 1.6)), halfH / tf); eng.flyTo([cx0, cy, 0], dd, yaw, pitch); }
  function refresh() {
    ['fork', 'echoA', 'echoW', 'tube', 'bench'].forEach((k) => G[k].forEach((o) => { o.visible = false; }));
    const m = P.mode, on = (a) => a.forEach((o) => { o.visible = true; });
    if (m === 'fork') { on(G.bench); on(G.fork); } if (m === 'tube') { on(G.bench); on(G.tube); } if (m === 'echo') { on(PE.medium === 'air' ? G.echoA : G.echoW); }
    ground.visible = !(m === 'echo' && PE.medium === 'water');
    sF.style.display = m === 'fork' ? '' : 'none'; sE.style.display = m === 'echo' ? '' : 'none'; sT.style.display = m === 'tube' ? '' : 'none';
    graphF.box.style.display = m === 'fork' ? '' : 'none'; curve.style.display = m === 'tube' ? '' : 'none';
    if (m === 'echo') { scenery.update(3, [PE.D * SC / 2, 0, 0], { x0: -1, x1: PE.D * SC + 1, zFront: 4, zBack: -4 }); scenery.setVisible(PE.medium === 'air'); } else { scenery.update(1, [0, 0, 0], { x0: -6, x1: 6, zFront: 5, zBack: -5 }); scenery.setVisible(true); }
    if (m === 'echo') { shout(); } if (m === 'fork') { tF = 0; graphF.clear(); primeG(); } if (m === 'tube') { fdReset(); }
    if (m === 'fork') { frame(0, 1.2, 3.0, 1.15, 0.06, 0.05); rowLab(roT, ['Жиілік f · период T = 1/f', 'Дыбыс жылдамдығы v(t) = 331,3√(1+t/273,15)', 'Толқын ұзындығы λ = v/f', 'Қысым амплитудасы Δp = ρvωξ₀', 'Қарқындылық I · деңгей L = 10lg(I/I₀)']); rowLab(roX, ['Микрофондар арасындағы фаза айырымы Δφ = kΔx', 'Дыбыс деңгейі', 'Толқын майданы жеткен жер', '']); }
    if (m === 'echo') { reframeEcho(); rowLab(roT, ['Дыбыс жылдамдығы v', 'Жаңғырық уақыты t = 2d/v', 'Айқын жаңғырықтың ең аз қашықтығы v·0,1/2', 'Құлақ ажырата ма? (t ≥ 0,1 с)', 'Кері есеп: d = v·t/2']); rowLab(roX, ['Секундомер t', 'Толқын майданының жолы v·t', 'Қайтқан майдан тұрақты ұшында: жол 2d', '']); }
    if (m === 'tube') { frame(0, 2.0, 2.2, 1.85, 0.05, 0.03); rowLab(roT, ['Дыбыс жылдамдығы v · λ = v/f', 'Резонанс ұзындықтары L₁ · L₂ · L₃ = (2n−1)λ/4 − 0,6r', 'Қазіргі L-ге резонанс жиіліктері f₁ · f₂ · f₃', 'Тұрғын толқын: ауытқу түйіні жабық ұшта', 'Қысым максимумы L_ұшта (дБ)']); rowLab(roX, ['Қысым дыбыс деңгейі (жабық ұш)', 'Резонанс бұрылысы L₁ · L₂ · L₃ (сканерлеу)', 'λ = 2(L₂ − L₁) · v = λf (өлшенген)', 'Резонанс па?']); }
    eng.snapCamera();
  }

  eng.onFrame = (dt) => {
    const d = Math.min(dt, 0.1) * P.scale, m = P.mode;
    if (d > 0) { if (m === 'fork') stepFork(d); else if (m === 'echo') stepEcho(d); else stepTube(d); }
    if (m === 'fork') {
      const s = poseFork(), dphi = s.k * (MIC[1] - MIC[0]), ts = tF / PF.slow;
      roT.set('a', `${fmt(s.f, 0)} Гц · ${fmt(s.T * 1000, 2)} мс`); roT.set('b', `${fmt(s.v, 2)} м/с`); roT.set('c', `${fmt(s.lam, 3)} м`); roT.set('d', `${fmt(s.p, 3)} Па (ξ₀ = ${fmt(PF.xi, 2)} мкм)`); roT.set('e', `${fmt(s.I * 1e6, 3)} мкВт/м² · ${fmt(s.L, 1)} дБ`);
      roX.set('a', `${fmt(dphi / TAU, 2)}·2π = ${fmt(((dphi % TAU) / Math.PI), 2)}π (Δx = ${fmt(MIC[1] - MIC[0], 1)} м = ${fmt((MIC[1] - MIC[0]) / s.lam, 2)}λ)`); roX.set('b', `${fmt(s.L, 1)} дБ`); roX.set('c', `${fmt(Math.min(s.v * ts, 4), 2)} м (көрсету уақыты ${fmt(ts * 1000, 2)} мс)`);
      chipT.set(`f = <b>${fmt(s.f, 0)}</b> Гц &nbsp; λ = <b>${fmt(s.lam, 2)}</b> м`); chipS.set(`v = ${fmt(s.v, 1)} м/с · ${fmt(s.L, 0)} дБ · ${s.f < 16 ? 'есітілмейді' : 'естіледі'}`);
      if (Snd.on) Snd.set(s.f, gainFromDb(s.L));
    } else if (m === 'echo') {
      const r = poseEcho(), v = r.v, dm = X.minEchoDistance(v), t = X.echoTime(r.d, v);
      roT.set('a', `${fmt(v, 1)} м/с`); roT.set('b', `${fmt(t, 3)} с`); roT.set('c', `${fmt(dm, 2)} м`); roT.set('d', t >= 0.1 ? 'иә: айқын жаңғырық' : 'жоқ: дыбыспен қосылып кетеді'); roT.set('e', `${fmt(X.echoDistance(t, v), 1)} м`);
      roX.set('a', `${fmt(tE, 3)} с`); roX.set('b', `${fmt(Math.min(v * tE, 2 * r.d), 1)} м`); roX.set('c', tE >= t ? `иә (t = ${fmt(t, 3)} с)` : 'жоқ');
      chipT.set(`t = 2d/v = <b>${fmt(t, 2)}</b> с`); chipS.set(PE.medium === 'air' ? `v = ${fmt(v, 1)} м/с · d = ${fmt(r.d, 0)} м` : `су: v = ${fmt(v, 0)} м/с · h = ${fmt(r.d, 0)} м · эхолот`);
    } else {
      const r = poseTube(), lam = r.lam, rn = X.closedLen, fn = (n) => X.closedFreq(n, r.v, PT.L, PT.r), Lr = [1, 2, 3].map((n) => rn(n, lam, PT.r));
      const gain = 1 / Math.max(1e-9, Math.abs(Math.cos(TAU * PT.f * r.Le / r.v))), isRes = gain > 6;
      roT.set('a', `${fmt(r.v, 1)} м/с · ${fmt(lam, 3)} м`); roT.set('b', Lr.map((L) => (L > 0 ? fmt(L * 100, 1) : '—')).join(' · ') + ' см'); roT.set('c', [1, 2, 3].map((n) => fmt(fn(n), 0)).join(' · ') + ' Гц'); roT.set('d', 'ξ(жабық ұш) = 0 · p — максимум'); roT.set('e', `${fmt(r.db, 1)} дБ`);
      roX.set('a', `${fmt(r.db, 1)} дБ`); roX.set('b', scanRes ? scanRes.map((L) => fmt(L * 100, 1)).join(' · ') + ' см' : '— (🔎 басыңыз)');
      if (scanRes && scanRes.length >= 2) { const lm = 2 * (scanRes[1] - scanRes[0]); roX.set('c', `${fmt(lm, 3)} м · ${fmt(lm * PT.f, 1)} м/с (нақты ${fmt(r.v, 1)})`); } else roX.set('c', '—');
      roX.set('d', isRes ? 'иә — қатты дыбыс' : 'жоқ');
      chipT.set(`L = <b>${fmt(PT.L * 100, 1)}</b> см &nbsp; λ/4 = ${fmt(lam / 4 * 100, 1)} см`); chipS.set(isRes ? `<b>резонанс!</b> L + 0,6r = ${fmt((PT.L + 0.6 * PT.r) / (lam / 4), 2)}·λ/4 · ${fmt(r.db, 0)} дБ` : `резонанс емес · ${fmt(r.db, 0)} дБ`);
      if (Snd.on) Snd.set(PT.f, gainFromDb(r.db)); drawCurve();
    }
    graphF.draw(); eng.shadowCenter = [0, 0.8, 0]; eng.shadowRadius = 8;
  };
  window.__snd = { P, PF, PE, PT, get fd() { return fd; }, setMode(m) { P.mode = m; refresh(); }, refresh, doScan, get scanRes() { return scanRes; }, fdReset, shout, get tE() { return tE; }, set tE(v) { tE = v; } };
  refresh(); eng.start();
})();
