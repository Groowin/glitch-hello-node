/* Тақырып: Агрегаттық күй өзгерістері — мұздың балқуы, қайнау, конденсация, қату (T–t қисығы, λ және L),
   мұз + су қоспасы, p–T фазалық диаграмма (қайнау температурасы қысымға тәуелді), ылғалдылық және шық нүктесі.
   Барлық санақ — PL.X_phase (энтальпия моделі, Вагнер–Прусс қаныққан бу қысымы). */
(function () {
  'use strict';
  const { UI, Kit } = PL, X = PL.X_phase, W = X.W, fmt = UI.fmt, rgb = PL.rgb, TAU = 2 * Math.PI;
  const shell = UI.shell({ title: 'Агрегаттық күй өзгерістері', sub: 'балқу · булану · конденсация · p–T диаграмма · ылғалдылық · 8-сынып' });
  const eng = UI.boot(shell, { skyTop: [0.10, 0.34, 0.88], skyBot: [0.74, 0.88, 1.0], fogK: 0.0032 });
  window.__eng = eng;
  const M = Kit.meshes(eng), ground = Kit.ground(eng, M, 4000, '#46b35a'), scenery = Kit.natureAuto(eng, M, { seed: 19 });
  scenery.update(1, [0, 0, 0], { x0: -5, x1: 5, zFront: 4, zBack: -4 });
  const P = { mode: 'heat' }, TT = 0.62;
  const G = { heat: [], ice: [], diag: [], hum: [], common: [] };
  const add = (groups, geo, o) => { const ob = eng.add(geo, o); groups.forEach((g) => g.push(ob)); return ob; };
  const lab = (groups, cls) => { const l = eng.label('', [0, 0, 0], cls || 'n'); groups.forEach((g) => g.push(l)); return l; };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const dark = () => PL.Theme.get() !== 'light';
  const STOPS = [[0, [0.10, 0.22, 0.95]], [0.22, [0.0, 0.70, 1.0]], [0.42, [0.10, 0.90, 0.55]], [0.6, [0.98, 0.90, 0.15]], [0.8, [1.0, 0.50, 0.08]], [1, [0.92, 0.07, 0.15]]];
  function heatS(f) { f = clamp(f, 0, 1); for (let i = 1; i < STOPS.length; i++) if (f <= STOPS[i][0]) { const [a, ca] = STOPS[i - 1], [b, cb] = STOPS[i], k = (f - a) / (b - a); return ca.map((v, j) => v + (cb[j] - v) * k); } return STOPS[STOPS.length - 1][1]; }
  const heatL = (T) => heatS((T + 20) / 140).map((v) => Math.pow(v, 2.2));
  const C = { table: '#1b8fa8', edge: '#0d6a80', wood: '#d97a1f' };
  const table = add([G.common], M.box, { color: rgb(C.table), spec: 0.35, shin: 40 }), tableEdge = add([G.common], M.box, { color: rgb(C.edge), spec: 0.2 });
  const legs = [0, 1, 2, 3].map(() => add([G.common], M.box, { color: rgb(C.wood), spec: 0.15 }));
  function layTable(cx, w, d) { table.scale = [w, 0.07, d]; table.pos = [cx, TT - 0.035, 0]; tableEdge.scale = [w + 0.07, 0.05, d + 0.07]; tableEdge.pos = [cx, TT - 0.095, 0]; legs.forEach((o, i) => { o.scale = [0.1, TT - 0.12, 0.1]; o.pos = [cx + (i % 2 ? 1 : -1) * (w / 2 - 0.15), (TT - 0.12) / 2, (i < 2 ? 1 : -1) * (d / 2 - 0.15)]; }); }
  function frame(cx, cy, halfW, halfH, yaw, pitch) { const asp = (eng.cssW || 900) / (eng.cssH || 600), tf = Math.tan(eng.fov / 2), dd = Math.max(halfW / (tf * Math.min(asp, 1.5)), halfH / tf); eng.flyTo([cx, cy, 0], dd, yaw, pitch); }
  const RB = 0.62, HB = 1.35, LIT = 2.0;                                                // стақан радиусы, биіктігі; 1 л → LIT биіктік бірлігі (шартты масштаб)
  const rnd = (() => { let s = 12345; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();

  /* ---- мұз/су/бу түстері ---- */
  const COL = { ice: '#6fc8ff', melt: '#27e0d2', water: '#2f8bff', boil: '#ff9a2a', steam: '#ff5a66' }, NAME = { ice: 'Мұз', melt: 'Балқу', water: 'Су', boil: 'Қайнау', steam: 'Бу' };
  const ICEC = [0.55, 0.85, 1.0], ICEE = [0.10, 0.22, 0.30];

  /* ================= 1. ҚЫЗДЫРУ / СУЫТУ ================= */
  const PH = { m: 0.2, P: 500, g: 0, scale: 25, dir: 1 }, TA = 20;
  const plate = add([G.heat], M.box, { color: rgb('#2c3340'), spec: 0.5 }), glow = add([G.heat], M.cyl, { color: rgb('#ff5a1f'), emis: [1, 0.2, 0.05], shadow: false });
  const wallH = add([G.heat], M.cyl, { color: rgb('#dff1ff'), alpha: 0.2, spec: 1, shin: 100, shadow: false });
  const liqH = add([G.heat], M.cyl, { color: [0, 0.3, 1], emis: [0.03, 0.1, 0.3], spec: 0.6, shin: 60, alpha: 0.82, shadow: false });
  const iceH = add([G.heat], M.cyl, { color: ICEC, emis: ICEE, spec: 0.9, shin: 80, alpha: 0.78, shadow: false });
  const gasH = add([G.heat], M.cyl, { color: [1, 0.3, 0.3], emis: [0.3, 0.05, 0.05], alpha: 0.0, shadow: false });
  const bub = [], puff = [];
  for (let i = 0; i < 40; i++) bub.push({ o: add([G.heat], M.sphere, { color: [0.9, 0.97, 1], emis: [0.3, 0.35, 0.4], alpha: 0.7, shadow: false }), x: 0, z: 0, y: 0, v: 0, on: false });
  for (let i = 0; i < 34; i++) puff.push({ o: add([G.heat], M.sphere, { color: [1, 1, 1], emis: [0.5, 0.5, 0.55], alpha: 0.0, shadow: false }), x: 0, y: 0, z: 0, u: 1, on: false });
  const tubeH = add([G.heat], M.cyl, { color: rgb('#e8f4ff'), alpha: 0.35, spec: 1, shin: 100, shadow: false }), colH = add([G.heat], M.cyl, { color: rgb('#ff2a2a'), emis: [0.7, 0.05, 0.05], shadow: false });
  const lStage = lab([G.heat], 'f'), lTemp = lab([G.heat], 'v'), lHot = lab([G.heat], 'sm');
  let S = null, hist = [], tsH = 0, lastPh = 'ice';
  function initHeat() { S = PH.dir > 0 ? X.createSample(PH.m, -20, 'ice') : X.createSample(PH.m, 120, 'steam'); hist = []; tsH = -99; lastPh = X.sampleState(S).phase; puff.forEach((p) => { p.on = false; }); bub.forEach((b) => { b.on = false; }); }
  const Pnow = () => PH.dir * PH.P, theory = () => { const m = PH.m, P = PH.P; if (PH.dir > 0) { const t = X.heatingTimes(m, P, -20, 120); return { t1: t.t1, t2: t.t2, t3: t.t3, t4: t.t4, t5: t.t5 }; } const a = m * W.cg * 20 / P, b = a + m * W.lv / P, c = b + m * W.cl * 100 / P, d = c + m * W.lf / P, e = d + m * W.cs * 20 / P; return { t1: a, t2: b, t3: c, t4: d, t5: e }; };
  function stepHeat(dt) {
    let left = dt * PH.scale; const th = theory(), tEnd = th.t5 * 1.0;
    while (left > 1e-9) {
      const st = X.sampleState(S); if ((PH.dir > 0 && st.T >= 120 - 1e-9 && st.phase === 'steam') || (PH.dir < 0 && st.phase === 'ice' && st.T <= -20 + 1e-9)) break;
      const h = Math.min(left, 0.5); X.sampleStep(S, h, Pnow(), PH.g, TA); left -= h;
      if (S.t - tsH >= Math.max(0.5, tEnd / 400)) { tsH = S.t; const q = X.sampleState(S); hist.push([S.t, q.T, q.phase]); }
    }
  }
  function layHeat() {
    layTable(0, 4.2, 3.0); const y0 = TT;
    plate.scale = [1.5, 0.12, 1.5]; plate.pos = [0, y0 + 0.06, 0]; glow.scale = [0.62, 0.02, 0.62]; glow.pos = [0, y0 + 0.125, 0];
    wallH.scale = [RB, HB, RB]; wallH.pos = [0, y0 + 0.14 + HB / 2, 0]; lStage.pos = [0, y0 + 2.1, 0]; lTemp.pos = [0, y0 + 1.78, 0]; lHot.pos = [0, y0 - 0.12, 1.0];
  }
  const thSet = (x, y, z, Hh, T, T0 = -30, T1 = 130) => { tubeH.scale = [0.03, Hh, 0.03]; tubeH.pos = [x, y + Hh / 2, z]; const h = Math.max(0.02, Hh * clamp((T - T0) / (T1 - T0), 0, 1)); colH.scale = [0.016, h, 0.016]; colH.pos = [x, y + h / 2, z]; };
  function updHeat(dt, t) {
    const y0 = TT + 0.14, st = X.sampleState(S), m = PH.m, ph = st.phase;
    let mi = 0, mw = 0, mg = 0;
    if (ph === 'ice') mi = m; else if (ph === 'melt') { mi = m * (1 - st.x); mw = m * st.x; } else if (ph === 'water') mw = m; else if (ph === 'boil') { mw = m * (1 - st.x); mg = m * st.x; } else mg = m;
    const Vw = mw / W.rhoW * 1000, Vi = mi / W.rhoI * 1000, Vs = mi / W.rhoW * 1000, level = (mw > 1e-9 ? Vw + Vs : 0) * LIT, ra = 0.9 * RB;
    liqH.visible = mw > 1e-6; const hw = Math.max(0.01, (Vw + (mw > 1e-9 ? Vs : 0)) * LIT); liqH.scale = [RB * 0.97, hw, RB * 0.97]; liqH.pos = [0, y0 + 0.02 + hw / 2, 0]; const wc = heatL(Math.max(0, st.T)); liqH.color = wc; liqH.emis = wc.map((v) => v * 0.4);
    iceH.visible = mi > 1e-6; const hi = Math.max(0.01, Vi * LIT / 0.81), sub = Vs * LIT / 0.81, bot = mw > 1e-9 ? Math.max(0.02, level - sub + 0.02) : 0.02; iceH.scale = [ra, hi, ra]; iceH.pos = [0, y0 + bot + hi / 2, 0];
    const cold = clamp((0 - st.T) / 20, 0, 1); iceH.color = [0.55 - 0.15 * cold, 0.85 - 0.1 * cold, 1]; iceH.emis = [ICEE[0], ICEE[1] + 0.05 * cold, ICEE[2]];
    gasH.visible = ph === 'steam'; gasH.alpha = ph === 'steam' ? 0.22 : 0; gasH.scale = [RB * 0.96, HB - 0.12, RB * 0.96]; gasH.pos = [0, y0 + 0.06 + (HB - 0.12) / 2, 0]; const gc = heatL(st.T); gasH.color = gc; gasH.emis = gc.map((v) => v * 0.6);
    const heating = Pnow() > 0, boiling = ph === 'boil' || (ph === 'water' && st.T > 96), cond = ph === 'boil' && !heating, rate = clamp(Math.abs(Pnow()) / 800, 0.15, 1.2);
    /* көпіршіктер: қайнағанда түптен көтеріледі */
    bub.forEach((b) => {
      if (!b.on) { if (ph === 'boil' && heating && rnd() < dt * 20 * rate) { b.on = true; const a = rnd() * TAU, r = Math.sqrt(rnd()) * RB * 0.8; b.x = Math.cos(a) * r; b.z = Math.sin(a) * r; b.y = 0.06; b.v = 0.8 + rnd() * 0.7; b.s = 0.03 + rnd() * 0.035; } else { b.o.visible = false; return; } }
      b.y += b.v * dt * (0.6 + b.y * 0.8); b.s *= 1 + dt * 0.5; const top = hw; if (b.y >= top) { b.on = false; b.o.visible = false; return; } b.o.visible = true; b.o.scale = [b.s, b.s, b.s]; b.o.pos = [b.x + 0.015 * Math.sin(t * 9 + b.z * 20), y0 + b.y, b.z];
    });
    /* бу бұрқақтары: булану кезінде (немесе су 85 °C-тан жоғары) жоғары көтеріліп сейіледі */
    puff.forEach((p) => {
      if (!p.on) { const want = (ph === 'boil' && heating) ? 1 : (heating && ph === 'water' ? clamp((st.T - 80) / 20, 0, 1) * 0.35 : (ph === 'steam' && heating ? 0.9 : 0)); if (rnd() < dt * 14 * want) { p.on = true; const a = rnd() * TAU, r = rnd() * RB * 0.7; p.x = Math.cos(a) * r; p.z = Math.sin(a) * r; p.y = Math.max(hw, ph === 'steam' ? 0.3 : hw) + 0.02; p.u = 0; p.s = 0.1 + rnd() * 0.1; p.vx = (rnd() - 0.5) * 0.2; } else { p.o.visible = false; return; } }
      p.u += dt / 2.6; if (p.u >= 1) { p.on = false; p.o.visible = false; return; } p.y += dt * (0.35 + 0.5 * p.u) * rate * 1.2; p.x += p.vx * dt; const s = p.s * (1 + 3.2 * p.u); p.o.visible = true; p.o.scale = [s, s * 0.8, s]; p.o.pos = [p.x, y0 + p.y, p.z]; p.o.alpha = 0.5 * (1 - p.u) * Math.min(1, p.u * 8); p.o.emis = [0.5, 0.5, 0.55];
    });
    /* суытуда конденсация тамшылары (бу → су): стақанның жоғарғы бөлігінде тамшы */
    const g2 = clamp(Math.abs(Pnow()) / 600, 0.25, 1) * (heating ? 1 : 0.0) + 0.0; glow.visible = true; const pw = Math.abs(Pnow()) / 1000;
    if (heating) { glow.color = rgb('#ff5a1f'); glow.emis = [clamp(0.5 + pw, 0.5, 1.4), 0.2 * clamp(0.5 + pw, 0, 1), 0.05]; } else { glow.color = rgb('#3a8bff'); glow.emis = [0.05, 0.25 + 0.5 * clamp(pw, 0, 0.8), 0.9]; }
    thSet(0.76, y0 - 0.02, 0.36, 1.6, st.T);
    lStage.set(`${NAME[ph]}${ph === 'melt' ? ` · ${fmt(st.x * 100, 0)} % ${PH.dir > 0 ? 'еріді' : 'сұйық'}` : ph === 'boil' ? ` · ${fmt(st.x * 100, 0)} % бу` : ''}`); lTemp.set(`${fmt(st.T, 1)} °C`); lHot.set(heating ? `қыздырғыш P = ${fmt(PH.P, 0)} Вт` : `салқындатқыш P = −${fmt(PH.P, 0)} Вт`);
    if (ph !== lastPh) lastPh = ph;
  }

  /* ================= 2. МҰЗ + СУ ================= */
  const PI = { mi: 0.1, Ti: -5, mw: 0.3, Tw: 40, scale: 20 }, GI = 8;
  const wallI = add([G.ice], M.cyl, { color: rgb('#dff1ff'), alpha: 0.2, spec: 1, shin: 100, shadow: false }), liqI = add([G.ice], M.cyl, { color: [0, 0.3, 1], emis: [0.03, 0.1, 0.3], spec: 0.6, shin: 60, alpha: 0.78, shadow: false });
  const tubeI = add([G.ice], M.cyl, { color: rgb('#e8f4ff'), alpha: 0.35, spec: 1, shin: 100, shadow: false }), colI = add([G.ice], M.cyl, { color: rgb('#ff2a2a'), emis: [0.7, 0.05, 0.05], shadow: false });
  const cubes = []; for (let i = 0; i < 10; i++) cubes.push({ o: add([G.ice], M.box, { color: ICEC, emis: ICEE, spec: 0.95, shin: 90, alpha: 0.82, shadow: false }), a: i * 2.4, r: 0.12 + (i % 3) * 0.12, ph: rnd() * TAU, tilt: [rnd() * 0.5, rnd() * TAU, rnd() * 0.5] });
  const lI1 = lab([G.ice], 'f'), lI2 = lab([G.ice], 'v'), lI3 = lab([G.ice], 'sm');
  let SI = null, histI = [], tsI = 0, eqI = null;
  function initIce() { SI = X.iceWaterInit(PI.mi, PI.Ti, PI.mw, PI.Tw); SI.m0 = PI.mi; histI = []; tsI = -99; eqI = X.mixIceWater(PI.mi, PI.Ti, PI.mw, PI.Tw); }
  function stepIce(dt) { let left = dt * PI.scale; while (left > 1e-9) { const h = Math.min(left, 0.25); X.iceWaterStep(SI, h, GI); left -= h; if (SI.t - tsI >= 2) { tsI = SI.t; histI.push([SI.t, X.iceWaterT(SI), SI.mi / SI.m0]); } } }
  function layIce() { layTable(0, 3.8, 3.0); const y0 = TT; wallI.scale = [RB, HB, RB]; wallI.pos = [0, y0 + 0.02 + HB / 2, 0]; lI1.pos = [0, y0 + 2.2, 0]; lI2.pos = [0, y0 + 1.9, 0]; lI3.pos = [0, y0 - 0.12, 1.0]; }
  function updIce(dt, t) {
    const y0 = TT + 0.02, Tp = X.iceWaterT(SI), mw = SI.mp, mi = SI.mi, level = (mw + mi) * LIT, hw = Math.max(0.02, level);
    liqI.scale = [RB * 0.97, hw, RB * 0.97]; liqI.pos = [0, y0 + 0.02 + hw / 2, 0]; const wc = heatL(Tp); liqI.color = wc; liqI.emis = wc.map((v) => v * 0.4);
    const N = clamp(Math.ceil(PI.mi / 0.018), 1, 10), Vc = (mi / N) / W.rhoI * 1000 * LIT * Math.PI * RB * RB, side = mi > 1e-7 ? Math.cbrt(Vc) : 0, cold = clamp((0 - SI.Ti) / 20, 0, 1);
    cubes.forEach((c, i) => {
      const on = i < N && side > 0.015; c.o.visible = on; if (!on) return; const ang = c.a + 0.15 * Math.sin(t * 0.7 + c.ph), rr = c.r * (RB / 0.55) * (0.6 + 0.4 * Math.min(1, N / 5)); const bob = 0.012 * Math.sin(t * 1.9 + c.ph);
      c.o.scale = [side, side, side]; c.o.pos = [Math.cos(ang) * rr, y0 + 0.02 + level - 0.917 * side + side / 2 + bob + (Math.floor(i / 5)) * 0.0, Math.sin(ang) * rr]; c.o.euler = [c.tilt[0] * 0.3 * Math.sin(t * 0.9 + c.ph), c.tilt[1] + 0.2 * Math.sin(t * 0.4 + c.ph), c.tilt[2] * 0.3 * Math.cos(t * 0.8 + c.ph)]; c.o.color = [0.55 - 0.15 * cold, 0.85 - 0.1 * cold, 1];
    });
    thSet2(tubeI, colI, 0.75, y0 + 0.05, 0.36, 1.9, Tp, 0, 100);
    lI1.set(SI.mi > 1e-6 ? `мұз ${fmt(SI.mi * 1000, 0)} г · ${SI.Ti < 0 ? fmt(SI.Ti, 1) + ' °C' : '0 °C'}` : 'мұз толық ерді'); lI2.set(`су ${fmt(SI.mp * 1000, 0)} г · ${fmt(Tp, 1)} °C`); lI3.set(`су + мұз көлемі ${fmt((mw + mi) * 1000, 0)} мл — деңгей ерігенде өзгермейді`);
  }
  function thSet2(tube, col, x, y, z, Hh, T, T0, T1) { tube.scale = [0.03, Hh, 0.03]; tube.pos = [x, y + Hh / 2, z]; const h = Math.max(0.02, Hh * clamp((T - T0) / (T1 - T0), 0, 1)); col.scale = [0.016, h, 0.016]; col.pos = [x, y + h / 2, z]; }

  /* ================= 3. p–T ДИАГРАММА ================= */
  const PD = { T: 20, lp: 5.006 };                                                      // T (°C), lg(p/Па)
  const cylD = add([G.diag], M.cyl, { color: rgb('#dff1ff'), alpha: 0.18, spec: 1, shin: 100, shadow: false }), bodyD = add([G.diag], M.cyl, { color: [0, 0.3, 1], emis: [0.03, 0.1, 0.3], alpha: 0.5, shadow: false });
  const pist = add([G.diag], M.cyl, { color: rgb('#59606c'), spec: 0.6 }), rod = add([G.diag], M.cyl, { color: rgb('#59606c'), spec: 0.6 }), wts = [0, 1, 2].map(() => add([G.diag], M.cyl, { color: rgb('#3a404a'), spec: 0.5 }));
  const mol = []; for (let i = 0; i < 48; i++) { const gx = i % 4, gz = ((i / 4) | 0) % 4, gy = (i / 16) | 0; mol.push({ o: add([G.diag], M.sphere, { color: [0.6, 0.9, 1], emis: [0.1, 0.2, 0.3], spec: 0.8, shadow: false }), x: (gx - 1.5) * 0.2, z: (gz - 1.5) * 0.2, y: 0.12 + gy * 0.2, vx: 0, vy: 0, vz: 0, sx: (gx - 1.5) * 0.2, sy: 0.12 + gy * 0.2, sz: (gz - 1.5) * 0.2, ph: rnd() * TAU }); }
  const lD1 = lab([G.diag], 'f'), lD2 = lab([G.diag], 'v'), lD3 = lab([G.diag], 'sm');
  let curH = 0.55, curPh = 'liquid';
  const PNAME = { solid: 'Қатты (мұз)', liquid: 'Сұйық (су)', gas: 'Газ (бу)', super: 'Аса сыни флюид' };
  const pDiag = () => Math.pow(10, PD.lp), TK = () => PD.T + 273.15;
  function layDiag() { layTable(0, 3.4, 3.0); cylD.scale = [RB, 2.1, RB]; cylD.pos = [0, TT + 1.05 + 0.02, 0]; lD1.pos = [0, TT + 2.55, 0]; lD2.pos = [0, TT + 2.25, 0]; lD3.pos = [0, TT - 0.12, 1.0]; }
  function updDiag(dt, t) {
    const T = TK(), p = pDiag(), ph = X.phaseAt(T, p), y0 = TT + 0.04; let hT;
    if (ph === 'solid') hT = 0.62; else if (ph === 'liquid') hT = 0.72; else if (ph === 'super') hT = 1.15; else hT = clamp(0.75 + 0.42 * (Math.log10(T / 300) - Math.log10(p / 1e5)) * 1.0 + 0.45 * 0, 0.85, 1.95);
    curH += (hT - curH) * Math.min(1, dt * 4); curPh = ph;
    const topY = y0 + curH + 0.08; pist.scale = [RB * 0.98, 0.1, RB * 0.98]; pist.pos = [0, topY, 0]; rod.scale = [0.05, 0.5, 0.05]; rod.pos = [0, topY + 0.3, 0]; const nw = clamp(Math.round(Math.log10(p) / 2.8), 1, 3); wts.forEach((w, i) => { w.visible = i < nw; w.scale = [0.46 - i * 0.06, 0.09, 0.46 - i * 0.06]; w.pos = [0, topY + 0.1 + i * 0.1, 0]; });
    const bodyCol = { solid: [0.55, 0.85, 1], liquid: [0.05, 0.35, 1], gas: [1, 0.6, 0.2], super: [0.75, 0.35, 1] }[ph], bodyA = { solid: 0.6, liquid: 0.5, gas: 0.1, super: 0.3 }[ph];
    bodyD.color = bodyCol; bodyD.emis = bodyCol.map((v) => v * 0.3); bodyD.alpha = bodyA; bodyD.scale = [RB * 0.96, curH, RB * 0.96]; bodyD.pos = [0, y0 + curH / 2, 0];
    const sp = ph === 'gas' ? 0.9 * Math.sqrt(T / 300) : ph === 'super' ? 0.7 : ph === 'liquid' ? 0.35 : 0, boxH = Math.max(0.2, curH - 0.1), lim = RB * 0.7;
    const mcol = { solid: [0.6, 0.95, 1], liquid: [0.25, 0.55, 1], gas: [1, 0.65, 0.2], super: [0.8, 0.45, 1] }[ph];
    mol.forEach((m, i) => {
      const r = ph === 'gas' ? 0.045 : 0.075; m.o.scale = [r, r, r]; m.o.color = mcol; m.o.emis = mcol.map((v) => v * 0.45);
      if (ph === 'solid') { const a = 0.018; m.x = m.sx + a * Math.sin(t * 17 + m.ph); m.y = m.sy * (curH / 0.62) + a * Math.sin(t * 13 + m.ph * 2); m.z = m.sz + a * Math.cos(t * 15 + m.ph); m.vx = m.vz = m.vy = 0; }
      else {
        if (m.vx === 0 && m.vy === 0) { const a = rnd() * TAU, b = rnd() * Math.PI; m.vx = Math.cos(a) * Math.sin(b); m.vz = Math.sin(a) * Math.sin(b); m.vy = Math.cos(b); }
        const n = Math.hypot(m.vx, m.vy, m.vz) || 1; m.vx *= sp / n; m.vy *= sp / n; m.vz *= sp / n; m.x += m.vx * dt; m.y += m.vy * dt; m.z += m.vz * dt;
        if (m.x > lim) { m.x = lim; m.vx = -Math.abs(m.vx); } if (m.x < -lim) { m.x = -lim; m.vx = Math.abs(m.vx); } if (m.z > lim) { m.z = lim; m.vz = -Math.abs(m.vz); } if (m.z < -lim) { m.z = -lim; m.vz = Math.abs(m.vz); }
        const ym = 0.08; if (m.y < ym) { m.y = ym; m.vy = Math.abs(m.vy); } if (m.y > boxH) { m.y = boxH; m.vy = -Math.abs(m.vy); }
        if (ph === 'liquid' && rnd() < dt * 3) { m.vx += (rnd() - 0.5) * 0.6; m.vz += (rnd() - 0.5) * 0.6; m.vy += (rnd() - 0.5) * 0.6; }
      }
      m.o.pos = [m.x, y0 + m.y, m.z];
    });
    const tb = p < PC_P ? X.tBoil(p) : NaN;
    lD1.set(PNAME[ph]); lD2.set(`T = ${fmt(PD.T, 0)} °C · p = ${fmtP(p)}`); lD3.set(ph === 'gas' ? 'схема: газ көлемі ~ T/p' : ph === 'super' ? 'сұйық пен газ айырмасы жоқ' : 'сұйық/қатты көлемі қысымға әлсіз тәуелді');
  }
  const PC_P = X.PC.p;
  const fmtP = (p) => (p >= 1e6 ? fmt(p / 1e6, 2) + ' МПа' : p >= 1e3 ? fmt(p / 1e3, p >= 1e5 ? 1 : 2) + ' кПа' : fmt(p, p < 10 ? 2 : 0) + ' Па');

  /* ================= 4. ЫЛҒАЛДЫЛЫҚ ================= */
  const PU = { T: 25, phi: 60, Tg: 8 };
  const glassO = add([G.hum], M.cyl, { color: rgb('#dff1ff'), alpha: 0.16, spec: 1, shin: 100, shadow: false }), waterG = add([G.hum], M.cyl, { color: [0, 0.3, 1], emis: [0.03, 0.1, 0.3], alpha: 0.8, shadow: false });
  const RG = 0.52, HG = 1.2, ice3 = [0, 1, 2].map(() => add([G.hum], M.box, { color: ICEC, emis: ICEE, spec: 0.95, alpha: 0.8, shadow: false }));
  const drops = []; for (let i = 0; i < 160; i++) { const a = (rnd() - 0.5) * 2.9 + Math.PI / 2; drops.push({ o: add([G.hum], M.sphere, { color: [0.85, 0.95, 1], emis: [0.12, 0.2, 0.3], spec: 1, shin: 120, alpha: 0.88, shadow: false }), a, y0: 0.12 + rnd() * 1.0, u: rnd(), spd: 0.18 + rnd() * 0.15, s: 0.012 + rnd() * 0.016, vis: rnd() }); }
  const vap = []; for (let i = 0; i < 140; i++) vap.push({ o: add([G.hum], M.sphere, { color: [0.7, 0.85, 1], emis: [0.25, 0.4, 0.7], alpha: 0.6, shadow: false }), x: (rnd() - 0.5) * 2.6, y: rnd() * 1.9, z: (rnd() - 0.5) * 1.8, k: rnd(), vx: 0, vy: 0, vz: 0 });
  const lU1 = lab([G.hum], 'f'), lU2 = lab([G.hum], 'v'), lU3 = lab([G.hum], 'sm');
  const humState = () => { const Tg = PU.Tg, phi = PU.phi / 100, e = phi * X.pVap(PU.T), Td = X.dewPoint(PU.T, phi), rv = X.absHumidity(PU.T, phi), rs = X.rhoVsat(PU.T), def = X.condensed(PU.T, phi, Tg); return { e, Td, rv, rs, def, es: X.pVap(PU.T), phi, cond: Tg < Td }; };
  function layHum() { layTable(0, 4.2, 3.0); const y0 = TT; glassO.scale = [RG, HG, RG]; glassO.pos = [0, y0 + 0.02 + HG / 2, 0]; lU1.pos = [0, y0 + 1.65, 0]; lU2.pos = [0, y0 + 1.38, 0]; lU3.pos = [0, y0 - 0.12, 1.0]; }
  function updHum(dt, t) {
    const y0 = TT + 0.02, st = humState(), hw = 0.92, wc = heatL(PU.Tg * 1.4 - 8); waterG.scale = [RG * 0.95, hw, RG * 0.95]; waterG.pos = [0, y0 + 0.04 + hw / 2, 0]; waterG.color = wc; waterG.emis = wc.map((v) => v * 0.4);
    ice3.forEach((b, i) => { const s = 0.2; b.scale = [s, s, s]; b.pos = [Math.cos(i * 2.1 + 0.4) * 0.2, y0 + 0.04 + hw - 0.917 * s + s / 2 + 0.01 * Math.sin(t * 1.6 + i), Math.sin(i * 2.1 + 0.4) * 0.2]; b.euler = [0.3 * Math.sin(t + i), i + 0.2 * Math.sin(0.4 * t), 0.2]; b.visible = PU.Tg < 6; });
    const intensity = st.cond ? clamp(Math.sqrt(st.def / 0.012), 0.12, 1) : 0, nVis = Math.round(160 * intensity);
    drops.forEach((d, i) => {
      if (i >= nVis) { d.o.visible = false; return; } d.u += dt * d.spd * (0.5 + intensity); if (d.u > 1.5) { d.u = 0; d.y0 = 0.12 + rnd() * 1.0; d.a = (rnd() - 0.5) * 2.9 + Math.PI / 2; } const grow = clamp(d.u / 0.9, 0.08, 1), slide = d.u > 1 ? (d.u - 1) * (d.u - 1) * 3.2 : 0, s = d.s * grow * (1 + (d.u > 1 ? 0.5 : 0));
      d.o.visible = true; d.o.scale = [s, s * (d.u > 1 ? 1.8 : 1), s * 0.7]; const y = d.y0 - slide; if (y < 0.06) { d.u = 0; d.o.visible = false; return; } d.o.pos = [Math.cos(d.a) * (RG + 0.01), y0 + 0.02 + y, Math.sin(d.a) * (RG + 0.01)]; d.o.euler = [0, -d.a + Math.PI / 2, 0];
    });
    const nv = Math.round(140 * clamp(st.rv / 0.0512, 0, 1)); const sp = 0.1 + 0.12 * Math.sqrt((PU.T + 273) / 300);
    vap.forEach((v, i) => {
      if (i >= nv) { v.o.visible = false; return; } v.o.visible = true; if (v.vx === 0) { v.vx = (rnd() - 0.5); v.vy = (rnd() - 0.5); v.vz = (rnd() - 0.5); }
      v.vx += (rnd() - 0.5) * dt * 3; v.vy += (rnd() - 0.5) * dt * 3; v.vz += (rnd() - 0.5) * dt * 3; const n = Math.hypot(v.vx, v.vy, v.vz) || 1; v.vx *= sp / n; v.vy *= sp / n; v.vz *= sp / n; v.x += v.vx * dt; v.y += v.vy * dt; v.z += v.vz * dt;
      if (Math.abs(v.x) > 1.3) v.vx *= -1, v.x = clamp(v.x, -1.3, 1.3); if (v.y < 0.05 || v.y > 1.9) v.vy *= -1, v.y = clamp(v.y, 0.05, 1.9); if (Math.abs(v.z) > 0.9) v.vz *= -1, v.z = clamp(v.z, -0.9, 0.9);
      const rr = Math.hypot(v.x, v.z); if (rr < RG + 0.05 && v.y < HG + 0.05) { const k = (RG + 0.06) / (rr || 1); v.x *= k; v.z *= k; } const s = 0.011 + 0.008 * v.k; v.o.scale = [s, s, s]; v.o.pos = [v.x, y0 + v.y, v.z];
    });
    lU1.set(st.cond ? `Шыны сыртында тамшы: T_шыны ${fmt(PU.Tg, 0)} °C < T_шық ${fmt(st.Td, 1)} °C` : `Тамшы жоқ: T_шыны ${fmt(PU.Tg, 0)} °C ≥ T_шық ${fmt(st.Td, 1)} °C`); lU2.set(`ауа ${fmt(PU.T, 0)} °C · φ = ${fmt(PU.phi, 0)} %`); lU3.set(`ауадағы бу: ${fmt(st.rv * 1000, 1)} г/м³ (қанығуы ${fmt(st.rs * 1000, 1)} г/м³)`);
  }

  /* ================= 2D графиктер ================= */
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  function plotBox(title, legend, w = 340, h = 156) {
    const box = document.createElement('div'); box.className = 'graphbox'; box.innerHTML = `<div class="gt"><b style="color:var(--txt)">${title}</b>${legend}</div>`;
    const cv = document.createElement('canvas'); cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px'; box.append(cv); shell.stage.append(box); const cx = cv.getContext('2d'); cx.scale(dpr, dpr);
    return { box, cx, w, h };
  }
  const nf = (v) => (Math.abs(v) >= 10 || v % 1 === 0 ? v.toFixed(0) : v.toFixed(1));
  function axes(p, xl, x0, x1, y0, y1, xticks, yticks, fx) {
    const { cx, w, h } = p, css = PL.Theme.css, L = 40, R = 8, Tm = 8, B = 18; cx.clearRect(0, 0, w, h); cx.strokeStyle = css('--line'); cx.fillStyle = css('--mut'); cx.font = '10px system-ui'; cx.lineWidth = 1;
    const X_ = (v) => L + ((v - x0) / (x1 - x0)) * (w - L - R), Y_ = (v) => h - B - ((v - y0) / (y1 - y0)) * (h - B - Tm);
    cx.beginPath(); cx.moveTo(L, Tm); cx.lineTo(L, h - B); cx.lineTo(w - R, h - B); cx.stroke(); cx.textAlign = 'right'; yticks.forEach((v) => { cx.fillText(typeof v === 'object' ? v[1] : nf(v), L - 3, Y_(typeof v === 'object' ? v[0] : v) + 3); }); cx.textAlign = 'center'; xticks.forEach((v) => cx.fillText((fx || nf)(v), X_(v), h - 5)); cx.textAlign = 'left'; cx.fillText(xl, w - R - 60, h - 17);
    return { X: X_, Y: Y_, L, R, Tm, B };
  }
  const line = (cx, a, pts, col, lw = 2.2, dash) => { cx.strokeStyle = col; cx.lineWidth = lw; cx.setLineDash(dash || []); cx.beginPath(); pts.forEach(([t, T], i) => (i ? cx.lineTo(a.X(t), a.Y(T)) : cx.moveTo(a.X(t), a.Y(T)))); cx.stroke(); cx.setLineDash([]); };
  const lg = (c, t) => `<span><i style="background:${c}"></i>${t}</span>`;
  const pHeat = plotBox('T(t): тұрақты қуатпен қыздыру', lg(COL.ice, 'мұз') + lg(COL.melt, 'балқу') + lg(COL.water, 'су') + lg(COL.boil, 'қайнау') + lg(COL.steam, 'бу'), 360, 170);
  const pIce = plotBox('T(t) және мұз қалғаны', lg('#2f8bff', 'су T') + lg('#ff8a1f', 'мұз (масштабпен)') + '<span style="opacity:.8">-- T<sub>тепе-теңдік</sub></span>');
  const pDiag2 = plotBox('p–T диаграммасы (су)', lg('#6fc8ff', 'қатты') + lg('#2f8bff', 'сұйық') + lg('#ffb35a', 'газ') + lg('#c06bff', 'аса сыни'), 420, 250);
  const pHum = plotBox('p_қан(T) · шық нүктесі', lg('#2f8bff', 'p_қан(T)') + lg('#ff8a1f', 'бу қысымы e') + lg('#17b26a', 'T_шық'), 360, 170);

  function drawHeat() {
    const th = theory(), tmaxT = th.t5, tmax = Math.max(tmaxT * 1.04, 10), cx = pHeat.cx, a = axes(pHeat, 't, с', 0, tmax, -30, 130, [0, tmax / 2, tmax], [-20, 0, 50, 100, 120]);
    /* теориялық (g = 0) сынық сызық */
    if (PH.g === 0) { const pts = PH.dir > 0 ? [[0, -20], [th.t1, 0], [th.t2, 0], [th.t3, 100], [th.t4, 100], [th.t5, 120]] : [[0, 120], [th.t1, 100], [th.t2, 100], [th.t3, 0], [th.t4, 0], [th.t5, -20]]; line(cx, a, pts, PL.Theme.css('--mut'), 1.2, [4, 3]); }
    for (let i = 1; i < hist.length; i++) { cx.strokeStyle = COL[hist[i][2]] || '#fff'; cx.lineWidth = 2.6; cx.beginPath(); cx.moveTo(a.X(hist[i - 1][0]), a.Y(hist[i - 1][1])); cx.lineTo(a.X(hist[i][0]), a.Y(hist[i][1])); cx.stroke(); }
    const st = X.sampleState(S); cx.fillStyle = COL[st.phase]; cx.beginPath(); cx.arc(a.X(S.t), a.Y(st.T), 4, 0, TAU); cx.fill();
    cx.fillStyle = PL.Theme.css('--mut'); cx.font = '10px system-ui'; cx.textAlign = 'left'; if (PH.g === 0) { const m1 = PH.dir > 0 ? [th.t1, th.t2] : [th.t3, th.t4], m2 = PH.dir > 0 ? [th.t3, th.t4] : [th.t1, th.t2]; cx.fillText(PH.dir > 0 ? 'λm' : 'λm', a.X((m1[0] + m1[1]) / 2) - 6, a.Y(0) - 5); cx.fillText('Lm', a.X((m2[0] + m2[1]) / 2) - 5, a.Y(100) - 5); }
  }
  function drawIce() {
    const eq = eqI, tmax = Math.max(120, Math.ceil(Math.max(SI.t, 400) * 1.0 / 60) * 60), Tm = Math.max(10, Math.ceil(PI.Tw / 10) * 10), cx = pIce.cx, a = axes(pIce, 't, с', 0, tmax, Math.min(0, PI.Ti), Tm, [0, tmax / 2, tmax], [0, Tm / 2, Tm]);
    line(cx, a, [[0, eq.T], [tmax, eq.T]], '#8d99a8', 1.2, [4, 3]); line(cx, a, histI.map((q) => [q[0], q[1]]), '#2f8bff'); line(cx, a, histI.map((q) => [q[0], q[2] * Tm]), dark() ? '#ff9a4a' : '#e8580a', 2, [5, 3]);
    cx.fillStyle = PL.Theme.css('--mut'); cx.fillText(`T_ең = ${fmt(eq.T, 1)} °C`, a.X(tmax * 0.45), a.Y(eq.T) - 4);
  }
  /* p–T фон: бір рет сызылады (тақырып өзгергенде қайта) */
  const DG = { T0: -60, T1: 400, L0: 0, L1: 8.4 }; let bgCache = null, bgKey = '';
  function bgDiag(a) {
    const key = dark() + '|' + pDiag2.w; if (bgCache && bgKey === key) return bgCache; const cv = document.createElement('canvas'); cv.width = pDiag2.w * dpr; cv.height = pDiag2.h * dpr; const g = cv.getContext('2d'); g.scale(dpr, dpr);
    const cs = { solid: 'rgba(111,200,255,.55)', liquid: 'rgba(47,139,255,.45)', gas: 'rgba(255,179,90,.45)', super: 'rgba(192,107,255,.48)' }, step = 3;
    for (let x = a.X(DG.T0); x < a.X(DG.T1); x += step) for (let y = a.Y(DG.L1); y < a.Y(DG.L0); y += step) { const T = DG.T0 + (x - a.X(DG.T0)) / (a.X(DG.T1) - a.X(DG.T0)) * (DG.T1 - DG.T0) + 273.15, lp = DG.L1 - (y - a.Y(DG.L1)) / (a.Y(DG.L0) - a.Y(DG.L1)) * (DG.L1 - DG.L0); g.fillStyle = cs[X.phaseAt(T, Math.pow(10, lp))]; g.fillRect(x, y, step, step); }
    bgCache = cv; bgKey = key; return cv;
  }
  function drawDiag() {
    const cx = pDiag2.cx, tk = [-50, 0, 100, 200, 300, 400], lk = [[0, '1'], [2, '10²'], [4, '10⁴'], [6, '10⁶'], [8, '10⁸']], a = axes(pDiag2, 'T, °C', DG.T0, DG.T1, DG.L0, DG.L1, tk, lk);
    cx.drawImage(bgDiag(a), 0, 0, pDiag2.w, pDiag2.h); axes(pDiag2, 'T, °C', DG.T0, DG.T1, DG.L0, DG.L1, tk, lk); const css = PL.Theme.css, lc = dark() ? '#f3f6fb' : '#1b2638';
    const curve = (fn, t0, t1, n = 120) => { const pts = []; for (let i = 0; i <= n; i++) { const T = t0 + (t1 - t0) * i / n, p = fn(T); if (p > 0 && Number.isFinite(p)) pts.push([T - 273.15, Math.log10(p)]); } return pts; };
    const clipL = (pts) => pts.filter(([, l]) => l >= DG.L0 && l <= DG.L1);
    cx.save(); cx.beginPath(); cx.rect(a.X(DG.T0), a.Y(DG.L1), a.X(DG.T1) - a.X(DG.T0), a.Y(DG.L0) - a.Y(DG.L1)); cx.clip();
    line(cx, a, clipL(curve(X.pSub, 190, X.PT.T)), lc, 1.8); line(cx, a, clipL(curve(X.pVapK, X.PT.T, X.PC.T, 160)), lc, 1.8);
    const mp = []; for (let l = Math.log10(X.PT.p); l <= DG.L1; l += 0.1) mp.push([X.tMelt(Math.pow(10, l)) - 273.15, l]); line(cx, a, mp, lc, 1.8); cx.restore();
    /* 1 атм изобарасы */
    const l1 = Math.log10(101325); cx.strokeStyle = css('--mut'); cx.setLineDash([4, 3]); cx.lineWidth = 1; cx.beginPath(); cx.moveTo(a.X(DG.T0), a.Y(l1)); cx.lineTo(a.X(DG.T1), a.Y(l1)); cx.stroke(); cx.setLineDash([]); cx.fillStyle = css('--mut'); cx.textAlign = 'left'; cx.fillText('1 атм', a.X(DG.T1) - 34, a.Y(l1) - 3);
    /* нүктелер */
    const pt = (T, l, txt, dx, dy) => { cx.fillStyle = lc; cx.beginPath(); cx.arc(a.X(T), a.Y(l), 3.6, 0, TAU); cx.fill(); cx.fillStyle = lc; cx.textAlign = 'left'; cx.fillText(txt, a.X(T) + dx, a.Y(l) + dy); };
    pt(0.01, Math.log10(X.PT.p), 'үштік нүкте', 6, 12); pt(X.PC.T - 273.15, Math.log10(X.PC.p), 'сыни нүкте', -62, 12);
    cx.fillStyle = lc; cx.font = 'bold 11px system-ui'; cx.textAlign = 'center'; cx.fillText('МҰЗ', a.X(-34), a.Y(5.8)); cx.fillText('СУ', a.X(110), a.Y(6.4)); cx.fillText('БУ', a.X(250), a.Y(1.6)); cx.font = '10px system-ui'; cx.textAlign = 'right'; cx.fillText('аса сыни', a.X(398), a.Y(8.1)); cx.font = '10px system-ui';
    const T = PD.T, lp = PD.lp; cx.strokeStyle = lc; cx.lineWidth = 2.4; cx.fillStyle = '#ffe14d'; cx.beginPath(); cx.arc(a.X(T), a.Y(lp), 6, 0, TAU); cx.fill(); cx.stroke();
    const p = pDiag(); if (p < X.PC.p) { const Tb = X.tBoil(p) ; if (Tb > 0) { cx.fillStyle = '#ff7a1a'; cx.beginPath(); cx.arc(a.X(Tb), a.Y(lp), 3.2, 0, TAU); cx.fill(); } }
  }
  function drawHum() {
    const st = humState(), cx = pHum.cx, ymax = 8, a = axes(pHum, 'T, °C', 0, 40, 0, ymax, [0, 10, 20, 30, 40], [0, 2, 4, 6, 8]), css = PL.Theme.css;
    const pts = []; for (let T = 0; T <= 40; T += 1) pts.push([T, X.pVap(T) / 1000]); line(cx, a, pts, '#2f8bff', 2.4);
    const e = st.e / 1000, Ta = PU.T, Td = st.Td, Tg = PU.Tg;
    cx.strokeStyle = '#ff8a1f'; cx.lineWidth = 1.6; cx.setLineDash([5, 3]); cx.beginPath(); cx.moveTo(a.X(0), a.Y(e)); cx.lineTo(a.X(Ta), a.Y(e)); cx.stroke(); cx.strokeStyle = '#17b26a'; cx.beginPath(); cx.moveTo(a.X(Td), a.Y(e)); cx.lineTo(a.X(Td), a.Y(0)); cx.stroke(); cx.strokeStyle = css('--mut'); cx.lineWidth = 1; cx.beginPath(); cx.moveTo(a.X(Ta), a.Y(e)); cx.lineTo(a.X(Ta), a.Y(X.pVap(Ta) / 1000)); cx.stroke(); cx.setLineDash([]);
    const dot = (T, y, c, r = 4) => { cx.fillStyle = c; cx.beginPath(); cx.arc(a.X(T), a.Y(y), r, 0, TAU); cx.fill(); }; dot(Ta, e, '#ff8a1f'); dot(Ta, X.pVap(Ta) / 1000, '#2f8bff', 3); dot(Td, e, '#17b26a', 5); dot(Tg, X.pVap(Tg) / 1000, st.cond ? '#e8f4ff' : '#8d99a8', 4);
    cx.fillStyle = '#17b26a'; cx.font = '10px system-ui'; cx.textAlign = 'center'; cx.fillText(`T_шық ${fmt(Td, 1)}`, a.X(Td), a.Y(0) - 4); cx.fillStyle = '#ff8a1f'; cx.textAlign = 'left'; cx.fillText(`e = φ·p_қан = ${fmt(e, 2)} кПа`, a.X(1), a.Y(e) - 4); cx.fillStyle = css('--mut'); cx.fillText('T_шыны', a.X(Tg) - 12, a.Y(X.pVap(Tg) / 1000) - 7);
  }

  /* ================= ИНТЕРФЕЙС ================= */
  const chipT = UI.chip(shell.hud, '', 'big'), chipS = UI.chip(shell.hud, '');
  const pnl = shell.panel, sM = UI.section(pnl, 'Тәжірибе');
  UI.segment(sM, [['heat', 'Қыздыру'], ['ice', 'Мұз + су'], ['diag', 'p–T'], ['hum', 'Ылғалдылық']], P.mode, (k) => { P.mode = k; refresh(); });
  const sH = UI.section(pnl, 'Қыздыру / суыту: T(t) қисығы');
  const sdir = document.createElement('div'); sdir.className = 'ctl'; sdir.innerHTML = '<div class="row"><span>Бағыты</span></div>'; sH.append(sdir);
  UI.segment(sdir, [['1', 'Қыздыру: мұз −20 → бу 120 °C'], ['-1', 'Суыту: бу 120 → мұз −20 °C']], '1', (k) => { PH.dir = Number(k); initHeat(); refreshHeatText(); });
  UI.slider(sH, { label: 'Денеге берілетін қуат |P|', min: 100, max: 1500, step: 50, value: PH.P, unit: 'Вт', onInput: (v) => { PH.P = v; hist = []; tsH = -99; } });
  UI.slider(sH, { label: 'Масса m', min: 0.05, max: 0.5, step: 0.05, value: PH.m, unit: 'кг', onInput: (v) => { PH.m = v; initHeat(); } });
  UI.slider(sH, { label: 'Ортаға жылу жоғалту g (T_орта = 20 °C)', min: 0, max: 2, step: 0.1, value: PH.g, unit: 'Вт/К', onInput: (v) => { PH.g = v; } });
  UI.slider(sH, { label: 'Уақыт масштабы', min: 1, max: 150, step: 1, value: PH.scale, unit: '×', onInput: (v) => { PH.scale = v; } });
  UI.buttons(sH, [{ text: '↺ Қайта бастау', cls: 'pri', onClick: () => initHeat() }]);
  UI.note(sH, 'Плато (T = const) кезінде жылу температураны көтермейді — молекулалар арасындағы байланыстарды үзуге жұмсалады: балқуда Q = λm, қайнауда Q = Lm. Плато ұзақтығы: t = λm/P және t = Lm/P.');
  const sI = UI.section(pnl, 'Мұз + су: жылулық баланс');
  UI.slider(sI, { label: 'Мұздың массасы', min: 0.02, max: 0.2, step: 0.01, value: PI.mi, unit: 'кг', onInput: (v) => { PI.mi = v; initIce(); } });
  UI.slider(sI, { label: 'Мұздың температурасы', min: -20, max: 0, step: 1, value: PI.Ti, unit: '°C', onInput: (v) => { PI.Ti = v; initIce(); } });
  UI.slider(sI, { label: 'Судың массасы', min: 0.1, max: 0.5, step: 0.05, value: PI.mw, unit: 'кг', onInput: (v) => { PI.mw = v; initIce(); } });
  UI.slider(sI, { label: 'Судың температурасы', min: 5, max: 80, step: 1, value: PI.Tw, unit: '°C', onInput: (v) => { PI.Tw = v; initIce(); } });
  UI.slider(sI, { label: 'Уақыт масштабы', min: 1, max: 80, step: 1, value: PI.scale, unit: '×', onInput: (v) => { PI.scale = v; } });
  UI.buttons(sI, [{ text: '↺ Қайта', cls: 'pri', onClick: () => initIce() }]);
  UI.note(sI, 'Су берген жылу мұзды қыздырып, балқытады: c_w m_w (T_w − T) = c_м m_м (0 − T_м) + λ m_м + c_w m_м T. Мұз жеткілікті болса, T = 0 °C қалады. Мұз еріген кезде стақандағы су деңгейі өзгермейді (Архимед).');
  const sD = UI.section(pnl, 'p–T диаграмма: күй нүктесі');
  const slT = UI.slider(sD, { label: 'Температура T', min: -60, max: 400, step: 1, value: PD.T, unit: '°C', onInput: (v) => { PD.T = v; } });
  const slP = UI.slider(sD, { label: 'lg (p / Па)', min: 0, max: 8.4, step: 0.02, value: PD.lp, digits: 2, onInput: (v) => { PD.lp = v; } });
  const PRE = [['Орал (теңіз деңгейі)', 101325], ['Алматы (800 м)', X.pAlt(800)], ['Эверест', X.pAlt(8849)], ['Қысымды қазан, 2 атм', 202650], ['Вакуум, 600 Па', 600], ['Терең су (10 МПа)', 1e7]];
  const spr = document.createElement('div'); spr.className = 'ctl'; spr.innerHTML = '<div class="row"><span>Қысым (дайын мәндер)</span></div>'; sD.append(spr);
  UI.buttons(spr, PRE.map(([t, p]) => ({ text: t, onClick: () => { PD.lp = Math.log10(p); slP.set(PD.lp, true); } })));
  UI.buttons(sD, [{ text: '→ Қайнау нүктесіне қою', cls: 'pri', onClick: () => { const p = pDiag(); if (p < X.PC.p && p >= X.PT.p) { PD.T = clamp(Math.round((X.tBoil(p) - 0.3) * 10) / 10, -60, 400); slT.set(PD.T, true); } } }]);
  UI.note(sD, 'Сызықтар фазалардың шекарасы: қысым артқанда су жоғарырақ температурада қайнайды (қысымды қазан), биік тауда төмен температурада қайнайды. Үштік нүктеде үш күй қатар өмір сүреді; сыни нүктеден жоғарыда сұйық пен газ айырмасы жоғалады.');
  const sU = UI.section(pnl, 'Ылғалдылық және шық нүктесі');
  UI.slider(sU, { label: 'Ауа температурасы', min: 5, max: 40, step: 1, value: PU.T, unit: '°C', onInput: (v) => { PU.T = v; } });
  UI.slider(sU, { label: 'Салыстырмалы ылғалдылық φ', min: 10, max: 100, step: 1, value: PU.phi, unit: '%', onInput: (v) => { PU.phi = v; } });
  UI.slider(sU, { label: 'Стақандағы су/шыны температурасы', min: 0, max: 25, step: 1, value: PU.Tg, unit: '°C', onInput: (v) => { PU.Tg = v; } });
  UI.note(sU, 'Ауадағы бу қысымы e = φ·p_қан(T). Ауа суығанда φ артады; e қаныққан қысымға тең болатын температура — шық нүктесі. Одан суық бетте бу конденсацияланып, тамшыға айналады.');
  const sTT = UI.section(pnl, 'Теория'), roT = UI.readout(sTT, [['a', '', ''], ['b', '', '', true], ['c', '', ''], ['d', '', ''], ['e', '', '']]);
  const sXX = UI.section(pnl, 'Тәжірибе'), roX = UI.readout(sXX, [['a', '', ''], ['b', '', '', true], ['c', '', ''], ['d', '', ''], ['e', '', '']]);
  const rowLab = (ro, labels) => { Object.keys(ro.cells).forEach((k, i) => { const td = ro.cells[k].parentElement.previousSibling; td.textContent = labels[i] || ''; ro.cells[k].parentElement.parentElement.style.display = labels[i] ? '' : 'none'; }); };
  UI.theory(pnl, 'Формулалар мен идея', `
    <p><b>Агрегаттық күй</b> — зат қатты, сұйық немесе газ күйінде болуы. Күй өзгергенде температура тұрақты қалады, жылу молекулалар арасындағы байланысты үзуге (немесе түзгенде бөлінуге) кетеді.</p>
    <p><b>Балқу мен қату.</b> Балқу кезінде Q = λ·m, λ — меншікті балқу жылуы (мұз үшін 3,34·10⁵ Дж/кг). Қату кезінде дәл сонша жылу бөлінеді. Мұзды −20 °C-тан 0 °C-қа дейін қыздыру үшін Q = c_м m ΔT (c_м = 2100 Дж/(кг·К)).</p>
    <p><b>Булану мен конденсация.</b> Қайнау кезінде Q = L·m, L — меншікті булану жылуы (су үшін 2,26·10⁶ Дж/кг, яғни балқудан ≈ 7 есе көп). Сондықтан 100 °C-тағы будан күйік қатты болады: конденсацияланғанда L m жылу бөлінеді.</p>
    <p><b>Қыздыру қисығы.</b> Тұрақты P қуатта: мұзды қыздыру t₁ = c_м mΔT/P, балқу t₂ = λm/P, суды қыздыру t₃ = c_w m·100/P, қайнау t₄ = Lm/P. Қисықта екі горизонталь плато: 0 °C және 100 °C. Нақты тәжірибеде жылу ортаға да кетеді: <span class="fm">m c dT/dt = P − g(T − T_орта)</span>.</p>
    <p><b>Мұз + су.</b> Жылулық баланс: <span class="fm">c_w m_w (T_w − T) = c_м m_м |T_м| + λ m_м + c_w m_м T</span>. Егер су берген жылу мұзды толық ерітуге жетпесе, қоспаның температурасы 0 °C болып қалады, ал еріген мұз мөлшері m = c_w m_w T_w / λ (мұз 0 °C-та болса).</p>
    <p><b>Қайнау және қысым.</b> Сұйық бу қысымы сыртқы қысымға теңескенде қайнайды. Қаныққан бу қысымы температурамен тез өседі (100 °C-та ≈ 101 кПа, 150 °C-та ≈ 476 кПа). Сондықтан Эверестте (p ≈ 31 кПа) су ≈ 71 °C-та қайнайды, қысымды қазанда (2 атм) ≈ 120 °C-та. Клапейрон–Клаузиус: <span class="fm">dp/dT = L/(T(v_г − v_с))</span> — қисықтың еңісі.</p>
    <p><b>Ылғалдылық.</b> Абсолют ылғалдылық ρ_v — 1 м³ ауадағы будың массасы; салыстырмалы <span class="fm">φ = ρ_v/ρ_қан = e/p_қан(T)</span>. Шық нүктесі T_d: <span class="fm">p_қан(T_d) = e</span>. Беті T_d-дан суық дене бу конденсациясына себеп болады.</p>`);

  function refreshHeatText() {
    if (PH.dir > 0) { rowLab(roT, ['Q₁ = c_м m·20 К, t₁', 'Q₂ = λ m, t₂ − t₁ (балқу)', 'Q₃ = c_w m·100 К, суды қыздыру', 'Q₄ = L m, булану', 'Q_Σ (−20 °C мұз → 120 °C бу)']); }
    else { rowLab(roT, ['Q₁ = c_г m·20 К (бу 120 → 100)', 'Q₂ = L m (конденсация)', 'Q₃ = c_w m·100 К (су 100 → 0)', 'Q₄ = λ m (қату)', 'Q_Σ (120 °C бу → −20 °C мұз)']); }
    rowLab(roX, ['күй (қазір)', 'T, °C', 'берілген/алынған жылу ∫P dt, кДж', 'жасырын жылу: λ m_ер + L m_бу, кДж', 'ортаға кеткен, кДж']);
  }
  function resetHeatAll() { initHeat(); }
  function refresh() {
    const m = P.mode; ['heat', 'ice', 'diag', 'hum'].forEach((k) => G[k].forEach((o) => { o.visible = k === m; })); G.common.forEach((o) => { o.visible = true; });
    sH.style.display = m === 'heat' ? '' : 'none'; sI.style.display = m === 'ice' ? '' : 'none'; sD.style.display = m === 'diag' ? '' : 'none'; sU.style.display = m === 'hum' ? '' : 'none';
    pHeat.box.style.display = m === 'heat' ? '' : 'none'; pIce.box.style.display = m === 'ice' ? '' : 'none'; pDiag2.box.style.display = m === 'diag' ? '' : 'none'; pHum.box.style.display = m === 'hum' ? '' : 'none';
    if (m === 'heat') { layHeat(); frame(0.6, TT + 0.8, 2.6, 1.9, 0.22, 0.22); refreshHeatText(); }
    if (m === 'ice') { layIce(); frame(0.6, TT + 0.8, 2.3, 1.6, 0.2, 0.25); rowLab(roT, ['Q_берген (су 0 °C-қа дейін), кДж', 'Q_қыздыру (мұз → 0 °C), кДж', 'Q_балқыту (λ m_м), кДж', 'T_тепе-теңдік, °C', 'мұз қалады (теориялық), г']); rowLab(roX, ['t, с', 'T_су қазір, °C', 'мұз қалғаны, г', 'еріген мұз, г', 'су деңгейі: мұз ерігенде өзгермейді']); }
    if (m === 'diag') { layDiag(); frame(-1.0, TT + 1.1, 2.3, 1.9, 0.18, 0.2); rowLab(roT, ['қайнау T(p), °C', 'балқу T(p), °C', 'қаныққан бу қысымы p_қан(T), кПа', 'dp/dT (Клапейрон–Клаузиус), Па/К', 'күй']); rowLab(roX, ['p, кПа', 'T, °C', 'қайнау нүктесінен айырмасы, К', 'p / p_қан(T)', '']); }
    if (m === 'hum') { layHum(); frame(0.5, TT + 0.85, 1.9, 1.45, 0.15, 0.2); rowLab(roT, ['p_қан(T_ауа), кПа', 'e = φ·p_қан, кПа', 'ρ_v = φ·ρ_қан, г/м³', 'T_шық, °C', 'суытқанда бөлінетін су, г/м³']); rowLab(roX, ['ρ_қан(T_ауа), г/м³', 'p_қан(T_шыны), кПа', 'шық нүктесі T_шық', 'шыныда конденсация', '']); }
    eng.snapCamera();
  }

  let frameN = 0;
  eng.onFrame = (dt) => {
    dt = Math.min(dt, 0.05); frameN++; const m = P.mode, t = frameN / 60; eng.shadowCenter = [0, 0.8, 0]; eng.shadowRadius = 5;
    if (m === 'heat') {
      stepHeat(dt); updHeat(dt, t); if (frameN % 3 === 0) drawHeat(); const th = theory(), mm = PH.m, st = X.sampleState(S), Pn = Pnow(), ph = st.phase, P0 = PH.P;
      const sh = (Q) => fmt(Q / 1000, 1);
      if (PH.dir > 0) { roT.set('a', `${sh(mm * W.cs * 20)} · ${fmt(th.t1, 0)} с`); roT.set('b', `${sh(mm * W.lf)} · ${fmt(th.t2 - th.t1, 0)} с`); roT.set('c', `${sh(mm * W.cl * 100)} · ${fmt(th.t3 - th.t2, 0)} с`); roT.set('d', `${sh(mm * W.lv)} · ${fmt(th.t4 - th.t3, 0)} с`); roT.set('e', `${sh(X.totalHeat(mm, -20, 120))} кДж · ${fmt(th.t5, 0)} с`); }
      else { roT.set('a', `${sh(mm * W.cg * 20)} · ${fmt(th.t1, 0)} с`); roT.set('b', `${sh(mm * W.lv)} · ${fmt(th.t2 - th.t1, 0)} с`); roT.set('c', `${sh(mm * W.cl * 100)} · ${fmt(th.t3 - th.t2, 0)} с`); roT.set('d', `${sh(mm * W.lf)} · ${fmt(th.t4 - th.t3, 0)} с`); roT.set('e', `${sh(X.totalHeat(mm, -20, 120))} кДж · ${fmt(th.t5, 0)} с`); }
      let lat = 0; if (PH.dir > 0) { lat = (ph === 'ice' ? 0 : ph === 'melt' ? st.x * W.lf * mm : W.lf * mm) + (ph === 'boil' ? st.x * W.lv * mm : ph === 'steam' ? W.lv * mm : 0); } else { lat = (ph === 'steam' ? 0 : ph === 'boil' ? (1 - st.x) * W.lv * mm : W.lv * mm) + (ph === 'melt' ? (1 - st.x) * W.lf * mm : ph === 'ice' ? W.lf * mm : 0); }
      roX.set('a', NAME[ph] + (ph === 'melt' ? ` (${fmt(st.x * 100, 0)} %)` : ph === 'boil' ? ` (${fmt(st.x * 100, 0)} % бу)` : '')); roX.set('b', fmt(st.T, 1)); roX.set('c', fmt(Math.abs(S.Win) / 1000, 1)); roX.set('d', fmt(lat / 1000, 1)); roX.set('e', fmt(S.lost / 1000, 1));
      chipT.set(`${NAME[ph]} &nbsp; T = <b>${fmt(st.T, 1)}</b> °C`); chipS.set(`t = ${fmt(S.t, 0)} с · ${PH.dir > 0 ? 'Q' : '−Q'} = ${fmt(Math.abs(S.Win) / 1000, 1)} кДж · P = ${fmt(Pn, 0)} Вт`);
    } else if (m === 'ice') {
      stepIce(dt); updIce(dt, t * 2); if (frameN % 3 === 0) drawIce(); const eq = eqI, Qg = PI.mw * W.cl * PI.Tw, Tp = X.iceWaterT(SI);
      roT.set('a', fmt(Qg / 1000, 1)); roT.set('b', fmt(PI.mi * W.cs * (0 - Math.min(PI.Ti, 0)) / 1000, 2)); roT.set('c', fmt(PI.mi * W.lf / 1000, 1)); roT.set('d', fmt(eq.T, 2)); roT.set('e', fmt(eq.iceLeft * 1000, 1));
      roX.set('a', fmt(SI.t, 0)); roX.set('b', fmt(Tp, 2)); roX.set('c', fmt(SI.mi * 1000, 1)); roX.set('d', fmt(SI.melted * 1000, 1)); roX.set('e', `V = ${fmt((SI.mp + SI.mi) * 1000, 0)} мл (тұрақты)`);
      chipT.set(`T<sub>су</sub> = <b>${fmt(Tp, 1)}</b> °C &nbsp; мұз ${fmt(SI.mi * 1000, 0)} г`); chipS.set(`тепе-теңдік: ${fmt(eq.T, 1)} °C${eq.iceLeft > 1e-6 ? ` · мұз қалады ${fmt(eq.iceLeft * 1000, 0)} г` : ' · мұз толық ериді'}`);
    } else if (m === 'diag') {
      updDiag(dt, t); if (frameN % 3 === 0) drawDiag(); const T = TK(), p = pDiag(), ph = curPh, Tb = p < X.PC.p && p >= X.PT.p ? X.tBoil(p) : NaN, Tm = p >= X.PT.p ? X.tMelt(p) - 273.15 : NaN, ps = X.pVap(PD.T);
      roT.set('a', Number.isFinite(Tb) ? fmt(Tb, 1) : p >= X.PC.p ? 'жоқ (p > p_сыни)' : 'сұйық болмайды (p < p_үштік)'); roT.set('b', Number.isFinite(Tm) ? fmt(Tm, 2) : '—'); roT.set('c', PD.T >= 0 && PD.T < 374 ? fmt(ps / 1000, 2) : '—'); roT.set('d', PD.T > 5 && PD.T < 370 ? fmt(X.dpdTvap(PD.T), 0) : '—'); roT.set('e', PNAME[ph]);
      roX.set('a', fmt(p / 1000, p >= 1e5 ? 1 : 3)); roX.set('b', fmt(PD.T, 0)); roX.set('c', Number.isFinite(Tb) ? fmt(PD.T - Tb, 1) : '—'); roX.set('d', PD.T >= 0 && PD.T < 374 ? fmt(p / ps, 3) : '—');
      chipT.set(`${PNAME[ph]}`); chipS.set(`p = ${fmtP(p)} · T = ${fmt(PD.T, 0)} °C${Number.isFinite(Tb) ? ` · қайнау ${fmt(Tb, 1)} °C` : ''}`);
    } else {
      updHum(dt, t); if (frameN % 3 === 0) drawHum(); const st = humState(), pg = X.pVap(PU.Tg);
      roT.set('a', fmt(st.es / 1000, 2)); roT.set('b', fmt(st.e / 1000, 2)); roT.set('c', fmt(st.rv * 1000, 1)); roT.set('d', fmt(st.Td, 1)); roT.set('e', fmt(st.def * 1000, 1));
      roX.set('a', fmt(st.rs * 1000, 1)); roX.set('b', fmt(pg / 1000, 2)); roX.set('c', `${fmt(st.Td, 1)} °C vs ${fmt(PU.Tg, 0)} °C`); roX.set('d', st.cond ? 'иә — тамшы пайда болады' : 'жоқ');
      chipT.set(`T<sub>шық</sub> = <b>${fmt(st.Td, 1)}</b> °C`); chipS.set(`φ = ${fmt(PU.phi, 0)} % · ρ<sub>v</sub> = ${fmt(st.rv * 1000, 1)} г/м³ · ${st.cond ? 'шыныда тамшы' : 'тамшы жоқ'}`);
    }
  };
  initHeat(); initIce();
  window.__ph = { P, PH, PI, PD, PU, X, get S() { return S; }, get SI() { return SI; }, setMode(m) { P.mode = m; refresh(); }, refresh, initHeat, initIce, stepHeat, stepIce, humState, get hist() { return hist; } };
  refresh(); eng.start();
})();
