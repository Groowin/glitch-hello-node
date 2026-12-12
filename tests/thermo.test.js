/* Термодинамика: 1-заң, адиабата, энтропия, циклдер (Карно, Отто, Дизель, төртбұрыш), 2-заң: node tests/thermo.test.js */
const T = require('../js/physics/thermo.js');
let fail = 0, ok = 0;
function near(name, got, want, tol, abs = false) { const err = abs ? Math.abs(got - want) : Math.abs(got - want) / (Math.abs(want) || 1), pass = err <= tol; pass ? ok++ : fail++; console.log(`${pass ? 'OK  ' : 'FAIL'} ${name}: алынған=${got.toPrecision(7)} күтілген=${want.toPrecision(7)} қате=${err.toExponential(2)}`); }
function check(name, cond, info = '') { cond ? ok++ : fail++; console.log(`${cond ? 'OK  ' : 'FAIL'} ${name} ${info}`); }
const { R, KB, NA } = T;

/* 1. Процестер, 1-заң */
for (const i of [3, 5, 6]) {
  const g = T.gamma(i), s = T.state(1.5, 320, 0.03);
  near(`γ = (i+2)/i, i=${i}`, g, i === 3 ? 5 / 3 : i === 5 ? 1.4 : 4 / 3, 1e-12);
  for (const [k, x, nm] of [['T', 0.012, 'изотерма сығу'], ['T', 0.09, 'изотерма кеңею'], ['p', 480, 'изобара'], ['V', 150, 'изохора'], ['Q', 0.01, 'адиабата сығу'], ['Q', 0.08, 'адиабата кеңею']]) {
    const L = T.leg(k, s, x, i), pts = T.path(k, s, x, i, 6000);
    near(`i=${i} ${nm}: Q = ΔU + W`, L.Q, L.dU + L.W, 1e-12, true); near(`  W аналитика ↔ ∫p dV сандық`, L.W, T.workNum(pts), 3e-6, Math.abs(L.W) < 1e-6);
    near(`  ΔS формула ↔ ∫dQ/T сандық`, L.dS, T.entropyNum(k, s, x, i, 6000), 3e-6, Math.abs(L.dS) < 1e-6);
    if (k === 'Q') { near('  Q = 0 (адиабата)', L.Q, 0, 1e-9, true); near('  ΔS = 0 (қайтымды адиабата)', L.dS, 0, 1e-12, true); near('  pV^γ = const', L.s2.p * Math.pow(L.s2.V, g), s.p * Math.pow(s.V, g), 1e-12); near('  TV^(γ−1) = const', L.s2.T * Math.pow(L.s2.V, g - 1), s.T * Math.pow(s.V, g - 1), 1e-12); near('  W = (p₁V₁ − p₂V₂)/(γ−1)', L.W, (s.p * s.V - L.s2.p * L.s2.V) / (g - 1), 1e-12); }
    if (k === 'T') near('  изотермада ΔU = 0, Q = W', L.dU, 0, 1e-12, true);
    if (k === 'V') near('  изохорада W = 0, Q = ΔU = νc_vΔT', L.Q, 1.5 * 0.5 * i * R * (150 - 320), 1e-12);
    if (k === 'p') near('  изобарада Q = νc_pΔT', L.Q, 1.5 * 0.5 * (i + 2) * R * (480 - 320), 1e-12);
  }
  /* адиабата изотермадан γ есе тік: dp/dV */
  const V0 = 0.03, h = 1e-7, pa = (V) => T.proc('Q', s, V, i).p, pt = (V) => T.proc('T', s, V, i).p, sa = (pa(V0 + h) - pa(V0 - h)) / (2 * h), st = (pt(V0 + h) - pt(V0 - h)) / (2 * h);
  near(`i=${i}: |dp/dV|_адиабата / |dp/dV|_изотерма = γ`, sa / st, g, 1e-6);
  /* ΔS — күй функциясы: екі жол бір қорытындыға */
  const A = T.leg('T', s, 0.05, i), B = T.leg('V', A.s2, 450, i), C = T.leg('V', s, 450, i), D = T.leg('T', C.s2, 0.05, i);
  near(`i=${i}: ΔS жолға тәуелсіз (T→V ≡ V→T)`, A.dS + B.dS, C.dS + D.dS, 1e-12); near('  ΔU да', A.dU + B.dU, C.dU + D.dU, 1e-12); check('  ал Q мен W жолға тәуелді', Math.abs((A.Q + B.Q) - (C.Q + D.Q)) > 100, `(${(A.Q + B.Q).toFixed(0)} ≠ ${(C.Q + D.Q).toFixed(0)} Дж)`);
}
/* 2. Циклдер */
const i5 = 5, g5 = 1.4;
{ const c = T.cycle('carnot', { nu: 1, Th: 600, Tc: 300, V1: 0.005, rV: 2.5 }, i5);
  near('Карно: η = 1 − T_c/T_h', c.eta, 0.5, 1e-12); near('  W = Q_кіру + Q_шығу', c.W, c.Qin + c.Qout, 1e-12); near('  Q_h = νRT_h ln(V₂/V₁)', c.Qin, R * 600 * Math.log(2.5), 1e-12); near('  |Q_c|/Q_h = T_c/T_h', -c.Qout / c.Qin, 0.5, 1e-12); near('  ΣΔU = 0', c.dU, 0, 1e-9, true); near('  ΣΔS = 0 (қайтымды)', c.dS, 0, 1e-9, true); near('  цикл ауданы (шнур) = W', c.area, c.W, 5e-3); check('  цикл тұйықталады', c.closure < 1e-12); }
