/* Механикалық толқындар физикасы (таза математика, DOM жоқ):
   1) бегуші толқын (көлденең және қума), 2) жіптегі толқын теңдеуі (ақырлы айырымдар, c = 1 — дәл),
   3) тұрғын толқын (резонанс, түйін/шоқтық), 4) су бетіндегі екі когерентті көздің интерференциясы. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else { root.PL = root.PL || {}; root.PL.X_waves = factory(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const TAU = 2 * Math.PI;

  /* ================= 1. БЕГУШІ ТОЛҚЫН ================= */
  const wavenumber = (lam) => TAU / lam, omega = (f) => TAU * f, speed = (lam, f) => lam * f;
  const stringSpeed = (T, mu) => Math.sqrt(T / mu);                                   // жіптегі толқын жылдамдығы v = √(T/μ)
  /* y(x,t) = A sin(kx − ωt + φ), оң бағытқа таралады */
  const disp = (A, k, w, phi, x, t) => A * Math.sin(k * x - w * t + phi);
  const dispVel = (A, k, w, phi, x, t) => -A * w * Math.cos(k * x - w * t + phi);      // бөлшектің жылдамдығы ∂y/∂t
  const strain = (A, k, w, phi, x, t) => A * k * Math.cos(k * x - w * t + phi);        // ∂ξ/∂x (қума толқын): δρ/ρ = −∂ξ/∂x
  const density = (A, k, w, phi, x, t) => -strain(A, k, w, phi, x, t);
  /* қума толқын: x₀ тепе-теңдік орнындағы бөлшектің нақты орны */
  const longPos = (x0, A, k, w, phi, t) => x0 + disp(A, k, w, phi, x0, t);
  /* тұрғын толқын: екі қарсы толқынның қосындысы = 2A sin(kx) cos(ωt) */
  const standing = (A, k, w, x, t) => 2 * A * Math.sin(k * x) * Math.cos(w * t);
  const fFixedFixed = (n, v, L) => n * v / (2 * L);                                    // екі ұшы бекітілген: L = nλ/2
  const fFixedFree = (n, v, L) => (2 * n - 1) * v / (4 * L);                           // бір ұшы бос: L = (2n−1)λ/4
  /* түйіндер мен шоқтықтар (бекітілген ұшынан x_b қашықтықта: түйін x = jλ/2, шоқтық x = (j+½)λ/2) */
  const nodesFrom = (lam, L) => { const a = []; for (let j = 0; j * lam / 2 <= L + 1e-12; j++) a.push(j * lam / 2); return a; };
  const antinodesFrom = (lam, L) => { const a = []; for (let j = 0; (j + 0.5) * lam / 2 <= L + 1e-12; j++) a.push((j + 0.5) * lam / 2); return a; };

  /* ================= 2. ЖІП: ТОЛҚЫН ТЕҢДЕУІ y_tt = v² y_xx − γ y_t ================= */
  /* Тор: dx = L/N, dt = dx/v (Курант саны c = 1: схема таралатын толқындар үшін дәл, дисперсиясыз). */
  function stringInit(N) { return { N, y: new Float64Array(N + 1), yp: new Float64Array(N + 1), n: 0 }; }
  /* p: { gamma, left: {type:'fixed'|'drive'|'free', a, w, phi}, right: 'fixed'|'free'|'open', dt } */
  function stringStep(s, p) {
    const N = s.N, y = s.y, yp = s.yp, g = 0.5 * (p.gamma || 0) * p.dt, d = 1 + g, yn = new Float64Array(N + 1);
    for (let i = 1; i < N; i++) yn[i] = (y[i + 1] + y[i - 1] - (1 - g) * yp[i]) / d;
    const tn = (s.n + 1) * p.dt, L = p.left;
    if (L.type === 'flux') yn[0] = (2 * y[1] + 2 * L.dx * L.eps * Math.sin(L.w * tn + (L.phi || 0)) - (1 - g) * yp[0]) / d;     // ашық ұш + нүктелік көз: y_x(0) = −ε·sin(ωt) (елес түйін)
    else if (L.type === 'fixed') yn[0] = 0; else if (L.type === 'drive') yn[0] = L.a * Math.sin(L.w * tn + (L.phi || 0)); else yn[0] = (2 * y[1] - (1 - g) * yp[0]) / d;
    if (p.right === 'fixed') yn[N] = 0; else if (p.right === 'free') yn[N] = (2 * y[N - 1] - (1 - g) * yp[N]) / d; else yn[N] = y[N - 1];   // 'open' — сәуле шығарушы (жұтқыш) шарт
    s.yp = y; s.y = yn; s.n++; return s;
  }
  /* бастапқы шарт: y(x,0)=f(x), y_t=0 */
  /* y(−dt) = y(0) + ½dt²·y_tt = ½(y_{i−1} + y_{i+1}) (c=1): 2-ретті дәлдік */
  function stringSetStatic(s, f, dx) { for (let i = 0; i <= s.N; i++) s.y[i] = f(i * dx); for (let i = 0; i <= s.N; i++) s.yp[i] = (i === 0 || i === s.N) ? s.y[i] : 0.5 * (s.y[i - 1] + s.y[i + 1]); s.n = 0; }
  /* оңға таралатын импульс: y(x,−dt) = f(x+dx) (c=1) */
  function stringSetPulse(s, f, dx, dir = 1) { for (let i = 0; i <= s.N; i++) { s.y[i] = f(i * dx); s.yp[i] = f(i * dx + dir * dx); } s.n = 0; }
  /* дәл сақталатын энергия (секіру схемасының): E = ½μΣ((yⁿ⁺¹−yⁿ)/dt)²dx + ½TΣ(Δyⁿ⁺¹)(Δyⁿ)/dx; μ=T=1 алынса — қатынас */
  function stringEnergy(s, p) {
    const N = s.N, dx = p.dx, dt = p.dt, mu = p.mu, T = p.T; let K = 0, U = 0;
    for (let i = 0; i <= N; i++) { const v = (s.y[i] - s.yp[i]) / dt; K += 0.5 * mu * v * v * dx * ((i === 0 || i === N) ? 0.5 : 1); }
    for (let i = 0; i < N; i++) U += 0.5 * T * (s.y[i + 1] - s.y[i]) * (s.yp[i + 1] - s.yp[i]) / dx;
    return K + U;
  }
  const gauss = (x0, w, a) => (x) => a * Math.exp(-(((x - x0) / w) ** 2));

  /* ================= 3. СУ БЕТІ: ЕКІ КӨЗДІҢ ИНТЕРФЕРЕНЦИЯСЫ ================= */
  /* Дөңгелек толқын (2D, алыс аймақ): h = Σ A/√r · sin(kr − ωt + φ). Көздер: {x,z,A,phi}. r₀ — көзге жақын сингулярлықты қиып тастау. */
  function rippleHeight(x, z, t, srcs, k, w, r0 = 0.01) {
    let h = 0; for (const s of srcs) { const r = Math.max(Math.hypot(x - s.x, z - s.z), r0); h += s.A / Math.sqrt(r) * Math.sin(k * r - w * t + (s.phi || 0)); } return h;
  }
  /* h және ∇h (беттің нормалі үшін) бір өтуде. front = {v, lam, t}: фронт r = v·t жеткенге дейін толқын жоқ (жұмсақ басталу) */
  function rippleField(x, z, t, srcs, k, w, front, out, r0 = 0.01) {
    let h = 0, hx = 0, hz = 0;
    for (const s of srcs) {
      const dx = x - s.x, dz = z - s.z, r = Math.max(Math.hypot(dx, dz), r0), ph = k * r - w * t + (s.phi || 0), sn = Math.sin(ph), cs = Math.cos(ph), A = s.A / Math.sqrt(r);
      let f = 1; if (front) { const q = Math.min(1, Math.max(0, (front.v * front.t - r) / front.lam)); f = q * q * (3 - 2 * q); }
      const dr = (-0.5 * sn / r + k * cs) * A * f;                                   // ∂h/∂r
      h += A * sn * f; hx += dr * dx / r; hz += dr * dz / r;
    }
    out[0] = h; out[1] = hx; out[2] = hz; return out;
  }
  const pathDiff = (x, z, s1, s2) => Math.hypot(x - s1.x, z - s1.z) - Math.hypot(x - s2.x, z - s2.z);
  /* көздер фазасы бірдей: максимум Δ = mλ, минимум Δ = (m+½)λ; фаза айырмасы π болса, шарттар алмасады */
  const countMaxima = (d, lam, inPhase = true) => inPhase ? 2 * Math.ceil(d / lam - 1e-9) - 1 : 2 * Math.ceil(d / lam - 0.5 - 1e-9);
  const countMinima = (d, lam, inPhase = true) => inPhase ? 2 * Math.ceil(d / lam - 0.5 - 1e-9) : 2 * Math.ceil(d / lam - 1e-9) - 1;
  /* гипербола Δ = r₁ − r₂ = c·λ, көздер (±d/2, 0): x²/a² − z²/b² = 1, a = Δ/2, b² = (d/2)² − a² */
  function hyperbola(delta, d, n = 80, zMax = 3) {                                   // көздер s₁ = (−d/2, 0), s₂ = (+d/2, 0); Δ = r₁ − r₂
    const a = Math.abs(delta) / 2, c = d / 2; if (a >= c - 1e-12) return null; const b = Math.sqrt(c * c - a * a), pts = [];
    if (a < 1e-12) { for (let i = 0; i <= n; i++) pts.push([0, -zMax + 2 * zMax * i / n]); return pts; }   // Δ = 0: орталық перпендикуляр
    const tm = Math.asinh(zMax / b), sg = delta > 0 ? 1 : -1;                          // Δ > 0: нүкте s₂-ге жақын (x > 0)
    for (let i = 0; i <= n; i++) { const t = -tm + 2 * tm * i / n; pts.push([sg * a * Math.cosh(t), b * Math.sinh(t)]); }
    return pts;
  }
  const amplitudeAt = (x, z, srcs, k, w) => { let mx = 0; const T = TAU / w, n = 64; for (let i = 0; i < n; i++) mx = Math.max(mx, Math.abs(rippleHeight(x, z, i * T / n, srcs, k, w, 1e-9))); return mx; };

  return { TAU, wavenumber, omega, speed, stringSpeed, disp, dispVel, strain, density, longPos, standing, fFixedFixed, fFixedFree, nodesFrom, antinodesFrom,
    stringInit, stringStep, stringSetStatic, stringSetPulse, stringEnergy, gauss,
    rippleHeight, rippleField, pathDiff, countMaxima, countMinima, hyperbola, amplitudeAt };
});
