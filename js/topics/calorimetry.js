/* Тақырып: Жылу мөлшері және энергияның сақталуы — калориметр (жылулық баланс, c_x өлшеу), электр қыздырғыш (Q = Pt = cmΔT),
   отынның жануы (Q = qm, ПӘК). Барлық санақ — PL.X_calorimetry (жылу алмасу ODE, RK4). */
(function () {
  'use strict';
  const { UI, Kit } = PL, K = PL.X_calorimetry, fmt = UI.fmt, rgb = PL.rgb, TAU = 2 * Math.PI;
  const shell = UI.shell({ title: 'Жылу мөлшері', sub: 'Q = cmΔT · жылулық баланс · калориметр · отын · 8-сынып' });
  const eng = UI.boot(shell, { skyTop: [0.10, 0.34, 0.88], skyBot: [0.74, 0.88, 1.0], fogK: 0.0032 });
  window.__eng = eng;
  const M = Kit.meshes(eng), ground = Kit.ground(eng, M, 4000, '#46b35a'), scenery = Kit.natureAuto(eng, M, { seed: 18 });
  scenery.update(1, [0, 0, 0], { x0: -5, x1: 5, zFront: 4, zBack: -4 });
  const P = { mode: 'cal' }, TT = 0.62, UX = 10;
  const G = { cal: [], heat: [], fuel: [], common: [] };
  const add = (groups, geo, o) => { const ob = eng.add(geo, o); groups.forEach((g) => g.push(ob)); return ob; };
  const lab = (groups, cls) => { const l = eng.label('', [0, 0, 0], cls || 'n'); groups.forEach((g) => g.push(l)); return l; };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const dark = () => PL.Theme.get() !== 'light';
  const STOPS = [[0, [0.10, 0.22, 0.95]], [0.22, [0.0, 0.70, 1.0]], [0.42, [0.10, 0.90, 0.55]], [0.6, [0.98, 0.90, 0.15]], [0.8, [1.0, 0.50, 0.08]], [1, [0.92, 0.07, 0.15]]];
  function heatS(f) { f = clamp(f, 0, 1); for (let i = 1; i < STOPS.length; i++) if (f <= STOPS[i][0]) { const [a, ca] = STOPS[i - 1], [b, cb] = STOPS[i], k = (f - a) / (b - a); return ca.map((v, j) => v + (cb[j] - v) * k); } return STOPS[STOPS.length - 1][1]; }
  const heatL = (T) => heatS((T - 10) / 90).map((v) => Math.pow(v, 2.2));
  const C = { table: '#1b8fa8', edge: '#0d6a80', wood: '#d97a1f', frame: '#2c3a8c', steel: '#b9c3d1' };
  const RHO = { al: 2700, cu: 8960, fe: 7850, brass: 8500, lead: 11340 }, METAL = { al: '#c9d3e0', cu: '#e08a4a', fe: '#7b8696', brass: '#e6b83a', lead: '#6a7080' };

  const table = add([G.common], M.box, { color: rgb(C.table), spec: 0.35, shin: 40 }), tableEdge = add([G.common], M.box, { color: rgb(C.edge), spec: 0.2 });
  const legs = [0, 1, 2, 3].map(() => add([G.common], M.box, { color: rgb(C.wood), spec: 0.15 }));
  function layTable(cx, w, d) { table.scale = [w, 0.07, d]; table.pos = [cx, TT - 0.035, 0]; tableEdge.scale = [w + 0.07, 0.05, d + 0.07]; tableEdge.pos = [cx, TT - 0.095, 0]; legs.forEach((o, i) => { o.scale = [0.1, TT - 0.12, 0.1]; o.pos = [cx + (i % 2 ? 1 : -1) * (w / 2 - 0.15), (TT - 0.12) / 2, (i < 2 ? 1 : -1) * (d / 2 - 0.15)]; }); }
  function frame(cx, cy, halfW, halfH, yaw, pitch) { const asp = (eng.cssW || 900) / (eng.cssH || 600), tf = Math.tan(eng.fov / 2), dd = Math.max(halfW / (tf * Math.min(asp, 1.5)), halfH / tf); eng.flyTo([cx, cy, 0], dd, yaw, pitch); }

  /* ---- ортақ: термометр (түтік + қызыл баған) ---- */
  function makeTherm(groups) { const tube = add(groups, M.cyl, { color: rgb('#e8f4ff'), alpha: 0.35, spec: 1, shin: 100, shadow: false }), col = add(groups, M.cyl, { color: rgb('#ff2a2a'), emis: [0.7, 0.05, 0.05], shadow: false }); return { tube, col, set(x, y, z, H, T) { tube.scale = [0.03, H, 0.03]; tube.pos = [x, y + H / 2, z]; const h = Math.max(0.02, H * clamp(T / 110, 0, 1)); col.scale = [0.016, h, 0.016]; col.pos = [x, y + h / 2, z]; } }; }

  /* ================= 1. КАЛОРИМЕТР ================= */
  const PK = { metal: 'al', mx: 0.25, Tx: 95, mw: 0.3, Tw: 18, g: 0.1, scale: 4 }, CCAL = 40, GXW = 3;                     // CCAL: калориметр ыдысының жылу сыйымдылығы (Дж/К), G: блок↔су өткізгіштігі (Вт/К)
  const jacket = add([G.cal], M.cyl, { color: rgb('#f6f1e4'), alpha: 0.5, spec: 0.1, shadow: false }), cup = add([G.cal], M.cyl, { color: rgb('#d9e2ee'), alpha: 0.28, spec: 1, shin: 100, shadow: false });
  const water = add([G.cal], M.cyl, { color: [0, 0.3, 1], emis: [0.03, 0.1, 0.3], spec: 0.6, shin: 60, shadow: false }), lid = add([G.cal], M.cyl, { color: rgb('#2a3140'), spec: 0.4 });
  const stirR = add([G.cal], M.cyl, { color: rgb('#aab4c2'), spec: 0.9 }), stirP = add([G.cal], M.box, { color: rgb('#aab4c2'), spec: 0.9 });
  const thK = makeTherm([G.cal]), block = add([G.cal], M.box, { color: [1, 0, 0], spec: 0.8, shin: 80 }), thread = add([G.cal], M.cyl, { color: rgb('#f0f0f0'), shadow: false });
  const stand = add([G.cal], M.cyl, { color: rgb('#59606c'), spec: 0.5 }), arm = add([G.cal], M.box, { color: rgb('#59606c'), spec: 0.5 }), standBase = add([G.cal], M.box, { color: rgb('#3a404a'), spec: 0.4 });
  const lCupK = lab([G.cal]), lBlk = lab([G.cal], 'f'), lWat = lab([G.cal], 'v');
  const K1 = { phase: 'idle', yb: 0, s: null, hist: [], tHist: 0, Tmax: 0, ts: 0 };
  const geoK = () => { const side = Math.cbrt(PK.mx / RHO[PK.metal]) * UX, Rc = 0.62, hw = (PK.mw / 1000) / (Math.PI * (Rc / UX) ** 2) * UX; return { side, Rc, hw, hc: 1.3 }; };
  function initCal() { K1.phase = 'idle'; K1.yb = 0; K1.s = K.twoBodyInit(PK.Tx, PK.Tw); K1.hist = []; K1.tHist = 0; K1.Tmax = PK.Tw; K1.ts = 0; }
  const pr = () => ({ C1: K.heatCap(K.SPEC[PK.metal].c, PK.mx), C2: K.heatCap(4186, PK.mw) + CCAL, G: GXW, g1: 0, g2: PK.g, Ta: 20 });
  function layCal() {
    layTable(0, 4.4, 3.0); const g = geoK(), y0 = TT;
    jacket.scale = [g.Rc + 0.14, g.hc, g.Rc + 0.14]; jacket.pos = [0, y0 + g.hc / 2, 0]; cup.scale = [g.Rc, g.hc - 0.1, g.Rc]; cup.pos = [0, y0 + 0.1 + (g.hc - 0.1) / 2, 0]; water.scale = [g.Rc * 0.97, g.hw, g.Rc * 0.97]; water.pos = [0, y0 + 0.12 + g.hw / 2, 0];
    stand.scale = [0.05, 2.6, 0.05]; stand.pos = [-1.5, y0 + 1.3, 0]; standBase.scale = [0.8, 0.08, 0.8]; standBase.pos = [-1.5, y0 + 0.04, 0]; arm.scale = [1.6, 0.05, 0.05]; arm.pos = [-0.7, y0 + 2.5, 0];
    lid.visible = false; stirR.scale = [0.025, g.hc * 1.0, 0.025]; stirR.pos = [0.22, y0 + g.hc * 0.55, 0.12]; stirP.scale = [0.28, 0.1, 0.03]; thK.set(-0.28, y0 + 0.14, 0.2, 1.5, 20);
    lCupK.pos = [0, y0 - 0.15, g.Rc + 0.3]; lCupK.set('калориметр');
  }
  function stepCal(dt) {
    if (K1.phase === 'drop') { K1.yb += dt * 1.6; if (K1.yb >= 1) { K1.yb = 1; K1.phase = 'mix'; } }
    if (K1.phase === 'mix') { let left = dt * PK.scale; const p = pr(); while (left > 1e-9) { const h = Math.min(left, 0.1); K.twoBodyStep(K1.s, h, p); left -= h; } K1.Tmax = Math.max(K1.Tmax, K1.s.T2); K1.tHist += dt * PK.scale; if (K1.tHist - K1.ts >= 1.5 || !K1.hist.length) { K1.ts = K1.tHist; K1.hist.push([K1.s.t, K1.s.T1, K1.s.T2]); } }
  }
  function updCal(dt, t) {
    const g = geoK(), y0 = TT, s = K1.s, ytop = y0 + 2.35 - g.side / 2, yin = y0 + 0.22 + g.side / 2, e = K1.yb * K1.yb * (3 - 2 * K1.yb), yb = ytop + (yin - ytop) * e;
    block.scale = [g.side, g.side, g.side]; block.pos = [0, yb, 0]; block.color = heatL(s.T1).map((v, i) => v * 0.8 + toLinM(PK.metal)[i] * 0.2); block.emis = heatL(s.T1).map((v) => v * 0.45);
    thread.scale = [0.008, y0 + 2.5 - (yb + g.side / 2), 0.008]; thread.pos = [0, (y0 + 2.5 + yb + g.side / 2) / 2, 0]; thread.visible = K1.yb < 0.999;
    arm.pos = [-0.7, y0 + 2.5, 0]; const wc = heatL(s.T2); water.color = wc; water.emis = wc.map((v) => v * 0.4); water.scale = [g.Rc * 0.97, g.hw + (K1.yb > 0.5 ? g.side * g.side * g.side * 0.9 / (Math.PI * g.Rc * g.Rc) : 0), g.Rc * 0.97]; water.pos = [0, y0 + 0.12 + water.scale[1] / 2, 0];
    const sp = K1.phase === 'mix' ? 6 : 1.5; stirP.euler = [0, t * sp, 0]; stirP.pos = [0.22, y0 + 0.4, 0.12]; thK.set(-0.28, y0 + 0.14, 0.2, 1.5, s.T2);
    lBlk.pos = [0, Math.max(yb + g.side / 2 + 0.2, y0 + 1.6), 0]; lBlk.set(`${PK.mx * 1000 | 0} г ${K.SPEC[PK.metal].name}: ${fmt(s.T1, 1)} °C`); lWat.pos = [0.9, y0 + 0.85, 0.2]; lWat.set(`су ${PK.mw * 1000 | 0} г: ${fmt(s.T2, 1)} °C`);
  }
  const toLinM = (k) => rgb(METAL[k]);

  /* ================= 2. ЭЛЕКТР ҚЫЗДЫРҒЫШ ================= */
  const PH = { P: 200, m: 0.3, g: 0, scale: 6 }, HS = [['water', 4186, 100, 'су'], ['ethanol', 2440, 78.3, 'спирт'], ['oil', 1970, 250, 'май']], BX = [-1.9, 0, 1.9];
  const TORUS = eng.mesh(PL.Geo.torus(1, 0.1, 32, 12)), beak = HS.map(([k], i) => ({ k, x: BX[i], wall: add([G.heat], M.cyl, { color: rgb('#dff1ff'), alpha: 0.22, spec: 1, shin: 100, shadow: false }), liq: add([G.heat], M.cyl, { color: [0, 0.3, 1], emis: [0.03, 0.1, 0.3], spec: 0.6, alpha: 0.78, shadow: false }),
    coil: add([G.heat], TORUS, { color: rgb('#ff5a1f'), emis: [1, 0.2, 0.05], shadow: false }), th: makeTherm([G.heat]), name: lab([G.heat]), tag: lab([G.heat], 'sm'), cord: add([G.heat], M.cyl, { color: rgb('#222'), shadow: false }), T: 20, } ));
  let H1 = { t: 0, hist: [[], [], []], m: 0.3 };
  function initHeat() { beak.forEach((b) => { b.T = 20; }); H1 = { t: 0, hist: [[], [], []], ts: 0 }; }
  const CH = (i) => K.heatCap(HS[i][1], PH.m);
  function stepHeat(dt) { let left = dt * PH.scale; while (left > 1e-9) { const h = Math.min(left, 0.5); beak.forEach((b, i) => { if (b.T < HS[i][2]) b.T = Math.min(HS[i][2], K.heaterStep(b.T, h, { P: PH.P, g: PH.g, Ta: 20, C: CH(i) })); }); H1.t += h; left -= h; if (H1.t - H1.ts >= 2 || !H1.hist[0].length) { H1.ts = H1.t; beak.forEach((b, i) => H1.hist[i].push([H1.t, b.T])); } } }
  function layHeat() {
    layTable(0, 6.2, 2.6);
    beak.forEach((b, i) => { const R = 0.62, hw = (PH.m / 1000) / (Math.PI * (R / UX) ** 2) * UX * 0.55 + 0.25, y0 = TT; b.wall.scale = [R, 1.5, R]; b.wall.pos = [b.x, y0 + 0.75, 0]; b.liq.scale = [R * 0.97, hw, R * 0.97]; b.liq.pos = [b.x, y0 + 0.04 + hw / 2, 0];
      b.coil.scale = [0.36, 0.36, 0.36]; b.coil.pos = [b.x, y0 + 0.14, 0]; b.cord.scale = [0.02, 1.3, 0.02]; b.cord.pos = [b.x + 0.38, y0 + 0.8, 0]; b.name.pos = [b.x, y0 - 0.16, 0.9]; b.name.set(`${HS[i][3]}  c = ${HS[i][1]} Дж/(кг·К)`); });
  }
  function updHeat() {
    beak.forEach((b, i) => { const c = heatL(b.T); b.liq.color = c; b.liq.emis = c.map((v) => v * 0.4); b.th.set(b.x - 0.35, TT + 0.05, 0.38, 1.7, b.T); b.tag.pos = [b.x, TT + 1.75, 0]; b.tag.set(`${fmt(b.T, 1)} °C${b.T >= HS[i][2] - 1e-6 ? ' · қайнау' : ''}`); const g = clamp(PH.P / 400, 0.3, 1); b.coil.emis = [g * 1.1, g * 0.2, 0.05]; });
  }

  /* ================= 3. ОТЫН ЖАНУЫ ================= */
  const PF = { fuel: 'ethanol', mf: 5, mw: 0.2, scale: 3 }, MDOT = 1e-4, ETA = 0.35;                                // ṁ = 0,1 г/с, ыстық газдан суға берілетін үлес η = 0,35
  const lampB = add([G.fuel], M.sphere, { color: rgb('#bfe6f2'), alpha: 0.4, spec: 1, shin: 120, shadow: false }), lampFuel = add([G.fuel], M.cyl, { color: rgb('#e8a640'), alpha: 0.7, shadow: false }), wick = add([G.fuel], M.cyl, { color: rgb('#d8c8a0'), spec: 0.1 }), cap = add([G.fuel], M.cyl, { color: rgb('#aab4c2'), spec: 0.8 });
  const flame = add([G.fuel], M.cone, { color: rgb('#ffb02a'), emis: [1.2, 0.5, 0.05], alpha: 0.85, shadow: false }), flame2 = add([G.fuel], M.cone, { color: rgb('#ffe27a'), emis: [1.4, 1.1, 0.4], alpha: 0.9, shadow: false });
  const tri = [0, 1, 2].map(() => add([G.fuel], M.cyl, { color: rgb('#59606c'), spec: 0.5 })), ring = add([G.fuel], M.cyl, { color: rgb('#59606c'), spec: 0.5 });
  const bk = add([G.fuel], M.cyl, { color: rgb('#dff1ff'), alpha: 0.22, spec: 1, shin: 100, shadow: false }), bw = add([G.fuel], M.cyl, { color: [0, 0.3, 1], emis: [0.03, 0.1, 0.3], spec: 0.6, shadow: false }), thF = makeTherm([G.fuel]), lFuel = lab([G.fuel]), lTF = lab([G.fuel], 'sm');
  let F1 = { t: 0, T: 20, burned: 0, Qw: 0, hist: [], ts: 0, Lost: 0 };
  function initFuel() { F1 = { t: 0, T: 20, burned: 0, hist: [], ts: 0, Lost: 0 }; }
  const CF = () => K.heatCap(4186, PF.mw) + 40;
  function stepFuel(dt) { let left = dt * PF.scale; while (left > 1e-9) { const h = Math.min(left, 0.25), burning = F1.burned < PF.mf / 1000 - 1e-12, dm = burning ? Math.min(MDOT * h, PF.mf / 1000 - F1.burned) : 0, Pw = dm / h * K.FUEL[PF.fuel].q * ETA;
    if (F1.T < 100) { const T1 = K.heaterStep(F1.T, h, { P: Pw, g: 0.3, Ta: 20, C: CF() }); F1.T = Math.min(100, T1); } F1.burned += dm; F1.t += h; left -= h; if (F1.t - F1.ts >= 1.5 || !F1.hist.length) { F1.ts = F1.t; F1.hist.push([F1.t, F1.T]); } } }
  function layFuel() {
    layTable(0, 4.6, 3.0); const y0 = TT;
    lampB.scale = [0.55, 0.42, 0.55]; lampB.pos = [0, y0 + 0.42, 0]; wick.scale = [0.05, 0.3, 0.05]; wick.pos = [0, y0 + 0.9, 0]; cap.scale = [0.1, 0.12, 0.1]; cap.pos = [0, y0 + 0.78, 0];
    tri.forEach((o, i) => { const a = i * TAU / 3 + 0.5; o.scale = [0.03, 1.5, 0.03]; o.pos = [Math.cos(a) * 0.65, y0 + 0.75, Math.sin(a) * 0.65]; }); ring.scale = [0.72, 0.04, 0.72]; ring.pos = [0, y0 + 1.5, 0];
    bk.scale = [0.62, 1.25, 0.62]; bk.pos = [0, y0 + 1.5 + 0.04 + 0.62, 0]; lFuel.pos = [1.5, y0 + 0.35, 0.4];
  }
  function updFuel(t) {
    const y0 = TT, frac = 1 - F1.burned / (PF.mf / 1000 + 1e-9), burning = F1.burned < PF.mf / 1000 - 1e-12, fl = burning ? 1 : 0, fk = K.FUEL[PF.fuel].q / 2.7e7;
    lampFuel.scale = [0.5, 0.36 * clamp(frac, 0.02, 1), 0.5]; lampFuel.pos = [0, y0 + 0.28 + 0.18 * clamp(frac, 0.02, 1), 0]; lampFuel.visible = true;
    const fh = (0.55 + 0.25 * Math.sin(t * 17) * Math.sin(t * 5.3)) * Math.min(1.5, 0.7 + 0.3 * fk); flame.visible = flame2.visible = burning; flame.scale = [0.17, fh, 0.17]; flame.pos = [0, y0 + 1.04 + fh / 2, 0]; flame2.scale = [0.09, fh * 0.6, 0.09]; flame2.pos = [0, y0 + 1.04 + fh * 0.3, 0];
    const hw = (PF.mw / 1000) / (Math.PI * 0.0045 ** 2 * 0 + Math.PI * (0.6 / UX) ** 2) * UX * 0.5 + 0.2; const c = heatL(F1.T); bw.color = c; bw.emis = c.map((v) => v * 0.4); bw.scale = [0.6, hw, 0.6]; bw.pos = [0, y0 + 1.54 + hw / 2, 0];
    thF.set(0.38, y0 + 1.54, 0.35, 1.6, F1.T); lTF.pos = [0, y0 + 3.0, 0]; lTF.set(`${fmt(F1.T, 1)} °C${F1.T >= 99.99 ? ' · қайнау' : ''}`); lFuel.set(`${K.FUEL[PF.fuel].name}: q = ${fmt(K.FUEL[PF.fuel].q / 1e6, 0)} МДж/кг`);
  }

  /* ================= 2D графиктер ================= */
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  function plotBox(title, legend) {
    const box = document.createElement('div'); box.className = 'graphbox'; box.innerHTML = `<div class="gt"><b style="color:var(--txt)">${title}</b>${legend}</div>`;
    const cv = document.createElement('canvas'); cv.width = 340 * dpr; cv.height = 156 * dpr; cv.style.width = '340px'; cv.style.height = '156px'; box.append(cv); shell.stage.append(box); const cx = cv.getContext('2d'); cx.scale(dpr, dpr);
    return { box, cx, w: 340, h: 156 };
  }
  const nf = (v) => (Math.abs(v) >= 10 || v % 1 === 0 ? v.toFixed(0) : v.toFixed(1));
  function axes(p, xl, x0, x1, y0, y1, xticks, yticks) {
    const { cx, w, h } = p, css = PL.Theme.css, L = 40, R = 8, Tm = 8, B = 18; cx.clearRect(0, 0, w, h); cx.strokeStyle = css('--line'); cx.fillStyle = css('--mut'); cx.font = '10px system-ui'; cx.lineWidth = 1;
    const X_ = (v) => L + ((v - x0) / (x1 - x0)) * (w - L - R), Y_ = (v) => h - B - ((v - y0) / (y1 - y0)) * (h - B - Tm);
    cx.beginPath(); cx.moveTo(L, Tm); cx.lineTo(L, h - B); cx.lineTo(w - R, h - B); cx.stroke(); cx.textAlign = 'right'; yticks.forEach((v) => cx.fillText(nf(v), L - 3, Y_(v) + 3)); cx.textAlign = 'center'; xticks.forEach((v) => cx.fillText(nf(v), X_(v), h - 5)); cx.textAlign = 'left'; cx.fillText(xl, w - R - 56, h - 17);
    return { X: X_, Y: Y_ };
  }
  const line = (cx, a, pts, col, lw = 2.2, dash) => { cx.strokeStyle = col; cx.lineWidth = lw; cx.setLineDash(dash || []); cx.beginPath(); pts.forEach(([t, T], i) => (i ? cx.lineTo(a.X(t), a.Y(T)) : cx.moveTo(a.X(t), a.Y(T)))); cx.stroke(); cx.setLineDash([]); };
  const pHeatBox = plotBox('T(t) · бірдей P және m', '<span><i style="background:#2f8bff"></i>су</span><span><i style="background:#17b26a"></i>спирт</span><span><i style="background:#ff8a1f"></i>май</span><span style="opacity:.8">··· Pt/(cm)</span>');
  const pCal = plotBox('T(t): блок және су', '<span><i style="background:#ee2f3f"></i>блок</span><span><i style="background:#2f8bff"></i>су</span><span style="opacity:.8">-- T<sub>f</sub> (баланс)</span>');
  const pFuel = plotBox('T(t): су қыздыру', '<span><i style="background:#ff8a1f"></i>су</span><span style="opacity:.8">-- сыртқа жылу жоғалмаса</span>');
  function drawCal() {
    const p = pr(), Tf = K.mixTemp([{ C: p.C1, T: PK.Tx }, { C: p.C2, T: PK.Tw }]), tau = K.tauTwo(p.C1, p.C2, p.G), tmax = Math.max(60, Math.ceil(4 * tau / 30) * 30), a = axes(pCal, 't, с', 0, tmax, 0, 100, [0, tmax / 2, tmax], [20, 60, 100]), cx = pCal.cx;
    line(cx, a, [[0, Tf], [tmax, Tf]], '#8d99a8', 1.4, [4, 3]); if (K1.hist.length) { line(cx, a, K1.hist.map((q) => [q[0], q[1]]), dark() ? '#ff6a76' : '#d6192b'); line(cx, a, K1.hist.map((q) => [q[0], q[2]]), '#2f8bff'); }
    cx.fillStyle = PL.Theme.css('--mut'); cx.fillText(`T_f = ${fmt(Tf, 1)} °C`, a.X(tmax * 0.5), a.Y(Tf) - 4);
  }
  function drawHeat() {
    const tmax = Math.max(120, Math.ceil(H1.t * 1.1 / 60) * 60), Tm = Math.max(110, Math.ceil((Math.max(...beak.map((b) => b.T)) + 5) / 10) * 10), a = axes(pHeatBox, 't, с', 0, tmax, 20, Tm, [0, tmax / 2, tmax], [20, 60, 100]), cx = pHeatBox.cx, cols = ['#2f8bff', '#17b26a', '#ff8a1f'];
    beak.forEach((b, i) => { line(cx, a, [[0, 20], [tmax, Math.min(Tm, 20 + PH.P * tmax / CH(i))]], cols[i], 1.2, [3, 3]); line(cx, a, H1.hist[i], cols[i]); });
  }
  function drawFuel() {
    const tmax = Math.max(60, Math.ceil(Math.max(F1.t, PF.mf / 1000 / MDOT) * 1.5 / 30) * 30), a = axes(pFuel, 't, с', 0, tmax, 20, 100, [0, tmax / 2, tmax], [20, 60, 100]), cx = pFuel.cx;
    const tb = PF.mf / 1000 / MDOT, Pw = MDOT * K.FUEL[PF.fuel].q * ETA, th = [[0, 20]]; for (let t = 5; t <= tmax; t += 5) { const tt = Math.min(t, tb); th.push([t, Math.min(100, 20 + Pw * tt / CF())]); } line(cx, a, th, '#8d99a8', 1.2, [3, 3]);
    line(cx, a, F1.hist, dark() ? '#ff9a4a' : '#e8580a'); cx.strokeStyle = '#ffb020'; cx.setLineDash([2, 3]); cx.beginPath(); cx.moveTo(a.X(tb), a.Y(20)); cx.lineTo(a.X(tb), a.Y(100)); cx.stroke(); cx.setLineDash([]); cx.fillStyle = '#ffb020'; cx.fillText('отын таусылды', a.X(tb) + 3, a.Y(95));
  }

  /* ================= ИНТЕРФЕЙС ================= */
  const chipT = UI.chip(shell.hud, '', 'big'), chipS = UI.chip(shell.hud, '');
  const pnl = shell.panel, sM = UI.section(pnl, 'Тәжірибе');
  UI.segment(sM, [['cal', 'Калориметр'], ['heat', 'Қыздырғыш'], ['fuel', 'Отын']], P.mode, (k) => { P.mode = k; refresh(); });
  const sK = UI.section(pnl, 'Калориметр: c_x өлшеу');
  const spm = document.createElement('div'); spm.className = 'ctl'; spm.innerHTML = '<div class="row"><span>Блоктың материалы</span></div>'; sK.append(spm);
  UI.segment(spm, [['al', 'Al'], ['cu', 'Cu'], ['fe', 'Болат'], ['brass', 'Жез'], ['lead', 'Pb']], PK.metal, (k) => { PK.metal = k; resetCal(); });
  UI.slider(sK, { label: 'Блоктың массасы m_x', min: 0.05, max: 0.5, step: 0.05, value: PK.mx, unit: 'кг', onInput: (v) => { PK.mx = v; resetCal(); } });
  UI.slider(sK, { label: 'Блоктың температурасы', min: 60, max: 100, step: 1, value: PK.Tx, unit: '°C', onInput: (v) => { PK.Tx = v; resetCal(); } });
  UI.slider(sK, { label: 'Судың массасы m_w', min: 0.1, max: 0.5, step: 0.05, value: PK.mw, unit: 'кг', onInput: (v) => { PK.mw = v; resetCal(); } });
  UI.slider(sK, { label: 'Судың температурасы', min: 10, max: 30, step: 1, value: PK.Tw, unit: '°C', onInput: (v) => { PK.Tw = v; resetCal(); } });
  UI.slider(sK, { label: 'Ортаға жылу жоғалту g', min: 0, max: 0.5, step: 0.01, value: PK.g, unit: 'Вт/К', onInput: (v) => { PK.g = v; } });
  UI.slider(sK, { label: 'Уақыт масштабы', min: 1, max: 20, step: 1, value: PK.scale, unit: '×', onInput: (v) => { PK.scale = v; } });
  UI.buttons(sK, [{ text: '⬇ Блокты суға түсіру', cls: 'pri', onClick: () => { if (K1.phase === 'idle') K1.phase = 'drop'; } }, { text: '↺ Қайта', onClick: () => resetCal() }]);
  UI.note(sK, 'Ыстық блок берген жылу = су мен ыдыс алған жылу: C₁(T₁ − T_f) = C₂(T_f − T₂). Осыдан блоктың меншікті жылу сыйымдылығы табылады. Жоғалту g > 0 болса, өлшеу қателігі пайда болады.');
  const sH = UI.section(pnl, 'Қыздырғыш: бірдей қуат, бірдей масса');
  UI.slider(sH, { label: 'Қыздырғыш қуаты P', min: 50, max: 400, step: 10, value: PH.P, unit: 'Вт', onInput: (v) => { PH.P = v; } });
  UI.slider(sH, { label: 'Әр сұйықтың массасы m', min: 0.1, max: 0.5, step: 0.05, value: PH.m, unit: 'кг', onInput: (v) => { PH.m = v; layHeat(); initHeat(); } });
  UI.slider(sH, { label: 'Ортаға жылу жоғалту g', min: 0, max: 1.5, step: 0.05, value: PH.g, unit: 'Вт/К', onInput: (v) => { PH.g = v; } });
  UI.slider(sH, { label: 'Уақыт масштабы', min: 1, max: 30, step: 1, value: PH.scale, unit: '×', onInput: (v) => { PH.scale = v; } });
  UI.buttons(sH, [{ text: '↺ Қайта (20 °C)', cls: 'pri', onClick: () => initHeat() }]);
  UI.note(sH, 'Бірдей жылу мөлшері берілгенде ΔT = Q/(cm): меншікті жылу сыйымдылығы аз зат тезірек қызады. Қайнау нүктесінде температура тұрақталады (бу түзілу — келесі тақырып).');
  const sF = UI.section(pnl, 'Отын: Q = qm');
  const spf = document.createElement('div'); spf.className = 'ctl'; spf.innerHTML = '<div class="row"><span>Отын түрі</span></div>'; sF.append(spf);
  UI.segment(spf, [['wood', 'Ағаш'], ['ethanol', 'Спирт'], ['kerosene', 'Керосин'], ['gas', 'Газ']], PF.fuel, (k) => { PF.fuel = k; initFuel(); });
  UI.slider(sF, { label: 'Жанатын отын массасы m_f', min: 1, max: 10, step: 0.5, value: PF.mf, unit: 'г', onInput: (v) => { PF.mf = v; initFuel(); } });
  UI.slider(sF, { label: 'Судың массасы', min: 0.1, max: 0.5, step: 0.05, value: PF.mw, unit: 'кг', onInput: (v) => { PF.mw = v; initFuel(); } });
  UI.slider(sF, { label: 'Уақыт масштабы', min: 1, max: 10, step: 1, value: PF.scale, unit: '×', onInput: (v) => { PF.scale = v; } });
  UI.buttons(sF, [{ text: '🔥 Қайта жағу', cls: 'pri', onClick: () => initFuel() }]);
  UI.note(sF, 'Жанғанда q·m жылу бөлінеді, оның тек бір бөлігі суға барады (қалғаны ауаға кетеді): ПӘК η = Q_су/(q·m_f). Бұл модельде отын 0,1 г/с жылдамдықпен жанады.');
  const sTT = UI.section(pnl, 'Теория'), roT = UI.readout(sTT, [['a', '', ''], ['b', '', '', true], ['c', '', ''], ['d', '', ''], ['e', '', '']]);
  const sXX = UI.section(pnl, 'Тәжірибе'), roX = UI.readout(sXX, [['a', '', ''], ['b', '', '', true], ['c', '', ''], ['d', '', ''], ['e', '', '']]);
  const rowLab = (ro, labels) => { Object.keys(ro.cells).forEach((k, i) => { const td = ro.cells[k].parentElement.previousSibling; td.textContent = labels[i] || ''; ro.cells[k].parentElement.parentElement.style.display = labels[i] ? '' : 'none'; }); };
  UI.theory(pnl, 'Формулалар мен идея', `
    <p><b>Жылу мөлшері</b> — жылу алмасу кезінде дене алатын немесе беретін энергия. Қыздырғанда немесе суытқанда: <span class="fm">Q = c·m·(T₂ − T₁)</span>, c — меншікті жылу сыйымдылығы (бір килограмм затты бір градусқа қыздыруға керек жылу): су 4186, спирт 2440, алюминий 897, мыс 385, қорғасын 130 Дж/(кг·К). Су жылуды өте көп «сақтайды», сондықтан теңіз жағалауында климат жұмсақ.</p>
    <p><b>Жылулық баланс.</b> Оқшауланған жүйеде ыстық дене берген жылу суық дене алған жылуға тең (энергияның сақталу заңы): <span class="fm">Σ Cᵢ(Tᵢ − T_f) = 0</span>, мұнда C = c·m. Осыдан тепе-теңдік температурасы <span class="fm">T_f = (C₁T₁ + C₂T₂)/(C₁ + C₂)</span>. Калориметрге ыстық денені салып, T_f өлшесе, дененің c_x мәні табылады: <span class="fm">c_x = (m_w c_w + C_кал)(T_f − T_w) / (m_x (T_x − T_f))</span>.</p>
    <p><b>Жылу алмасу барысы.</b> Блок пен су арасындағы жылу ағыны <span class="fm">P = G(T₁ − T₂)</span>, сондықтан температуралар айырымы экспонента бойынша кемиді: <span class="fm">ΔT = ΔT₀·e^(−t/τ)</span>, <span class="fm">τ = C₁C₂ / ((C₁ + C₂)·G)</span>. Жылу ортаға да кетсе, су түптің-түбінде бөлме температурасына дейін суиды — сондықтан калориметрде T_f-ты өлшеу кезінде жоғалту қателік береді.</p>
    <p><b>Қыздырғыш.</b> Электр қуаты P уақыт t ішінде жылу береді: <span class="fm">P·t = c·m·ΔT</span>. Осыдан <span class="fm">c = Pt/(mΔT)</span>.</p>
    <p><b>Отынның жануы.</b> Меншікті жану жылуы q (Дж/кг) — 1 кг отын толық жанғанда бөлінетін жылу: <span class="fm">Q = q·m</span>. Пайдалы жылу бөлігі: <span class="fm">η = c m ΔT / (q m_f)</span>. Қасиеттері: ағаш 1·10⁷, спирт 2,7·10⁷, керосин 4,6·10⁷, газ 4,4·10⁷ Дж/кг.</p>`);

  function resetCal() { initCal(); if (P.mode === 'cal') layCal(); }
  function refresh() {
    const m = P.mode; ['cal', 'heat', 'fuel'].forEach((k) => G[k].forEach((o) => { o.visible = k === m; })); G.common.forEach((o) => { o.visible = true; });
    sK.style.display = m === 'cal' ? '' : 'none'; sH.style.display = m === 'heat' ? '' : 'none'; sF.style.display = m === 'fuel' ? '' : 'none';
    pCal.box.style.display = m === 'cal' ? '' : 'none'; pHeatBox.box.style.display = m === 'heat' ? '' : 'none'; pFuel.box.style.display = m === 'fuel' ? '' : 'none';
    if (m === 'cal') { layCal(); frame(-0.3, TT + 1.0, 2.9, 1.9, 0.18, 0.3); rowLab(roT, ['C₁ = c_x m_x · C₂ = c_w m_w + C_кал, Дж/К', 'T_f = (C₁T₁ + C₂T₂)/(C₁ + C₂), °C', 'Q = C₁(T₁ − T_f), Дж', 'τ = C₁C₂/((C₁ + C₂)G), с', 'c_x (кесте), Дж/(кг·К)']); rowLab(roX, ['T блок · су қазір, °C', 'T_су (максимум), °C', 'c_x өлшенген, Дж/(кг·К)', 'c_x қателігі', 'энергия: Q_берген · Q_алған · Q_жоғалған, Дж']); }
    if (m === 'heat') { layHeat(); frame(0, TT + 0.3, 3.5, 2.0, 0.14, 0.22); rowLab(roT, ['Q = P·t, Дж', 'ΔT = Pt/(cm): су · спирт · май, К', 't (ΔT = 40 К) = cmΔT/P: су · спирт · май, с', '', '']); rowLab(roX, ['ΔT өлшенген, К (су · спирт · май)', 'c = Pt/(mΔT), Дж/(кг·К)', 'алынған жылу Q = CΔT: су · спирт · май, кДж', 'жоғалған: P·t − Q (су), Дж', '']); }
    if (m === 'fuel') { layFuel(); frame(0, TT + 1.6, 2.2, 2.2, 0.15, 0.15); rowLab(roT, ['Q = q·m_f, кДж', 'Q_су (теория) = η q m_f, кДж', 'ΔT = η q m_f /(c m), К', 'отын түрлері q: Дж/кг', '']); rowLab(roX, ['жанған отын, г', 'ΔT өлшенген, К', 'Q_су = cmΔT + C_кал ΔT, кДж', 'ПӘК η = Q_су/(q m)', 'ауаға кеткен, кДж']); }
    eng.snapCamera();
  }

  let frameN = 0;
  eng.onFrame = (dt) => {
    dt = Math.min(dt, 0.05); frameN++; const m = P.mode, t = frameN / 60; eng.shadowCenter = [0, 0.8, 0]; eng.shadowRadius = 5;
    if (m === 'cal') {
      stepCal(dt); updCal(dt, t * 2); if (frameN % 3 === 0) drawCal(); const p = pr(), s = K1.s, Tf = K.mixTemp([{ C: p.C1, T: PK.Tx }, { C: p.C2, T: PK.Tw }]), tau = K.tauTwo(p.C1, p.C2, p.G);
      roT.set('a', `${fmt(p.C1, 0)} · ${fmt(p.C2, 0)}`); roT.set('b', fmt(Tf, 2)); roT.set('c', fmt(p.C1 * (PK.Tx - Tf), 0)); roT.set('d', fmt(tau, 1)); roT.set('e', fmt(K.SPEC[PK.metal].c, 0));
      roX.set('a', `${fmt(s.T1, 1)} · ${fmt(s.T2, 1)}`); roX.set('b', K1.phase === 'mix' ? fmt(K1.Tmax, 2) : '—');
      const done = K1.phase === 'mix' && s.t > 3 * tau && Math.abs(s.T1 - s.T2) < 0.5, cx = K1.phase === 'mix' && K1.Tmax > PK.Tw + 0.2 ? K.specificHeatFromMix(PK.mw, 4186, CCAL, PK.Tw, PK.mx, PK.Tx, K1.Tmax) : NaN;
      roX.set('c', Number.isFinite(cx) && done ? fmt(cx, 0) : '—'); roX.set('d', Number.isFinite(cx) && done ? `${fmt((cx / K.SPEC[PK.metal].c - 1) * 100, 1)} %` : '—'); roX.set('e', K1.phase === 'mix' ? `${fmt(s.Q12, 0)} · ${fmt(p.C2 * (s.T2 - PK.Tw), 0)} · ${fmt(s.L2, 0)}` : '—');
      chipT.set(K1.phase === 'idle' ? 'Блок ауада: «Блокты суға түсіру» батырмасын басыңыз' : `t = <b>${fmt(s.t, 0)}</b> с &nbsp; T<sub>су</sub> = ${fmt(s.T2, 1)} °C`); chipS.set(`T<sub>f</sub> (баланс) = ${fmt(Tf, 1)} °C · τ = ${fmt(tau, 0)} с`);
    } else if (m === 'heat') {
      stepHeat(dt); updHeat(); if (frameN % 3 === 0) drawHeat(); const Q = PH.P * H1.t, d = beak.map((b) => b.T - 20);
      roT.set('a', fmt(Q, 0)); roT.set('b', beak.map((b, i) => fmt(Q / CH(i), 1)).join(' · ')); roT.set('c', beak.map((b, i) => fmt(CH(i) * 40 / PH.P, 0)).join(' · '));
      roX.set('a', d.map((v) => fmt(v, 1)).join(' · ')); roX.set('b', H1.t > 5 && d[0] > 0.3 ? d.map((v, i) => (v > 0.3 && beak[i].T < HS[i][2] - 1e-6 ? fmt(Q / (PH.m * v), 0) : '—')).join(' · ') : '—'); roX.set('c', d.map((v, i) => fmt(CH(i) * v / 1000, 1)).join(' · ')); roX.set('d', fmt(Q - CH(0) * d[0], 0));
      chipT.set(`t = <b>${fmt(H1.t, 0)}</b> с &nbsp; Q = ${fmt(Q / 1000, 1)} кДж`); chipS.set(`су ${fmt(beak[0].T, 1)} · спирт ${fmt(beak[1].T, 1)} · май ${fmt(beak[2].T, 1)} °C`);
    } else {
      stepFuel(dt); updFuel(t * 2); if (frameN % 3 === 0) drawFuel(); const q = K.FUEL[PF.fuel].q, Qf = q * PF.mf / 1000, dT = F1.T - 20, Qw = CF() * dT, Qrel = q * F1.burned;
      roT.set('a', fmt(Qf / 1000, 1)); roT.set('b', fmt(ETA * Qf / 1000, 1)); roT.set('c', fmt(ETA * Qf / CF(), 1)); roT.set('d', K.FUEL.wood.q / 1e6 + ' · ' + K.FUEL.ethanol.q / 1e6 + ' · ' + K.FUEL.kerosene.q / 1e6 + ' · ' + K.FUEL.gas.q / 1e6 + ' МДж/кг');
      roX.set('a', fmt(F1.burned * 1000, 2)); roX.set('b', fmt(dT, 1)); roX.set('c', fmt(Qw / 1000, 2)); roX.set('d', Qrel > 1 ? fmt(Qw / Qrel, 3) : '—'); roX.set('e', fmt(Math.max(0, Qrel - Qw) / 1000, 2));
      chipT.set(`T = <b>${fmt(F1.T, 1)}</b> °C &nbsp; t = ${fmt(F1.t, 0)} с`); chipS.set(`жанды ${fmt(F1.burned * 1000, 1)} г · Q = ${fmt(Qrel / 1000, 1)} кДж · η = ${Qrel > 1 ? fmt(Qw / Qrel, 2) : '—'}`);
    }
  };
  initCal(); initHeat(); initFuel();
  window.__cal = { P, PK, PH, PF, K, K1, get H1() { return H1; }, get F1() { return F1; }, beak, setMode(m) { P.mode = m; refresh(); }, refresh, initCal, initHeat, initFuel, stepCal, stepHeat, stepFuel, drop() { K1.phase = 'drop'; } };
  refresh(); eng.start();
})();
