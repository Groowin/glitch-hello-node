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
