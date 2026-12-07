/* Гидростатика: Архимед күші қысым интегралынан, жүзу тепе-теңдігі, тербеліс периоды: node tests/hydrostatics.test.js */
const H = require('../js/physics/hydrostatics.js');
let fail = 0, ok = 0;
function near(name, got, want, relTol) {
  const err = Math.abs(got - want) / (Math.abs(want) || 1), pass = err <= relTol; pass ? ok++ : fail++;
  console.log(`${pass ? 'OK  ' : 'FAIL'} ${name}: алынған=${got.toPrecision(7)} күтілген=${want.toPrecision(7)} қате=${(err * 100).toExponential(2)}%`);
}
function check(name, cond, info = '') { cond ? ok++ : fail++; console.log(`${cond ? 'OK  ' : 'FAIL'} ${name} ${info}`); }
const G = 9.81;

/* 1. Шар сегментінің көлемі: дискілер бойынша интеграл (формуламен байланыссыз) */
{
  const R = 0.37, h = 0.5, n = 200000; let V = 0;
  for (let i = 0; i < n; i++) { const z = (i + 0.5) * h / n, rr2 = R * R - (R - z) ** 2; V += Math.PI * rr2 * (h / n); }
  near('сегмент көлемі ↔ ∫π r² dz', H.capVolume(R, h), V, 1e-9);
  near('толық шар: capVolume(R,2R) = 4/3πR³', H.capVolume(R, 2 * R), 4 / 3 * Math.PI * R ** 3, 1e-14);
}

/* 2. Архимед күші — қысым күшінің қорытындысы: F = ∮ p·n dA (p = ρ g · тереңдік, тек суға тиген бет).
      Бұл Архимед формуласын (ρ g V_батқан) тәуелсіз тексереді. */
{
  const rho = 1000;
  /* куб a=0.3, төменгі беті t тереңдікте */
  for (const t of [0.5, 0.2, 0.1, 0.0]) {
    const a = 0.3, N = 400; let F = 0;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const dA = (a / N) ** 2; F += rho * G * t * dA;                                   // төменгі бет (жоғары қарай)
      if (t - a > 0) F -= rho * G * (t - a) * dA;                                       // жоғарғы бет (төмен қарай), егер суда болса
    }
    const y = a / 2 - t;                                                                // центр биіктігі
    const V = a * a * Math.min(a, Math.max(0, t));
    near(`куб (төменгі тереңдік ${t} м): Σpn·dA = ρ g V_батқан`, F, H.buoyancy(rho, 'cube', a, y), 1e-9);
    near(`куб: V_батқан формуласы ${t} м`, V, H.submergedVolume('cube', a, y), 1e-12);
  }
  /* шар R=0.25: бетті θ бойынша интегралдау, p = ρ g (глубина), n_z құрамдас */
  for (const d of [0.5, 0.3, 0.1, 0.0]) {                                               // d — төменгі нүктенің тереңдігі
    const R = 0.25, y = R - d, n = 400000;
    const Fz = (() => { let s = 0; for (let i = 0; i < n; i++) { const th = (i + 0.5) * Math.PI / n, z = y + R * Math.cos(th), depth = -z; if (depth <= 0) continue; s += -rho * G * depth * Math.cos(th) * 2 * Math.PI * R * R * Math.sin(th) * (Math.PI / n); } return s; })();
    near(`шар (төменгі нүкте ${d} м терең): F_z = ρ g V_сегмент`, Fz, H.buoyancy(rho, 'sphere', R, y), 1e-6);
  }
}

/* 3. Қысым: p = ρ g h (сынап барометрі: 101325 Па ↔ ~0.76 м Hg) және Паскаль пресі */
{
  near('сынап бағанасы (ρ=13595.1, g=9.80665): 101325 Па ↔ 0.760 м', H.P_ATM / H.pressure(13595.1, 1, 0, 9.80665), 0.76, 2e-5);
  near('су бағанасы 10 м → 98 100 Па', H.pressure(H.RHO.water, 10), 98100, 1e-14);
  const S1 = 0.002, S2 = 0.05, F1 = 120, d1 = 0.4, F2 = H.hydForce(F1, S1, S2), d2 = H.hydDisp(d1, S1, S2);
  near('пресс: p₁ = p₂', F1 / S1, F2 / S2, 1e-14);
  near('пресс: жұмыс сақталады F₁d₁ = F₂d₂', F1 * d1, F2 * d2, 1e-14);
  near('пресс: көлем сақталады S₁d₁ = S₂d₂', S1 * d1, S2 * d2, 1e-14);
  near('пресс: F_min = mg S₁/S₂', H.hydMinForce(500, S1, S2), 500 * G * S1 / S2, 1e-14);
}

