/* Тақырып: Сұйық және қатты денелер — беттік керілу (Жюрен, Юнг–Лаплас: капилляр, жатқан тамшы, сабын қабықшасы),
   кристалл торлар (SC, BCC, FCC, HCP, алмаз, NaCl: ұяшық, тығыздау, тығыздық, RDF, балқу), деформация (созу сынағы σ–ε, Гук, серіппелер).
   Барлық санақ — PL.X_matter. */
(function () {
  'use strict';
  const { UI, Kit } = PL, X = PL.X_matter, fmt = UI.fmt, rgb = PL.rgb, TAU = 2 * Math.PI, D2R = Math.PI / 180, g = X.g;
  const shell = UI.shell({ title: 'Сұйық және қатты денелер', sub: 'беттік керілу · капиллярлық · кристалл торлар · Гук заңы · 10-сынып' });
  const SKY = { lab: [[0.16, 0.46, 0.76], [0.80, 0.91, 0.98]], cry: [[0.012, 0.016, 0.09], [0.06, 0.08, 0.25]] };
  const eng = UI.boot(shell, { skyTop: SKY.lab[0], skyBot: SKY.lab[1], fogK: 0.0016 });
  window.__eng = eng;
  const M = Kit.meshes(eng), floor = Kit.ground(eng, M, 4000, '#1f3449');
  const TT = 0.62, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), dark = () => PL.Theme.get() !== 'light';
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const Gp = { cap: [], drop: [], film: [], cry: [], wire: [], spr: [], common: [] };
  const add = (groups, geo, o) => { const ob = eng.add(geo, o); groups.forEach((q) => q.push(ob)); return ob; };
  const lab = (groups, cls) => { const l = eng.label('', [0, 0, 0], cls || 'n'); groups.forEach((q) => q.push(l)); return l; };
  const EMPTY = () => ({ pos: new Float32Array(0), nor: new Float32Array(0), idx: new Uint32Array(0) });
  function dyn(groups, o) { const mesh = eng.mesh(EMPTY(), true), ob = add(groups, mesh, o); ob.set = (geo) => eng.updateMesh(mesh, geo); ob.clear = () => eng.updateMesh(mesh, EMPTY()); return ob; }
  function frame(cx, cy, halfW, halfH, yaw, pitch) { const asp = (eng.cssW || 900) / (eng.cssH || 600), tf = Math.tan(eng.fov / 2), dd = Math.max(halfW / (tf * Math.min(asp, 1.5)), halfH / tf); eng.flyTo([cx, cy, 0], dd, yaw, pitch); }
  const rnd = (() => { let s = 91; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })();

  /* ---------- геометрия: айналу беті (мениск, тамшы) және призма-таяқшалар (байланыс, ұяшық қырлары) ---------- */
  function profNormals(pts) { return pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dr = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dr, dy) || 1; return [p[0], p[1], -dy / L, dr / L]; }); }
  function revolve(prof, seg) {
    const n = prof.length, pos = new Float32Array(n * (seg + 1) * 3), nor = new Float32Array(n * (seg + 1) * 3), idx = new Uint32Array((n - 1) * seg * 6);
    for (let i = 0; i < n; i++) for (let j = 0; j <= seg; j++) { const a = (j / seg) * TAU, c = Math.cos(a), s = Math.sin(a), k = (i * (seg + 1) + j) * 3; pos[k] = prof[i][0] * c; pos[k + 1] = prof[i][1]; pos[k + 2] = prof[i][0] * s; nor[k] = prof[i][2] * c; nor[k + 1] = prof[i][3]; nor[k + 2] = prof[i][2] * s; }
    let q = 0; for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + 1, c = a + seg + 1, d = c + 1; idx[q++] = a; idx[q++] = c; idx[q++] = b; idx[q++] = b; idx[q++] = c; idx[q++] = d; }
    return { pos, nor, idx };
  }
  const thin = (pts, n) => { if (pts.length <= n) return pts; const o = []; for (let i = 0; i < n; i++) o.push(pts[Math.round((i / (n - 1)) * (pts.length - 1))]); return o; };
  /* P — [x,y,z,...] жалпақ массив; pairs — [i,j]; r — жартылай қалыңдық */
  function prisms(pairs, P, r, buf) {
    const nP = pairs.length; if (!buf || buf.n !== nP) buf = { n: nP, pos: new Float32Array(nP * 24), nor: new Float32Array(nP * 24), idx: new Uint32Array(nP * 24) };
    for (let b = 0; b < nP; b++) {
      const i = pairs[b][0] * 3, j = pairs[b][1] * 3; let dx = P[j] - P[i], dy = P[j + 1] - P[i + 1], dz = P[j + 2] - P[i + 2]; const L = Math.hypot(dx, dy, dz) || 1; dx /= L; dy /= L; dz /= L;
      let rx = 0, ry = 1, rz = 0; if (Math.abs(dy) > 0.9) { rx = 1; ry = 0; }
      let ux = dy * rz - dz * ry, uy = dz * rx - dx * rz, uz = dx * ry - dy * rx; const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
      const vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux;
      for (let k = 0; k < 4; k++) {
        const a = Math.PI / 4 + (k * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a), nx = c * ux + s * vx, ny = c * uy + s * vy, nz = c * uz + s * vz, o = b * 24 + k * 3, o2 = o + 12, rr = r * 1.4142;
        buf.pos[o] = P[i] + nx * rr; buf.pos[o + 1] = P[i + 1] + ny * rr; buf.pos[o + 2] = P[i + 2] + nz * rr; buf.pos[o2] = P[j] + nx * rr; buf.pos[o2 + 1] = P[j + 1] + ny * rr; buf.pos[o2 + 2] = P[j + 2] + nz * rr;
        buf.nor[o] = buf.nor[o2] = nx; buf.nor[o + 1] = buf.nor[o2 + 1] = ny; buf.nor[o + 2] = buf.nor[o2 + 2] = nz;
      }
      for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4, a0 = b * 8 + k, a1 = b * 8 + k2, b0 = b * 8 + 4 + k, b1 = b * 8 + 4 + k2, q = b * 24 + k * 6; buf.idx[q] = a0; buf.idx[q + 1] = a1; buf.idx[q + 2] = b1; buf.idx[q + 3] = a0; buf.idx[q + 4] = b1; buf.idx[q + 5] = b0; }
    }
    return buf;
  }
  const helix = (x, yT, yB, R, turns, z = 0) => { const pts = [], pl = 0.1 * (yT - yB), n = Math.max(24, Math.round(turns * 14)); pts.push([x, yT, z], [x, yT - pl, z]); for (let i = 0; i <= n; i++) { const t = i / n, a = t * turns * TAU; pts.push([x + R * Math.sin(a), yT - pl - t * (yT - yB - 2 * pl), z + R * Math.cos(a) - R]); } pts.push([x, yB + pl, z], [x, yB, z]); return pts; };

  /* ---------- ортақ: зертхана үстелі ---------- */
  const table = add([Gp.common], M.box, { color: rgb('#6b8aa6'), spec: 0.35, shin: 40 }), tableEdge = add([Gp.common], M.box, { color: rgb('#c4d0de'), spec: 0.6, shin: 60 });
  const legs = [0, 1, 2, 3].map(() => add([Gp.common], M.box, { color: rgb('#7b8a9d'), spec: 0.4 }));
  function layTable(cx, w, d) { table.scale = [w, 0.07, d]; table.pos = [cx, TT - 0.035, 0]; tableEdge.scale = [w + 0.07, 0.05, d + 0.07]; tableEdge.pos = [cx, TT - 0.095, 0]; legs.forEach((o, i) => { o.scale = [0.1, TT - 0.12, 0.1]; o.pos = [cx + (i % 2 ? 1 : -1) * (w / 2 - 0.15), (TT - 0.12) / 2, (i < 2 ? 1 : -1) * (d / 2 - 0.15)]; }); }

  const P = { mode: 'liq', sub: 'cap', sub2: 'wire' };
  const LQC = { water: '#27c4e8', ethanol: '#b58cff', mercury: '#dbe3ec', glycerol: '#f2c14e' };
  const LQN = { water: 'Су', ethanol: 'Спирт', mercury: 'Сынап', glycerol: 'Глицерин' };

  /* ================= 1а. КАПИЛЛЯР ================= */
  const CAPR = [0.5, 1, 1.5, 2, 3], SCAP = 0.075, TX = [-2.6, -1.3, 0, 1.3, 2.6];
  const PC = { liq: 'water', Tw: 20, theta: 0, sel: 0 }, YB = TT + 0.14, Y0 = YB + 1.05;
  const tank = add([Gp.cap], M.box, { color: rgb('#e4f4ff'), alpha: 0.12, spec: 1, shin: 100, shadow: false }), pool = add([Gp.cap], M.box, { color: rgb(LQC.water), alpha: 0.55, emis: [0.02, 0.10, 0.14], spec: 0.8, shin: 80, shadow: false });
  const level = add([Gp.cap], M.box, { color: [1, 1, 1], emis: [0.9, 0.9, 0.9], shadow: false }), lLevel = lab([Gp.cap], 'sm');
  const rulerBar = add([Gp.cap], M.box, { color: rgb('#f2f5f8'), spec: 0.3 }), rticks = [], rlabs = [];
  for (let i = 0; i < 24; i++) rticks.push(add([Gp.cap], M.box, { color: rgb('#16202c'), shadow: false }));
  for (let i = 0; i < 6; i++) rlabs.push(lab([Gp.cap], 'sm'));
  const tubes = CAPR.map((r, i) => ({ r, glass: add([Gp.cap], M.cyl, { color: rgb('#eaf6ff'), alpha: 0.2, spec: 1, shin: 100, shadow: false }), col: add([Gp.cap], M.cyl, { color: rgb(LQC.water), emis: [0.03, 0.14, 0.2], spec: 0.8, shin: 80 }), air: add([Gp.cap], M.cyl, { color: rgb('#d9ecfa'), spec: 0.3, shadow: false }), men: dyn([Gp.cap], { color: rgb(LQC.water), emis: [0.04, 0.2, 0.28], spec: 1, shin: 120 }), lab: lab([Gp.cap], 'n'), nm: lab([Gp.cap], 'sm') }));
  let capRes = [], capDirty = true, capLiq = null;
  function capLiquid() { const l = Object.assign({}, X.LIQ[PC.liq]); if (PC.liq === 'water') { l.sigma = X.sigmaWater(PC.Tw); l.rho = X.rhoWater(PC.Tw); } l.theta = PC.theta; return l; }
  function capCompute() {
    capLiq = capLiquid(); const lc = LQC[PC.liq], col = rgb(lc), isHg = PC.liq === 'mercury'; capRes = CAPR.map((r) => X.meniscus(capLiq, r * 1e-3, 220));
    pool.color = col; pool.emis = col.map((v) => v * 0.2); pool.alpha = isHg ? 0.8 : 0.55;
    tubes.forEach((t, i) => {
      const R = capRes[i], r = t.r * SCAP, rOut = r + 0.02, ya = Y0 + R.apex * 1000 * SCAP, yw = Y0 + R.wall * 1000 * SCAP, yt = Math.min(ya, yw), x = TX[i], yTop = Y0 + 3.0, yBot = YB + 0.3;
      t.glass.scale = [rOut, yTop - yBot, rOut]; t.glass.pos = [x, (yTop + yBot) / 2, 0]; t.col.scale = [r * 0.985, yt - yBot, r * 0.985]; t.col.pos = [x, (yt + yBot) / 2, 0]; t.col.color = col; t.col.emis = col.map((v) => v * 0.22);
      t.air.visible = yt < Y0 - 0.01; if (t.air.visible) { t.air.scale = [r * 0.985, Y0 - yt, r * 0.985]; t.air.pos = [x, (Y0 + yt) / 2, 0]; }
      const prof = thin(R.profile, 34).map(([rr, zz]) => [rr * 1000 * SCAP, Y0 + zz * 1000 * SCAP]), wallY = prof[prof.length - 1][1], full = profNormals(prof);
      if (wallY > yt + 1e-6) { full.push([prof[prof.length - 1][0], wallY, 1, 0], [r * 0.985, yt, 1, 0]); } t.men.set(revolve(full, 28)); t.men.pos = [x, 0, 0]; t.men.color = col; t.men.emis = col.map((v) => v * 0.22); t.men.alpha = 1;
      t.lab.pos = [x, yTop + 0.28, 0]; t.nm.pos = [x, yTop + 0.02, 0];
      t.lab.set(`h = ${fmt(R.apex * 1000, 1)} мм`); t.nm.set(`r = ${t.r} мм`);
    });
    capDirty = false;
  }
  function layCap() {
    layTable(0, 8.6, 3.2); tank.scale = [7.8, 1.9, 1.7]; tank.pos = [0, YB + 0.95, 0]; pool.scale = [7.7, Y0 - YB, 1.6]; pool.pos = [0, (Y0 + YB) / 2, 0]; level.scale = [7.9, 0.012, 0.012]; level.pos = [0, Y0, 0.86]; lLevel.pos = [-3.55, Y0 + 0.16, 0.86]; lLevel.set('еркін деңгей (h = 0)');
    rulerBar.scale = [0.16, 50 * SCAP, 0.04]; rulerBar.pos = [-3.95, Y0 + 15 * SCAP, 0.8]; for (let i = 0; i < rticks.length; i++) { const mm = (i - 2) * 5, vis = i <= 10, big = mm % 10 === 0; rticks[i].visible = vis; if (vis) { rticks[i].scale = [big ? 0.24 : 0.14, 0.012, 0.05]; rticks[i].pos = [-3.95, Y0 + mm * SCAP, 0.83]; } }
    rlabs.forEach((l, i) => { l.visible = i < 5; l.pos = [-4.4, Y0 + i * 10 * SCAP, 0.83]; l.set(String(i * 10)); });
  }

  /* ================= 1б. ЖАТҚАН ТАМШЫ ================= */
  const PD = { liq: 'water', V: 40, theta: 70, ghost: true }, dBase = TT + 0.08;
  const plate = add([Gp.drop], M.box, { color: rgb('#9fb4c8'), spec: 0.6, shin: 60 }), dropO = dyn([Gp.drop], { color: rgb(LQC.water), alpha: 0.86, emis: [0.03, 0.14, 0.2], spec: 1, shin: 140 }), ghostO = dyn([Gp.drop], { color: rgb('#ffd166'), alpha: 0.22, emis: [0.5, 0.35, 0.05], shadow: false });
  const tanL = add([Gp.drop], M.box, { color: rgb('#ff6b5b'), emis: [0.7, 0.15, 0.1], shadow: false }), horL = add([Gp.drop], M.box, { color: rgb('#f2f5f8'), emis: [0.5, 0.5, 0.5], shadow: false }), lTh = lab([Gp.drop], 'f'), barO = add([Gp.drop], M.box, { color: rgb('#f2f5f8'), emis: [0.6, 0.6, 0.6], shadow: false }), lBar = lab([Gp.drop], 'sm'), lDrop = lab([Gp.drop], 'n');
  let dropRes = null, dropDirty = true, dropSc = 1000;
  function dropLiquid() { return Object.assign({}, X.LIQ[PD.liq]); }
  function dropCompute() {
    const liq = dropLiquid(), V = PD.V * 1e-9, d = X.sessile(liq, PD.theta, V); dropRes = d; dropRes.liq = liq; const S = 1.5 / Math.max(d.rmax, d.h, 1e-5); dropSc = S; const th = PD.theta * D2R;
    const prof = thin(d.pts, 120).map(([r, z]) => [r * S, dBase + (d.h - z) * S]), full = profNormals(prof); dropO.set(revolve(full, 48)); const col = rgb(LQC[PD.liq]); dropO.color = col; dropO.emis = col.map((v) => v * 0.2);
    /* g = 0 салыстыру: сфералық сегмент (көлемі және θ сол) */
    const R = X.capRadiusFromV(V, PD.theta), gp = []; for (let a = 0; a <= th + 1e-9; a += th / 60) gp.push([R * Math.sin(a) * S, dBase + R * (Math.cos(a) - Math.cos(th)) * S]); ghostO.set(revolve(profNormals(gp), 40)); ghostO.visible = PD.ghost;
    const wP = Math.max(2.4, 2.4 * d.rmax * S + 0.6); plate.scale = [wP, 0.14, wP * 0.7]; plate.pos = [0, dBase - 0.07, 0]; const k = PD.theta / 180; plate.color = mix(rgb('#cfdbe8'), rgb('#2f5b73'), k); plate.emis = mix([0.04, 0.05, 0.06], [0, 0.01, 0.015], k);
    const rc = d.rc * S, tx = -Math.cos(th), ty = Math.sin(th), L = 0.62; tanL.scale = [L, 0.018, 0.018]; tanL.pos = [rc + tx * L / 2, dBase + ty * L / 2, 0.02]; tanL.euler = [0, 0, Math.atan2(ty, tx)]; horL.scale = [L, 0.014, 0.014]; horL.pos = [rc - L / 2, dBase + 0.002, 0.02]; lTh.pos = [rc + (tx - 1) * 0.22, dBase + 0.2 + ty * 0.1, 0.02]; lTh.set(`θ = ${PD.theta}°`);
    const nice = (v) => { const e = Math.pow(10, Math.floor(Math.log10(v))), m = v / e; return (m >= 5 ? 5 : m >= 2 ? 2 : 1) * e; }, bl = nice(d.rmax * 0.8); barO.scale = [bl * S, 0.03, 0.03]; barO.pos = [-wP / 2 + 0.25 + bl * S / 2, dBase + 0.02, wP * 0.35 - 0.1]; lBar.pos = [-wP / 2 + 0.25 + bl * S / 2, dBase + 0.22, wP * 0.35 - 0.1]; lBar.set(`${bl * 1000 >= 1 ? fmt(bl * 1000, bl * 1000 >= 10 ? 0 : 1) + ' мм' : fmt(bl * 1e6, 0) + ' мкм'}`);
    lDrop.pos = [0, dBase + d.h * S + 0.25, 0]; lDrop.set(`h = ${fmt(d.h * 1000, 2)} мм`); dropDirty = false;
  }

  /* ================= 1в. САБЫН ҚАБЫҚШАСЫ ================= */
  const PF = { l: 0.08, sigma: 0.025, m: 0.0004, h: 0.07, v: 0 }, SF = 20, FY = TT + 3.9;
  const fTop = add([Gp.film], M.box, { color: rgb('#c4d0de'), spec: 0.7, shin: 60 }), rails = [0, 1].map(() => add([Gp.film], M.box, { color: rgb('#c4d0de'), spec: 0.7, shin: 60 })), bar = add([Gp.film], M.box, { color: rgb('#e8b568'), spec: 0.8, shin: 60 }), filmO = add([Gp.film], M.box, { color: rgb('#8fd8ff'), alpha: 0.3, emis: [0.1, 0.2, 0.3], spec: 1, shin: 120, shadow: false });
  const strings = [0, 1].map(() => add([Gp.film], M.cyl, { color: rgb('#222'), shadow: false })), mass = add([Gp.film], M.cyl, { color: rgb('#3a404a'), spec: 0.5 }), lF = lab([Gp.film], 'n'), lW = lab([Gp.film], 'f'), lFh = lab([Gp.film], 'sm'), arrowUp = Kit.arrow(eng, M, '#2fd48a'), arrowDn = Kit.arrow(eng, M, '#ff6b5b');
  [arrowUp.shaft, arrowUp.head, arrowDn.shaft, arrowDn.head].forEach((o) => Gp.film.push(o));
  function layFilm() {
    layTable(0, 6.4, 3.0); const W = PF.l * SF, H = PF.h * SF; fTop.scale = [W + 0.16, 0.1, 0.1]; fTop.pos = [0, FY, 0]; rails.forEach((r, i) => { r.scale = [0.06, 0.14 * SF + 0.2, 0.06]; r.pos = [(i ? 1 : -1) * W / 2, FY - (0.14 * SF + 0.2) / 2 + 0.05, 0]; });
    const yb = FY - 0.05 - H; bar.scale = [W + 0.08, 0.08, 0.12]; bar.pos = [0, yb, 0]; filmO.scale = [W, H, 0.012]; filmO.pos = [0, FY - 0.05 - H / 2, 0];
    const mr = 0.16 + Math.cbrt(PF.m * 1000) * 0.11, mh = 0.2 + Math.cbrt(PF.m * 1000) * 0.15, ym = yb - 0.55 - mh / 2; strings.forEach((s, i) => { s.scale = [0.008, 0.55, 0.008]; s.pos = [(i ? 1 : -1) * Math.min(0.25, W / 3), yb - 0.275, 0]; s.euler = [0, 0, (i ? 1 : -1) * 0.0]; }); mass.scale = [mr, mh, mr]; mass.pos = [0, ym, 0];
    lF.pos = [W / 2 + 0.9, yb + 0.4, 0]; lW.pos = [W / 2 + 0.9, ym, 0]; lFh.pos = [-W / 2 - 0.8, FY - 0.05 - H / 2, 0];
    const Fm = 2 * PF.sigma * PF.l, Wg = PF.m * g, sc = 160; arrowUp.set([W / 2 + 0.45, yb, 0], [0, Fm * sc, 0], 0.03); arrowDn.set([W / 2 + 0.45, yb, 0], [0, -Wg * sc, 0], 0.03);
    lF.set(`F = 2σl = ${fmt(Fm * 1000, 2)} мН`); lW.set(`mg = ${fmt(Wg * 1000, 2)} мН`); lFh.set(`h = ${fmt(PF.h * 100, 1)} см`);
  }

  /* ================= 2. КРИСТАЛЛ ТОРЛАР ================= */
  const KDEF = { sc: { size: 0.55, bonds: true }, bcc: { size: 0.72, bonds: false }, fcc: { size: 0.82, bonds: false }, hcp: { size: 0.52, bonds: true }, diamond: { size: 0.5, bonds: true }, nacl: { size: 0.75, bonds: false } }, LIFT = 2.55, PK = { type: 'fcc', r: 0.25, size: 0.82, amp: 3, bonds: false, rot: true, cell: true, melt: 0, yaw: 0 }, KS0 = 1.5, LITD = { sc: 9196, bcc: 7874, fcc: 8960, hcp: 1738, diamond: 2329, nacl: 2165 };
  const COL = { A: rgb('#8f6bff'), B: rgb('#ffb02e'), C: rgb('#2fd6c2'), hot: rgb('#ff5a3c') }, CIONR = { A: 0.5 * 1.02 / 2.83, B: 0.5 * 1.81 / 2.83 };
  const disk = add([Gp.cry], M.cyl, { color: rgb('#10162f'), spec: 0.7, shin: 80 }), ring = add([Gp.cry], M.cyl, { color: rgb('#5b46d6'), emis: [0.25, 0.18, 0.9], shadow: false }), atomsO = [];
  for (let i = 0; i < 130; i++) atomsO.push(add([Gp.cry], M.sphere, { color: COL.A, emis: COL.A.map((v) => v * 0.5), spec: 1, shin: 90 }));
  const bondO = dyn([Gp.cry], { color: rgb('#c9bdff'), emis: [0.35, 0.3, 0.6], spec: 0.3, shadow: false }), cellO = dyn([Gp.cry], { color: rgb('#ffcf5a'), emis: [1.0, 0.7, 0.15], shadow: false }), lCell = lab([Gp.cry], 'fr'), lName = lab([Gp.cry], 'v');
  let C = null, bondBuf = null, cellBuf = null, rdfDirty = true, rdfData = null, gmax = 6;
  const SH = {}; const shellsOf = (t) => SH[t] || (SH[t] = X.shells(t, { rmax: 1.95 }));
  let KS = KS0;
  /* HCP: оқулықтағы алтыбұрышты призма — A (7 атом) · B (3 атом) · A (7 атом) = 17 атом; тор тұрақтылары a = 1, c = hexCA */
  function hexPrism() { const c = X.hexCA('hcp'), a = [], r3 = Math.sqrt(3); for (const z of [0, c]) { a.push({ x: 0, y: 0, z, s: 0 }); for (let k = 0; k < 6; k++) a.push({ x: Math.cos(k * Math.PI / 3), y: Math.sin(k * Math.PI / 3), z, s: 0 }); } for (let k = 0; k < 3; k++) { const t = Math.PI / 6 + k * 2 * Math.PI / 3; a.push({ x: Math.cos(t) / r3, y: Math.sin(t) / r3, z: c / 2, s: 0 }); } return a; }
  function buildCrystal() {
    const type = PK.type, d = X.CR[type]; KS = KS0 * (d.hex ? 1.12 : 1); const n = 2, at = d.hex ? hexPrism() : X.build(type, n, n, n, { closed: true }), sh = shellsOf(type), nn = sh.nn; let cx = 0, cy = 0, cz = 0; at.forEach((p) => { cx += p.x; cy += p.y; cz += p.z; }); cx /= at.length; cy /= at.length; cz /= at.length;
    const T3 = (x, y, z) => (d.hex ? [x, z, -y] : [x, y, z]), pos0 = at.map((p) => T3((p.x - cx) * KS, (p.y - cy) * KS, (p.z - cz) * KS)), ca = X.hexCA(type), sp = at.map((p) => p.s);
    const pairs = []; for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) { const r = Math.hypot(at[i].x - at[j].x, at[i].y - at[j].y, at[i].z - at[j].z); if (r < nn * (type === 'hcp' ? 1.008 : 1.0 + 1e-6)) pairs.push([i, j]); }
    /* элементар ұяшық: кубтық — [0,1]³; HCP — примитив ромб призмасы */
    const s3 = Math.sqrt(3), cv = d.hex ? [[0, 0, 0], [1, 0, 0], [0.5, s3 / 2, 0], [-0.5, s3 / 2, 0]].map((q) => [q[0], q[1], 0]) : [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]];
    const corners = []; const base = d.hex ? [[0, 0], [1, 0], [0.5, s3 / 2], [-0.5 + 0, s3 / 2]] : null; if (d.hex) { const a1 = [1, 0], a2 = [-0.5, s3 / 2], c0 = [[0, 0], a1, [a1[0] + a2[0], a1[1] + a2[1]], a2]; c0.forEach((q) => corners.push([q[0], q[1], 0])); c0.forEach((q) => corners.push([q[0], q[1], ca])); } else { for (let k = 0; k < 2; k++) cv.forEach((q) => corners.push([q[0], q[1], k])); }
    const edges = d.hex ? [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]] : [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
    const cornersW = corners.map((q) => T3((q[0] - cx) * KS, (q[1] - cy) * KS, (q[2] - cz) * KS)), cellP = []; cornersW.forEach((q) => cellP.push(q[0], q[1], q[2]));
    const inCell = at.map((p) => { const e = 1e-6; if (!d.hex) return p.x > -e && p.x < 1 + e && p.y > -e && p.y < 1 + e && p.z > -e && p.z < 1 + e; const v = p.y / (s3 / 2), u = p.x + 0.5 * v, w = p.z / ca; return u > -e && u < 1 + e && v > -e && v < 1 + e && w > -e && w < 1 + e; });
    let txt = ''; if (!d.hex) { const cs = X.cellShare(type), cnt = [0, 0, 0, 0]; cs.atoms.forEach((p) => { cnt[p.on]++; }); txt = [[cnt[3], '⅛'], [cnt[2], '¼'], [cnt[1], '½'], [cnt[0], '1']].filter((q) => q[0]).map((q) => `${q[0]}×${q[1]}`).join(' + ') + ` = ${d.apc}`; } else txt = '8×⅛ + 1 = 2';
    const rseed = (() => { let s = 7; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })(), ph = at.map(() => [rseed() * TAU, rseed() * TAU, rseed() * TAU, 3 + rseed() * 3, 3 + rseed() * 3, 3 + rseed() * 3]), liq = at.map(() => [(rseed() - 0.5) * 2.4, (rseed() - 0.5) * 2.4, (rseed() - 0.5) * 2.4, rseed() * TAU, rseed() * TAU, rseed() * TAU]);
    C = { type, d, at, nn, pos0, pairs, sp, inCell, cellP, edges, txt, ph, liq, cur: new Float32Array(at.length * 3), nPair: pairs.length, ca, sh };
    atomsO.forEach((o, i) => { o.visible = i < at.length; });
    atomsO.forEach((o, i) => { if (i >= at.length) return; const s = sp[i], key = type === 'nacl' ? (s ? 'B' : 'A') : type === 'diamond' ? (s ? 'C' : 'A') : 'A', rr = type === 'nacl' ? CIONR[key] : nn / 2; o.base = COL[key]; o.baseR = rr * KS; });
    PK.yaw = 0; rdfDirty = true; cellBuf = null; bondBuf = null;
  }
  const sigAx = () => X.lindemann(PK.r, 1, C.nn) / Math.sqrt(3);                  // бір координатаға σ (a бірлігінде), Линдеман δ = 0.1
  function updateCrystal(dt, t) {
    const melt = PK.melt, r = PK.r, A = Math.SQRT2 * sigAx() * PK.amp, cyaw = Math.cos(PK.yaw), syaw = Math.sin(PK.yaw), n = C.at.length, hot = clamp(r, 0, 1.2), sz = PK.size;
    const cur = C.cur; for (let i = 0; i < n; i++) {
      const p = C.pos0[i], ph = C.ph[i], lq = C.liq[i];
      const cx = p[0] + KS * A * Math.cos(ph[3] * t + ph[0]), cy = p[1] + KS * A * Math.cos(ph[4] * t + ph[1]), cz = p[2] + KS * A * Math.cos(ph[5] * t + ph[2]);
      const wl = 0.3 * C.nn * KS, lx = p[0] + lq[0] * wl + 0.35 * C.nn * KS * Math.sin(1.1 * t + lq[3]), ly = p[1] + lq[1] * wl + 0.35 * C.nn * KS * Math.sin(0.9 * t + lq[4]), lz = p[2] + lq[2] * wl + 0.35 * C.nn * KS * Math.sin(1.3 * t + lq[5]);
      const rr = atomsO[i].baseR * sz; let x = cx + (lx - cx) * melt, y = cy + (ly - cy) * melt, z = cz + (lz - cz) * melt; y = Math.max(y, 0.56 + rr - LIFT); { const rad = Math.hypot(x, z), rm = Math.max(0.3, 2.25 - rr); if (rad > rm) { x *= rm / rad; z *= rm / rad; } } cur[i * 3] = x * cyaw + z * syaw; cur[i * 3 + 1] = y + LIFT; cur[i * 3 + 2] = -x * syaw + z * cyaw;
      const o = atomsO[i], inC = !PK.cell || C.inCell[i] || melt > 0.5, k = clamp(hot * hot * 0.55, 0, 0.7), c = mix(o.base, COL.hot, k); o.pos = [cur[i * 3], cur[i * 3 + 1], cur[i * 3 + 2]]; const rs = o.baseR * sz * (inC ? 1 : 0.42); o.scale = [rs, rs, rs]; o.color = c; o.alpha = 1; o.emis = c.map((v) => v * (inC ? 0.6 : 0.3));
    }
    if (PK.bonds && melt < 0.5) { bondBuf = prisms(C.pairs, cur, 0.008 * KS, bondBuf); bondO.set(bondBuf); } else bondO.clear();
    if (PK.cell && melt < 0.5) { const cp = new Float32Array(24); for (let i = 0; i < 8; i++) { const q = C.cellP; const x = q[i * 3], y = q[i * 3 + 1], z = q[i * 3 + 2]; cp[i * 3] = x * cyaw + z * syaw; cp[i * 3 + 1] = y + LIFT; cp[i * 3 + 2] = -x * syaw + z * cyaw; } cellBuf = prisms(C.edges, cp, 0.03, cellBuf); cellO.set(cellBuf); lCell.visible = true; let ytop = -9; for (let q = 0; q < 8; q++) ytop = Math.max(ytop, cp[q * 3 + 1]); lCell.pos = [(cp[0] + cp[18]) / 2, ytop + 0.4, (cp[2] + cp[20]) / 2 + 0.1]; lCell.set(`ұяшықтағы атом: ${C.txt}`); } else { cellO.clear(); lCell.visible = false; }
    disk.scale = [2.4, 0.1, 2.4]; disk.pos = [0, 0.4, 0]; ring.scale = [2.47, 0.1, 2.47]; ring.pos = [0, 0.39, 0]; lName.pos = [1.3, 0.85, 1.6]; lName.set(PK.type === 'nacl' ? 'NaCl: Na⁺ — күлгін (1.02 Å), Cl⁻ — сары (1.81 Å)' : PK.type === 'diamond' ? 'Алмаз типті тор: екі FCC тор (күлгін және көгілдір)' : `${C.d.name} · ${C.d.ex}`);
  }
  function rdfCompute() {
    const type = PK.type, d = X.CR[type], melt = PK.r >= 1; let P0;
    if (d.hex) P0 = X.buildPeriodicHex(5, 3, 3, X.hexCA('hcp')); else P0 = X.buildPeriodic(type, 4); const nn = C.nn, sg = melt ? 0.3 * nn : sigAx(), at = X.displace(P0.atoms, sg, 5);
    rdfData = X.rdf(at, P0.L, 1.95, 78); gmax = Math.max(...rdfData.map((q) => q[1])); rdfDirty = false;
  }

  /* ================= 3а. СОЗУ СЫНАҒЫ ================= */
  const PW = { mat: 'steel', pull: 0, viz: 1, zoom: false, auto: 0 }, L0 = 2.4, R0 = 0.12, NSEG = 28, WYT = TT + 5.05, SPEC = { A0: Math.PI * 3e-3 * 3e-3, L0: 0.06 };
  const WMC = { steel: '#9fb3c8', copper: '#d9773b', aluminium: '#cfd9e4', glass: '#cdeeff' };
  let spec = X.specimen(X.MAT.steel), hist = [], wireDirty = true;
  const wFrame = [add([Gp.wire], M.box, { color: rgb('#59687a'), spec: 0.5 }), add([Gp.wire], M.box, { color: rgb('#59687a'), spec: 0.5 }), add([Gp.wire], M.box, { color: rgb('#6b7b8f'), spec: 0.6 })], wBase = add([Gp.wire], M.box, { color: rgb('#46566a'), spec: 0.4 });
  const gTop = add([Gp.wire], M.box, { color: rgb('#2c3340'), spec: 0.7, shin: 60 }), gBot = add([Gp.wire], M.box, { color: rgb('#2c3340'), spec: 0.7, shin: 60 }), segs = []; for (let i = 0; i < NSEG; i++) segs.push(add([Gp.wire], M.cyl, { color: rgb(WMC.steel), spec: 0.8, shin: 70 }));
  const gMark = [0, 1].map(() => add([Gp.wire], M.box, { color: rgb('#ff6b5b'), emis: [0.8, 0.15, 0.1], shadow: false })), lWire = lab([Gp.wire], 'n'), lWire2 = lab([Gp.wire], 'sm'), arW = Kit.arrow(eng, M, '#ffcf5a'); [arW.shaft, arW.head].forEach((o) => Gp.wire.push(o));
  function layWire() {
    layTable(0, 5.2, 3.0); wFrame[0].scale = [0.18, 5.6, 0.3]; wFrame[0].pos = [-1.9, TT + 2.8, 0]; wFrame[1].scale = [0.18, 5.6, 0.3]; wFrame[1].pos = [1.9, TT + 2.8, 0]; wFrame[2].scale = [4.0, 0.3, 0.34]; wFrame[2].pos = [0, TT + 5.75, 0]; wBase.scale = [4.0, 0.2, 0.6]; wBase.pos = [0, TT + 0.1, 0];
  }
  function poseWire(dt) {
    const m = spec.m, e = spec.eps, viz = PW.viz, ed = e * viz, sg = spec.sigma, col = rgb(WMC[PW.mat]), sd = Math.abs(sg) / (m.ductile ? m.su : m.sf), brk = spec.broken, ep = spec.epsP * viz;
    const Lg = L0 * (1 + ed), yg0 = WYT, ygb = yg0 - Lg, lat = X.lateralStrain(m, e, sg) * viz, ru = R0 * Math.max(0.35, 1 + lat), xi = m.ductile && spec.epsMax > m.eu ? clamp((spec.epsMax - m.eu) / (m.ef - m.eu), 0, 1) : 0;
    gTop.scale = [0.62, 0.5, 0.62]; gTop.pos = [0, yg0 + 0.25, 0]; gBot.scale = [0.62, 0.5, 0.62]; gBot.pos = [0, ygb - 0.25, 0]; const heat = m.ductile ? clamp((spec.epsMax - m.sy / m.E) / (m.eu), 0, 1) : 0;
    for (let i = 0; i < NSEG; i++) {
      const s = (i + 0.5) / NSEG, neck = m.ductile ? xi * 0.62 * Math.exp(-Math.pow((s - 0.5) / 0.1, 2)) : 0, rr = Math.max(0.03, ru * (1 - neck)); let y, h;
      if (!brk) { h = Lg / NSEG; y = yg0 - Lg * s; } else { const half = s < 0.5, hl = (L0 / NSEG) * (1 + ep); h = hl; y = half ? yg0 - hl * (i + 0.5) : ygb + hl * (NSEG - i - 0.5); }
      const o = segs[i], plast = clamp(heat * 0.6 + sd * 0.4, 0, 1); o.scale = [rr, h * 1.01, rr]; o.pos = [0, y, 0]; o.color = mix(col, rgb('#ff8a3c'), plast * (m.ductile ? 0.28 : 0)); o.emis = [plast * 0.22, plast * 0.07, 0]; o.alpha = m.ductile ? 1 : 0.7;
    }
    gMark.forEach((o, i) => { o.scale = [0.9, 0.018, 0.018]; o.pos = [0, i ? ygb : yg0, 0.4]; });
    const F = sg * SPEC.A0; arW.set([1.1, ygb - 0.5, 0], [0, -clamp(F / 6000, 0, 1) * 1.4, 0], 0.04); arW.show(F > 1);
    lWire.pos = [1.55, (yg0 + ygb) / 2, 0]; lWire2.pos = [1.55, (yg0 + ygb) / 2 - 0.25, 0]; lWire.set(brk ? 'үзілді' : `σ = ${fmt(sg / 1e6, 0)} МПа`); lWire2.set(`F = ${fmt(F / 1e3, 2)} кН · Δl = ${fmt(e * SPEC.L0 * 1000, 2)} мм`);
  }
  function stepWire(e) { const e0 = spec.eps, n = Math.max(1, Math.min(400, Math.ceil(Math.abs(e - e0) / 0.002))); for (let i = 1; i <= n; i++) { X.specStep(spec, e0 + (e - e0) * i / n); const last = hist[hist.length - 1]; if (!last || Math.abs(last[0] - spec.eps) > 1e-6 || Math.abs(last[1] - spec.sigma) > 1) hist.push([spec.eps, spec.sigma]); } if (hist.length > 4000) hist.splice(0, hist.length - 4000); }
  function newSpec() { spec = X.specimen(X.MAT[PW.mat]); hist = [[0, 0]]; PW.pull = 0; if (slPull) slPull.set(0, true); PW.auto = 0; }

  /* ================= 3б. СЕРІППЕЛЕР ================= */
  const PS = { mode: 'series', k1: 80, k2: 160, m: 0.4, x: 0, v: 0 }, SS = 3.2, SY = TT + 5.3;
  const sBeam = add([Gp.spr], M.box, { color: rgb('#6b7b8f'), spec: 0.6 }), sp1 = Kit.trail(eng, '#e8e2d0', 1, 0.06), sp2 = Kit.trail(eng, '#e8b568', 1, 0.06), sBar = add([Gp.spr], M.box, { color: rgb('#8c96a6'), spec: 0.8 }), sMass = add([Gp.spr], M.box, { color: rgb('#3a404a'), spec: 0.5 }), lS = lab([Gp.spr], 'n'), lS1 = lab([Gp.spr], 'sm'), lS2 = lab([Gp.spr], 'sm'), sRef = add([Gp.spr], M.box, { color: [1, 1, 1], emis: [0.8, 0.8, 0.8], shadow: false }), lRef = lab([Gp.spr], 'sm'); [sp1, sp2].forEach((o) => Gp.spr.push(o));
  const L0S = 0.3, keff = () => (PS.mode === 'series' ? X.springSeries(PS.k1, PS.k2) : X.springParallel(PS.k1, PS.k2));
  function stepSpring(dt) { const k = keff(), m = PS.m, c = 2 * 0.22 * Math.sqrt(k * m), n = 12, h = dt / n; for (let i = 0; i < n; i++) { const a = g - (k * PS.x + c * PS.v) / m; PS.v += a * h; PS.x += PS.v * h; } }
  function drawSpring() {
    const k = keff(), x = PS.x, ser = PS.mode === 'series', yB = SY, x1 = ser ? x * PS.k2 / (PS.k1 + PS.k2) : x, x2 = ser ? x - x1 : x;
    sBeam.scale = [4.4, 0.2, 0.5]; sBeam.pos = [0, SY + 0.1, 0]; const len1 = (L0S + x1) * SS, len2 = (L0S + x2) * SS;
    if (ser) {
      const yA = yB, yM = yA - len1, yE = yM - len2; sp1.setPoints(helix(0, yA, yM, 0.2, 14), 0.018, 6); sp2.setPoints(helix(0, yM, yE, 0.2, 14), 0.018, 6); sBar.visible = false; sMass.scale = [0.7, 0.5, 0.5]; sMass.pos = [0, yE - 0.25 - 0.0, 0]; lS1.pos = [0.75, (yA + yM) / 2, 0]; lS2.pos = [0.75, (yM + yE) / 2, 0]; lS1.set(`k₁ = ${PS.k1}  x₁ = ${fmt(x1 * 100, 1)} см`); lS2.set(`k₂ = ${PS.k2}  x₂ = ${fmt(x2 * 100, 1)} см`); lS.pos = [-1.2, yE - 0.25, 0]; sMass.visible = true;
      sRef.scale = [2.4, 0.01, 0.01]; sRef.pos = [0, yB - (2 * L0S) * SS, 0.4]; lRef.pos = [-1.5, yB - (2 * L0S) * SS, 0.4]; lRef.set('деформацияланбаған ұзындық');
    } else {
      const yE = yB - len1; sp1.setPoints(helix(-0.7, yB, yE, 0.2, 14), 0.018, 6); sp2.setPoints(helix(0.7, yB, yE, 0.2, 14), 0.018, 6); sBar.visible = true; sBar.scale = [1.7, 0.1, 0.2]; sBar.pos = [0, yE - 0.05, 0]; sMass.scale = [0.7, 0.5, 0.5]; sMass.pos = [0, yE - 0.35, 0]; lS1.pos = [-1.9, (yB + yE) / 2, 0]; lS2.pos = [1.9, (yB + yE) / 2, 0]; lS1.set(`k₁ = ${PS.k1}`); lS2.set(`k₂ = ${PS.k2}`); lS.pos = [-1.2, yE - 0.35, 0]; sMass.visible = true;
      sRef.scale = [3.4, 0.01, 0.01]; sRef.pos = [0, yB - L0S * SS, 0.4]; lRef.pos = [-2.1, yB - L0S * SS, 0.4]; lRef.set('деформацияланбаған ұзындық');
    }
    lS.set(`m = ${fmt(PS.m, 2)} кг`); return { k, x1, x2 };
  }

  /* ================= 2D графиктер ================= */
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  function plotBox(title, legend, w, h) {
    const box = document.createElement('div'); box.className = 'graphbox'; box.innerHTML = `<div class="gt"><b style="color:var(--txt)">${title}</b>${legend}</div>`;
    const cv = document.createElement('canvas'); cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px'; box.append(cv); shell.stage.append(box); const cx = cv.getContext('2d'); cx.scale(dpr, dpr);
    return { box, cx, w, h };
  }
  const nf = (v) => (Math.abs(v) >= 100 || v % 1 === 0 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(0) : Math.abs(v) >= 1 ? v.toFixed(1) : v.toFixed(2));
  function panel(cx, ox, oy, w, h, xl, yl, xmin, xmax, ymin, ymax, xt, yt) {
    const css = PL.Theme.css, L = 36, B = 16, Tm = 6, Rm = 6; cx.strokeStyle = css('--line'); cx.fillStyle = css('--mut'); cx.font = '9px system-ui'; cx.lineWidth = 1;
    const X_ = (v) => ox + L + ((v - xmin) / (xmax - xmin)) * (w - L - Rm), Y_ = (v) => oy + h - B - ((v - ymin) / (ymax - ymin)) * (h - B - Tm);
    cx.beginPath(); cx.moveTo(ox + L, oy + Tm); cx.lineTo(ox + L, oy + h - B); cx.lineTo(ox + w - Rm, oy + h - B); cx.stroke(); cx.textAlign = 'right'; yt.forEach((v) => cx.fillText(nf(v), ox + L - 3, Y_(v) + 3)); cx.textAlign = 'center'; xt.forEach((v) => cx.fillText(nf(v), X_(v), oy + h - 5));
    cx.textAlign = 'left'; cx.fillText(yl, ox + L + 5, oy + Tm + 6); cx.textAlign = 'right'; cx.fillText(xl, ox + w - Rm, oy + h - B - 3); return { X: X_, Y: Y_, L, B, Tm, Rm, ox, oy, w, h };
  }
  const poly = (cx, a, pts, col, lw = 2, dash) => { cx.strokeStyle = col; cx.lineWidth = lw; cx.setLineDash(dash || []); cx.beginPath(); pts.forEach(([x, y], i) => (i ? cx.lineTo(a.X(x), a.Y(y)) : cx.moveTo(a.X(x), a.Y(y)))); cx.stroke(); cx.setLineDash([]); };
  const lg = (c, t) => `<span><i style="background:${c}"></i>${t}</span>`;
  const gCap = plotBox('h(r) және мениск', lg('#ff8a1f', 'ODE (сандық)') + lg('#2f8bff', 'Жюрен 2σcosθ/ρgr'), 520, 176), gDrop = plotBox('Тамшы профилі', lg('#2f8bff', 'Юнг–Лаплас (ауырлықпен)') + lg('#ffb02e', 'g = 0: сфералық сегмент'), 380, 190), gFilm = plotBox('F(l): тепе-теңдік', lg('#17b26a', 'F = 2σl') + lg('#ff5a2a', 'mg'), 400, 176);
  const gCry = plotBox('Радиалды таралу g(r)', lg('#a58bff', 'g(r)') + '<span style="opacity:.8">┆ қабықтар (көрші саны)</span>', 450, 190), gWire = plotBox('σ–ε диаграммасы', lg('#ff8a1f', 'жүктеу') + lg('#2fd48a', 'босату (еңіс E)') + lg('#a58bff', 'жұмыс'), 470, 200), gSpr = plotBox('F(x) = kx және серпімді энергия', lg('#2f8bff', 'F = k_экв·x') + lg('#17b26a', 'E = kx²/2 (ауданы)'), 400, 176);

  function drawCap() {
    const { cx, w, h } = gCap, css = PL.Theme.css; cx.clearRect(0, 0, w, h); if (!capRes.length) return; const liq = capLiq, rs = []; for (let r = 0.25; r <= 3.2; r += 0.05) rs.push(r);
    const jur = (r) => X.jurin(liq, r * 1e-3) * 1000, vals = rs.map(jur), hmax = Math.max(...vals, 1, ...capRes.map((q) => q.apex * 1000)) * 1.05, hmin = Math.min(0, ...vals.filter((v) => v > -80), ...capRes.map((q) => q.apex * 1000)) * 1.1;
    const a = panel(cx, 0, 0, 260, h, 'r, мм', 'h, мм', 0, 3.2, hmin, hmax, [0, 1, 2, 3], [hmin < 0 ? Math.round(hmin) : 0, 0, Math.round(hmax / 2), Math.round(hmax)].filter((v, i, arr) => arr.indexOf(v) === i));
    cx.save(); cx.beginPath(); cx.rect(a.X(0), a.Y(hmax), a.X(3.2) - a.X(0), a.Y(hmin) - a.Y(hmax)); cx.clip(); poly(cx, a, rs.map((r, i) => [r, vals[i]]), '#2f8bff', 1.8); cx.restore();
    cx.strokeStyle = css('--line'); cx.setLineDash([3, 3]); cx.beginPath(); cx.moveTo(a.X(0), a.Y(0)); cx.lineTo(a.X(3.2), a.Y(0)); cx.stroke(); cx.setLineDash([]);
    capRes.forEach((q, i) => { cx.fillStyle = i === PC.sel ? '#ffe14d' : '#ff8a1f'; cx.strokeStyle = dark() ? '#fff' : '#222'; cx.lineWidth = i === PC.sel ? 1.8 : 1; cx.beginPath(); cx.arc(a.X(CAPR[i]), a.Y(q.apex * 1000), i === PC.sel ? 5 : 3.6, 0, TAU); cx.fill(); cx.stroke(); });
    /* таңдалған түтіктің мениск профилі (бір масштабта) */
    const R = capRes[PC.sel], ox = 276, aMm = R.a * 1000, pr = R.profile.map(([r, z]) => [r * 1000, (z - R.apex) * 1000]), zs = pr.map((q) => q[1]), zmin = Math.min(...zs, 0), zmax = Math.max(...zs, 0), wpx = w - ox - 8, s = Math.min(wpx / (2.5 * aMm), (h - 40) / (zmax - zmin + 0.6 * aMm)), cxm = ox + wpx / 2, y0 = 14 + (zmax + 0.2 * aMm) * s;
    cx.fillStyle = css('--mut'); cx.font = '9px system-ui'; cx.textAlign = 'left'; cx.fillText(`түтік ${PC.sel + 1}: r = ${CAPR[PC.sel]} мм, мениск тереңдігі = ${fmt((R.wall - R.apex) * 1000, 2)} мм`, ox, 10);
    cx.strokeStyle = css('--line'); cx.lineWidth = 2; cx.beginPath(); cx.moveTo(cxm - aMm * s, 12); cx.lineTo(cxm - aMm * s, h - 6); cx.moveTo(cxm + aMm * s, 12); cx.lineTo(cxm + aMm * s, h - 6); cx.stroke(); cx.setLineDash([3, 3]); cx.lineWidth = 1; cx.beginPath(); cx.moveTo(ox, y0); cx.lineTo(w - 8, y0); cx.stroke(); cx.setLineDash([]);
    cx.strokeStyle = '#ff8a1f'; cx.lineWidth = 2.4; for (const sg of [1, -1]) { cx.beginPath(); pr.forEach(([r, z], i) => { const X_ = cxm + sg * r * s, Y_ = y0 - z * s; i ? cx.lineTo(X_, Y_) : cx.moveTo(X_, Y_); }); cx.stroke(); } cx.fillStyle = css('--mut'); cx.textAlign = 'right'; cx.fillText('мениск төбесі', w - 10, y0 - 3);
  }
  function drawDrop() {
    const { cx, w, h } = gDrop, css = PL.Theme.css; cx.clearRect(0, 0, w, h); if (!dropRes) return; const d = dropRes, th = PD.theta * D2R, V = PD.V * 1e-9, R = X.capRadiusFromV(V, PD.theta), rcG = R * Math.sin(th), hG = X.capH(R, PD.theta), rm = Math.max(d.rmax, rcG), hm = Math.max(d.h, hG), s = Math.min((w - 30) / (2.2 * rm), (h - 40) / (hm * 1.3)), cxm = w / 2, yb = h - 20;
    cx.strokeStyle = css('--line'); cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(8, yb); cx.lineTo(w - 8, yb); cx.stroke();
    cx.fillStyle = 'rgba(47,139,255,.22)'; cx.beginPath(); d.pts.forEach(([r, z], i) => { const X_ = cxm + r * s, Y_ = yb - (d.h - z) * s; i ? cx.lineTo(X_, Y_) : cx.moveTo(X_, Y_); }); for (let i = d.pts.length - 1; i >= 0; i--) cx.lineTo(cxm - d.pts[i][0] * s, yb - (d.h - d.pts[i][1]) * s); cx.closePath(); cx.fill();
    cx.strokeStyle = '#ffb02e'; cx.setLineDash([5, 3]); cx.lineWidth = 1.6; for (const sg of [1, -1]) { cx.beginPath(); for (let a = 0; a <= th + 1e-9; a += th / 60) { const X_ = cxm + sg * R * Math.sin(a) * s, Y_ = yb - R * (Math.cos(a) - Math.cos(th)) * s; a === 0 ? cx.moveTo(X_, Y_) : cx.lineTo(X_, Y_); } cx.stroke(); } cx.setLineDash([]);
    cx.strokeStyle = '#2f8bff'; cx.lineWidth = 2.4; for (const sg of [1, -1]) { cx.beginPath(); d.pts.forEach(([r, z], i) => { const X_ = cxm + sg * r * s, Y_ = yb - (d.h - z) * s; i ? cx.lineTo(X_, Y_) : cx.moveTo(X_, Y_); }); cx.stroke(); }
    cx.fillStyle = css('--mut'); cx.font = '9px system-ui'; cx.textAlign = 'left'; cx.fillText(`ауырлықпен: h = ${fmt(d.h * 1000, 2)} мм, r_c = ${fmt(d.rc * 1000, 2)} мм`, 10, 12); cx.fillStyle = dark() ? '#ffcf5a' : '#a8661a'; cx.fillText(`g = 0: h = ${fmt(hG * 1000, 2)} мм, r_c = ${fmt(rcG * 1000, 2)} мм`, 10, 24);
  }
  function drawFilm() {
    const { cx, w, h } = gFilm, css = PL.Theme.css; cx.clearRect(0, 0, w, h); const Fm = 2 * PF.sigma * PF.l * 1000, Wg = PF.m * g * 1000, lm = 14, ym = Math.max(2 * 0.072 * 0.14 * 1000, Wg * 1.3, 1), a = panel(cx, 0, 0, w, h, 'l, см', 'F, мН', 0, lm, 0, ym, [0, 4, 8, 12], [0, Math.round(ym / 2), Math.round(ym)]);
    poly(cx, a, [[0, 0], [lm, 2 * PF.sigma * lm / 100 * 1000]], '#17b26a', 2.2); poly(cx, a, [[0, Wg], [lm, Wg]], '#ff5a2a', 2, [5, 3]); const ls = Wg / (2 * PF.sigma * 1000) * 100 / 1; const lStar = Wg / 1000 / (2 * PF.sigma) * 100;
    if (lStar < lm) { cx.fillStyle = '#ffe14d'; cx.beginPath(); cx.arc(a.X(lStar), a.Y(Wg), 4, 0, TAU); cx.fill(); cx.fillStyle = css('--mut'); cx.textAlign = 'left'; cx.font = '9px system-ui'; cx.fillText(`l* = mg/2σ = ${fmt(lStar, 1)} см (тепе-теңдік)`, a.X(lStar) + 6, a.Y(Wg) - 6); }
    cx.fillStyle = '#ffe14d'; cx.strokeStyle = dark() ? '#fff' : '#222'; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(a.X(PF.l * 100), a.Y(Fm), 4.8, 0, TAU); cx.fill(); cx.stroke();
  }
  function drawCry() {
    const { cx, w, h } = gCry, css = PL.Theme.css; cx.clearRect(0, 0, w, h); if (!rdfData) return; const ymax = 6, a = panel(cx, 0, 0, w, h, 'r / a', 'g(r)', 0, 1.95, 0, ymax, [0, 0.5, 1, 1.5], [0, 2, 4, 6]);
    cx.strokeStyle = css('--line'); cx.setLineDash([3, 3]); cx.beginPath(); cx.moveTo(a.X(0), a.Y(1)); cx.lineTo(a.X(1.95), a.Y(1)); cx.stroke(); cx.setLineDash([]);
    cx.fillStyle = 'rgba(165,139,255,.28)'; cx.strokeStyle = '#a58bff'; cx.lineWidth = 1.8; cx.beginPath(); cx.moveTo(a.X(rdfData[0][0]), a.Y(0)); rdfData.forEach(([r, v]) => cx.lineTo(a.X(r), a.Y(Math.min(v, ymax)))); cx.lineTo(a.X(rdfData[rdfData.length - 1][0]), a.Y(0)); cx.closePath(); cx.fill(); cx.stroke();
    cx.font = '9px system-ui'; cx.textAlign = 'center'; if (PK.r < 1) C.sh.shells.forEach((q) => { if (q.r > 1.9) return; cx.strokeStyle = 'rgba(255,207,90,.5)'; cx.setLineDash([2, 3]); cx.beginPath(); cx.moveTo(a.X(q.r), a.Y(0)); cx.lineTo(a.X(q.r), a.Y(ymax) + 10); cx.stroke(); cx.setLineDash([]); cx.fillStyle = dark() ? '#ffcf5a' : '#a8661a'; cx.fillText(String(q.n), a.X(q.r), a.Y(ymax) + 8); });
    cx.fillStyle = css('--mut'); cx.textAlign = 'left'; if (PK.r >= 1) { cx.fillText('сұйық (схема):', a.X(0.03), a.Y(ymax) + 20); cx.fillText('шыңдар жоғалды, g → 1', a.X(0.03), a.Y(ymax) + 31); } else { cx.fillText(`rms = ${fmt(X.lindemann(PK.r, 1, 1) * 100, 1)} % d`, a.X(0.03), a.Y(ymax) + 20); cx.fillText(`g > ${ymax} қиылған`, a.X(0.03), a.Y(ymax) + 31); }
  }
  function drawWire() {
    const { cx, w, h } = gWire, css = PL.Theme.css, m = spec.m; cx.clearRect(0, 0, w, h); const ef = X.fractureStrain(m), ey = X.yieldStrain(m), su = m.ductile ? m.su : m.sf, xm = (PW.zoom ? Math.max(ey * 4, ef * 0.04) : ef * 1.3) * 100, ym = su * 1.2 / 1e6;
    const a = panel(cx, 0, 0, w, h, 'ε, %', 'σ, МПа', 0, xm, 0, ym, [0, xm / 2, xm].map((v) => +v.toPrecision(2)), [0, Math.round(ym / 2), Math.round(ym)]);
    cx.save(); cx.beginPath(); cx.rect(a.X(0), a.Y(ym), a.X(xm) - a.X(0), a.Y(0) - a.Y(ym)); cx.clip();
    const ref = []; for (let i = 0; i <= 400; i++) { const e = (i / 400) * Math.min(ef, xm / 100); ref.push([e * 100, X.sigmaLoad(m, e) / 1e6]); } poly(cx, a, ref, css('--line'), 1.2, [3, 3]);
    /* жұмыс аумағы: жүктеу астындағы аудан ε_max-қа дейін, серпімді қайтарылатын үшбұрыш */
    const em = Math.min(spec.epsMax, ef); cx.fillStyle = 'rgba(165,139,255,.22)'; cx.beginPath(); cx.moveTo(a.X(0), a.Y(0)); for (let i = 0; i <= 200; i++) { const e = (i / 200) * em; cx.lineTo(a.X(e * 100), a.Y(X.sigmaLoad(m, e) / 1e6)); } cx.lineTo(a.X(em * 100), a.Y(0)); cx.closePath(); cx.fill();
    if (!spec.broken && spec.epsMax > 0) { const s1 = X.sigmaLoad(m, spec.epsMax) / 1e6, ep = spec.epsP; cx.fillStyle = 'rgba(47,212,138,.35)'; cx.beginPath(); cx.moveTo(a.X(ep * 100), a.Y(0)); cx.lineTo(a.X(spec.epsMax * 100), a.Y(s1)); cx.lineTo(a.X(spec.epsMax * 100), a.Y(0)); cx.closePath(); cx.fill(); }
    let p = null; hist.forEach(([e, s], i) => { const q = [a.X(e * 100), a.Y(s / 1e6)]; if (p) { cx.strokeStyle = Math.abs(s - X.sigmaLoad(m, e)) < 0.004 * su || e === 0 ? '#ff8a1f' : '#2fd48a'; cx.lineWidth = 2.4; cx.beginPath(); cx.moveTo(p[0], p[1]); cx.lineTo(q[0], q[1]); cx.stroke(); } p = [q[0], q[1], e]; });
    cx.restore();
    if (m.ductile) { cx.fillStyle = css('--mut'); cx.font = '9px system-ui'; cx.textAlign = 'left'; cx.fillText(`σ_ағу = ${fmt(m.sy / 1e6, 0)}`, a.X(0) + 4, a.Y(m.sy / 1e6) - 3); cx.strokeStyle = css('--line'); cx.setLineDash([2, 3]); cx.beginPath(); cx.moveTo(a.X(0), a.Y(m.sy / 1e6)); cx.lineTo(a.X(xm), a.Y(m.sy / 1e6)); cx.stroke(); cx.setLineDash([]); cx.fillText(`σ_беріктік = ${fmt(m.su / 1e6, 0)}`, a.X(0) + 4, a.Y(m.su / 1e6) - 3); }
    cx.fillStyle = '#ffe14d'; cx.strokeStyle = dark() ? '#fff' : '#222'; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(a.X(spec.eps * 100), a.Y(spec.sigma / 1e6), 4.8, 0, TAU); cx.fill(); cx.stroke(); cx.fillStyle = css('--mut'); cx.textAlign = 'right'; cx.font = '9px system-ui'; cx.fillText(PW.zoom ? 'серпімді аймақ үлкейтілген' : '', w - 8, 12);
  }
  function drawSpr() {
    const { cx, w, h } = gSpr, css = PL.Theme.css; cx.clearRect(0, 0, w, h); const k = keff(), xe = PS.m * g / k * 100, xm = Math.max(xe * 1.9, 2), Fm = k * xm / 100, a = panel(cx, 0, 0, w, h, 'x, см', 'F, Н', 0, xm, 0, Fm, [0, Math.round(xm / 2), Math.round(xm)], [0, +(Fm / 2).toFixed(1), +Fm.toFixed(1)]); const x = clamp(PS.x * 100, 0, xm);
    cx.fillStyle = 'rgba(23,178,106,.3)'; cx.beginPath(); cx.moveTo(a.X(0), a.Y(0)); cx.lineTo(a.X(x), a.Y(k * x / 100)); cx.lineTo(a.X(x), a.Y(0)); cx.closePath(); cx.fill(); poly(cx, a, [[0, 0], [xm, Fm]], '#2f8bff', 2.2); poly(cx, a, [[0, PS.m * g], [xm, PS.m * g]], '#ff5a2a', 1.4, [5, 3]);
    cx.fillStyle = '#ffe14d'; cx.strokeStyle = dark() ? '#fff' : '#222'; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(a.X(x), a.Y(k * x / 100), 4.8, 0, TAU); cx.fill(); cx.stroke(); cx.fillStyle = css('--mut'); cx.font = '9px system-ui'; cx.textAlign = 'left'; cx.fillText(`mg = ${fmt(PS.m * g, 2)} Н (тепе-теңдікте F = mg)`, a.X(0) + 40, a.Y(PS.m * g) - 4);
  }

  /* ================= ИНТЕРФЕЙС ================= */
  const chipT = UI.chip(shell.hud, '', 'big'), chipS = UI.chip(shell.hud, '');
  const pnl = shell.panel, sM = UI.section(pnl, 'Тәжірибе');
  UI.segment(sM, [['liq', 'Сұйық: беттік керілу'], ['cry', 'Кристалл торлар'], ['def', 'Деформация: Гук']], P.mode, (k) => { P.mode = k; refresh(); });
  const subL = document.createElement('div'); subL.className = 'ctl'; subL.innerHTML = '<div class="row"><span>Сахна</span></div>'; sM.append(subL); const segL = UI.segment(subL, [['cap', 'Капилляр'], ['drop', 'Тамшы'], ['film', 'Қабықша']], P.sub, (k) => { P.sub = k; refresh(); });
  const subD = document.createElement('div'); subD.className = 'ctl'; subD.innerHTML = '<div class="row"><span>Сахна</span></div>'; sM.append(subD); UI.segment(subD, [['wire', 'Созу сынағы'], ['spr', 'Серіппелер']], P.sub2, (k) => { P.sub2 = k; refresh(); });
  const liqSeg = (parent, cur, cb) => { const w = document.createElement('div'); w.className = 'ctl'; w.innerHTML = '<div class="row"><span>Сұйық</span></div>'; parent.append(w); return UI.segment(w, Object.keys(LQN).map((k) => [k, LQN[k]]), cur, cb); };

  const sCap = UI.section(pnl, 'Капиллярлық: Жюрен заңы'); let slTheta, slTw, slSel;
  liqSeg(sCap, PC.liq, (k) => { PC.liq = k; PC.theta = X.LIQ[k].theta; slTheta.set(PC.theta, true); slTw.el.style.display = k === 'water' ? '' : 'none'; capDirty = true; });
  slTw = UI.slider(sCap, { label: 'Судың температурасы', min: 0, max: 100, step: 1, value: PC.Tw, unit: '°C', onInput: (v) => { PC.Tw = v; capDirty = true; } });
  slTheta = UI.slider(sCap, { label: 'Жанасу (дымқыл) бұрышы θ', min: 0, max: 150, step: 1, value: PC.theta, unit: '°', onInput: (v) => { PC.theta = v; capDirty = true; } });
  slSel = UI.slider(sCap, { label: 'Профилі графикте көрсетілетін түтік', min: 1, max: 5, step: 1, value: 1, onInput: (v) => { PC.sel = v - 1; } });
  UI.note(sCap, 'Түтік жіңішке болған сайын сұйық биігірек көтеріледі: h = 2σcosθ/(ρgr), яғни h·r = const. θ > 90° болса (сынап) деңгей төмендейді. Мениск пішіні Юнг–Лаплас теңдеуінен сандық түрде шығады, оның төбесі Жюрен мәнінен r/3 төмен.');
  const sDrop = UI.section(pnl, 'Жатқан тамшы'); let slDV;
  liqSeg(sDrop, PD.liq, (k) => { PD.liq = k; dropDirty = true; });
  slDV = UI.slider(sDrop, { label: 'Тамшы көлемі V', min: 1, max: 600, step: 1, value: PD.V, unit: 'мкл', onInput: (v) => { PD.V = v; dropDirty = true; } });
  UI.slider(sDrop, { label: 'Бет бұрышы θ (гидрофобтылық)', min: 10, max: 170, step: 1, value: PD.theta, unit: '°', onInput: (v) => { PD.theta = v; dropDirty = true; } });
  UI.toggle(sDrop, 'g = 0 салыстыру (сфералық сегмент)', PD.ghost, (v) => { PD.ghost = v; ghostO.visible = v; });
  UI.note(sDrop, 'Кішкентай тамшыны беттік керілу сфералық сегментке айналдырады; үлкенде ауырлық оны тегістейді. Шектік шалшықтың қалыңдығы h = 2·l_c·sin(θ/2), l_c = √(σ/ρg) — капиллярлық ұзындық. Профиль Башфорт–Адамс (Юнг–Лаплас) теңдеуімен есептеледі.');
  const sFilm = UI.section(pnl, 'Сабын қабықшасы: F = 2σl');
  UI.slider(sFilm, { label: 'Жылжымалы таяқшаның ұзындығы l', min: 4, max: 14, step: 0.5, value: PF.l * 100, unit: 'см', onInput: (v) => { PF.l = v / 100; } });
  UI.slider(sFilm, { label: 'Беттік керілу σ (сабын ерітіндісі ≈ 25)', min: 15, max: 72, step: 1, value: PF.sigma * 1000, unit: 'мН/м', onInput: (v) => { PF.sigma = v / 1000; } });
  UI.slider(sFilm, { label: 'Іліп қойылған жүктің массасы m', min: 0.1, max: 3, step: 0.05, value: PF.m * 1000, digits: 2, unit: 'г', onInput: (v) => { PF.m = v / 1000; } });
  UI.buttons(sFilm, [{ text: '↺ Таяқшаны жоғары қою', cls: 'pri', onClick: () => { PF.h = 0.03; } }]);
  UI.note(sFilm, 'Қабықшаның екі беті бар, сондықтан таяқшаны тартатын күш F = 2σl. mg > 2σl болса қабықша созылады, mg < 2σl болса жиырылып жүкті көтереді. Жұмыс A = F·Δh = σ·ΔS (ΔS — екі беттің жалпы ауданы).');

  const sCry = UI.section(pnl, 'Кристалл тор');
  const sct = document.createElement('div'); sct.className = 'ctl'; sct.innerHTML = '<div class="row"><span>Тор түрі</span></div>'; sCry.append(sct);
  UI.segment(sct, [['sc', 'SC'], ['bcc', 'BCC'], ['fcc', 'FCC'], ['hcp', 'HCP'], ['diamond', 'Алмаз'], ['nacl', 'NaCl']], PK.type, (k) => { PK.type = k; buildCrystal(); const df = KDEF[k]; PK.size = df.size; slSize.set(df.size, true); tgBond.set(df.bonds); refresh(); });
  UI.slider(sCry, { label: 'Температура T / T_балқу', min: 0.02, max: 1.3, step: 0.01, value: PK.r, digits: 2, onInput: (v) => { PK.r = v; rdfDirty = true; } });
  const slSize = UI.slider(sCry, { label: 'Атом өлшемі (1 = шарлар жанасады)', min: 0.2, max: 1, step: 0.01, value: PK.size, digits: 2, onInput: (v) => { PK.size = v; } });
  UI.slider(sCry, { label: 'Тербелісті көрнекілеу ×', min: 1, max: 6, step: 0.5, value: PK.amp, digits: 1, onInput: (v) => { PK.amp = v; } });
  const tgBond = UI.toggle(sCry, 'Көрші атомдарды байланыстыру', PK.bonds, (v) => { PK.bonds = v; }); UI.toggle(sCry, 'Элементар ұяшықты бөлектеу', PK.cell, (v) => { PK.cell = v; }); UI.toggle(sCry, 'Айналдыру', PK.rot, (v) => { PK.rot = v; });
  UI.note(sCry, 'Ұяшық шетіндегі атом бірнеше ұяшыққа ортақ: төбесінде ⅛, жағында ½. Атомдар тор түйінінің маңында тербеледі (амплитуда ∝ √T); T = T_балқу-да ығысу ≈ 0.1·d (Линдеман). T ≥ T_балқу болса тор бұзылады — сұйық күй схемалық көрсетіледі (молекулалық динамика емес).');

  const sWire = UI.section(pnl, 'Созу сынағы'); let slPull;
  const smw = document.createElement('div'); smw.className = 'ctl'; smw.innerHTML = '<div class="row"><span>Материал</span></div>'; sWire.append(smw);
  UI.segment(smw, [['steel', 'Болат'], ['copper', 'Мыс'], ['aluminium', 'Алюминий'], ['glass', 'Шыны']], PW.mat, (k) => { PW.mat = k; newSpec(); wireDirty = true; });
  slPull = UI.slider(sWire, { label: 'Созу (үзілу деформациясының үлесі)', min: 0, max: 130, step: 0.5, value: 0, unit: '%', onInput: (v) => { PW.pull = v / 100; PW.auto = 0; } });
  UI.buttons(sWire, [{ text: '▶ Автоматты созу', cls: 'pri', onClick: () => { PW.auto = 1; } }, { text: '◀ Босату', onClick: () => { PW.auto = -1; } }, { text: '↺ Жаңа үлгі', onClick: () => newSpec() }]);
  UI.slider(sWire, { label: 'Деформацияны көрнекілеу ×', min: 1, max: 40, step: 1, value: PW.viz, onInput: (v) => { PW.viz = v; } });
  UI.toggle(sWire, 'Графикте серпімді аймақты үлкейту', PW.zoom, (v) => { PW.zoom = v; });
  UI.note(sWire, 'Серпімді аймақта σ = Eε (Гук заңы), жүк алынса үлгі бастапқы өлшемге оралады. Ағу шегінен кейін қалдық деформация қалады: босату E еңісімен өтеді. Мойындану кезінде кернеу азаяды, ал үлгі ε_f-те үзіледі. Шыны — үзілгенге дейін таза серпімді.');
  const sSpr = UI.section(pnl, 'Серіппелер'); const ssp = document.createElement('div'); ssp.className = 'ctl'; ssp.innerHTML = '<div class="row"><span>Жалғау</span></div>'; sSpr.append(ssp);
  UI.segment(ssp, [['series', 'Тізбектей'], ['parallel', 'Параллель']], PS.mode, (k) => { PS.mode = k; PS.x = 0; PS.v = 0; });
  UI.slider(sSpr, { label: 'Бірінші серіппенің қатаңдығы k₁', min: 20, max: 300, step: 5, value: PS.k1, unit: 'Н/м', onInput: (v) => { PS.k1 = v; } });
  UI.slider(sSpr, { label: 'Екінші серіппенің қатаңдығы k₂', min: 20, max: 300, step: 5, value: PS.k2, unit: 'Н/м', onInput: (v) => { PS.k2 = v; } });
  UI.slider(sSpr, { label: 'Жүктің массасы m', min: 0.05, max: 1, step: 0.05, value: PS.m, digits: 2, unit: 'кг', onInput: (v) => { PS.m = v; } });
  UI.buttons(sSpr, [{ text: '↺ Жүкті босату', cls: 'pri', onClick: () => { PS.x = 0; PS.v = 0; } }]);
  UI.note(sSpr, 'Тізбектей жалғауда әр серіппеге бірдей күш түседі, ұзаруы қосылады: 1/k = 1/k₁ + 1/k₂. Параллельде ұзаруы бірдей, күштері қосылады: k = k₁ + k₂. Жүк тоқтағанда kx = mg, ал серіппенің энергиясы E = kx²/2 — жүктің түскен потенциалдық энергиясының тек жартысы (қалғаны үйкеліске кетеді).');

  const sTT = UI.section(pnl, 'Теория'), roT = UI.readout(sTT, [['a', '', ''], ['b', '', '', true], ['c', '', ''], ['d', '', ''], ['e', '', ''], ['f', '', '']]);
  const sXX = UI.section(pnl, 'Тексеру'), roX = UI.readout(sXX, [['a', '', ''], ['b', '', '', true], ['c', '', ''], ['d', '', ''], ['e', '', ''], ['f', '', '']]);
  const rowLab = (ro, labels) => { Object.keys(ro.cells).forEach((k, i) => { const td = ro.cells[k].parentElement.previousSibling; td.textContent = labels[i] || ''; ro.cells[k].parentElement.parentElement.style.display = labels[i] ? '' : 'none'; }); };
  UI.theory(pnl, 'Формулалар мен идея', `
    <p><b>Беттік керілу.</b> Сұйық бетін ұлғайту үшін жұмыс істеу керек: <span class="fm">σ = A/ΔS = F/l</span> (Н/м). Беті қисық қабаттың астындағы қосымша қысым (Лаплас): тамшыда <span class="fm">p = 2σ/R</span>, сабын көпіршігінде (екі бет) <span class="fm">p = 4σ/R</span>. Қабықшаның екі беті болғандықтан таяқшаға <span class="fm">F = 2σl</span> күш әсер етеді.</p>
    <p><b>Капиллярлық.</b> Жіңішке түтікте сұйық бағанының салмағы бет керілу күшін теңестіреді: <span class="fm">ρg·πr²h = 2πr σ cosθ</span>, яғни <span class="fm">h = 2σcosθ/(ρgr)</span> (Жюрен). Су (θ ≈ 0) көтеріледі, сынап (θ ≈ 140°) төмендейді. Мениск пен тамшының нақты пішіні <span class="fm">1/R₁ + 1/R₂ = Δp/σ</span> (Юнг–Лаплас) теңдеуінен шығады; ауырлық пен беттік керілу салыстырылатын масштаб — <span class="fm">l_c = √(σ/ρg)</span> ≈ 2.7 мм (су).</p>
    <p><b>Кристалл торлар.</b> Бір элементар ұяшықтағы атом саны n, координациялық сан z (ең жақын көршілер), тығыздау коэффициенті <span class="fm">η = n·(4/3)π(d/2)³/V</span>: SC — π/6 ≈ 52 %, BCC — π√3/8 ≈ 68 %, FCC және HCP — π/(3√2) ≈ 74 %, алмаз — π√3/16 ≈ 34 %. Тығыздық <span class="fm">ρ = n·M/(N_A·V<sub>ұяшық</sub>)</span>. Радиалды таралу g(r) торда үшкір шыңдар береді (шыңдардағы көрші саны 12, 6, 24…), сұйықта тек алғашқы 1–2 шың қалады.</p>
    <p><b>Деформация.</b> Серпімді аймақта <span class="fm">σ = Eε</span>, <span class="fm">σ = F/S</span>, <span class="fm">ε = Δl/l</span>, сондықтан сым үшін <span class="fm">Δl = Fl/(ES)</span>, ал серіппе қатаңдығы <span class="fm">k = ES/l</span>. Деформацияланған денедегі энергия тығыздығы <span class="fm">u = ∫σdε</span>, серіппеде <span class="fm">E = kx²/2</span>. Ағу шегінен асқанда қалдық деформация пайда болады, босату E еңісімен жүреді.</p>`);

  /* ================= көрінім, жол белгілері ================= */
  const sceneKey = () => (P.mode === 'liq' ? P.sub : P.mode === 'cry' ? 'cry' : P.sub2 === 'wire' ? 'wire' : 'spr');
  const FR = { cap: [-1.1, TT + 2.3, 5.0, 3.3, 0.2, 0.3], drop: [-1.0, TT + 1.0, 3.3, 2.3, 0.08, 0.22], film: [-1.5, TT + 2.2, 3.4, 2.7, 0.14, 0.1], cry: [-0.8, 2.55, 4.4, 3.5, 0.35, 0.2], wire: [-1.0, TT + 2.7, 3.6, 3.4, 0.16, 0.08], spr: [-1.0, TT + 2.9, 3.6, 3.3, 0.14, 0.06] };
  function refresh() {
    const k = sceneKey(); Object.keys(Gp).forEach((q) => Gp[q].forEach((o) => { o.visible = false; })); Gp.common.forEach((o) => { o.visible = k !== 'cry'; }); Gp[k].forEach((o) => { o.visible = true; }); ghostO.visible = k === 'drop' && PD.ghost; if (C) atomsO.forEach((o, i) => { o.visible = k === 'cry' && i < C.at.length; });
    if (k === 'drop') layTable(0, 5.6, 3.2); if (k === 'spr') layTable(0, 5.2, 3.0);
    subL.style.display = P.mode === 'liq' ? '' : 'none'; subD.style.display = P.mode === 'def' ? '' : 'none';
    sCap.style.display = k === 'cap' ? '' : 'none'; sDrop.style.display = k === 'drop' ? '' : 'none'; sFilm.style.display = k === 'film' ? '' : 'none'; sCry.style.display = k === 'cry' ? '' : 'none'; sWire.style.display = k === 'wire' ? '' : 'none'; sSpr.style.display = k === 'spr' ? '' : 'none';
    gCap.box.style.display = k === 'cap' ? '' : 'none'; gDrop.box.style.display = k === 'drop' ? '' : 'none'; gFilm.box.style.display = k === 'film' ? '' : 'none'; gCry.box.style.display = k === 'cry' ? '' : 'none'; gWire.box.style.display = k === 'wire' ? '' : 'none'; gSpr.box.style.display = k === 'spr' ? '' : 'none';
    if (k === 'cap') { layCap(); capDirty = true; slTw.el.style.display = PC.liq === 'water' ? '' : 'none'; rowLab(roT, ['σ, мН/м (қазіргі сұйық, T)', 'h = 2σcosθ/(ρgr), r = 0.5 мм, мм', 'h·r (барлық түтікте бірдей), мм²', 'l_c = √(σ/ρg), мм', 'Лаплас: p = 2σ/r (r = 0.5 мм), Па', '']); rowLab(roX, ['h (Юнг–Лаплас ODE), r = 0.5 мм, мм', 'ODE − Жюрен, мм (≈ −r/3)', 'күш тепе-теңдігі: 2πrσcosθ / (ρg∫z·2πr dr)', 'h·r (ODE), барлық түтікте, мм²', 'мениск тереңдігі r = 0.5 мм, мм (≈ r)', '']); }
    if (k === 'drop') { dropDirty = true; rowLab(roT, ['σ, мН/м · ρ, кг/м³', 'l_c = √(σ/ρg), мм', 'Бонд саны Bo = ρgR²/σ (R = V-ның сфералық радиусы)', 'Лаплас қысымы төбесінде 2σ/b, Па', 'h (g = 0 сегмент), мм', 'r_c (g = 0 сегмент), мм']); rowLab(roX, ['V (ODE интегралы), мкл', 'h (ауырлықпен), мм', 'r_c (ауырлықпен), мм', 'күш тепе-теңдігі: (2σ/b + ρgh)·πr_c²', '… = ρgV + 2πσr_c·sinθ, мН', 'Юнг: cosθ = (γ_SV − γ_SL)/γ_LV → θ']); }
    if (k === 'film') { layFilm(); rowLab(roT, ['F = 2σl, мН', 'mg, мН', 'тепе-теңдік массасы m* = 2σl/g, г', 'бет энергиясы E = 2σ·l·h, мкДж', 'ұзындық l* = mg/(2σ), см', 'көпіршік (R = 1 см): p = 4σ/R, Па']); rowLab(roX, ['күй', 'F = dE/dh (сандық), мН', 'жұмыс A = F·Δh = σ·ΔS, мкДж', 'ΔS (екі бет), см²', 'σ·ΔS, мкДж', '']); }
    if (k === 'cry') { if (!C || C.type !== PK.type) buildCrystal(); rdfDirty = true; rowLab(roT, ['тор тұрақтысы a (мысал), Å', 'ұяшықтағы атом саны n', 'координациялық сан z', 'ең жақын көрші d = ?·a, Å', 'тығыздау η', 'тығыздық ρ = nM/(N_A·V), кг/м³']); rowLab(roX, ['z (торды санау)', 'd_nn / a (торды санау)', 'η = n·(4/3)π(d/2)³/V (санау)', 'ρ анықтамалық, кг/м³', 'ρ / ρ_анықтамалық', 'rms ығысу, % d_nn · балқуға дейін']); }
    if (k === 'wire') { layWire(); wireDirty = true; rowLab(roT, ['ε = Δl/l, %', 'σ = F/S, МПа', 'F, кН · Δl, мм (l = 60 мм, d = 6 мм)', 'E (материал), ГПа', 'u = ∫σdε, МДж/м³', 'қалдық деформация ε_p, %']); rowLab(roX, ['күй', 'E = σ/ε (серпімді аймақта), ГПа', 'W = ∫F dl = u·S·l, Дж', 'серпімді қайтатын σ²/2E, МДж/м³', 'пластикалық жұмыс (жылуға), МДж/м³', 'көлденең ε⊥ = −νε (серпімді), %']); }
    if (k === 'spr') { rowLab(roT, ['k_экв, Н/м', 'x = mg/k_экв (тепе-теңдік), см', 'F = kx, Н', 'E = kx²/2, мДж', 'mg·x (түскен энергия), мДж', '']); rowLab(roX, ['x (қазір), см', 'E₁ + E₂ = ½k₁x₁² + ½k₂x₂², мДж', 'E = ½k_экв·x² (қазір), мДж', 'mg·x_тепе / 2 = E_тепе (қалғаны үйкеліс), мДж', 'x₁ + x₂ (тізбектей) / x₁ = x₂ (параллель), см', '']); }
    const f = FR[k]; frame(f[0], f[1], f[2], f[3], f[4], f[5]); eng.snapCamera();
  }

  let slSkyT = SKY.lab[0], slSkyB = SKY.lab[1], frameN = 0, tClock = 0;
  eng.onFrame = (dt) => {
    dt = Math.min(dt, 0.05); frameN++; tClock += dt; const k = sceneKey(); eng.shadowCenter = [0, 1.2, 0]; eng.shadowRadius = 6;
    const want = k === 'cry' ? SKY.cry : SKY.lab; slSkyT = mix(slSkyT, want[0], Math.min(1, dt * 3)); slSkyB = mix(slSkyB, want[1], Math.min(1, dt * 3)); eng.skyTop = slSkyT; eng.skyBot = slSkyB; floor.color = mix(floor.color || rgb('#1f3449'), k === 'cry' ? rgb('#070a1a') : rgb('#1f3449'), Math.min(1, dt * 3));
    if (k === 'cap') {
      if (capDirty) capCompute(); const R0 = capRes[0], l = capLiq, hJ = X.jurin(l, CAPR[0] * 1e-3) * 1000, v = capRes.map((q, i) => { const a = CAPR[i] * 1e-3; return trapV(q); });
      roT.set('a', `${fmt(l.sigma * 1000, 2)} (${LQN[PC.liq]}${PC.liq === 'water' ? ', ' + PC.Tw + ' °C' : ''})`); roT.set('b', fmt(hJ, 2)); roT.set('c', fmt(hJ * CAPR[0], 2)); roT.set('d', fmt(X.capLength(l) * 1000, 2)); roT.set('e', fmt(X.laplaceDrop(l.sigma, CAPR[0] * 1e-3), 0));
      roX.set('a', fmt(R0.apex * 1000, 2)); roX.set('b', fmt(R0.apex * 1000 - hJ, 3)); roX.set('c', fmt(2 * Math.PI * R0.a * l.sigma * Math.cos(l.theta * D2R) / (l.rho * g * v[0]), 4)); roX.set('d', capRes.map((q, i) => fmt(q.apex * 1000 * CAPR[i], 1)).join(' · ')); roX.set('e', fmt((R0.wall - R0.apex) * 1000, 3));
      chipT.set(`${LQN[PC.liq]}: h(r = 0.5 мм) = <b>${fmt(R0.apex * 1000, 1)}</b> мм`); chipS.set(`σ = ${fmt(l.sigma * 1000, 1)} мН/м · θ = ${PC.theta}° · ${R0.apex >= 0 ? 'көтеріледі (суланады)' : 'төмендейді (суланбайды)'}`);
      if (frameN % 4 === 0) drawCap();
    } else if (k === 'drop') {
      if (dropDirty) dropCompute(); const d = dropRes, liq = d.liq, th = PD.theta * D2R, V = PD.V * 1e-9, R = X.capRadiusFromV(V, PD.theta), hG = X.capH(R, PD.theta), rcG = X.capRc(R, PD.theta), lc = X.capLength(liq), Bo = liq.rho * g * R * R / liq.sigma, lhs = (2 * liq.sigma / d.b + liq.rho * g * d.h) * Math.PI * d.rc * d.rc, rhs = liq.rho * g * d.V + 2 * Math.PI * liq.sigma * d.rc * Math.sin(th);
      roT.set('a', `${fmt(liq.sigma * 1000, 1)} · ${fmt(liq.rho, 0)}`); roT.set('b', fmt(lc * 1000, 2)); roT.set('c', fmt(Bo, 3)); roT.set('d', fmt(2 * liq.sigma / d.b, 1)); roT.set('e', fmt(hG * 1000, 3)); roT.set('f', fmt(rcG * 1000, 3));
      roX.set('a', `${fmt(d.V * 1e9, 2)} (берілген ${PD.V})`); roX.set('b', fmt(d.h * 1000, 3)); roX.set('c', fmt(d.rc * 1000, 3)); roX.set('d', `${fmt(lhs * 1000, 4)} мН`); roX.set('e', `${fmt(rhs * 1000, 4)} (Δ = ${((lhs - rhs) / rhs * 100).toExponential(1)} %)`);
      const gSV = 0.04, gLV = liq.sigma, gSL = gSV - gLV * Math.cos(th); roX.set('f', `${fmt(X.youngTheta(gSV, gSL, gLV), 1)}° (γ_SV − γ_SL = ${fmt((gSV - gSL) * 1000, 1)} мН/м)`);
      chipT.set(`${LQN[PD.liq]}: V = <b>${PD.V}</b> мкл · h = ${fmt(d.h * 1000, 2)} мм`); chipS.set(`θ = ${PD.theta}° · Bo = ${fmt(Bo, 2)} · ${Bo < 0.1 ? 'сфералық сегментке жақын' : Bo < 1 ? 'ауырлық байқалады' : Bo < 10 ? 'ауырлық ықпалы зор' : 'шалшыққа жақын'}`);
      if (frameN % 4 === 0) drawDrop();
    } else if (k === 'film') {
      const Fm = 2 * PF.sigma * PF.l, Wg = PF.m * g, net = Wg - Fm; const vel = net / 0.02; PF.h = clamp(PF.h + vel * dt, 0.02, 0.14); layFilm(); const eq = Math.abs(net) < 1e-5, E = 2 * PF.sigma * PF.l * PF.h;
      const dh = 1e-6, Fnum = (2 * PF.sigma * PF.l * (PF.h + dh) - 2 * PF.sigma * PF.l * PF.h) / dh, dS = 2 * PF.l * (PF.h - 0.03), Wtot = Fm * (PF.h - 0.03);
      roT.set('a', fmt(Fm * 1000, 3)); roT.set('b', fmt(Wg * 1000, 3)); roT.set('c', fmt(Fm / g * 1000, 3)); roT.set('d', fmt(E * 1e6, 1)); roT.set('e', fmt(Wg / (2 * PF.sigma) * 100, 2)); roT.set('f', fmt(4 * PF.sigma / 0.01, 1));
      roX.set('a', eq ? 'тепе-теңдік' : net > 0 ? 'қабықша созылады (mg > 2σl)' : 'қабықша жиырылады (mg < 2σl)'); roX.set('b', fmt(Fnum * 1000, 3)); roX.set('c', fmt(Wtot * 1e6, 1)); roX.set('d', fmt(dS * 1e4, 2)); roX.set('e', fmt(PF.sigma * dS * 1e6, 1));
      chipT.set(`F = 2σl = <b>${fmt(Fm * 1000, 2)}</b> мН · mg = ${fmt(Wg * 1000, 2)} мН`); chipS.set(eq ? 'тепе-теңдік: таяқша тыныш' : net > 0 ? 'жүк басым — қабықша созылып жатыр' : 'бет керілуі басым — қабықша жүкті көтеріп жатыр');
      filmO.color = mix(rgb('#8fd8ff'), rgb('#ffb6e1'), 0.5 + 0.5 * Math.sin(tClock * 0.8 + PF.h * 40)); if (frameN % 3 === 0) drawFilm();
    } else if (k === 'cry') {
      if (!C || C.type !== PK.type) buildCrystal(); const tgt = PK.r >= 1 ? 1 : 0; PK.melt += (tgt - PK.melt) * Math.min(1, dt * 3.5); if (PK.rot) PK.yaw += dt * 0.28; updateCrystal(dt, tClock);
      if (rdfDirty && frameN % 2 === 0) rdfCompute(); if (frameN % 3 === 0) drawCry();
      const d = C.d, a = d.a, c = d.hex ? d.c : a, rho = X.density(PK.type, a, d.M, c), pk = X.packing(PK.type, C.ca), nn = C.nn, z = C.sh.cn + (PK.type === 'hcp' ? C.sh.shells[1].n : 0), Tk = PK.r * d.Tm, lit = LITD[PK.type];
      roT.set('a', `${fmt(a * 1e10, 3)} (${d.ex})`); roT.set('b', String(d.apc)); roT.set('c', String(z)); roT.set('d', `${fmt(nn, 4)}·a = ${fmt(nn * a * 1e10, 3)}`); roT.set('e', PK.type === 'nacl' ? '— (екі түрлі ион)' : fmt(pk * 100, 2) + ' %'); roT.set('f', fmt(rho, 0));
      roX.set('a', String(z)); roX.set('b', fmt(nn, 4)); roX.set('c', PK.type === 'nacl' ? '—' : fmt(d.apc * 4 / 3 * Math.PI * Math.pow(nn / 2, 3) / X.cellVolume(PK.type, C.ca) * 100, 2) + ' %'); roX.set('d', String(lit)); roX.set('e', fmt(rho / lit, 4)); roX.set('f', `${fmt(X.lindemann(Math.min(PK.r, 1), 1, 1) * 100, 1)} % · T = ${fmt(Tk, 0)} К (T_балқу = ${d.Tm} К)`);
      chipT.set(`${d.name}`); chipS.set(PK.r >= 1 ? `T = ${fmt(Tk, 0)} К ≥ T_балқу — тор бұзылған (сұйық, схема)` : `z = ${z} · η = ${PK.type === 'nacl' ? '—' : fmt(pk * 100, 1) + ' %'} · ρ = ${fmt(rho / 1000, 2)} г/см³ · T = ${fmt(Tk, 0)} К`);
    } else if (k === 'wire') {
      const m = X.MAT[PW.mat], ef = X.fractureStrain(m);
      if (PW.auto) { PW.pull = clamp(PW.pull + PW.auto * dt * 0.12, 0, 1.3); slPull.set(PW.pull * 100, true); if (PW.pull >= 1.3 || (PW.auto < 0 && PW.pull <= 0)) PW.auto = 0; }
      stepWire(PW.pull * ef); if (PW.auto < 0 && !spec.broken && spec.eps <= spec.epsP + 1e-12 && spec.epsMax > 0) { PW.pull = spec.epsP / ef; slPull.set(PW.pull * 100, true); PW.auto = 0; } poseWire(dt); if (frameN % 3 === 0) drawWire();
      const s = spec, E1 = s.sigma / Math.max(s.eps, 1e-12), sEl = s.sigma * s.sigma / (2 * m.E), u = X.areaUnder((e) => X.sigmaLoad(m, e), 0, Math.min(s.epsMax, ef * (1 - 1e-9)), 4000), uTot = s.broken ? u : u, F = s.sigma * SPEC.A0, dl = s.eps * SPEC.L0, phase = { elastic: 'серпімді аймақ', plastic: 'ағу / беріктену', neck: 'мойындану', broken: 'үзілді' }[X.phaseOf(s)];
      roT.set('a', fmt(s.eps * 100, 3)); roT.set('b', fmt(s.sigma / 1e6, 1)); roT.set('c', `${fmt(F / 1e3, 2)} · ${fmt(dl * 1000, 3)}`); roT.set('d', fmt(m.E / 1e9, 0)); roT.set('e', fmt(uTot / 1e6, 2)); roT.set('f', fmt(s.epsP * 100, 3));
      roX.set('a', phase); roX.set('b', s.eps > 0 && s.epsMax <= (m.ductile ? m.sy / m.E : ef) ? fmt(E1 / 1e9, 1) : '— (σ ≠ Eε: ағу шегінен асты)'); roX.set('c', fmt(uTot * SPEC.A0 * SPEC.L0, 3)); roX.set('d', fmt(sEl / 1e6, 3)); roX.set('e', fmt(Math.max(0, uTot - sEl) / 1e6, 2)); roX.set('f', fmt(-X.lateralStrain(m, s.eps, s.sigma) * 100, 3) + ` (ν = ${m.nu})`);
      chipT.set(`${m.name}: σ = <b>${fmt(s.sigma / 1e6, 0)}</b> МПа · ε = ${fmt(s.eps * 100, 2)} %`); chipS.set(`${phase}${PW.viz > 1 ? ` · суретте деформация ×${PW.viz}` : ''} · E = ${fmt(m.E / 1e9, 0)} ГПа`);
    } else {
      stepSpring(dt); const r = drawSpring(), k = r.k, xe = PS.m * g / k, Ee = 0.5 * k * xe * xe; if (frameN % 3 === 0) drawSpr(); const E1 = 0.5 * PS.k1 * r.x1 * r.x1 + 0.5 * PS.k2 * r.x2 * r.x2;
      roT.set('a', fmt(k, 2)); roT.set('b', fmt(xe * 100, 2)); roT.set('c', fmt(k * xe, 3)); roT.set('d', fmt(Ee * 1000, 2)); roT.set('e', fmt(PS.m * g * xe * 1000, 2));
      roX.set('a', fmt(PS.x * 100, 2)); roX.set('b', fmt(E1 * 1000, 3)); roX.set('c', fmt(0.5 * k * PS.x * PS.x * 1000, 3)); roX.set('d', `${fmt(PS.m * g * xe / 2 * 1000, 2)} = ${fmt(Ee * 1000, 2)}`); roX.set('e', PS.mode === 'series' ? `${fmt(r.x1 * 100, 2)} + ${fmt(r.x2 * 100, 2)} = ${fmt((r.x1 + r.x2) * 100, 2)}` : `${fmt(r.x1 * 100, 2)} = ${fmt(r.x2 * 100, 2)}`);
      chipT.set(`k<sub>экв</sub> = <b>${fmt(k, 1)}</b> Н/м · ${PS.mode === 'series' ? 'тізбектей' : 'параллель'}`); chipS.set(`тепе-теңдікте x = mg/k = ${fmt(xe * 100, 1)} см · E = ${fmt(Ee * 1000, 1)} мДж`);
    }
  };
  /* меңисктегі көлем: ∫z·2πr dr (трапеция), күш тепе-теңдігін тексеру үшін */
  function trapV(q) { let s = 0; for (let i = 1; i < q.profile.length; i++) { const a = q.profile[i - 1], b = q.profile[i]; s += 0.5 * (2 * Math.PI * a[0] * a[1] + 2 * Math.PI * b[0] * b[1]) * (b[0] - a[0]); } return s; }
  buildCrystal(); newSpec(); capCompute(); dropCompute();
  window.__mt = { P, PC, PD, PF, PK, PW, PS, X, dirty() { capDirty = dropDirty = true; }, setType(t) { PK.type = t; buildCrystal(); const df = KDEF[t]; PK.size = df.size; PK.bonds = df.bonds; refresh(); }, get C() { return C; }, get spec() { return spec; }, get capRes() { return capRes; }, get dropRes() { return dropRes; }, setMode(m, sub) { P.mode = m; if (m === 'liq' && sub) P.sub = sub; if (m === 'def' && sub) P.sub2 = sub; refresh(); }, refresh };
  refresh(); eng.start();
})();
