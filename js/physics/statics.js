/* Статика — таза физика (DOM-сыз): иін/таразы, екі тіректі арқалық, массалар центрі (нүктелік массалар, құрама пластина),
   бекітілген нүктеден ілінген дене (физикалық маятник), тепе-теңдік түрлері, көлбеу жазықтықтағы дененің аударылуы мен сырғуы.
   Браузерде PL.X_statics, Node-та require() */
(function (root, factory) {
  const P = factory();
  if (typeof module === 'object' && module.exports) module.exports = P;
  else { root.PL = root.PL || {}; root.PL.X_statics = P; }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const G = 9.81;

  /* ---------- Иін (таразы): біртекті арқалық, ұзындығы Lb, тірек нүктесі xp (сол шеттен). Жүктер: [{m, x}] ---------- */
  /* Тірек айналасындағы күш моменті (сол жақ төмен түсетін бағыт оң), арқалық көлденең болғанда */
  function leverTorque0(p) {
    let t = p.M * (p.xp - p.Lb / 2);
    for (const l of p.loads) t += l.m * (p.xp - l.x);
    return t * (p.g || G);
  }
  /* Тірекке қатысты инерция моменті */
  function leverInertia(p) {
    let I = (p.M * p.Lb * p.Lb) / 12 + p.M * (p.Lb / 2 - p.xp) ** 2;
    for (const l of p.loads) I += l.m * (l.x - p.xp) ** 2;
    return I;
  }
  /* Тепе-теңдік үшін тірек орны = жүйенің массалар центрі */
  function leverBalancePivot(p) {
    let m = p.M, s = p.M * p.Lb / 2;
    for (const l of p.loads) { m += l.m; s += l.m * l.x; }
    return s / m;
  }
  const leverTotalMass = (p) => p.M + p.loads.reduce((a, l) => a + l.m, 0);
  /* Бұрыш φ (сол шеті төмен — оң): I·φ'' = τ0·cosφ − c·φ'. Шектегіш |φ| ≤ phiMax (серпімсіз тірелу) */
  function leverInit(phi0 = 0) { return { phi: phi0, w: 0, t: 0 }; }
  function leverStep(st, p, dt, h = 1 / 2000) {
    const tau0 = leverTorque0(p), I = leverInertia(p), c = p.c || 0, pm = p.phiMax == null ? Infinity : p.phiMax;
    const f = (s) => [s[1], (tau0 * Math.cos(s[0]) - c * s[1]) / I];
    let rem = dt;
    while (rem > 1e-14) {
      const d = Math.min(h, rem); rem -= d;
      const k1 = f([st.phi, st.w]), k2 = f([st.phi + k1[0] * d / 2, st.w + k1[1] * d / 2]), k3 = f([st.phi + k2[0] * d / 2, st.w + k2[1] * d / 2]), k4 = f([st.phi + k3[0] * d, st.w + k3[1] * d]);
      st.phi += (d / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); st.w += (d / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]); st.t += d;
      if (Math.abs(st.phi) >= pm) { const s = Math.sign(st.phi); st.phi = s * pm; if (st.w * s > 0) st.w = 0; }
    }
    return st;
  }
  /* Потенциал U(φ) = −τ0·sinφ  (энергия: ½Iφ'² + U) */
  const leverEnergy = (st, p) => 0.5 * leverInertia(p) * st.w * st.w - leverTorque0(p) * Math.sin(st.phi);

  /* ---------- Екі тіректі арқалық (көпір): тіректер a, b; жүктер [{w: салмақ Н, x}] ---------- */
  function beamReactions(a, b, loads) {
    let Nb = 0, W = 0; for (const l of loads) { Nb += l.w * (l.x - a); W += l.w; }
    Nb /= (b - a); return { Na: W - Nb, Nb, W };
  }

  /* ---------- Тепе-теңдік түрлері: беті y(x) болатын үйкеліссіз профильде тайғанақ нүкте / домалайтын шар ---------- */
  /* Профильдер: valley y=½a x², hill y=−½a x², flat y=0, double y = ¼a(x²−1)²/… (екі шұңқыр, ортасында төбе) */
  function profile(kind, a = 1) {
    switch (kind) {
      case 'valley': return { y: (x) => 0.5 * a * x * x, d1: (x) => a * x, d2: () => a };
      case 'hill': return { y: (x) => -0.5 * a * x * x, d1: (x) => -a * x, d2: () => -a };
      case 'flat': return { y: () => 0, d1: () => 0, d2: () => 0 };
      default: return { y: (x) => 0.25 * a * (x * x - 1) ** 2, d1: (x) => a * x * (x * x - 1), d2: (x) => a * (3 * x * x - 1) }; // double
    }
  }
  /* k = I/(m r²): 0 — тайғанақ нүкте; 0.4 — тұтас шар домалауы. Теңдеу: (1+k)[(1+y'²)x'' + y'y''x'²] = −g y' − c x' */
  function slideDeriv(prof, g, k, c) {
    return (s) => { const d1 = prof.d1(s[0]), d2 = prof.d2(s[0]); return [s[1], (-g * d1 / (1 + k) - (c || 0) * s[1] - d1 * d2 * s[1] * s[1]) / (1 + d1 * d1)]; };
  }
  /* Толық энергия E = ½(1+k)(1+y'²)x'² + g·y  (бірлік массаға) */
  const slideEnergy = (prof, g, k, s) => 0.5 * (1 + k) * (1 + prof.d1(s[0]) ** 2) * s[1] * s[1] + g * prof.y(s[0]);
  function rk4(s, dt, f) {
    const add = (a, b, h) => a.map((v, i) => v + b[i] * h), k1 = f(s), k2 = f(add(s, k1, dt / 2)), k3 = f(add(s, k2, dt / 2)), k4 = f(add(s, k3, dt));
    return s.map((v, i) => v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
  }
  /* Кіші тербеліс кезеңі (профильдің минимумы үшін y''>0): T = 2π√((1+k)/(g·y'')) */
  const slideSmallPeriod = (y2, g, k) => (y2 > 0 ? 2 * Math.PI * Math.sqrt((1 + k) / (g * y2)) : Infinity);
  /* Тепе-теңдік түрі: y'' таңбасы бойынша */
  const equilibriumKind = (y2) => (y2 > 1e-9 ? 'тұрақты' : y2 < -1e-9 ? 'тұрақсыз' : 'бейтарап');

  /* ---------- Көлбеу жазықтықтағы біртекті қорап (ені w — еңіс бойымен, биіктігі H) ---------- */
  const tipCriticalAngle = (w, H) => Math.atan(w / H);      // массалар центрі тірек табанынан асқанда
  const slideCriticalAngle = (mu) => Math.atan(mu);
  /* Қай құбылыс бірінші: 'сырғиды' (μ < w/H) немесе 'аударылады' (μ > w/H) */
  const firstFailure = (w, H, mu) => (mu < w / H ? 'slide' : 'tip');
  /* Төменгі қырын айналған қозғалыс: φ — қораптың еңістен көтерілу бұрышы. Момент: τ = (mg/2)[H sin(θ+φ) − w cos(θ+φ)] */
  const tipTorque = (m, w, H, th, phi, g = G) => 0.5 * m * g * (H * Math.sin(th + phi) - w * Math.cos(th + phi));
  const tipInertia = (m, w, H) => (m * (w * w + H * H)) / 3;
  function tipStep(st, p, dt, h = 1 / 4000) {
    const I = tipInertia(p.m, p.w, p.H), f = (s) => [s[1], tipTorque(p.m, p.w, p.H, p.th, s[0], p.g || G) / I - (p.c || 0) * s[1]];
    let rem = dt;
    while (rem > 1e-14) {
      const d = Math.min(h, rem); rem -= d; const s = rk4([st.phi, st.w], d, f); st.phi = s[0]; st.w = s[1]; st.t += d;
      if (st.phi >= Math.PI / 2) { st.phi = Math.PI / 2; if (st.w > 0) st.w = 0; st.fallen = true; }               // қорап төменгі қабырғасына жатты (еңіс бетіне жанасты)
      if (st.phi <= 0) { st.phi = 0; if (st.w < 0) st.w = 0; }                                                    // табанына қайта отырды (еңіс тірейді)
    }
    return st;
  }
  const tipInit = (phi0 = 0) => ({ phi: phi0, w: 0, t: 0, fallen: false });
  /* Массалар центрінің биіктігі (тірекке қатысты, әлемдік тік бойынша) — қораптың бұрыштарын айналдыру арқылы тікелей есептеледі */
  function tipComHeight(w, H, th, phi) {
    // еңіс жүйесі: x — еңіс бойымен төмен, y — нормаль; тірек — шығу тегі; қорап x∈[−w,0]
    const cx = -w / 2, cy = H / 2, c = Math.cos(-phi), s = Math.sin(-phi);
    const rx = cx * c - cy * s, ry = cx * s + cy * c;                    // φ бұрышына төмен қарай бұру (сағат тілімен)
    const up = [-Math.sin(th), Math.cos(th)];                            // әлемдік «жоғары» еңіс жүйесінде
    return rx * up[0] + ry * up[1];
  }
  /* Қорап режимі (жазықты баяу көтергендегі «бірінші» құбылыс). tgθ > μ және μ < w/H → сырғиды;
     әйтпесе θ + φ₀ > β = atan(w/H) → аударылады (тірек қыры сырғымайды деп есептелінеді); болмаса тұрады */
  function boxRegime(th, w, H, mu, phi0 = 0) {
    const beta = Math.atan(w / H);
    if (mu < w / H && th > Math.atan(mu)) return 'slide';
    return th + phi0 > beta ? 'tip' : 'stay';
  }
  /* Массалар центрінің көлденең координатасы (төменгі қырдан, әлемдік көлденең бағытта, оңға — еңіс төмен қарай) */
  function tipComX(w, H, th, phi) {
    const cx = -w / 2, cy = H / 2, c = Math.cos(phi), s = -Math.sin(phi);
    const rx = cx * c - cy * s, ry = cx * s + cy * c;
    return rx * Math.cos(th) + ry * Math.sin(th);
  }
  /* ---------- Көпір: екі тірек, жүктер + арқалықтың өз салмағы (ортасында) ---------- */
  function bridgeReactions(a, b, Lb, Wb, loads) {
    const all = loads.concat([{ w: Wb, x: Lb / 2 }]);
    return beamReactions(a, b, all);
  }
  /* Сырғу: a = g(sinθ − μcosθ) */
  const slideAccel = (th, mu, g = G) => Math.max(0, g * (Math.sin(th) - mu * Math.cos(th)));

  /* ---------- Массалар центрі ---------- */
  /* Нүктелік массалар: [{m, x, y}] → {m, x, y}; r_c = Σ m_i r_i / Σ m_i */
  function comPoints(pts) {
    let m = 0, x = 0, y = 0; for (const p of pts) { m += p.m; x += p.m * p.x; y += p.m * p.y; }
    return { m, x: x / m, y: y / m };
  }
  /* Біртекті жұқа пластина, тіктөртбұрыштардан құралған: [{x0,x1,y0,y1}], тығыздық sigma (кг/м²) → {m, x, y} */
  function comRects(rects, sigma = 1) {
    let A = 0, x = 0, y = 0;
    for (const r of rects) { const a = (r.x1 - r.x0) * (r.y1 - r.y0); A += a; x += a * (r.x0 + r.x1) / 2; y += a * (r.y0 + r.y1) / 2; }
    return { m: sigma * A, x: x / A, y: y / A };
  }
  /* Инерция моменті массалар центрі арқылы (пластина жазықтығына перпендикуляр ось): Штейнер теоремасы */
  function inertiaRects(rects, sigma = 1) {
    const c = comRects(rects, sigma); let I = 0;
    for (const r of rects) {
      const w = r.x1 - r.x0, h = r.y1 - r.y0, m = sigma * w * h, dx = (r.x0 + r.x1) / 2 - c.x, dy = (r.y0 + r.y1) / 2 - c.y;
      I += (m * (w * w + h * h)) / 12 + m * (dx * dx + dy * dy);
    }
    return I;
  }
  const inertiaPoints = (pts) => { const c = comPoints(pts); return pts.reduce((a, p) => a + p.m * ((p.x - c.x) ** 2 + (p.y - c.y) ** 2), 0); };
  /* Т-тәрізді пластина: үстіңгі жолақ a×b (ені × биіктігі), аяғы c×d; аяқтың төменгі шеті y=0, симметрия осі x=0 */
  const tShape = (a, b, c, d) => [{ x0: -c / 2, x1: c / 2, y0: 0, y1: d }, { x0: -a / 2, x1: a / 2, y0: d, y1: d + b }];

  /* ---------- Бекітілген нүктеден ілінген дене (физикалық маятник) ----------
     Дене: {m, cx, cy, I} — массасы, массалар центрі (дене жүйесінде), COM арқылы инерция моменті. Бекіту нүктесі pin={x,y} (дене жүйесінде).
     ψ — дененің сағат тіліне қарсы бұрылу бұрышы, бастапқыда дене жүйесі әлемдікпен беттеседі. */
  const hangArm = (b, pin) => ({ rx: b.cx - pin.x, ry: b.cy - pin.y });
  const hangInertia = (b, pin) => { const r = hangArm(b, pin); return b.I + b.m * (r.rx * r.rx + r.ry * r.ry); };
  /* Ауырлық күшінің моменті бекіту нүктесіне қатысты: −m g x_com(ψ) */
  function hangTorque(b, pin, psi, g = G) { const r = hangArm(b, pin); return -b.m * g * (r.rx * Math.cos(psi) - r.ry * Math.sin(psi)); }
  /* COM-тың бекіту нүктесінен жоғары биіктігі */
  function hangHeight(b, pin, psi) { const r = hangArm(b, pin); return r.rx * Math.sin(psi) + r.ry * Math.cos(psi); }
  const hangEnergy = (st, b, pin, g = G) => 0.5 * hangInertia(b, pin) * st.w * st.w + b.m * g * hangHeight(b, pin, st.psi);
  /* Орнықты тепе-теңдік: COM дәл бекіту нүктесінің астында. Бұрыш (−π, π] */
  function hangEquilibrium(b, pin) {
    const r = hangArm(b, pin); let a = -Math.PI / 2 - Math.atan2(r.ry, r.rx);
    while (a <= -Math.PI) a += 2 * Math.PI; while (a > Math.PI) a -= 2 * Math.PI; return a;
  }
  const hangSmallPeriod = (b, pin, g = G) => { const r = hangArm(b, pin), d = Math.hypot(r.rx, r.ry); return d > 1e-12 ? 2 * Math.PI * Math.sqrt(hangInertia(b, pin) / (b.m * g * d)) : Infinity; };
  const hangInit = (psi0 = 0) => ({ psi: psi0, w: 0, t: 0 });
  /* RK4; c — тұтқыр өшу коэффициенті (Н·м·с) */
  function hangStep(st, b, pin, dt, c = 0, g = G, h = 1 / 2000) {
    const I = hangInertia(b, pin), f = (s) => [s[1], (hangTorque(b, pin, s[0], g) - c * s[1]) / I];
    let rem = dt; while (rem > 1e-14) { const d = Math.min(h, rem); rem -= d; const s = rk4([st.psi, st.w], d, f); st.psi = s[0]; st.w = s[1]; st.t += d; }
    return st;
  }
  /* Тірек ішінде ме: массалар центрінің проекциясы [x0,x1] аралығында болса — тұрақты */
  const insideSupport = (xc, x0, x1) => xc >= Math.min(x0, x1) && xc <= Math.max(x0, x1);

  return { G, comPoints, comRects, inertiaRects, inertiaPoints, tShape, hangArm, hangInertia, hangTorque, hangHeight, hangEnergy, hangEquilibrium, hangSmallPeriod, hangInit, hangStep, insideSupport, tipComX, leverTorque0, leverInertia, leverBalancePivot, leverTotalMass, leverInit, leverStep, leverEnergy, beamReactions, profile, slideDeriv, slideEnergy, slideSmallPeriod, equilibriumKind, rk4,
    tipCriticalAngle, slideCriticalAngle, firstFailure, boxRegime, bridgeReactions, tipTorque, tipInertia, tipInit, tipStep, tipComHeight, slideAccel };
});