/* 4. Жүзу тепе-теңдігі: Архимед күші = салмақ; батқан үлес ρ_д/ρ_с */
for (const [shape, size, rb, rf] of [['cube', 0.2, 600, 1000], ['cube', 0.2, 800, 1030], ['sphere', 0.15, 400, 1000], ['sphere', 0.15, 900, 1000], ['cube', 0.2, 300, 13600]]) {
  const y = H.equilibrium(shape, size, rb, rf), m = H.mass(rb, shape, size);
  near(`${shape} ρд=${rb}/ρс=${rf}: F_A = m g`, H.buoyancy(rf, shape, size, y), m * G, 1e-9);
  near(`${shape}: V_батқан/V = ρд/ρс`, H.submergedVolume(shape, size, y) / H.volume(shape, size), rb / rf, 1e-9);
}
check('ρ_д ≥ ρ_с → батады (тепе-теңдік жоқ)', H.equilibrium('cube', 0.2, 1000, 1000) == null && H.equilibrium('cube', 0.2, 2700, 1000) == null);

/* 5. Динамика: ауадан түсіп, суға енеді → тепе-теңдік тереңдікке жинақталады */
for (const [shape, size, rb, rf] of [['cube', 0.2, 600, 1000], ['sphere', 0.15, 400, 1000], ['cube', 0.2, 900, 1030]]) {
  const p = { shape, size, rhoB: rb, rhoF: rf, g: G, c: 0 }; p.c = H.dampingFor(p, 0.2);
  const s = H.init(0.6); let t = 0; while (t < 60) { H.step(s, p, 0.01); t += 0.01; }
  near(`${shape}: у соңында y → y_eq (демпфирлеумен)`, s.y + 1, H.equilibrium(shape, size, rb, rf) + 1, 1e-6);
}

/* 6. Кіші тербеліс периоды T = 2π√(m/k), k = ρ_с g A_ватерлиния (демпфирлеусіз) */
{
  const cases = [['cube', 0.2, 600, 1000, 0.005], ['sphere', 0.15, 500, 1000, 0.002]];
  for (const [shape, size, rb, rf, amp] of cases) {
    const p = { shape, size, rhoB: rb, rhoF: rf, g: G, c: 0, h: 0.0005 }, y0 = H.equilibrium(shape, size, rb, rf), s = H.init(y0 + amp);
    const ups = []; let prev = s.y - y0;
    for (let i = 0; i < 400000 && ups.length < 4; i++) { H.step(s, p, 0.0005); const d = s.y - y0; if (prev < 0 && d >= 0) ups.push(s.t - 0.0005 * d / (d - prev)); prev = d; }
    const T = (ups[3] - ups[1]) / 2;
    near(`${shape}: тербеліс периоды T = 2π√(m/k)`, T, H.smallPeriod(p), shape === 'cube' ? 1e-4 : 2e-3);
  }
}

/* 7. Батқан дене түбіне тірелген: N = (ρ_д − ρ_с) V g; кіші кубтың динамометрі */
{
  const p = { shape: 'cube', size: 0.2, rhoB: 2700, rhoF: 1000, g: G, c: 30, yFloor: -0.8 }, s = H.init(0.3);
  for (let i = 0; i < 4000; i++) H.step(s, p, 0.01);
  check('батты және түбінде тұр', s.onFloor && Math.abs(s.y - p.yFloor) < 1e-12, `y=${s.y.toFixed(4)}`);
  near('түптің реакциясы N = (ρд − ρс) V g', H.floorReaction(p, s.y), (2700 - 1000) * 0.008 * G, 1e-12);
  near('динамометр: P = mg − F_A', H.apparentWeight(p, s.y), 2700 * 0.008 * G - 1000 * 0.008 * G, 1e-12);
  near('алюминий: 1.7·V·ρ·g — арнайы жеңілдеу ≈ 63%', H.apparentWeight(p, s.y) / (2700 * 0.008 * G), 1 - 1000 / 2700, 1e-12);
}
console.log(`\nНәтиже: ${ok} өтті, ${fail} сәтсіз`);
process.exit(fail ? 1 : 0);
