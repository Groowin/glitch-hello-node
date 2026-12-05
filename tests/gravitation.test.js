/* Тартылыс және орбита: аналитикаға салыстыру. node tests/gravitation.test.js */
const X = require('../js/physics/gravitation.js');
let ok = 0, fail = 0;
function near(name, got, want, tol, abs) {
  const err = abs ? Math.abs(got - want) : Math.abs(got - want) / (Math.abs(want) || 1);
  const pass = err <= tol; pass ? ok++ : fail++;
  console.log(`${pass ? 'OK  ' : 'FAIL'} ${name}: алынған=${got.toPrecision(8)} күтілген=${want.toPrecision(8)} қате=${err.toExponential(2)}`);
}
function check(name, cond) { cond ? ok++ : fail++; console.log(`${cond ? 'OK  ' : 'FAIL'} ${name}`); }

/* 1. Жер бетіндегі g және ғарыштық жылдамдықтар (оқулық мәндері) */
near('g(0) ≈ 9.82', X.gAt(0), 9.82, 2e-3);
near('v1 жер бетінде ≈ 7.91 км/с', X.vCirc(X.R_E) / 1000, 7.91, 2e-3);
near('v2 = √2·v1', X.vEsc(X.R_E), Math.SQRT2 * X.vCirc(X.R_E), 1e-12);
near('v2 ≈ 11.19 км/с', X.vEsc(X.R_E) / 1000, 11.19, 2e-3);
near('g(h) ~ 1/(R+h)²: g(R)=g0/4', X.gAt(X.R_E), X.gAt(0) / 4, 1e-12);
near('F = G m1 m2/r² (Жер–Ай)', X.force(5.972e24, 7.342e22, 3.844e8), 1.98e20, 5e-3);
/* 2. Геостационар орбита: T = тәулік (жұлдыздық), биіктік ≈ 35 786 км */
const rg = X.geoRadius();
near('геостационар биіктік ≈ 35 786 км', (rg - X.R_E) / 1000, 35786, 1e-3);
near('T(rg) = 86164 с', X.period(rg), X.T_SIDEREAL, 1e-9);
near('v геостационар ≈ 3.07 км/с', X.vCirc(rg) / 1000, 3.075, 3e-3);
/* 3. ХҒС (h=400 км): T ≈ 92.6 мин */
near('T(400 км) ≈ 92.6 мин', X.period(X.R_E + 4e5) / 60, 92.6, 3e-3);
/* 4. Кеплердің 3-заңы: T²/a³ тұрақты (екі түрлі орбита үшін) */
{ const a1 = 7e6, a2 = 2.5e7; near('T²/a³ тұрақты', X.period(a1) ** 2 / a1 ** 3, X.period(a2) ** 2 / a2 ** 3, 1e-12); near('T² a³ = 4π²/GM', X.period(a1) ** 2 / a1 ** 3, 4 * Math.PI ** 2 / X.GM, 1e-12); }
/* 5. Сандық интегралдау ↔ аналитика: дөңгелек орбита */
{
  const r = X.R_E + 4e5, v = X.vCirc(r), s = { x: r, y: 0, vx: 0, vy: v }, T = X.period(r), E0 = X.energy(s), L0 = X.angMom(s);
  let maxDr = 0; const n = 200; for (let i = 0; i < n; i++) { X.advance(s, T / n); maxDr = Math.max(maxDr, Math.abs(Math.hypot(s.x, s.y) - r)); }
  near('1 айналымнан кейін x (дөңгелек)', s.x, r, 1e-6); near('y ≈ 0', s.y, 0, 1e-3 * r, true);
  near('ΔE/E 1 айналымда', X.energy(s), E0, 1e-9); near('ΔL/L', X.angMom(s), L0, 1e-10); check('радиус тұрақты (<1 м)', maxDr < 1);
}
/* 6. Эллипс: период, периапсис/апоапсис, Кеплердің 2-заңы (L=const), аналитикалық орбитаға сай */
{
  const rp = X.R_E + 3e5, vp = 1.15 * X.vCirc(rp), s = { x: rp, y: 0, vx: 0, vy: vp }, el = X.elements(s);
  check('эллипс (e>0)', el.type === 'ellipse' && el.e > 0.1 && el.e < 0.4);
  near('rp = rб', el.rp, rp, 1e-9);
  /* апоапсис сақталу заңдарынан: L = rp·vp = ra·va, ε = vp²/2 − GM/rp = va²/2 − GM/ra → ra = rp²vp²/(2GM − rp·vp²) */
  const raDirect = (rp * vp * vp * rp) / (2 * X.GM - rp * vp * vp);
  near('ra = rp²vp²/(2GM − rp·vp²)', el.ra, raDirect, 1e-9);
  const T = el.T; let rmin = 1e99, rmax = 0, maxDev = 0, t = 0; const L0 = X.angMom(s), E0 = X.energy(s), N = 4000;
  for (let i = 0; i < N; i++) { X.advance(s, T / N); t += T / N; const r = Math.hypot(s.x, s.y); rmin = Math.min(rmin, r); rmax = Math.max(rmax, r);
    /* нүкте кониктің теңдеуіне сәйкес: r = p/(1+e cos(θ−ω)) */ const th = Math.atan2(s.y, s.x), rc = el.p / (1 + el.e * Math.cos(th - el.omega)); maxDev = Math.max(maxDev, Math.abs(r - rc) / rc); }
  near('rmin (сан.) ≈ rp', rmin, el.rp, 1e-4); near('rmax (сан.) ≈ ra', rmax, el.ra, 1e-4); check('траектория эллипс теңдеуінен ауытқымайды <1e-8', maxDev < 1e-8);
  near('1 период кейін x', s.x, rp, 1e-6); near('L сақталады', X.angMom(s), L0, 1e-10); near('E сақталады', X.energy(s), E0, 1e-9);
  near('T = 2π√(a³/GM)', T, 2 * Math.PI * Math.sqrt(el.a ** 3 / X.GM), 1e-12);
}
/* 7. Кеплердің 2-заңы: тең уақытта тең аудан (периапсисте және апоапсисте) */
{
  const rp = X.R_E + 5e5, vp = 1.2 * X.vCirc(rp), s = { x: rp, y: 0, vx: 0, vy: vp }, el = X.elements(s), dt = el.T / 500;
  function area(st, d) { const x0 = st.x, y0 = st.y; X.advance(st, d); return 0.5 * Math.abs(x0 * st.y - y0 * st.x); } // сектор ≈ үшбұрыш
  const A1 = area(s, 1); const sp = { x: rp, y: 0, vx: 0, vy: vp }; const ap = area(sp, 1);
  /* апоапсиске дейін жүру */ const sa = { x: rp, y: 0, vx: 0, vy: vp }; X.advance(sa, el.T / 2); const Aa = area(sa, 1);
  near('dA/dt периапсис = апоапсис', Aa, A1, 1e-6);
  near('dA/dt = L/2', A1, Math.abs(X.angMom(s)) / 2, 1e-5);
}
/* 8. Қашу: v = v2 → парабола (ε=0), v > v2 → гипербола, v<v2 → байланысқан */
{
  const r = X.R_E + 4e5;
  check('v1 → дөңгелек', X.elements({ x: r, y: 0, vx: 0, vy: X.vCirc(r) }).type === 'circle');
  check('v2 → парабола', X.elements({ x: r, y: 0, vx: 0, vy: X.vEsc(r) }).type === 'parabola');
  check('1.05·v2 → гипербола', X.elements({ x: r, y: 0, vx: 0, vy: 1.05 * X.vEsc(r) }).type === 'hyperbola');
  const s = { x: r, y: 0, vx: 0, vy: 1.05 * X.vEsc(r) }; const el = X.elements(s); X.advance(s, 3e5);
  const th = Math.atan2(s.y, s.x), rc = el.p / (1 + el.e * Math.cos(th - el.omega)); near('гипербола траекториясы (аналитика)', Math.hypot(s.x, s.y), rc, 1e-7);
  /* ε = (v² − v2²)/2 — бастапқы шарттардан аналитикалық, сан. интегралдау энергияны сақтауы керек */
  const sInf = { x: r, y: 0, vx: 0, vy: 1.05 * X.vEsc(r) }, eps0 = (1.05 ** 2 - 1) * X.vEsc(r) ** 2 / 2; X.advance(sInf, 5e6);
  near('гипербола: ε = (v²−v2²)/2 сақталады', X.energy(sInf), eps0, 1e-7);
  const vInf = Math.hypot(sInf.vx, sInf.vy), rr = Math.hypot(sInf.x, sInf.y); check('алыста |v| → √(2ε) (v∞) жуықтайды', Math.abs(vInf - Math.sqrt(2 * eps0)) / Math.sqrt(2 * eps0) < 2 * X.GM / (rr * Math.sqrt(2 * eps0) ** 2));
}
/* 9. Жерге құлау: v<<v1 */
{ const s = { x: X.R_E + 4e5, y: 0, vx: 0, vy: 3000 }; const ok2 = X.advance(s, 6000); check('v=3 км/с → Жерге құлайды', ok2 === false); }
console.log(`\nНәтиже: ${ok} өтті, ${fail} сәтсіз`);
process.exit(fail ? 1 : 0);
