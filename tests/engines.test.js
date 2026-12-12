/* Жылу қозғалтқыштары: иінді-шатунды механизм, 4 тактілі цикл, Ранкин бу циклі: node tests/engines.test.js */
const E = require('../js/physics/engines.js');
let fail = 0, ok = 0;
function near(name, got, want, tol, abs = false) { const err = abs ? Math.abs(got - want) : Math.abs(got - want) / (Math.abs(want) || 1), pass = err <= tol; pass ? ok++ : fail++; console.log(`${pass ? 'OK  ' : 'FAIL'} ${name}: алынған=${got.toPrecision(7)} күтілген=${want.toPrecision(7)} қате=${err.toExponential(2)}`); }
function check(name, cond, info = '') { cond ? ok++ : fail++; console.log(`${cond ? 'OK  ' : 'FAIL'} ${name} ${info}`); }

/* ---------- 1. Иінді-шатунды механизм ---------- */
const o0 = Object.assign({}, E.DEF), g = E.geom(o0), Vd = Math.PI * o0.bore ** 2 / 4 * o0.stroke;
near('Vd = π D²/4 · S', g.Vd, Vd, 1e-12);
near('V(ЖӨН) = V_c = V_d/(r−1)', g.V(0), Vd / (o0.rc - 1), 1e-12);
near('V(ТӨН) = V_c + V_d', g.V(180), Vd / (o0.rc - 1) + Vd, 1e-12);
near('Сығу дәрежесі r = V(ТӨН)/V(ЖӨН)', g.V(180) / g.V(0), o0.rc, 1e-12);
near('Поршень жүрісі = 2r = S', g.x(0) - g.x(180), o0.stroke, 1e-12);
for (const th of [10, 37, 90, 133, 200, 271, 340]) {
  const h = 1e-5, num = (g.V(th + h) - g.V(th - h)) / (2 * h * Math.PI / 180);
  near(`dV/dθ аналитика ↔ сандық, θ=${th}°`, g.dVdth(th), num, 2e-6);
}
/* поршеньнің орташа жылдамдығы 2·S·n: ∫|dx/dt| dt */
{ let L = 0, n = 36000; for (let k = 0; k < n; k++) { const a = g.x(k * 360 / n % 360), b = g.x((k + 1) * 360 / n % 360); L += Math.abs(b - a); } near('Бір айналымда поршень жолы = 2S', L, 2 * o0.stroke, 1e-6); }
/* шатун ұзындығы шексіз → синус заңы: V = V_c + (V_d/2)(1 − cosθ) */
{ const gi = E.geom(Object.assign({}, o0, { rod: 1e6 })); for (const th of [30, 90, 150]) near(`l→∞: V(θ) = Vc + Vd/2 (1−cosθ), θ=${th}°`, gi.V(th), gi.Vc + gi.Vd / 2 * (1 - Math.cos(th * Math.PI / 180)), 1e-6); }

/* ---------- 2. Вибе жану заңы ---------- */
near('Вибе: x_b(басы) = 0', E.wiebe(0, 0, 50), 0, 1e-12, true);
near('Вибе: x_b(соңы) = 1', E.wiebe(60, 0, 50), 1, 1e-12, true);
near('Вибе: x_b(ортасы) = (1−e^(−a/8))/(1−e^(−a))', E.wiebe(25, 0, 50), (1 - Math.exp(-6.908 / 8)) / (1 - Math.exp(-6.908)), 1e-12);
{ let s = 0; for (let t = 0; t < 50; t += 0.001) s += E.dwiebe(t + 0.0005, 0, 50) * 0.001; near('∫dx_b/dθ dθ = x_b(соңы)', s, E.wiebe(50, 0, 50), 1e-6); }