for (const r of [6, 8, 10]) { const c = T.cycle('otto', { nu: 1, T1: 300, V1: 0.004, r, T3: 1800 }, i5);
  near(`Отто r=${r}: η = 1 − r^(1−γ)`, c.eta, 1 - Math.pow(r, 1 - g5), 1e-12); near('  ΣΔU = 0', c.dU, 0, 1e-8, true); near('  ΣΔS = 0', c.dS, 0, 1e-9, true); near('  W = ∮p dV (шнур)', c.area, c.W, 5e-3); check('  η < η_Карно(T_max, T_min)', c.eta < c.etaC, `(${c.eta.toFixed(3)} < ${c.etaC.toFixed(3)})`); check('  цикл тұйықталады', c.closure < 1e-9); }
{ const r = 16, rc = 2, c = T.cycle('diesel', { nu: 1, T1: 300, V1: 0.004, r, rc }, i5);
  near('Дизель: η = 1 − (ρ^γ − 1)/(γ r^(γ−1)(ρ − 1))', c.eta, 1 - (Math.pow(rc, g5) - 1) / (g5 * Math.pow(r, g5 - 1) * (rc - 1)), 1e-12); near('  ΣΔU = 0', c.dU, 0, 1e-8, true); near('  ΣΔS = 0', c.dS, 0, 1e-9, true); near('  W = ∮p dV', c.area, c.W, 5e-3); check('  η < η_Карно', c.eta < c.etaC); check('  тұйықталады', c.closure < 1e-9);
  const o = T.cycle('otto', { nu: 1, T1: 300, V1: 0.004, r, T3: 300 * Math.pow(r, g5 - 1) * 2 }, i5); check('  бірдей r-де Отто ПӘК-і Дизельден жоғары (rc>1)', o.eta > c.eta, `(${o.eta.toFixed(3)} > ${c.eta.toFixed(3)})`); }
{ const o = { nu: 1, T1: 400, V1: 0.01, rp: 2, rV: 2 }, c = T.cycle('rect', o, i5), cvm = 2.5 * R, cpm = 3.5 * R, Qin = cvm * 400 * (2 - 1) + cpm * 800 * (2 - 1), W = (2 - 1) * (2 - 1) * R * 400;
  near('Төртбұрыш: Q_кіру = c_v ΔT₁₂ + c_p ΔT₂₃', c.Qin, Qin, 1e-12); near('  W = (p₂ − p₁)(V₃ − V₁) = νRT₁(r_p−1)(r_V−1)', c.W, W, 1e-12); near('  W = цикл ауданы', c.area, c.W, 5e-3); near('  η = W/Q_кіру', c.eta, W / Qin, 1e-12); check('  η < η_Карно', c.eta < c.etaC, `(${c.eta.toFixed(3)} < ${c.etaC.toFixed(3)})`); near('  ΣΔS = 0', c.dS, 0, 1e-9, true); near('  Q_кіру + Q_шығу = W (1-заң, цикл)', c.Qin + c.Qout, c.W, 1e-12); }
/* ешбір цикл Карно шегінен асып кетпейді (кездейсоқ параметрлер) */
{ const rd = T.rng(5); let bad = 0, n = 0; for (let k = 0; k < 300; k++) { const kind = ['otto', 'diesel', 'rect', 'carnot'][k % 4], o = { nu: 1, Th: 500 + rd() * 600, Tc: 250 + rd() * 200, V1: 0.003 + rd() * 0.01, rV: 1.3 + rd() * 3, T1: 280 + rd() * 120, r: 4 + rd() * 12, rc: 1.2 + rd() * 2, rp: 1.3 + rd() * 2, T3: 1200 + rd() * 800 }; if (kind === 'carnot' && o.Th <= o.Tc) continue; const c = T.cycle(kind, o, [3, 5, 6][k % 3]); n++; if (c.eta > c.etaC + 1e-9 || Math.abs(c.dS) > 1e-7 * Math.abs(c.Qin / c.Tmin) || Math.abs(c.dU) > 1e-6 * Math.abs(c.Qin)) bad++; }
  check(`2-заң: η ≤ η_Карно, ΣΔS = 0, ΣΔU = 0 (${n} кездейсоқ цикл)`, bad === 0, `(${bad} бұзылу)`); }
