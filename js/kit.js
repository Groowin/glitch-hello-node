/* PhysLab 3D — сахнаға ортақ құралдар: көрсеткілер, жер, стандартты меш */
(function (G) {
  'use strict';
  const PL = (G.PL = G.PL || {}), V = PL.V;
  const Kit = (PL.Kit = {});

  Kit.meshes = (eng) => ({
    box: eng.mesh(PL.Geo.box(1, 1, 1)), sphere: eng.mesh(PL.Geo.sphere(1, 36, 24)),
    cyl: eng.mesh(PL.Geo.cylinder(1, 1, 1, 40)), cone: eng.mesh(PL.Geo.cylinder(0, 1, 1, 32)),
  });

  /* Күш/жылдамдық көрсеткісі: set(from, vec, радиус) */
  Kit.arrow = (eng, m, hex) => {
    const col = PL.rgb(hex), emis = col.map((v) => v * 0.35);
    const shaft = eng.add(m.cyl, { color: col, emis, spec: 0.2 }), head = eng.add(m.cone, { color: col, emis, spec: 0.2 });
    shaft.shadow = false; head.shadow = false;
    const a = {
      shaft, head,
      set(from, vec, r = 0.035) {
        const L = V.len(vec);
        if (L < 1e-5) { a.show(false); return a; }
        a.show(true);
        const d = V.mul(vec, 1 / L), hl = Math.min(L * 0.4, r * 7), sl = Math.max(L - hl, 1e-4), R = PL.rotYto(d);
        shaft.R = R; head.R = R; shaft.scale = [r, sl, r]; shaft.pos = V.add(from, V.mul(d, sl / 2));
        head.scale = [r * 2.6, hl, r * 2.6]; head.pos = V.add(from, V.mul(d, sl + hl / 2));
        a.tip = V.add(from, vec); return a;
      },
      show(v) { shaft.visible = head.visible = v; },
      tip: [0, 0, 0],
    };
    return a;
  };


  /* ---- Айнала ортасы: көзге жайлы, төмен контрасты, процедуралық ---- */
  const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const mixc = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

  /* Табиғат: алыс таулар, төбелер, ағаштар, тастар, бұлттар. center — сахна орталығы, clear — таза аймақ [x0,x1] және алдыңғы шек z */
  Kit.nature = (eng, m, o = {}) => {
    const R = rng(o.seed || 7), c = o.center || [0, 0, 0], sc = o.scale || 1, objs = [], clear = o.clear || { x0: -6, x1: 6, zFront: 3, zBack: -3 };
    const add = (mesh, opt) => { opt.shadow = false; const ob = eng.add(mesh, opt); objs.push(ob); return ob; };
    const green = [PL.rgb('#6d8c5a'), PL.rgb('#5f7f55'), PL.rgb('#7a9560'), PL.rgb('#587a52')];
    // алыс таулар (аспан түсіне жақын — ауа перспективасы)
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + R() * 0.5, r = (260 + R() * 80) * sc, h = (45 + R() * 40) * sc, w = (60 + R() * 40) * sc;
      add(m.cone, { color: mixc(PL.rgb('#7f8fa6'), PL.rgb('#9fb0c4'), R()), spec: 0, scale: [w, h, w * 0.8], pos: [c[0] + Math.cos(a) * r, h / 2 - 2, c[2] + Math.sin(a) * r] });
    }
    // жұмсақ төбелер
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + R() * 0.3, r = (90 + R() * 70) * sc, h = (9 + R() * 16) * sc, w = (34 + R() * 34) * sc;
      add(m.sphere, { color: green[(R() * green.length) | 0].map((v) => v * (0.85 + R() * 0.2)), spec: 0, scale: [w, h, w * 0.9], pos: [c[0] + Math.cos(a) * r, -h * 0.25, c[2] + Math.sin(a) * r] });
    }
    // ағаштар
    const trees = o.trees != null ? o.trees : 40;
    for (let i = 0, put = 0; i < 400 && put < trees; i++) {
      const a = R() * Math.PI * 2, r = (26 + R() * 80) * sc, x = c[0] + Math.cos(a) * r, z = c[2] + Math.sin(a) * r;
      if (z > clear.zFront && r < 90 * sc) continue;                       // камера жағын бос қалдыру
      if (x > clear.x0 - 5 * sc && x < clear.x1 + 5 * sc && z > clear.zBack - 4 * sc && z < clear.zFront) continue;
      const s = (0.8 + R() * 0.8) * sc, g = green[(R() * green.length) | 0].map((v) => v * (0.8 + R() * 0.3));
      add(m.cyl, { color: PL.rgb('#6b5441'), spec: 0.02, scale: [0.14 * s, 1.1 * s, 0.14 * s], pos: [x, 0.55 * s, z] });
      for (let k = 0; k < 3; k++) add(m.cone, { color: g, spec: 0.02, scale: [(1.25 - k * 0.3) * s, (1.5 - k * 0.2) * s, (1.25 - k * 0.3) * s], pos: [x, (1.5 + k * 0.85) * s, z] });
      put++;
    }
    // тастар
    for (let i = 0; i < (o.rocks != null ? o.rocks : 16); i++) {
      const a = R() * Math.PI * 2, r = (8 + R() * 30) * sc, x = c[0] + Math.cos(a) * r, z = c[2] + Math.sin(a) * r;
      if (z > clear.zFront) continue; if (x > clear.x0 - 2 * sc && x < clear.x1 + 2 * sc && z > clear.zBack - 2 * sc) continue;
      const s = (0.25 + R() * 0.6) * sc; add(m.sphere, { color: mixc(PL.rgb('#8b8f94'), PL.rgb('#a39b8c'), R()), spec: 0.03, scale: [s * 1.3, s * 0.7, s], pos: [x, s * 0.25, z] });
    }
    // бұлттар
    for (let i = 0; i < (o.clouds != null ? o.clouds : 7); i++) {
      const a = R() * Math.PI * 2, r = (120 + R() * 200) * sc, y = (55 + R() * 40) * sc, cx = c[0] + Math.cos(a) * r, cz = c[2] + Math.sin(a) * r;
      for (let k = 0; k < 5; k++) { const w = (14 + R() * 12) * sc; add(m.sphere, { color: [1.0, 1.0, 1.0], spec: 0, emis: [0.18, 0.18, 0.2], scale: [w, w * 0.36, w * 0.7], pos: [cx + (k - 2) * w * 0.8, y + R() * 3 * sc, cz + (R() - 0.5) * w * 0.6] }); }
    }
    return { objs, set visible(v) { objs.forEach((ob) => { ob.visible = v; }); } };
  };

  /* Табиғатты масштабқа қарай қайта құру: update(scale, center, clear) — масштаб >35% өзгерсе ғана */
  Kit.natureAuto = (eng, m, opts = {}) => {
    let cur = null, sc0 = 0;
    return {
      update(scale, center, clear) {
        if (cur && Math.abs(Math.log(scale / sc0)) < 0.3) { return; }
        if (cur) cur.objs.forEach((ob) => eng.remove(ob));
        sc0 = scale; cur = Kit.nature(eng, m, Object.assign({}, opts, { scale, center, clear }));
      },
      setVisible(v) { if (cur) cur.objs.forEach((ob) => { ob.visible = v; }); },
      set visible(v) { if (cur) cur.visible = v; },
    };
  };

  /* Ғарыш/микроәлем фоны: жұмсақ қою-көк аспан, әлсіз жұлдыздар. Қолдану: UI.boot-та skyTop/skyBot-ты қою көк етіп беріңіз */
  Kit.space = (eng, m, o = {}) => {
    const R = rng(o.seed || 3), n = o.count != null ? o.count : 160, rad = o.radius || 900, objs = [];
    for (let i = 0; i < n; i++) {
      const u = R() * 2 - 1, a = R() * Math.PI * 2, r = Math.sqrt(1 - u * u), k = 0.55 + R() * 0.45, s = rad * (0.0035 + R() * 0.004);
      const ob = eng.add(m.sphere, { color: [k, k, k * 1.05], emis: [k * 0.55, k * 0.55, k * 0.6], spec: 0, shadow: false, scale: [s, s, s], pos: [Math.cos(a) * r * rad, Math.abs(u) * rad * 0.9 + 5, Math.sin(a) * r * rad] });
      objs.push(ob);
    }
    return { objs, set visible(v) { objs.forEach((ob) => { ob.visible = v; }); } };
  };

  /* Бөлме (зертхана): артқы қабырға, плинтус, бүйір қабырғалар, терезе. layout(w,h,zBack) — өлшемді жаңарту */
  Kit.room = (eng, m, o = {}) => {
    const objs = [], add = (mesh, opt) => { opt.shadow = false; const ob = eng.add(mesh, opt); objs.push(ob); return ob; };
    const back = add(m.box, { color: PL.rgb('#d6d0c2'), spec: 0.02 }), skirt = add(m.box, { color: PL.rgb('#b3a892'), spec: 0.03 });
    const left = add(m.box, { color: PL.rgb('#c4bcab'), spec: 0.02 }), right = add(m.box, { color: PL.rgb('#c4bcab'), spec: 0.02 });
    const glass = add(m.box, { color: PL.rgb('#e6f0f8'), emis: [0.5, 0.58, 0.68], spec: 0 }), sill = add(m.box, { color: PL.rgb('#ece9e1'), spec: 0.05 });
    const frame = add(m.box, { color: PL.rgb('#ece9e1'), spec: 0.05 }), frame2 = add(m.box, { color: PL.rgb('#ece9e1'), spec: 0.05 });
    const api = {
      objs,
      layout(w, h, zb, wx) {
        const d = Math.max(0.1, h * 0.03), wxx = wx != null ? wx : w * 0.22, gw = w * 0.2, gh = h * 0.42, gy = h * 0.58;
        back.scale = [w, h, d]; back.pos = [0, h / 2, zb];
        skirt.scale = [w, h * 0.06, d * 1.4]; skirt.pos = [0, h * 0.03, zb + d * 0.4];
        left.scale = [d, h, w * 0.6]; left.pos = [-w / 2, h / 2, zb + w * 0.3]; right.scale = [d, h, w * 0.6]; right.pos = [w / 2, h / 2, zb + w * 0.3];
        glass.scale = [gw, gh, d * 0.4]; glass.pos = [wxx, gy, zb + d * 0.6];
        sill.scale = [gw + d * 2, d * 0.7, d * 2]; sill.pos = [wxx, gy - gh / 2 - d * 0.3, zb + d * 0.9];
        frame.scale = [d * 0.5, gh, d * 0.8]; frame.pos = [wxx, gy, zb + d * 0.85]; frame2.scale = [gw, d * 0.5, d * 0.8]; frame2.pos = [wxx, gy, zb + d * 0.85];
      },
      set visible(v) { objs.forEach((ob) => { ob.visible = v; }); },
    };
    api.layout(o.w || 14, o.h || 6, o.zBack != null ? o.zBack : -3, o.window);
    return api;
  };

  /* Еден: камераға жақын жерде тығыз торлы (үлкен үшбұрыштар near-plane кесілуінде бұзылады) */
  Kit.ground = (eng, m, size = 4000, hex = '#7d8f7b') => {
    const h = size / 2, k = []; for (let v = 1; v < h; v *= 2) k.push(v); k.push(h);
    const xs = [...k.map((v) => -v).reverse(), 0, ...k], n = xs.length, pos = [], nor = [], idx = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { pos.push(xs[i], 0, xs[j]); nor.push(0, 1, 0); }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + 1, c = a + n, d = c + 1; idx.push(a, b, d, a, d, c); }
    const geo = { pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint32Array(idx) };
    return eng.add(eng.mesh(geo), { color: PL.rgb(hex), spec: 0.04, shin: 6, grid: 1, shadow: false });
  };

  /* Динамикалық түтік (траектория/із) */
  Kit.trail = (eng, hex, alpha = 1, emisK = 0.3) => {
    const col = PL.rgb(hex), mesh = eng.mesh({ pos: new Float32Array(0), nor: new Float32Array(0), idx: new Uint32Array(0) }, true);
    const ob = eng.add(mesh, { color: col, emis: col.map((v) => v * emisK), alpha, spec: 0.2 }); ob.shadow = false;
    ob.setPoints = (pts, r, seg = 8) => { if (pts.length < 2) { eng.updateMesh(mesh, { pos: new Float32Array(0), nor: new Float32Array(0), idx: new Uint32Array(0) }); return; } eng.updateMesh(mesh, PL.Geo.tube(pts, r, seg)); };
    return ob;
  };

  Kit.niceStep = (span, maxCount = 12) => { for (const s of [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000]) if (span / s <= maxCount) return s; return 1000; };
})(typeof window !== 'undefined' ? window : globalThis);
