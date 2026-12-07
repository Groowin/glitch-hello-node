/* Айналмалы қозғалыс динамикасы: таза физика (DOM-сыз). Браузерде PL.X_rotation, Node-та require() */
(function (root, factory) {
  const X = factory();
  if (typeof module === 'object' && module.exports) module.exports = X;
  else { root.PL = root.PL || {}; root.PL.X_rotation = X; }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const G0 = 9.81;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  /* ---------- инерция моменті ---------- */
  const Idisk = (m, R) => 0.5 * m * R * R;                 // біртекті дискі / цилиндр, өсі центр арқылы
  const Iring = (m, R) => m * R * R;                       // жіңішке сақина (қуыс цилиндр)
  const Isphere = (m, R) => 0.4 * m * R * R;               // біртекті шар
  const IhollowSphere = (m, R) => (2 / 3) * m * R * R;     // жұқа қабықты қуыс шар
  const IrodCenter = (m, L) => m * L * L / 12;             // стержень, өсі ортасы арқылы
  const IrodEnd = (m, L) => m * L * L / 3;                 // стержень, өсі ұшы арқылы
  const Ipoint = (m, r) => m * r * r;                      // нүктелік масса
  const Iparallel = (Icm, m, d) => Icm + m * d * d;        // Штейнер теоремасы
  /* k = I/(mR²): домалау үдеуін анықтайтын өлшемсіз коэффициент */
  const K_COEF = { ring: 1, hollow: 2 / 3, disk: 0.5, sphere: 0.4 };
  const K_NAME = { ring: 'сақина', hollow: 'қуыс шар', disk: 'дискі', sphere: 'шар' };

  /* Маховик пішіндері: size — R (дискі/сақина), L (стержень) немесе r (екі нүктелік жүк, m/2 + m/2) */
  function Ishape(shape, m, size) {
    switch (shape) {
      case 'disk': return Idisk(m, size);
      case 'ring': return Iring(m, size);
      case 'rodC': return IrodCenter(m, size);
      case 'rodE': return IrodEnd(m, size);
      case 'point': return Ipoint(m, size);   // 2 жүк m/2, жеңіл стерженьде ±r қашықтықта: Σ m_i r_i² = m r²
      default: throw new Error('белгісіз пішін ' + shape);
    }
  }
  const Krot = (I, w) => 0.5 * I * w * w;   // айналмалы кинетикалық энергия
  const Lmom = (I, w) => I * w;             // импульс моменті
  const torqueToEps = (M, I) => M / I;      // M = I ε

  /* ---------- 1) маховик + жүк (Обербек): M = Iε ---------- */
  /* p: {m — жүк массасы, ra — білік радиусы, I — маховик инерция моменті, g, h — түсу биіктігі}.
     Ньютон: m a = m g − T,  I ε = T·ra  (екі теңдеу), жіп созылмайды: a = ε·ra.
     Жүк жерге тигенде жіп босайды (ілгек шығады): маховик тұрақты ω-мен айнала береді (үйкеліссіз). */
  const flyTension = (p) => p.m * p.g / (1 + p.m * p.ra * p.ra / p.I);          // T
  const flyAccel = (p) => p.m * p.g * p.ra * p.ra / (p.I + p.m * p.ra * p.ra);  // жүктің сызықтық үдеуі a
  function flyInit() { return { t: 0, x: 0, v: 0, w: 0, th: 0, landed: false, tLand: null }; }
  function flyStep(p, s, dt) {
    if (s.landed) { s.th += s.w * dt; s.t += dt; return s; }
    const T = flyTension(p), a = p.g - T / p.m /* жүк үшін */, eps = T * p.ra / p.I /* маховик үшін */;
    let d = dt;
    const xNew = s.x + s.v * d + 0.5 * a * d * d;
    if (xNew >= p.h) {                       // жерге тиді: дәл уақыты — квадрат теңдеу
      const disc = Math.sqrt(s.v * s.v + 2 * a * (p.h - s.x)), tt = a > 0 ? (disc - s.v) / a : d;
      d = Math.min(d, tt); s.landed = true; s.tLand = s.t + d;
    }
    s.x += s.v * d + 0.5 * a * d * d; s.th += s.w * d + 0.5 * eps * d * d; s.v += a * d; s.w += eps * d;
    if (s.landed) { s.x = p.h; s.vLand = s.v; s.v = 0; s.th += s.w * (dt - d); }
    s.t += dt; return s;
  }
  const flyEnergy = (p, s) => ({ Ep: p.m * p.g * s.x, Kt: 0.5 * p.m * s.v * s.v, Kr: Krot(p.I, s.w) });

  /* ---------- 2) көлбеу жазықтықпен домалау ---------- */
  /* p: {m, R, k (=I/mR²), alpha, mu, g}. Күй: s — көлбеу бойымен жол (центр), v, w, th (бұрыш), Edis — үйкеліспен таралған жылу.
     Жанасу нүктесінің сырғуы u = v − ωR. Үйкеліс күші f (көлбеуден жоғары): v' = g sinα − f/m, ω' = f R/I.
     u' = g sinα − f (1+1/k)/m. Қадам ішінде f тұрақты, жолдар дәл. Үйкеліс: u→0 болу үшін қажетті f_s, бірақ |f| ≤ μN (Кулон). */
  function rollInit(v0, w0) { return { t: 0, s: 0, v: v0 || 0, w: w0 || 0, th: 0, Edis: 0, slip: false }; }
  function rollStep(p, s, dt) {
    const N = p.m * p.g * Math.cos(p.alpha), beta = (1 + 1 / p.k) / p.m, gs = p.g * Math.sin(p.alpha), I = p.k * p.m * p.R * p.R;
    const u = s.v - s.w * p.R, fs = (u / dt + gs) / beta, lim = p.mu * N, f = clamp(fs, -lim, lim);
    const a = gs - f / p.m, eps = f * p.R / I, uNew = u + dt * (gs - f * beta);
    s.slip = Math.abs(f) >= lim - 1e-12 && lim < Math.abs(fs) - 1e-12 || Math.abs(uNew) > 1e-9;
    s.Edis += f * 0.5 * (u + uNew) * dt;    // P = f·u (u — үйкеліс күшінің қолдану нүктесіндегі сырғу жылдамдығы)
    s.s += s.v * dt + 0.5 * a * dt * dt; s.th += s.w * dt + 0.5 * eps * dt * dt; s.v += a * dt; s.w += eps * dt; s.t += dt;
    return s;
  }
  /* Теория (тыныштықтан босату). Домалау үшін μ ≥ μ_min = tgα·k/(1+k). Әйтпесе сырғиды: a = g(sinα − μ cosα) */
  function rollTheory(p, L) {
    const sa = Math.sin(p.alpha), ca = Math.cos(p.alpha), muMin = Math.tan(p.alpha) * p.k / (1 + p.k), rolls = p.mu >= muMin - 1e-12;
    const a = rolls ? p.g * sa / (1 + p.k) : p.g * (sa - p.mu * ca), t = a > 0 ? Math.sqrt(2 * L / a) : Infinity;
    return { a, t, v: a * t, muMin, rolls, aFree: p.g * sa, f: rolls ? p.m * p.g * sa * p.k / (1 + p.k) : p.mu * p.m * p.g * ca };
  }
  const rollEnergy = (p, s) => ({ Kt: 0.5 * p.m * s.v * s.v, Kr: 0.5 * p.k * p.m * p.R * p.R * s.w * s.w, Ep: p.m * p.g * s.s * Math.sin(p.alpha) });

  /* ---------- 3) Жуковский орындығы: L = Iω сақталады ---------- */
  /* p: {Ib — адам+орындық (қол жиылған), m — әр гантельдің массасы (екі қол), Om — қолдың қозғалыс жиілігі}.
     I(r) = Ib + 2 m r². Қол r_target-ке жұмсақ (критикалық демпферленген) жақындайды: r'' = Om²(r_t − r) − 2 Om r'.
     Сыртқы момент жоқ (үйкеліссіз): d(Iω)/dt = 0 → ω' = −ω·I'/I, I' = 4 m r r'.
     Жұмыс қуаты: гантель радиал теңдеуі m r'' = m ω² r − F → F = m(ω²r − r''), қуат P = −2F r'. */
  function stoolInit(p) { return { t: 0, r: p.r0, rd: 0, w: p.w0, phi: 0, W: 0 }; }
  const stoolI = (p, r) => p.Ib + 2 * p.m * r * r;
  function stoolDeriv(p, rt, y) {
    const [r, rd, w, phi, W] = y, rdd = p.Om * p.Om * (rt - r) - 2 * p.Om * rd, I = stoolI(p, r);
    return [rd, rdd, -4 * p.m * r * rd * w / I, w, -2 * p.m * (w * w * r - rdd) * rd];
  }
  function stoolStep(p, s, dt, rt) {
    const y = [s.r, s.rd, s.w, s.phi, s.W], add = (a, b, k) => a.map((v, i) => v + b[i] * k);
    const k1 = stoolDeriv(p, rt, y), k2 = stoolDeriv(p, rt, add(y, k1, dt / 2)), k3 = stoolDeriv(p, rt, add(y, k2, dt / 2)), k4 = stoolDeriv(p, rt, add(y, k3, dt));
    const o = y.map((v, i) => v + dt / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
    s.r = o[0]; s.rd = o[1]; s.w = o[2]; s.phi = o[3]; s.W = o[4]; s.t += dt; return s;
  }
  /* Импульс моменті ТӘУЕЛСІЗ: инерциялық жүйедегі декарттық координаталар (z осі): L = Ib ω + Σ m (x·vy − y·vx) */
  function stoolLcart(p, s) {
    let L = p.Ib * s.w;
    for (const sg of [1, -1]) {
      const c = Math.cos(s.phi), sn = Math.sin(s.phi), x = sg * s.r * c, y = sg * s.r * sn, vx = sg * (s.rd * c - s.r * s.w * sn), vy = sg * (s.rd * sn + s.r * s.w * c);
      L += p.m * (x * vy - y * vx);
    }
    return L;
  }
  const stoolK = (p, s) => 0.5 * p.Ib * s.w * s.w + 2 * (0.5 * p.m * (s.rd * s.rd + s.r * s.r * s.w * s.w)); // толық кинетикалық
  const stoolKrot = (p, s) => Krot(stoolI(p, s.r), s.w);

  return { G0, K_COEF, K_NAME, Idisk, Iring, Isphere, IhollowSphere, IrodCenter, IrodEnd, Ipoint, Iparallel, Ishape, Krot, Lmom, torqueToEps,
    flyTension, flyAccel, flyInit, flyStep, flyEnergy, rollInit, rollStep, rollTheory, rollEnergy, stoolInit, stoolI, stoolStep, stoolLcart, stoolK, stoolKrot, clamp };
});
