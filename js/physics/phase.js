/* Агрегаттық күй өзгерістері (таза математика, DOM жоқ):
   1) энтальпия моделі: мұз → су → бу (балқу λ, булану L, жылу сыйымдылықтар), қыздыру/суыту қисығы, жоғалту;
   2) мұз + су қоспасы (жылулық баланс) және динамикасы;
   3) қаныққан бу қысымы (Антуан), қайнау температурасы мен қысым/биіктік, Клапейрон–Клаузиус;
   4) ылғалдылық: абсолют/салыстырмалы, шық нүктесі, конденсация;
   5) судың фазалық диаграммасы (p–T): үштік және сыни нүкте, сублимация/балқу/булану қисықтары. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else { root.PL = root.PL || {}; root.PL.X_phase = factory(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const W = { cs: 2100, cl: 4186, cg: 2010, lf: 3.34e5, lv: 2.26e6, Tm: 0, Tb: 100, rhoI: 917, rhoW: 1000 };
  const RV = 461.5, MW = 0.018015, R = 8.314462;                                       // R_v = R/M (Дж/(кг·К)), M (кг/моль)
  const PT = { T: 273.16, p: 611.657 }, PC = { T: 647.096, p: 22.064e6 };              // үштік және сыни нүкте
  const P0 = 101325, MMHG = 133.322;

  /* ================= 1. ЭНТАЛЬПИЯ ================= */
  /* меншікті энтальпия h(T, күй), Дж/кг; h = 0 — 0 °C суы. Параметр Tb — қайнау температурасы (қысымға тәуелді). */
  function hBoundaries(Tb) { const hI0 = -W.lf, hW0 = 0, hW1 = W.cl * Tb, hG0 = hW1 + W.lv; return { hI0, hW0, hW1, hG0 }; }
  function hOf(T, phase, x = 0, Tb = 100) {                                            // phase: 'ice'|'water'|'steam'|'melt'(x: еріген үлес)|'boil'(x: буланған үлес)
    const b = hBoundaries(Tb);
    if (phase === 'ice') return -W.lf + W.cs * T; if (phase === 'water') return W.cl * T; if (phase === 'steam') return b.hG0 + W.cg * (T - Tb);
    if (phase === 'melt') return -W.lf * (1 - x); return b.hW1 + W.lv * x;
  }
  function stateOf(h, Tb = 100) {                                                      // h → { T, phase, x }
    const b = hBoundaries(Tb);
    if (h < b.hI0) return { T: (h - b.hI0) / W.cs, phase: 'ice', x: 0 };
    if (h < b.hW0) return { T: 0, phase: 'melt', x: 1 - (-h) / W.lf };
    if (h < b.hW1) return { T: h / W.cl, phase: 'water', x: 0 };
    if (h < b.hG0) return { T: Tb, phase: 'boil', x: (h - b.hW1) / W.lv };
    return { T: Tb + (h - b.hG0) / W.cg, phase: 'steam', x: 1 };
  }
  /* жоғалтусыз қыздыру: тұрақты қуат P (Вт), масса m: уақыт t(T,…) және толық қисық */
  function heatingTimes(m, P, T0, Tend, Tb = 100) {                                    // T0<0 мұз бастапқы, Tend>Tb бу
    const t1 = m * W.cs * (0 - T0) / P, t2 = t1 + m * W.lf / P, t3 = t2 + m * W.cl * Tb / P, t4 = t3 + m * W.lv / P, t5 = t4 + m * W.cg * (Tend - Tb) / P; return { t1, t2, t3, t4, t5 };
  }
  const totalHeat = (m, T0, Tend, Tb = 100) => m * (hOf(Tend, 'steam', 1, Tb) - hOf(T0, 'ice', 0, Tb));
  /* энтальпия сақталуы бойынша интегралдау: m·dh/dt = P − g(T − Tₐ) (RK2, бөлшек қадамдар) */
  function createSample(m, T0, phase, Tb = 100) { return { m, H: m * hOf(T0, phase || 'ice', 0, Tb), t: 0, Tb, lost: 0, Win: 0 }; }
  function sampleState(s) { return stateOf(s.H / s.m, s.Tb); }
  function sampleStep(s, dt, P, g, Ta) {
    const f = (H) => { const T = stateOf(H / s.m, s.Tb).T; return P - g * (T - Ta); }, k1 = f(s.H), k2 = f(s.H + 0.5 * dt * k1), dH = dt * k2;
    const T = stateOf(s.H / s.m, s.Tb).T; s.Win += P * dt; s.lost += P * dt - dH; s.H += dH; s.t += dt; return s;
  }

  /* ================= 2. МҰЗ + СУ ================= */
  function mixIceWater(mi, Ti, mw, Tw) {
    const H = mi * hOf(Ti, 'ice') + mw * W.cl * Tw, st = stateOf(H / (mi + mw)), M = mi + mw;
    const iceLeft = st.phase === 'ice' ? mi + mw : st.phase === 'melt' ? M * (1 - st.x) : 0;
    return { T: st.T, phase: st.phase, iceLeft, meltedFrom: mi - Math.min(mi, iceLeft) };
  }
  /* динамика: су бассейні (m_p, H_p = m_p c T) + мұз (m_i, T_i немесе балқу); G — жылу өткізгіштік мұз↔су (Вт/К).
     бассейннен шыққан Q мұзды қыздырады (T_i<0) немесе балқытады (T_i=0): dm = Q/λ, ал еріген су 0 °C-та бассейнге қосылады. */
  function iceWaterInit(mi, Ti, mw, Tw) { return { mi, Ti, mp: mw, Hp: mw * W.cl * Tw, t: 0, melted: 0 }; }
  function iceWaterStep(s, dt, G) {
    s.t += dt; if (s.mi <= 1e-12) return s;
    const Tp = s.Hp / (s.mp * W.cl); if (Tp <= 0) return s;                         // бассейн 0 °C-та: жылу ағыны жоқ (қату ескерілмейді)
    let Q = Math.min(G * (Tp - Math.min(s.Ti, 0)) * dt, s.Hp); s.Hp -= Q;           // бассейн берген жылу
    if (s.Ti < 0) { const need = s.mi * W.cs * (0 - s.Ti); if (Q <= need) { s.Ti += Q / (s.mi * W.cs); return s; } Q -= need; s.Ti = 0; }
    const dm = Math.min(s.mi, Q / W.lf); s.mi -= dm; s.mp += dm; s.melted += dm;       // еріген су 0 °C-та бассейнге қосылады (h = 0)
    if (dm < Q / W.lf - 1e-15) s.Hp += Q - dm * W.lf;                                  // мұз таусылса, артық жылу бассейнге қайтады
    return s;
  }
  const iceWaterT = (s) => s.Hp / (s.mp * W.cl);

  /* ================= 3. ҚАНЫҚҚАН БУ ҚЫСЫМЫ, ҚАЙНАУ ================= */
  /* Вагнер–Прусс (IAPWS-95 қаныққан қисығына жуық, қате < 0,02 %); T — °C. Антуан теңдеуінен дәлірек (100 °C-та 0,56 % айырма болатын) */
  function pVap(Tc) { const T = Tc + 273.15, t = Math.max(1 - T / PC.T, 0), a = [-7.85951783, 1.84408259, -11.7866497, 22.6807411, -15.9618719, 1.80122502];
    return PC.p * Math.exp((PC.T / T) * (a[0] * t + a[1] * Math.pow(t, 1.5) + a[2] * Math.pow(t, 3) + a[3] * Math.pow(t, 3.5) + a[4] * Math.pow(t, 4) + a[5] * Math.pow(t, 7.5))); }
  function tBoil(p) { let lo = 1, hi = 373; for (let i = 0; i < 80; i++) { const m = 0.5 * (lo + hi); if (pVap(m) < p) lo = m; else hi = m; } return 0.5 * (lo + hi); }
  const pAlt = (h) => P0 * Math.pow(1 - 2.25577e-5 * h, 5.25588);                    // халықаралық стандартты атмосфера, h — м
  const dpdTvap = (Tc) => (pVap(Tc + 0.01) - pVap(Tc - 0.01)) / 0.02;                  // dp/dT, Па/К (орталық айырым)
  const lvOf = (Tc) => 2.501e6 - 2370 * Tc;                                            // булану жылуы T-ға тәуелді (жуық), Дж/кг
  /* Клапейрон–Клаузиус: dp/dT = L/(T·Δv), Δv = v_г − v_с, v_г = RT/p (идеал газ) */
  const clapeyronSlope = (L, T, vg, vl) => L / (T * (vg - vl));

  /* ================= 4. ЫЛҒАЛДЫЛЫҚ ================= */
  const rhoVsat = (Tc) => pVap(Tc) * MW / (R * (Tc + 273.15));                         // қаныққан будың тығыздығы, кг/м³
  const absHumidity = (Tc, phi) => phi * rhoVsat(Tc);
  const relHumidity = (Tc, rhov) => rhov / rhoVsat(Tc);
  function dewPoint(Tc, phi) { const e = phi * pVap(Tc); let lo = -40, hi = 120; for (let i = 0; i < 80; i++) { const m = 0.5 * (lo + hi); if (pVap(m) < e) lo = m; else hi = m; } return 0.5 * (lo + hi); }
  const condensed = (Tc, phi, Tcool) => Math.max(0, absHumidity(Tc, phi) - rhoVsat(Tcool));       // кг/м³ (суытқанда)

  /* ================= 5. ФАЗАЛЫҚ ДИАГРАММА (p–T) ================= */
  const LS = 2.834e6;
  const dpMelt = () => W.lf / (273.15 * (1 / W.rhoW - 1 / W.rhoI));
  const pSub = (T) => PT.p * Math.exp(-(LS / RV) * (1 / T - 1 / PT.T));
  const pMelt = (T) => PT.p + dpMelt() * (T - PT.T);                                    // сызықты жуықтау (Ih мұзы, шамамен 200 МПа-ға дейін)
  const tMelt = (p) => PT.T + (p - PT.p) / dpMelt();
  const pVapK = (T) => (T >= PT.T ? pVap(T - 273.15) : NaN);
  function phaseAt(T, p) {                                                              // T — К, p — Па
    if (T >= PC.T && p >= PC.p) return 'super';
    if (T < PT.T) return p > pSub(T) ? (p > pMelt(T) ? 'liquid' : 'solid') : 'gas';       // T<T_t: p>p_melt(T) ⇒ мұз-ға қатысты тек жоғары қысымда су
    if (p >= PT.p && T < tMelt(p)) return 'solid';
    if (p >= pVapK(Math.min(T, PC.T))) return 'liquid';
    return 'gas';
  }
  return { W, PT, PC, RV, MW, R, hOf, stateOf, heatingTimes, totalHeat, createSample, sampleState, sampleStep, mixIceWater, iceWaterInit, iceWaterStep, iceWaterT, pVap, tBoil, pAlt, dpdTvap, lvOf, clapeyronSlope, rhoVsat, absHumidity, relHumidity, dewPoint, condensed, pSub, pMelt, tMelt, dpMelt, pVapK, phaseAt, P0 };
});