/* ---------- 3. Идеал Отто: лезде жану, ТӨН-да ашылу ---------- */
const ideal = { ivc: 540, evo: 180, spark: 0, burn: 0.2, blow: 0.2, pIn: 1e5, pEx: 1e5, step: 0.05 };
for (const [rc, gam] of [[8, 1.4], [10, 1.35], [12, 1.3]]) {
  const r = E.ice(Object.assign({}, ideal, { rc, gamma: gam, qm: 1200e3 }));
  near(`Идеал Отто (r=${rc}, γ=${gam}): η_сандық = 1 − r^(1−γ)`, r.eta, 1 - Math.pow(rc, 1 - gam), 6e-3);
  near(`  p·V^γ тұрақты сығуда (p_ЖӨН/p₀ = r^γ)`, r.p[Math.round((720 - 0.2) / 0.05)] / 1e5, Math.pow(rc, gam), 2e-3);
  const T3 = r.Tmax, T2 = 300 * Math.pow(rc, gam - 1), dT = 1200e3 / (287.05 / (gam - 1));
  near(`  T_max = T₂ + q/c_v`, T3, T2 + dT, 2e-3);
  check('  энергия: W = Q_кіру − Q_шығу, Q_шығу = c_v m (T₄ − T₁) ≥ 0', r.Qin - r.W > 0);
}
/* ---------- 4. Нақты циклдің физикалық дұрыстығы ---------- */
const real = E.ice({});
check('Нақты цикл: η_нақты < η_Отто (кеш жану, ерте ашылу)', real.eta < real.etaOtto && real.eta > 0.25, `η=${real.eta.toFixed(3)} η_Отто=${real.etaOtto.toFixed(3)}`);
near('W_таза = W_жұмыс-сығу-кеңею + сорғы', real.W, real.Wgross + real.Wpump, 1e-9);
check('Сорғы жұмысы (сору/шығару) толық жүктемеде кішкентай, p_ex > p_in → теріс', real.Wpump < 0 && Math.abs(real.Wpump) < 0.05 * real.W);
near('Орташа индикаторлық қысым = W/V_d', real.imep, real.W / real.g.Vd, 1e-12);
near('Қуат = W·n/2 (4 такт)', real.power, real.W * 3000 / 120, 1e-12);
near('Момент M = W/(4π)', real.torque, real.W / (4 * Math.PI), 1e-12);
near('P = M·ω (қуат = момент × бұрыштық жылдамдық)', real.torque * 3000 * 2 * Math.PI / 60, real.power, 1e-12);
near('Поршеньнің орташа жылдамдығы 2Sn', real.vMean, 2 * 0.086 * 3000 / 60, 1e-12);
check('p_max ЖӨН-нан кейін (≈10–20° ЖӨН-нан кейін)', real.angPmax > 5 && real.angPmax < 30, `θ=${real.angPmax}°`);
check('Сығу басында p ≈ p_in, ортасында өседі', real.p[Math.round(581 / 0.5)] > 0.9e5 && real.p[Math.round(581 / 0.5)] < 1.2e5);
/* энергия балансы: газға берілген жылу = W + шығатын газ энтальпиясының өсімі (ЭОН-да) */
{ const gm = 1.35, cv = 287.05 / (gm - 1), Tevo = real.Tevo, dUout = real.m * cv * (Tevo - 300), Wcl = real.Wcomp + real.Wexp; near('Жабық аймақ: Q_кіру = ΔU + W_жабық', real.Qin, real.m * cv * (Tevo - 300) + (real.Wexp + real.Wcomp) + 0 * dUout, 1.5e-2); }
/* жүктеме: q артса, W сызықты артады */
{ const a = E.ice({ qm: 700e3 }), b = E.ice({ qm: 1400e3 }); near('W ∝ q (екі есе отын → ≈ екі есе жұмыс)', b.W / a.W, 2, 0.06); }
/* r артса η артады */
{ let prev = 0, mono = true; for (const rc of [6, 8, 10, 12, 14]) { const e = E.ice({ rc }).eta; if (e <= prev) mono = false; prev = e; } check('r артса η монотонды артады', mono); }
/* дроссель: p_in кемісе, сорғы жұмысы теріс және артады */
{ const a = E.ice({ pIn: 1e5 }), b = E.ice({ pIn: 0.4e5 }); check('Дроссельдеу сорғы шығынын арттырады (|W_сорғы| өседі)', Math.abs(b.Wpump) > 5 * Math.abs(a.Wpump)); check('Дроссельдеу η-ны төмендетеді', b.eta < a.eta); }
/* ерте оталдыру: тым ерте/кеш болса W кемиді (оңтайлы бұрыш бар) */
{ const Ws = [-5, 10, 25, 40, 60].map((sa) => E.ice({ spark: sa }).W); const i = Ws.indexOf(Math.max(...Ws)); check('Оталдыру бұрышында оңтайлы мән бар (шеткі емес)', i > 0 && i < Ws.length - 1, `W(sa)=${Ws.map((w) => w.toFixed(0)).join(', ')}`); }

