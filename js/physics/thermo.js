/* Термодинамиканың заңдары (таза математика, DOM жоқ):
   1-заң Q = ΔU + W (идеал газ, еркіндік дәрежесі i); процестер: изотерма, изобара, изохора, адиабата (pV^γ = const);
   циклдер: Карно, Отто, Дизель, тік төртбұрыш; ПӘК, цикл ауданы = жұмыс, ΔS = ∫dQ/T;
   2-заң: қайтымсыздық — жылу өткізу кезіндегі энтропия өсімі, газдың бос кеңеюі (S = k ln W). */
(function (root, factory) {
  const P = factory();
  if (typeof module === 'object' && module.exports) module.exports = P; else { root.PL = root.PL || {}; root.PL.X_thermo = P; }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const KB = 1.380649e-23, NA = 6.02214076e23, R = KB * NA;
  const gamma = (i) => (i + 2) / i, cv = (i) => 0.5 * i * R, cp = (i) => 0.5 * (i + 2) * R;
  const state = (nu, T, V) => ({ nu, T, V, p: (nu * R * T) / V });
  /* kind: 'T' изотерма (x=V₂), 'p' изобара (x=T₂), 'V' изохора (x=T₂), 'Q' адиабата (x=V₂) */
  function proc(kind, s, x, i) {
    if (kind === 'T') return state(s.nu, s.T, x);
    if (kind === 'p') return state(s.nu, x, (s.V * x) / s.T);
    if (kind === 'V') return state(s.nu, x, s.V);
    return state(s.nu, s.T * Math.pow(s.V / x, gamma(i) - 1), x);
  }
  const dSstate = (i, s, s2) => s.nu * cv(i) * Math.log(s2.T / s.T) + s.nu * R * Math.log(s2.V / s.V);   // күй функциясы
  function leg(kind, s, x, i) {                                                    // бір процестің энергетикалық баланы
    const s2 = proc(kind, s, x, i); let W;
    if (kind === 'T') W = s.nu * R * s.T * Math.log(s2.V / s.V); else if (kind === 'p') W = s.p * (s2.V - s.V); else if (kind === 'V') W = 0; else W = s.nu * cv(i) * (s.T - s2.T);
    const dU = s.nu * cv(i) * (s2.T - s.T), Q = dU + W, dS = dSstate(i, s, s2);
    return { kind, s1: s, s2, W, dU, Q, dS };
  }
  function path(kind, s, x, i, n = 80) {                                           // процесс бойымен күйлер
    const a = kind === 'T' || kind === 'Q' ? s.V : s.T, out = [];
    for (let k = 0; k <= n; k++) { const v = a + ((x - a) * k) / n; out.push(proc(kind, s, v, i)); } return out;
  }
  const workNum = (pts) => { let w = 0; for (let k = 1; k < pts.length; k++) w += 0.5 * (pts[k].p + pts[k - 1].p) * (pts[k].V - pts[k - 1].V); return w; };
  function entropyNum(kind, s, x, i, n = 4000) {                                   // ∫dQ/T, dQ = dU + p dV
    const pts = path(kind, s, x, i, n); let S = 0; for (let k = 1; k < pts.length; k++) { const a = pts[k - 1], b = pts[k], Tm = 0.5 * (a.T + b.T), dU = s.nu * cv(i) * (b.T - a.T), dW = 0.5 * (a.p + b.p) * (b.V - a.V); S += (dU + dW) / Tm; } return S;
  }
  /* ---- циклдер ---- */
  function build(legsDef, s0, i) {
    const legs = []; let s = s0;
    for (const [kind, x] of legsDef) { const L = leg(kind, s, x, i); L.pts = path(kind, s, x, i, 90); legs.push(L); s = L.s2; }
    let Qin = 0, Qout = 0, W = 0, dU = 0, dS = 0, Tmax = 0, Tmin = Infinity; const all = [];
    for (const L of legs) { if (L.Q > 0) Qin += L.Q; else Qout += L.Q; W += L.W; dU += L.dU; dS += L.dS; L.pts.forEach((q) => { Tmax = Math.max(Tmax, q.T); Tmin = Math.min(Tmin, q.T); all.push(q); }); }
    let area = 0; for (let k = 0; k < all.length; k++) { const a = all[k], b = all[(k + 1) % all.length]; area += a.V * b.p - b.V * a.p; } area = 0.5 * area;   // шнур формуласы (∮p dV)
    return { legs, Qin, Qout, W, dU, dS, eta: Qin > 0 ? W / Qin : 0, etaC: 1 - Tmin / Tmax, Tmax, Tmin, area: -area, closure: Math.abs(s.T - s0.T) / s0.T + Math.abs(s.V - s0.V) / s0.V, end: s };
  }
  function cycle(kind, o, i) {
    const g = gamma(i);
    if (kind === 'carnot') {                                                      // Th, Tc, V1, rV = V₂/V₁, nu
      const s1 = state(o.nu, o.Th, o.V1), V2 = o.V1 * o.rV, k = Math.pow(o.Th / o.Tc, 1 / (g - 1)), V3 = V2 * k, V4 = o.V1 * k;
      return build([['T', V2], ['Q', V3], ['T', V4], ['Q', o.V1]], s1, i);
    }
    if (kind === 'otto') {                                                        // T1, V1 (төменгі өлі нүкте), r = V₁/V₂, T3
      const s1 = state(o.nu, o.T1, o.V1), V2 = o.V1 / o.r;
      return build([['Q', V2], ['V', o.T3], ['Q', o.V1], ['V', o.T1]], s1, i);
    }
    if (kind === 'diesel') {                                                      // T1, V1, r, rc = V₃/V₂
      const s1 = state(o.nu, o.T1, o.V1), V2 = o.V1 / o.r, T2 = o.T1 * Math.pow(o.r, g - 1), T3 = T2 * o.rc;
      return build([['Q', V2], ['p', T3], ['Q', o.V1], ['V', o.T1]], s1, i);
    }
    /* тік төртбұрыш: 1→2 изохора (p×rp), 2→3 изобара (V×rV), 3→4 изохора (p төмен), 4→1 изобара */
    const s1 = state(o.nu, o.T1, o.V1), T2 = o.T1 * o.rp, T3 = T2 * o.rV, T4 = o.T1 * o.rV;
    return build([['V', T2], ['p', T3], ['V', T4], ['p', o.T1]], s1, i);
  }
  /* ---- 2-заң: жылу өткізу ---- */
  function conduction(m1, T1, m2, T2, c = 4186) {                                  // екі дене жылу алмасады
    const C1 = m1 * c, C2 = m2 * c, Tf = (C1 * T1 + C2 * T2) / (C1 + C2), K = Math.abs(T1 - T2) * 0 + 1;
    const dSTotal = C1 * Math.log(Tf / T1) + C2 * Math.log(Tf / T2), Q = C1 * (T1 - Tf);
    return { C1, C2, Tf, Q, dS1: C1 * Math.log(Tf / T1), dS2: C2 * Math.log(Tf / T2), dS: dSTotal };
  }
  function conductionStep(s, dt, G) {                                              // s = {T1,T2,C1,C2,S,Q}; ньютондық жылу өтуі, G — Вт/К
    const q = G * (s.T1 - s.T2), Q = q * dt; s.S += Q / s.T2 - Q / s.T1;           // S_жалпы өсімі: Q/T_суық − Q/T_ыстық
    s.T1 -= Q / s.C1; s.T2 += Q / s.C2; s.Q += Q; s.t += dt; return s;
  }
  /* ---- S = k ln W: бөлшектердің сол/оң жақта таралуы ---- */
  function lnC(N, n) { let s = 0; for (let k = 1; k <= n; k++) s += Math.log((N - n + k) / k); return s; }   // ln C(N,n)
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function createBox(N, seed) {                                                    // серпімді қабырғалар, бөлшектер өзара әрекеттеспейді
    const r = rng(seed), x = new Float64Array(N), v = new Float64Array(N); for (let k = 0; k < N; k++) { x[k] = r() * 0.5; v[k] = (0.4 + r() * 1.2) * (r() < 0.5 ? -1 : 1); }
    return { N, x, v, t: 0, wall: 0.5, rand: r };
  }
  function boxStep(b, dt, partition) {                                              // перегородка қойылса, әр бөлшек өз жартысында қалады
    for (let k = 0; k < b.N; k++) {
      let x = b.x[k] + b.v[k] * dt, lo = 0, hi = 1; if (partition) { if (b.x[k] < b.wall) hi = b.wall; else lo = b.wall; }
      for (let n = 0; n < 6; n++) { if (x < lo) { x = 2 * lo - x; b.v[k] = -b.v[k]; } else if (x > hi) { x = 2 * hi - x; b.v[k] = -b.v[k]; } else break; }
      b.x[k] = x;
    }
    b.t += dt;
  }
  const countLeft = (b) => { let n = 0; for (let k = 0; k < b.N; k++) if (b.x[k] < 0.5) n++; return n; };
  return { KB, NA, R, gamma, cv, cp, state, proc, leg, path, workNum, entropyNum, dSstate, cycle, conduction, conductionStep, lnC, rng, createBox, boxStep, countLeft };
});
