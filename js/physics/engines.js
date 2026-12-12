/* Жылу қозғалтқыштары: (1) 4 тактілі поршеньді қозғалтқыш (иінді-шатунды механизм + газ күйі, Вибе жану заңы),
   (2) Ранкин бу циклі (IAPWS кестелері бойынша: қаныққан су/бу + аса қызған бу), (3) Карно шегі.
   Бірліктер: СИ (Па, м, м³, К, Дж); бу үшін кДж/кг, кДж/(кг·К), МПа — кесте бірліктері. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else { root.PL = root.PL || {}; root.PL.X_engines = factory(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const D2R = Math.PI / 180, Rs = 287.05;                                           // ауаның меншікті газ тұрақтысы, Дж/(кг·К)

  /* ================= 1. ПОРШЕНЬДІ ҚОЗҒАЛТҚЫШ ================= */
  /* θ — иіннің бұрышы ЖЖН-дан (жоғарғы өлі нүкте), градус; 0 = ЖӨН (от) жануы */
  function geom(o) {
    const r = o.stroke / 2, l = o.rod, A = Math.PI * o.bore * o.bore / 4, Vd = A * o.stroke, Vc = Vd / (o.rc - 1);
    const x = (th) => { const t = th * D2R; return r * Math.cos(t) + Math.sqrt(l * l - r * r * Math.sin(t) * Math.sin(t)); };
    const V = (th) => Vc + A * (r + l - x(th));
    const dVdth = (th) => { const t = th * D2R, s = Math.sqrt(l * l - r * r * Math.sin(t) * Math.sin(t)); return A * r * Math.sin(t) * (1 + r * Math.cos(t) / s); };   // м³/рад
    return { r, l, A, Vd, Vc, x, V, dVdth };
  }
  const wiebe = (th, th0, dur, a = 6.908, m = 2) => (th <= th0 ? 0 : th >= th0 + dur ? 1 : (1 - Math.exp(-a * Math.pow((th - th0) / dur, m + 1))) / (1 - Math.exp(-a)));   // нормаланған: x_b(соңы) = 1
  const dwiebe = (th, th0, dur, a = 6.908, m = 2) => (th <= th0 || th >= th0 + dur ? 0 : a * (m + 1) / dur * Math.pow((th - th0) / dur, m) * Math.exp(-a * Math.pow((th - th0) / dur, m + 1)) / (1 - Math.exp(-a)));
  const DEF = { bore: 0.086, stroke: 0.086, rod: 0.143, rc: 10, rpm: 3000, gamma: 1.35, pIn: 1e5, pEx: 1.05e5, Tin: 300, qm: 1400e3, spark: 25, burn: 50, ivc: 580, evo: 140, blow: 12, step: 0.5 };
  /* ψ ∈ [0,720): 0–180 жұмыс, 180–360 шығару, 360–540 сору, 540–720 сығу. Нәтиже — барлық шамалар 720°/step тордың бойымен */
  function ice(opt) {
    const o = Object.assign({}, DEF, opt), g = geom(o), h = o.step, N = Math.round(720 / h), gam = o.gamma, cv = Rs / (gam - 1);
    const th0 = 720 - o.spark, ang = new Float64Array(N + 1), V = new Float64Array(N + 1), p = new Float64Array(N + 1), T = new Float64Array(N + 1), xb = new Float64Array(N + 1);
    for (let k = 0; k <= N; k++) { ang[k] = k * h; V[k] = g.V(ang[k] % 360); }
    const Vivc = g.V(o.ivc % 360), m = o.pIn * Vivc / (Rs * o.Tin), Qtot = o.qm * m;      // қамалған газ массасы, жылу
    /* жабық аймақ: ivc → 720 + evo (ψ-ны созамыз), RK2; dp/dψ = [−γ p dV/dψ + (γ−1) dQ/dψ]/V */
    const closed = (psi) => { const d = psi >= 720 ? psi - 720 : psi; return psi >= o.ivc && psi <= 720 + o.evo; };
    const rhs = (psi, pp) => { const Vt = g.V(psi % 360), dV = g.dVdth(psi % 360) * D2R, dQ = Qtot * dwiebe(psi, th0, o.burn); return (-gam * pp * dV + (gam - 1) * dQ) / Vt; };
    const cl = {};                                                                    // ψ → p (жабық)
    let pp = o.pIn, psi = o.ivc; const sub = 0.05, store = (ps, pv) => { cl[Math.round(ps / sub)] = pv; };
    store(psi, pp);
    while (psi < 720 + o.evo - 1e-9) { const k1 = rhs(psi, pp), k2 = rhs(psi + sub / 2, pp + k1 * sub / 2); pp += k2 * sub; psi += sub; store(psi, pp); }
    const pc = (ps) => cl[Math.round(ps / sub)];
    let pEvo = pc(720 + o.evo), Tevo = pEvo * g.V(o.evo) / (m * Rs);
    for (let k = 0; k <= N; k++) {
      const a = ang[k];
      if (a >= o.ivc) { p[k] = pc(a); T[k] = p[k] * V[k] / (m * Rs); xb[k] = wiebe(a, th0, o.burn); }
      else if (a <= o.evo) { p[k] = pc(a + 720); T[k] = p[k] * V[k] / (m * Rs); xb[k] = 1; }
      else if (a <= 365) { p[k] = o.pEx + (pEvo - o.pEx) * Math.exp(-(a - o.evo) / o.blow); T[k] = Tevo * Math.pow(Math.max(p[k], 1) / pEvo, (gam - 1) / gam); xb[k] = 1; }
      else { p[k] = o.pIn; T[k] = o.Tin; xb[k] = 0; }
    }
    p[N] = p[0]; T[N] = T[0];
    let W = 0, Wp = 0, Wc = 0, We = 0; const cum = new Float64Array(N + 1);
    for (let k = 0; k < N; k++) { const dW = 0.5 * (p[k] + p[k + 1]) * (V[k + 1] - V[k]); W += dW; cum[k + 1] = W; const a = ang[k]; if (a >= 180 && a < 540) Wp += dW; else if (a >= o.ivc) Wc += dW; else We += dW; }
    let pmax = 0, kp = 0, Tmax = 0; for (let k = 0; k <= N; k++) { if (p[k] > pmax) { pmax = p[k]; kp = k; } if (T[k] > Tmax) Tmax = T[k]; }
    const Wg = W - Wp, nPer = o.rpm / 120;                                           // цикл/с (4 такт: 2 айналым = 1 цикл)
    return { o, g, m, Qin: Qtot, ang, V, p, T, xb, cum, W, Wpump: Wp, Wgross: Wg, Wcomp: Wc, Wexp: We, eta: W / Qtot, etaGross: Wg / Qtot, etaOtto: 1 - Math.pow(o.rc, 1 - gam),
      imep: W / g.Vd, pmax, angPmax: ang[kp], Tmax, power: W * nPer, torque: W / (4 * Math.PI), cycPerSec: nPer, vMean: 2 * o.stroke * o.rpm / 60, Vivc, th0, pEvo, Tevo };
  }

  /* ================= 2. РАНКИН БУ ЦИКЛІ ================= */
  /* қаныққан су/бу: [p МПа, T °C, vf, vg, hf, hfg, hg, sf, sfg, sg] — IAPWS кестесі */
  const SAT = [
    [0.001, 7.0, 0.001000, 129.2, 29.3, 2484.4, 2513.7, 0.1059, 8.8690, 8.9749],
    [0.01, 45.8, 0.001010, 14.67, 191.8, 2392.1, 2583.9, 0.6492, 7.4996, 8.1488],
    [0.012, 49.4, 0.001012, 12.36, 206.9, 2383.4, 2590.3, 0.6963, 7.3886, 8.0849],
    [0.014, 52.5, 0.001013, 10.69, 220.0, 2375.8, 2595.8, 0.7366, 7.2945, 8.0311],
    [0.016, 55.3, 0.001015, 9.431, 231.6, 2369.0, 2600.6, 0.7720, 7.2126, 7.9846],
    [0.018, 57.8, 0.001016, 8.443, 242.0, 2363.0, 2605.0, 0.8036, 7.1402, 7.9437],
    [0.02, 60.1, 0.001017, 7.648, 251.4, 2357.5, 2608.9, 0.8320, 7.0752, 7.9072],
    [0.03, 69.1, 0.001022, 5.228, 289.3, 2335.2, 2624.5, 0.9441, 6.8234, 7.7675],
    [0.04, 75.9, 0.001026, 3.993, 317.6, 2318.5, 2636.1, 1.0261, 6.6429, 7.6690],
    [0.06, 85.9, 0.001033, 2.732, 359.9, 2293.0, 2652.9, 1.1454, 6.3857, 7.5311],
    [0.08, 93.5, 0.001039, 2.087, 391.7, 2273.5, 2665.2, 1.2330, 6.2009, 7.4339],
    [0.1, 99.6, 0.001043, 1.694, 417.5, 2257.4, 2674.9, 1.3028, 6.0560, 7.3588],
    [0.12, 104.8, 0.001047, 1.428, 439.4, 2243.7, 2683.1, 1.3609, 5.9368, 7.2977],
    [0.14, 109.3, 0.001051, 1.237, 458.4, 2231.6, 2690.0, 1.4110, 5.8351, 7.2461],
    [0.16, 113.3, 0.001054, 1.091, 475.4, 2220.6, 2696.0, 1.4551, 5.7463, 7.2014],
    [0.18, 116.9, 0.001058, 0.9775, 490.7, 2210.7, 2701.4, 1.4945, 5.6676, 7.1621],
    [0.2, 120.2, 0.001061, 0.8857, 504.7, 2201.5, 2706.2, 1.5302, 5.5967, 7.1269],
    [0.3, 133.5, 0.001073, 0.6058, 561.4, 2163.5, 2724.9, 1.6717, 5.3199, 6.9916],
    [0.4, 143.6, 0.001084, 0.4624, 604.7, 2133.5, 2738.1, 1.7765, 5.1190, 6.8955],
    [0.6, 158.8, 0.001101, 0.3156, 670.4, 2085.7, 2756.1, 1.9308, 4.8284, 6.7592],
    [0.8, 170.4, 0.001115, 0.2403, 720.9, 2047.4, 2768.3, 2.0457, 4.6159, 6.6616],
    [1, 179.9, 0.001127, 0.1944, 762.5, 2014.6, 2777.1, 2.1381, 4.4469, 6.5850],
    [2, 212.4, 0.001177, 0.09959, 908.5, 1889.8, 2798.3, 2.4468, 3.8922, 6.3390],
    [3, 233.9, 0.001217, 0.06666, 1008.3, 1794.9, 2803.2, 2.6455, 3.5401, 6.1856],
    [4, 250.4, 0.001253, 0.04978, 1087.5, 1713.3, 2800.8, 2.7968, 3.2728, 6.0696],
    [6, 275.6, 0.001319, 0.03245, 1213.9, 1570.7, 2784.6, 3.0278, 2.8623, 5.8901],
    [8, 295.0, 0.001385, 0.02353, 1317.3, 1441.4, 2758.7, 3.2081, 2.5369, 5.7450],
    [10, 311.0, 0.001453, 0.01803, 1408.1, 1317.4, 2725.5, 3.3606, 2.2554, 5.6160],
    [12, 324.7, 0.001526, 0.01426, 1491.5, 1193.9, 2685.4, 3.4967, 1.9972, 5.4939],
    [14, 336.7, 0.001610, 0.01149, 1571.0, 1066.9, 2637.9, 3.6232, 1.7495, 5.3727],
    [16, 347.4, 0.001709, 0.009309, 1649.7, 931.1, 2580.8, 3.7457, 1.5006, 5.2463],
    [18, 357.0, 0.001840, 0.007502, 1732.1, 777.7, 2509.8, 3.8718, 1.2343, 5.1061],
    [20, 365.8, 0.002040, 0.005865, 1827.2, 585.1, 2412.3, 4.0156, 0.9158, 4.9314],
  ];
  const SC = { p: 0, T: 1, vf: 2, vg: 3, hf: 4, hfg: 5, hg: 6, sf: 7, sfg: 8, sg: 9 };
  /* аса қызған бу: p МПа → [[T °C, h, s], ...] (T = Tsat қатары жеке қосылады) */
  const SH = {
    0.01: [[300, 3076.7, 9.283], [350, 3177.5, 9.451], [400, 3279.9, 9.609], [450, 3384.0, 9.758], [500, 3489.7, 9.900], [600, 3706.3, 10.163]],
    0.1: [[300, 3074.5, 8.217], [350, 3175.8, 8.387], [400, 3278.6, 8.545], [450, 3382.8, 8.695], [500, 3488.7, 8.836], [600, 3705.6, 9.100]],
    1: [[300, 3051.6, 7.125], [350, 3158.2, 7.303], [400, 3264.5, 7.467], [450, 3371.3, 7.620], [500, 3479.1, 7.764], [600, 3698.6, 8.031]],
    3: [[300, 2994.3, 6.541], [350, 3116.1, 6.745], [400, 3231.7, 6.923], [450, 3344.8, 7.086], [500, 3457.2, 7.236], [600, 3682.8, 7.510]],
    4: [[300, 2961.7, 6.364], [350, 3093.3, 6.584], [400, 3214.5, 6.771], [450, 3331.2, 6.939], [500, 3446.0, 7.092], [600, 3674.9, 7.371]],
    10: [[350, 2924.0, 5.946], [400, 3097.4, 6.214], [450, 3242.3, 6.422], [500, 3375.1, 6.600], [600, 3625.8, 6.905]],
    15: [[400, 2975.7, 5.882], [450, 3157.9, 6.143], [500, 3310.8, 6.348], [600, 3583.1, 6.680]],
  };
  const SHP = Object.keys(SH).map(Number).sort((a, b) => a - b);
  const lerp = (a, b, t) => a + (b - a) * t;
  const clampP = (p) => Math.min(20, Math.max(0.001, p));
  function sat(p) {                                                                  // ln p бойынша сызықтық интерполяция
    p = clampP(p); let i = 1; while (i < SAT.length - 1 && SAT[i][0] < p) i++;
    const a = SAT[i - 1], b = SAT[i], t = Math.log(p / a[0]) / Math.log(b[0] / a[0]), r = { p };
    for (const k of Object.keys(SC)) if (k !== 'p') r[k] = lerp(a[SC[k]], b[SC[k]], t);
    return r;
  }
  /* бір қысымда (қатары бар) T бойынша h,s: Tsat → бірінші қатар → ... ; Tsat-тан төмен — кері экстраполяция */
  function rowAt(pg, T) {
    const s = sat(pg), pts = [[s.T, s.hg, s.sg]].concat(SH[pg].filter((q) => q[0] > s.T + 1e-9)), n = pts.length;
    let i = 1; while (i < n - 1 && pts[i][0] < T) i++;
    const a = pts[i - 1], b = pts[i], t = (T - a[0]) / (b[0] - a[0]);
    return { h: lerp(a[1], b[1], t), s: lerp(a[2], b[2], t) };
  }
  function superheat(p, T) {                                                         // аса қызған бу: h, s (p МПа, T °C)
    p = Math.min(15, Math.max(0.01, p)); let i = 1; while (i < SHP.length - 1 && SHP[i] < p) i++;
    const pa = SHP[i - 1], pb = SHP[i], t = Math.log(p / pa) / Math.log(pb / pa), A = rowAt(pa, T), B = rowAt(pb, T);
    return { h: lerp(A.h, B.h, t), s: lerp(A.s, B.s, t) };
  }
  /* изоэнтропты кеңею: (p1,s1) → p2. Нәтиже күйі: h, T, x (ылғалдылық, бу үшін 1) */
  function isentropic(s1, p2) {
    const sa = sat(p2);
    if (s1 <= sa.sg) { const x = (s1 - sa.sf) / sa.sfg; return { p: p2, T: sa.T, x, h: sa.hf + x * sa.hfg, s: s1 }; }
    let lo = sa.T, hi = 600; for (let it = 0; it < 80; it++) { const mid = 0.5 * (lo + hi); if (superheat(p2, mid).s < s1) lo = mid; else hi = mid; }
    const T = 0.5 * (lo + hi); return { p: p2, T, x: 1, h: superheat(p2, T).h, s: s1 };
  }
  /* Ранкин: pb МПа (қазан), T3 °C (аса қыздыру; T3 ≤ Tsat болса — қаныққан бу), pc МПа (конденсатор), etaT — турбинаның изоэнтроптық ПӘК-і, etaP — сорғыныкі */
  function rankine(pb, T3, pc, etaT = 1, etaP = 1) {
    const sc = sat(pc), sb = sat(pb);
    const s1 = { p: pc, T: sc.T, h: sc.hf, s: sc.sf, x: 0, v: sc.vf };                 // конденсатордан шыққан қаныққан су
    const wpIs = sc.vf * (pb - pc) * 1000, wp = wpIs / etaP;                            // кДж/кг: v·Δp (МПа·м³/кг = МДж/кг)
    const h2 = s1.h + wp, s2 = { p: pb, h: h2, s: s1.s + (wp - wpIs) / (sc.T + 273.15), T: sc.T + (wp - wpIs) / 4.19 };
    let s3;
    if (T3 > sb.T + 0.01) { const q = superheat(pb, T3); s3 = { p: pb, T: T3, h: q.h, s: q.s, x: 1 }; } else s3 = { p: pb, T: sb.T, h: sb.hg, s: sb.sg, x: 1 };
    const e4 = isentropic(s3.s, pc), h4s = e4.h, h4 = s3.h - etaT * (s3.h - h4s);
    let x4, T4 = sc.T, s4;
    if (h4 <= sc.hg) { x4 = (h4 - sc.hf) / sc.hfg; s4 = sc.sf + x4 * sc.sfg; } else { x4 = 1; let lo = sc.T, hi = 600; for (let it = 0; it < 80; it++) { const mid = 0.5 * (lo + hi); if (superheat(pc, mid).h < h4) lo = mid; else hi = mid; } T4 = 0.5 * (lo + hi); s4 = superheat(pc, T4).s; }
    const wt = s3.h - h4, qin = s3.h - h2, qout = h4 - s1.h, wnet = wt - wp, eta = wnet / qin;
    const Tc = sc.T + 273.15, Th = s3.T + 273.15, etaC = 1 - Tc / Th;
    const sGenTurb = s4 - s3.s;                                                         // кДж/(кг·К) ≥ 0
    return { st: { 1: s1, 2: s2, 3: s3, 4: { p: pc, T: T4, h: h4, s: s4, x: x4, hs: h4s, xs: e4.x } },
      wt, wp, qin, qout, wnet, eta, etaC, steamRate: 3600 / wnet, sGenTurb, Tsatb: sb.T, Tsatc: sc.T, hf2: h2, qLatent: sb.hfg, x4 };
  }
  /* Ранкин циклі T–s диаграммасы үшін қаныққан күмбез (сызықтар), p қадамымен */
  function dome(n = 60) {
    const L = [], Vv = []; for (let i = 0; i < n; i++) { const p = 0.001 * Math.pow(22.064 / 0.001, i / (n - 1)), s = sat(Math.min(p, 20)); L.push([s.sf, s.T]); Vv.push([s.sg, s.T]); }
    return { liquid: L, vapor: Vv };
  }
  /* Карно шегі */
  const carnot = (Th, Tc) => 1 - Tc / Th;
  return { Rs, geom, wiebe, dwiebe, DEF, ice, SAT, SC, SH, SHP, sat, superheat, isentropic, rankine, dome, carnot };
});