/* ---------- 5. Су буы кестесі: деректердің ішкі сәйкестігі ---------- */
const C = E.SC;
for (const row of E.SAT) {
  const T = row[C.T] + 273.15;
  near(`hfg = T·sfg, p=${row[0]} МПа`, row[C.hfg], T * row[C.sfg], 4e-3);
  near(`hg = hf + hfg`, row[C.hg], row[C.hf] + row[C.hfg], 2e-3);
  near(`sg = sf + sfg`, row[C.sg], row[C.sf] + row[C.sfg], 1e-3);
}
/* Клапейрон–Клаузиус: dp/dT = hfg/(T·vfg) */
for (let i = 3; i < E.SAT.length - 3; i += 4) {
  const a = E.SAT[i - 1], b = E.SAT[i + 1], m = E.SAT[i], dpdT = (b[0] - a[0]) * 1e3 / ((b[C.T] - a[C.T])), cl = m[C.hfg] / ((m[C.T] + 273.15) * (m[C.vg] - m[C.vf]));
  near(`Клапейрон: dp/dT, p=${m[0]} МПа`, dpdT, cl, 0.04);
}
/* изобара бойымен dh = T ds */
for (const pg of E.SHP) {
  const r = E.SH[pg];
  for (let i = 1; i < r.length; i++) { const dh = r[i][1] - r[i - 1][1], ds = r[i][2] - r[i - 1][2], Tm = (r[i][0] + r[i - 1][0]) / 2 + 273.15; near(`dh/ds = T (изобара ${pg} МПа, ${r[i - 1][0]}→${r[i][0]} °C)`, dh / ds, Tm, 0.012); }
}
/* ---------- 6. Интерполяция: жасырын нүктелерді қалпына келтіру ---------- */
{ const a = E.SAT[11], interp = (() => { const lo = E.SAT[10], hi = E.SAT[12], t = Math.log(a[0] / lo[0]) / Math.log(hi[0] / lo[0]); return { T: lo[1] + (hi[1] - lo[1]) * t, hg: lo[6] + (hi[6] - lo[6]) * t }; })(); near('ln p интерполяциясы: 0.1 МПа Tsat (0.08 және 0.12-ден)', interp.T, a[1], 2e-3); near('  hg', interp.hg, a[6], 1e-3); }
{ const s = E.sat(0.075); near('sat(75 кПа): T = 91.8 °C', s.T, 91.76, 3e-3); near('  hf = 384.4', s.hf, 384.44, 4e-3); near('  hfg = 2278', s.hfg, 2278.0, 4e-3); near('  sf+x·sfg түйісу (hfg = T sfg)', s.hfg, (s.T + 273.15) * s.sfg, 6e-3); }
/* Үшінші жақты кесте мәндері (тәуелсіз): 2 МПа 400 °C: h=3247.6, s=7.1271; 5 МПа 400 °C: 3195.7, 6.6459; 6 МПа 500 °C: 3423.1, 6.8803 */
for (const [p, T, h, s] of [[2, 400, 3247.6, 7.1271], [5, 400, 3195.7, 6.6459], [6, 500, 3423.1, 6.8803]]) { const q = E.superheat(p, T); near(`аса қызған бу ${p} МПа ${T} °C: h`, q.h, h, 4e-3); near(`  s`, q.s, s, 4e-3); }
near('Кесте торында дәл: 10 МПа 500 °C h', E.superheat(10, 500).h, 3375.1, 1e-12); near('  s', E.superheat(10, 500).s, 6.600, 1e-12);
/* ---------- 7. Ранкин циклі ---------- */
{ const r = E.rankine(10, 500, 0.01);
  near('Ранкин 10 МПа/500 °C → 10 кПа: x₄ (қолмен: s₃ = 6.600)', r.x4, (6.600 - 0.6492) / 7.4996, 1e-6);
  near('  w_турбина = h₃ − h₄ = 3375.1 − (191.8 + x₄·2392.1)', r.wt, 3375.1 - (191.8 + (6.600 - 0.6492) / 7.4996 * 2392.1), 1e-6);
  near('  w_сорғы = v·Δp = 0.001010·(10 − 0.01)·1000', r.wp, 0.00101 * 9.99 * 1000, 1e-6);
  near('  η ≈ 40.2 %', r.eta, 0.4018, 6e-3);
  check('  η < η_Карно (T₃, T₁)', r.eta < r.etaC, `η=${r.eta.toFixed(4)} η_C=${r.etaC.toFixed(4)}`);
  near('  q_кіру − q_шығу = w_таза (1-заң)', r.qin - r.qout, r.wnet, 1e-12);
  near('  изоэнтроптық: s₄ = s₃', r.st[4].s, r.st[3].s, 1e-9);
  near('  бу шығыны: 3600/w_таза кг/кВт·сағ', r.steamRate, 3600 / r.wnet, 1e-12); }
{ const r = E.rankine(15, 600, 0.01); near('Ранкин 15 МПа/600 °C → 10 кПа: η ≈ 43 % (оқулық мысалы)', r.eta, 0.43, 0.012); check('  x₄ ≈ 0.80', Math.abs(r.x4 - 0.804) < 0.01, `x₄=${r.x4.toFixed(4)}`); }
{ const r = E.rankine(3, 350, 0.075); near('Ранкин 3 МПа/350 °C → 75 кПа: η ≈ 26 % (Ценгел 10-1)', r.eta, 0.2603, 0.02); near('  x₄ = 0.886', r.x4, 0.8858, 0.01); }
/* қысым, температура әсері */
{ let ok1 = true, prev = 0; for (const T3 of [400, 450, 500, 550, 600]) { const e = E.rankine(10, T3, 0.01).eta; if (e <= prev) ok1 = false; prev = e; } check('Аса қыздыру T₃ артса η артады', ok1);
  ok1 = true; prev = 1; for (const pc of [0.005, 0.01, 0.02, 0.05, 0.1]) { const e = E.rankine(10, 500, pc).eta; if (e >= prev) ok1 = false; prev = e; } check('Конденсатор қысымы артса η кемиді', ok1);
  ok1 = true; prev = 0; for (const pb of [2, 4, 6, 10, 14]) { const e = E.rankine(pb, 500, 0.01).eta; if (e <= prev) ok1 = false; prev = e; } check('Қазан қысымы артса η артады (T₃ = const)', ok1);
  ok1 = true; prev = 0; for (const pb of [2, 4, 6, 10, 14]) { const x = E.rankine(pb, 450, 0.01).x4; if (pb > 2 && x >= prev) ok1 = false; prev = x; } check('Қысым артса бу ылғалдырақ (x₄ кемиді) — оқулықтағы мәселе', ok1); }
