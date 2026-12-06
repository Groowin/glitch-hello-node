/* Импульс және реактивті қозғалыс: таза физика (DOM-сыз). Браузерде PL.X_momentum, Node-та require() */
(function (root, factory) {
  const X = factory();
  if (typeof module === 'object' && module.exports) module.exports = X;
  else { root.PL = root.PL || {}; root.PL.X_momentum = X; }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const K = (m, v) => 0.5 * m * v * v, P = (m, v) => m * v;

  /* Түзусызықты соқтығысу, қалпына келтіру коэффициенті e = (v2'−v1')/(v1−v2): 0 — абсолютті серпімсіз, 1 — серпімді.
     Импульс сақталады: m1v1+m2v2 = m1v1'+m2v2'. */
  function collide(m1, v1, m2, v2, e) {
    const M = m1 + m2, pc = m1 * v1 + m2 * v2;
    return { v1: (pc + m2 * e * (v2 - v1)) / M, v2: (pc + m1 * e * (v1 - v2)) / M };
  }
  /* Кинетикалық энергияның жоғалуы: ΔK = −(1−e²)·μ·(v1−v2)²/2, μ = m1m2/(m1+m2) */
  const energyLoss = (m1, m2, vrel, e) => -(1 - e * e) * (m1 * m2 / (m1 + m2)) * vrel * vrel / 2;

  /* Серіппелі арбалар (кері тебу/жарылыс): тыныштықта E энергия бөлінеді; 1-арба солға, 2-арба оңға */
  function explode(m1, m2, E) { const M = m1 + m2; return { v1: -Math.sqrt(2 * E * m2 / (m1 * M)), v2: Math.sqrt(2 * E * m1 / (m2 * M)) }; }

  /* Зымыран: дискретті шарлар (бөлшектер) шығару. Әрқашан импульс сақталады: m v = (m−dm) v' + dm (v' − u) → v' = v + u·dm/m.
     p: {m0, fuel, u, N, Tb, g}. Шарлар t_k = k·Tb/N сәттерінде шығады (k=0..N−1). Күй: {t, y, v, m, k}. */
  function rocketInit(p) { return { t: 0, y: 0, v: 0, m: p.m0, k: 0, onGround: true, pellets: [] }; }
  function rocketStep(p, s, dt) {
    const dm = p.fuel / p.N;
    /* шығару оқиғасы (уақыт бойынша): s.t ≥ k·Tb/N */
    while (s.k < p.N && s.t + 1e-12 >= s.k * p.Tb / p.N) { const vNew = s.v + p.u * dm / s.m; s.pellets.push({ y: s.y, v: vNew - p.u, m: dm }); s.v = vNew; s.m -= dm; s.k++; s.onGround = false; }
    /* еркін қозғалыс (ауырлық күші): дәл */
    const g = p.g;
    s.y += s.v * dt - 0.5 * g * dt * dt; s.v -= g * dt; s.pellets.forEach((q) => { q.y += q.v * dt - 0.5 * g * dt * dt; q.v -= g * dt; });
    const ground = p.ground !== false && g > 0; /* жер бар болса: зымыран жерден төмен түспейді, шарлар жерге тиеді */
    if (ground) { if (s.y <= 0 && s.v <= 0) { s.y = 0; s.v = 0; s.onGround = true; } s.pellets.forEach((q) => { if (q.y < 0) { q.y = 0; q.v = 0; q.dead = true; } }); }
    s.t += dt; return s;
  }
  /* Жиынтық импульс (тұрақты ауырлықсыз, жерге түспеген): зымыран + шарлар */
  const totalMomentum = (s) => s.m * s.v + s.pellets.reduce((a, q) => a + q.m * q.v, 0);
  /* Дискретті модельдің дәл жабық формуласы (g=0 немесе ұшуы үзіліссіз): шығарудан кейінгі v */
  function vDiscrete(p) { const dm = p.fuel / p.N; let sum = 0; for (let k = 0; k < p.N; k++) sum += p.u * dm / (p.m0 - k * dm); return sum - p.g * ((p.N - 1) * p.Tb / p.N); }
  /* Циолковский формуласы (N → ∞): v = u ln(m0/m) − g·Tb */
  const tsiolkovsky = (p) => p.u * Math.log(p.m0 / (p.m0 - p.fuel)) - p.g * p.Tb;
  /* Көтеріле алады ма: тарту күші u·q = u·fuel/Tb > m0·g */
  const canLift = (p) => p.u * p.fuel / p.Tb > p.m0 * p.g;
  return { K, P, collide, energyLoss, explode, rocketInit, rocketStep, totalMomentum, vDiscrete, tsiolkovsky, canLift };
});