/* 3. Жылу өткізу: энтропия өседі */
{ const c = T.conduction(1, 80, 2, 20), s = { T1: 80, T2: 20, C1: 4186, C2: 2 * 4186, S: 0, Q: 0, t: 0 }; for (let k = 0; k < 400000; k++) T.conductionStep(s, 0.01, 40);
  near('T_f = (m₁T₁ + m₂T₂)/(m₁ + m₂) = 40 °C', c.Tf, 40, 1e-12); near('  динамика → T_f (T₁)', s.T1, c.Tf, 1e-5); near('  динамика → T_f (T₂)', s.T2, c.Tf, 1e-5); near('  ΔS_жалпы: ∫dQ(1/T₂ − 1/T₁) = формула', s.S, c.dS, 5e-4); check('  ΔS_жалпы > 0 (2-заң)', c.dS > 0, `(${c.dS.toFixed(2)} Дж/К)`); near('  Q: ыстық дене берген = суық алған', c.Q, c.C2 * (c.Tf - 20), 1e-12); check('  ыстық дене энтропиясы азаяды, суықтікі артады, қосындысы > 0', c.dS1 < 0 && c.dS2 > 0 && c.dS1 + c.dS2 > 0);
  const rev = T.conduction(1, 20, 1, 80); near('  симметрия: ΔS (T₁,T₂) = ΔS (T₂,T₁)', rev.dS, T.conduction(1, 80, 1, 20).dS, 1e-12);
  check('  қайтымсыз тура жолда S монотонды өседі', (() => { const q = { T1: 90, T2: 10, C1: 1000, C2: 3000, S: 0, Q: 0, t: 0 }; let prev = 0; for (let k = 0; k < 20000; k++) { T.conductionStep(q, 0.05, 20); if (q.S < prev - 1e-12) return false; prev = q.S; } return true; })());
  const Qq = 1000, Th = 400, Tc = 300; near('  dQ = 1000 Дж: ΔS = Q(1/T_c − 1/T_h) = 0,833 Дж/К', Qq * (1 / Tc - 1 / Th), 0.8333333, 1e-6); }
/* 4. S = k ln W, бөлшектердің бос кеңеюі */
{ near('ln C(4,2) = ln 6', T.lnC(4, 2), Math.log(6), 1e-12); near('ln C(10,5) = ln 252', T.lnC(10, 5), Math.log(252), 1e-12); near('ln C(N,0) = 0 (барлығы сол жақта: W = 1)', T.lnC(50, 0), 0, 1e-12, true);
  near('Стирлинг: ln C(N, N/2) ≈ N ln 2 − ½ln(πN/2), N = 1000', T.lnC(1000, 500), 1000 * Math.LN2 - 0.5 * Math.log(Math.PI * 1000 / 2), 1e-4);
  near('ΔS = k ln 2^N = N k ln 2 = νR ln 2 (1 моль)', NA * KB * Math.LN2, R * Math.LN2, 1e-12); near('  R ln 2 = 5,763 Дж/К', R * Math.LN2, 5.763, 1e-3);
  for (const N of [4, 40, 200]) { const b = T.createBox(N, 9 + N); for (let k = 0; k < 200; k++) T.boxStep(b, 0.02, true); check(`N=${N}: бастапқыда барлығы сол жақта`, T.countLeft(b) === N); let sum = 0, sq = 0, n = 0, allLeft = 0; const ns = []; for (let k = 0; k < 400000; k++) { T.boxStep(b, 0.013, false); if (k > 2000) { const c = T.countLeft(b); sum += c; sq += c * c; n++; if (c === N) allLeft++; } }
    const mean = sum / n, varr = sq / n - mean * mean; near(`N=${N}: ⟨n_сол⟩ = N/2`, mean, N / 2, 0.03); near(`  Var(n) = N/4`, varr, N / 4, 0.12); if (N === 4) near('  барлығы сол жақта оралу уақыт үлесі = 2^(−N) = 6,25 %', allLeft / n, Math.pow(2, -N), 0.2); else check(`  барлығы сол жақта қайта оралмайды (2^(−${N}) ≈ ${Math.pow(2, -N).toExponential(1)})`, allLeft === 0); }
  near('энтропия максимумы n = N/2: S/k = ln C(40,20) = ln(1,378·10¹¹) = 25,65', T.lnC(40, 20), Math.log(137846528820), 1e-9); }
console.log(`\nЖАЛПЫ: ${ok} өтті, ${fail} құлады`); process.exit(fail ? 1 : 0);