/* турбинаның нақты ПӘК-і */
{ const a = E.rankine(10, 500, 0.01, 1), b = E.rankine(10, 500, 0.01, 0.85); near('Нақты турбина: w_t = η_t · w_t,изоэнтр', b.wt, 0.85 * a.wt, 1e-9); check('  η кемиді, x₄ артады, энтропия өндірілді s₄ > s₃', b.eta < a.eta && b.x4 > a.x4 && b.sGenTurb > 0); near('  идеалда s₄ − s₃ = 0', a.sGenTurb, 0, 1e-6, true); }
/* Ранкин циклі үшін Карно: орташа T-ге негізделген η = 1 − T_c Δs/q_кіру */
{ const r = E.rankine(10, 500, 0.01), Tc = r.st[1].T + 273.15, ds = r.st[3].s - r.st[2].s, eta = 1 - Tc * ds / r.qin * (r.qout / (Tc * (r.st[4].s - r.st[1].s)));
  near('Энтропия: q_шығу = T_c(s₄ − s₁) (изотермалық конденсация)', r.qout, Tc * (r.st[4].s - r.st[1].s), 8e-3);
  near('Энтропия: q_кіру = ∫T ds ≥ T_c·Δs', r.qin / (Tc * (r.st[3].s - r.st[2].s)) > 1 ? 1 : 0, 1, 1e-12); }
/* күмбез */
{ const d = E.dome(40); check('Күмбез: сұйық сызықтағы s өседі, бу сызығы төмендейді (T артса)', d.liquid[39][0] > d.liquid[0][0] && d.vapor[39][0] < d.vapor[0][0]); near('Күмбез шыңы ~критикалық нүктеге (≈ 366 °C, 20 МПа)', d.liquid[39][1], 365.8, 1e-9); }
near('Карно: 1 − Tc/Th', E.carnot(800, 300), 0.625, 1e-12);
console.log(`\nЖАЛПЫ: ${ok} өтті, ${fail} құлады`);
process.exit(fail ? 1 : 0);
