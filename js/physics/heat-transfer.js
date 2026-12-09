/* Жылу алмасу физикасы (таза математика, DOM жоқ):
   1) жылуөткізгіштік: өзек үшін T_t = αT_xx − b(T−Tₐ) (Кранк–Николсон), Фурье қатары, жартылай шексіз өзек (erfc), қанатша (fin) шешімі, Q = kAΔT/L;
   2) конвекция: бүйірінен қыздырылатын шаршы қуыс, Буссинеск теңдеулері (ψ–ω–θ), Нуссельт саны (де Вал Дэвис эталоны);
   3) сәулелену: Стефан–Больцман, Вин, Планк, абсолют қара дененің түсі (CIE 1931), Жердің тепе-теңдік температурасы;
   4) термос: C·dT/dt = −G(T−Tₐ) − εσA(T⁴−Tₐ⁴) (RK4) және оның нақты (жабық) шешімдері. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else { root.PL = root.PL || {}; root.PL.X_heat = factory(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const PI = Math.PI;
  const SIGMA = 5.670374419e-8, B_WIEN = 2.897771955e-3, H = 6.62607015e-34, CL = 299792458, KB = 1.380649e-23, C2 = H * CL / KB; // C2 = hc/k = 1,4388·10⁻² м·К
  const T0K = 273.15;

  /* ================= 0. МАТЕРИАЛДАР ================= */
  /* k — жылуөткізгіштік, Вт/(м·К); ρ — тығыздық, кг/м³; c — меншікті жылу сыйымдылығы, Дж/(кг·К); Tm — балауыз (парафин) балқу температурасы 60 °C */
  const MAT = {
    cu: { name: 'Мыс', k: 401, rho: 8960, c: 385, col: [0.86, 0.45, 0.24] },
    al: { name: 'Алюминий', k: 237, rho: 2700, c: 897, col: [0.80, 0.82, 0.86] },
    brass: { name: 'Жез', k: 120, rho: 8500, c: 380, col: [0.90, 0.72, 0.28] },
    fe: { name: 'Болат', k: 50, rho: 7850, c: 490, col: [0.55, 0.58, 0.64] },
    glass: { name: 'Шыны', k: 1.0, rho: 2500, c: 840, col: [0.62, 0.86, 0.80] },
    wood: { name: 'Ағаш', k: 0.15, rho: 600, c: 1700, col: [0.72, 0.50, 0.28] },
  };
  const alphaOf = (m) => m.k / (m.rho * m.c);                                         // температура өткізгіштік α = k/(ρc), м²/с
  const T_WAX = 60;                                                                    // парафиннің балқу температурасы, °C

  /* Фурье заңы: жылу ағыны (қуат) P = kA(T₁−T₂)/L */
  const conductionPower = (k, A, dT, L) => k * A * dT / L;
  /* көп қабатты қабырға: R = Σ Lᵢ/(kᵢA) + 1/(h₁A) + 1/(h₂A); қабат шекараларының температуралары */
  function wallSteady(layers, A, Tin, Tout, hin, hout) {
    const Rs = [1 / (hin * A), ...layers.map((l) => l.L / (l.k * A)), 1 / (hout * A)], R = Rs.reduce((a, b) => a + b, 0), P = (Tin - Tout) / R;
    const T = [Tin]; let t = Tin; for (const r of Rs) { t -= P * r; T.push(t); } return { R, P, T };           // T[0]=Tin, T[last]=Tout
  }

  /* ================= 1. ӨЗЕКТЕГІ ЖЫЛУӨТКІЗГІШТІК ================= */
  /* erf/erfc (Тейлор қатары |x|<3, асимптотика x≥3) */
  function erf(x) {
    const ax = Math.abs(x); if (ax > 6) return Math.sign(x);
    if (ax < 3) { let s = 0, term = ax; for (let n = 0; n < 80; n++) { s += term / (2 * n + 1); term *= -ax * ax / (n + 1); if (Math.abs(term) < 1e-18) break; } return Math.sign(x) * 2 / Math.sqrt(PI) * s; }
    return Math.sign(x) * (1 - erfcLarge(ax));
  }
  function erfcLarge(x) { let s = 1, t = 1; for (let n = 1; n < 12; n++) { t *= -(2 * n - 1) / (2 * x * x); s += t; } return Math.exp(-x * x) / (x * Math.sqrt(PI)) * s; }
  const erfc = (x) => (x < 3 ? 1 - erf(x) : erfcLarge(x));
  function erfcinv(y) { let lo = 0, hi = 6; for (let i = 0; i < 80; i++) { const m = 0.5 * (lo + hi); if (erfc(m) > y) lo = m; else hi = m; } return 0.5 * (lo + hi); }

  /* жартылай шексіз өзек, x=0 ұшы Th-та: T = T0 + (Th−T0)·erfc(x/(2√(αt))) */
  const semiInf = (x, t, alpha, T0, Th) => (t <= 0 ? (x <= 0 ? Th : T0) : T0 + (Th - T0) * erfc(x / (2 * Math.sqrt(alpha * t))));
  /* балауыз түйреуіші x_m қашықтықта (T_m) балқитын уақыт: x_m = 2√(αt)·erfc⁻¹(θ_m) ⇒ t = (x_m/(2·erfc⁻¹θ_m))²/α */
  const waxTime = (x, alpha, T0, Th, Tm = T_WAX) => { const th = (Tm - T0) / (Th - T0); return th >= 1 ? Infinity : Math.pow(x / (2 * erfcinv(th)), 2) / alpha; };
  const waxFront = (t, alpha, T0, Th, Tm = T_WAX) => { const th = (Tm - T0) / (Th - T0); return th >= 1 ? 0 : 2 * Math.sqrt(alpha * t) * erfcinv(th); };

  /* екі ұшы да бекітілген (T(0)=Th, T(L)=Tc), бастапқы T0: стационар сызық + синус қатары */
  function rodFourier(x, t, p) {
    const { L, alpha, T0, Th, Tc } = p, terms = p.terms || 400;
    let T = Tc + (Th - Tc) * (1 - x / L);
    for (let n = 1; n <= terms; n++) {
      const sg = n % 2 ? -1 : 1, kk = n * PI / L, bn = 2 / (n * PI) * ((T0 - Th) * (1 - sg) - (Th - Tc) * sg);
      T += bn * Math.sin(kk * x) * Math.exp(-alpha * kk * kk * t);
    }
    return T;
  }
  /* бүйір бетінен жылу жоғалтатын өзек (қанатша): T−Tₐ = θh·sinh(m(L−x))/sinh(mL) + θc·sinh(mx)/sinh(mL),  m² = hP/(kA) */
  const finM2 = (h, d, k) => 4 * h / (k * d);                                          // дөңгелек өзек: P/A = 4/d
  function finSteady(x, L, m, Th, Tc, Ta) { const s = Math.sinh(m * L); return Ta + (Th - Ta) * Math.sinh(m * (L - x)) / s + (Tc - Ta) * Math.sinh(m * x) / s; }

  /* Кранк–Николсон (θ-схема) тор: T_t = α T_xx − b (T − Tₐ);  сол ұш: Th (бекітілген); оң ұш: Tc (бекітілген) немесе null (оқшауланған) */
  function rodInit(N, L, T0) { return { N, L, dx: L / N, T: new Float64Array(N + 1).fill(T0), t: 0 }; }
  function thomas(a, b, c, d, n) {
    const cp = new Float64Array(n), dp = new Float64Array(n), x = new Float64Array(n);
    cp[0] = c[0] / b[0]; dp[0] = d[0] / b[0];
    for (let i = 1; i < n; i++) { const m = b[i] - a[i] * cp[i - 1]; cp[i] = c[i] / m; dp[i] = (d[i] - a[i] * dp[i - 1]) / m; }
    x[n - 1] = dp[n - 1]; for (let i = n - 2; i >= 0; i--) x[i] = dp[i] - cp[i] * x[i + 1]; return x;
  }
  /* p: { alpha, Th, Tc|null, Ta, b (1/с), theta (0,5 = КН; 1 = жасырын Эйлер) } */
  function rodStep(r, dt, p) {
    const N = r.N, n = N + 1, T = r.T, dx2 = r.dx * r.dx, al = p.alpha, b = p.b || 0, Ta = p.Ta, th = p.theta == null ? 0.5 : p.theta, rr = al * dt / dx2;
    const a = new Float64Array(n), bb = new Float64Array(n), c = new Float64Array(n), d = new Float64Array(n);
    const Lop = (i) => { if (i === N && p.Tc == null) return al * 2 * (T[N - 1] - T[N]) / dx2 - b * (T[N] - Ta); return al * (T[i - 1] - 2 * T[i] + T[i + 1]) / dx2 - b * (T[i] - Ta); };
    bb[0] = 1; d[0] = p.Th;
    for (let i = 1; i < N; i++) { a[i] = -th * rr; c[i] = -th * rr; bb[i] = 1 + 2 * th * rr + th * b * dt; d[i] = T[i] + (1 - th) * dt * Lop(i) + th * b * dt * Ta; }
    if (p.Tc == null) { a[N] = -2 * th * rr; bb[N] = 1 + 2 * th * rr + th * b * dt; d[N] = T[N] + (1 - th) * dt * Lop(N) + th * b * dt * Ta; } else { bb[N] = 1; d[N] = p.Tc; }
    const x = thomas(a, bb, c, d, n); r.T.set(x); r.t += dt; return r;
  }
  /* бір сызықты өзектегі жылу ағыны x орнында, Q = −kA·dT/dx (екінші ретті айырым) */
  function rodFlux(r, i, k, A) { const N = r.N, T = r.T; let g; if (i === 0) g = (-3 * T[0] + 4 * T[1] - T[2]) / (2 * r.dx); else if (i === N) g = (3 * T[N] - 4 * T[N - 1] + T[N - 2]) / (2 * r.dx); else g = (T[i + 1] - T[i - 1]) / (2 * r.dx); return -k * A * g; }

  /* ================= 2. КОНВЕКЦИЯ: бүйірінен қыздырылатын қуыс ================= */
  /* Өлшемсіз теңдеулер (ұзындық L, уақыт L²/α, жылдамдық α/L, θ = (T−T_c)/(T_h−T_c)):
       ω_t + uω_x + vω_y = Pr∇²ω + Ra·Pr·θ_x,   ∇²ψ = −ω,  u = ψ_y,  v = −ψ_x,   θ_t + uθ_x + vθ_y = ∇²θ.
     Сол қабырға θ=1 (ыстық), оң қабырға θ=0 (суық), жоғарғы/төменгі — адиабат (θ_y=0); тұтқырлық: ψ=0, Томның ω-шарты. */
  const rayleigh = (g, beta, dT, L, nu, alpha) => g * beta * dT * L * L * L / (nu * alpha);
  const FLUID = { air: { name: 'Ауа (20 °C)', nu: 1.516e-5, alpha: 2.12e-5, beta: 1 / 293.15 }, water: { name: 'Су (20 °C)', nu: 1.004e-6, alpha: 1.43e-7, beta: 2.07e-4 } };
  function createCavity(o) {
    const N = o.N || 41, h = 1 / (N - 1), M = N * N, c = { N, h, Ra: o.Ra, Pr: o.Pr == null ? 0.71 : o.Pr, t: 0, steps: 0, psi: new Float64Array(M), om: new Float64Array(M), th: new Float64Array(M), tmp: new Float64Array(M), tmpT: new Float64Array(M), sorIts: 0 };
    const t0 = o.theta0 == null ? 0 : o.theta0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) c.th[j * N + i] = i === 0 ? 1 : i === N - 1 ? 0 : t0;
    c.dtMax = o.dtMax || 1e9; return c;
  }
  function cavityPoisson(c, tol) {
    const N = c.N, h2 = c.h * c.h, psi = c.psi, om = c.om, w = 2 / (1 + Math.sin(PI / (N - 1))) - 0.02;                      // SOR (ω ≈ оптимал)
    let it = 0;
    for (; it < 400; it++) {
      let dm = 0, pm = 1e-30;
      for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
        const k = j * N + i, nv = 0.25 * (psi[k - 1] + psi[k + 1] + psi[k - N] + psi[k + N] + h2 * om[k]), d = w * (nv - psi[k]); psi[k] += d; if (Math.abs(d) > dm) dm = Math.abs(d);
        if (Math.abs(psi[k]) > pm) pm = Math.abs(psi[k]);
      }
      if (dm < tol * pm) { it++; break; }
    }
    c.sorIts += it;
  }
  function cavityVel(c, i, j) { const N = c.N, k = j * N + i, p = c.psi; return [(p[k + N] - p[k - N]) / (2 * c.h), -(p[k + 1] - p[k - 1]) / (2 * c.h)]; }
  function cavityDt(c) {
    let um = 1e-9; const N = c.N, p = c.psi;
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const k = j * N + i, u = (p[k + N] - p[k - N]) / (2 * c.h), v = -(p[k + 1] - p[k - 1]) / (2 * c.h), s = Math.abs(u) + Math.abs(v); if (s > um) um = s; }
    const dd = 0.9 * c.h * c.h / (4 * Math.max(1, c.Pr)), dc = 0.9 * 4 * Math.max(1, c.Pr) * 0.25 / (um * um) * 1, dv = 0.35 * c.h / um;
    return Math.min(dd, Math.min(dc, dv), c.dtMax);
  }
  /* бір уақыт қадамы (айқын Эйлер, орталық айырымдар); dtFix — қадамды қолмен беру */
  function cavityStep(c, dtFix, tol) {
    const N = c.N, h = c.h, h2 = h * h, Pr = c.Pr, RaPr = c.Ra * c.Pr, psi = c.psi, om = c.om, th = c.th, dt = dtFix || cavityDt(c);
    cavityPoisson(c, tol || 1e-6);
    for (let i = 0; i < N; i++) {                                                      // Том: ω_қабырға = −2ψ₁/h²
      om[i] = -2 * psi[N + i] / h2; om[(N - 1) * N + i] = -2 * psi[(N - 2) * N + i] / h2;
    }
    for (let j = 0; j < N; j++) { om[j * N] = -2 * psi[j * N + 1] / h2; om[j * N + N - 1] = -2 * psi[j * N + N - 2] / h2; }
    const on = c.tmp, tn = c.tmpT;
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
      const k = j * N + i, u = (psi[k + N] - psi[k - N]) / (2 * h), v = -(psi[k + 1] - psi[k - 1]) / (2 * h);
      const wx = (om[k + 1] - om[k - 1]) / (2 * h), wy = (om[k + N] - om[k - N]) / (2 * h), lw = (om[k + 1] + om[k - 1] + om[k + N] + om[k - N] - 4 * om[k]) / h2;
      const tx = (th[k + 1] - th[k - 1]) / (2 * h), ty = (th[k + N] - th[k - N]) / (2 * h), lt = (th[k + 1] + th[k - 1] + th[k + N] + th[k - N] - 4 * th[k]) / h2;
      on[k] = om[k] + dt * (-u * wx - v * wy + Pr * lw + RaPr * tx);
      tn[k] = th[k] + dt * (-u * tx - v * ty + lt);
    }
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const k = j * N + i; om[k] = on[k]; th[k] = tn[k]; }
    for (let i = 1; i < N - 1; i++) { th[i] = (4 * th[N + i] - th[2 * N + i]) / 3; th[(N - 1) * N + i] = (4 * th[(N - 2) * N + i] - th[(N - 3) * N + i]) / 3; }   // адиабат (2-ші ретті)
    th[0] = 1; th[(N - 1) * N] = 1; th[N - 1] = 0; th[N * N - 1] = 0;
    c.t += dt; c.steps++; return dt;
  }
  /* локалды Нуссельт саны қабырғада: Nu(y) = −θ_x (2-ші ретті біржақты айырым); орташасы — трапеция */
  function cavityNuWall(c, side) {
    const N = c.N, h = c.h, th = c.th; let s = 0, prev = 0;
    for (let j = 0; j < N; j++) {
      const k = j * N, nu = side === 'hot' ? (3 * th[k] - 4 * th[k + 1] + th[k + 2]) / (2 * h) : (-3 * th[k + N - 1] + 4 * th[k + N - 2] - th[k + N - 3]) / (2 * h);
      if (j > 0) s += 0.5 * (nu + prev) * h; prev = nu;
    }
    return s;
  }
  /* x бағанындағы толық ағын Nu(x) = ∫₀¹ (u·θ − θ_x) dy — тұрақты (энергия сақталады) */
  function cavityNuAt(c, i) {
    const N = c.N, h = c.h, th = c.th; let s = 0, prev = 0;
    for (let j = 0; j < N; j++) {
      const k = j * N + i, v = (i === 0 || i === N - 1 || j === 0 || j === N - 1) ? 0 : (-(c.psi[k + 1] - c.psi[k - 1]) / (2 * h));   // х-ағынға v емес u керек: төменде түзетіледі
      void v; let u = 0; if (j > 0 && j < N - 1 && i > 0 && i < N - 1) u = (c.psi[k + N] - c.psi[k - N]) / (2 * h);
      // x-бағыттағы конвективті ағын: u·θ,  жылу өткізгіштік: −θ_x
      const tx = i === 0 ? (-3 * th[k] + 4 * th[k + 1] - th[k + 2]) / (2 * h) : i === N - 1 ? (3 * th[k] - 4 * th[k - 1] + th[k - 2]) / (2 * h) : (th[k + 1] - th[k - 1]) / (2 * h);
      const f = u * th[k] - tx; if (j > 0) s += 0.5 * (f + prev) * h; prev = f;
    }
    return s;
  }
  function cavityMax(c) {
    const N = c.N; let umax = 0, yu = 0, vmax = 0, xv = 0, psiMax = 0;
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const k = j * N + i; if (Math.abs(c.psi[k]) > psiMax) psiMax = Math.abs(c.psi[k]); }
    const im = (N - 1) >> 1, jm = (N - 1) >> 1;
    for (let j = 1; j < N - 1; j++) { const u = cavityVel(c, im, j)[0]; if (Math.abs(u) > Math.abs(umax)) { umax = u; yu = j * c.h; } }
    for (let i = 1; i < N - 1; i++) { const v = cavityVel(c, i, jm)[1]; if (Math.abs(v) > Math.abs(vmax)) { vmax = v; xv = i * c.h; } }
    return { umax, yu, vmax, xv, psiMax };
  }
  /* тұрақты күйге жеткенше (θ және ω өзгерісі) */
  function cavitySolve(c, maxSteps, tolSteady) {
    const N = c.N; let prev = new Float64Array(c.th);
    for (let s = 0; s < maxSteps; s++) {
      const dt = cavityStep(c);
      if (s % 200 === 199) { let d = 0; for (let k = 0; k < N * N; k++) d = Math.max(d, Math.abs(c.th[k] - prev[k])); prev.set(c.th); if (d / (200 * dt) < tolSteady) return { steps: c.steps, converged: true }; }
    }
    return { steps: c.steps, converged: false };
  }
  /* бір нүктедегі интерполяция (ағын бөлшектері үшін): билинейлі */
  function sampleField(c, arr, x, y) {
    const N = c.N, gx = Math.min(Math.max(x, 0), 1) * (N - 1), gy = Math.min(Math.max(y, 0), 1) * (N - 1), i = Math.min(N - 2, Math.floor(gx)), j = Math.min(N - 2, Math.floor(gy)), fx = gx - i, fy = gy - j, k = j * N + i;
    return (arr[k] * (1 - fx) + arr[k + 1] * fx) * (1 - fy) + (arr[k + N] * (1 - fx) + arr[k + N + 1] * fx) * fy;
  }
  /* жылдамдық өрісі тор түйіндерінде (бақылау қабырғасында 0) */
  function cavityVelocityField(c, U, V) {
    const N = c.N; U.fill(0); V.fill(0);
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const k = j * N + i; U[k] = (c.psi[k + N] - c.psi[k - N]) / (2 * c.h); V[k] = -(c.psi[k + 1] - c.psi[k - 1]) / (2 * c.h); }
  }

  /* ================= 3. СӘУЛЕЛЕНУ ================= */
  const stefan = (eps, A, T, Ta = 0) => eps * SIGMA * A * (T ** 4 - Ta ** 4);              // таза қуат, Вт (T, Ta — К)
  const exitance = (T) => SIGMA * T ** 4;                                             // M = σT⁴, Вт/м²
  const wienLambda = (T) => B_WIEN / T;                                               // λ_max = b/T, м
  /* Планк: спектрлік шығару M_λ = 2πhc²/λ⁵ / (e^{hc/λkT} − 1), Вт/м³ */
  const planckM = (lam, T) => { const x = C2 / (lam * T); return x > 700 ? 0 : 2 * PI * H * CL * CL / (lam ** 5) / Math.expm1(x); };
  /* Планк интегралы λ₁…λ₂ (Симпсон), Вт/м² */
  function bandPower(l1, l2, T, n = 2000) { const hh = (l2 - l1) / n; let s = planckM(l1, T) + planckM(l2, T); for (let i = 1; i < n; i++) s += planckM(l1 + i * hh, T) * (i % 2 ? 4 : 2); return s * hh / 3; }
  /* λ=0…λ арасындағы үлес: Спарроу–Сесс қатары (Планк интегралынан тәуелсіз) */
  function fracBelow(lamT) {
    const z = C2 / lamT; let s = 0;
    for (let n = 1; n <= 200; n++) { const e = Math.exp(-n * z) / n * (z ** 3 + 3 * z * z / n + 6 * z / (n * n) + 6 / (n ** 3)); s += e; if (e < 1e-16 && n > 3) break; }
    return 15 / PI ** 4 * s;
  }
  const visibleFraction = (T) => fracBelow(780e-9 * T) - fracBelow(380e-9 * T);
  /* Жердің (планета) тепе-теңдік температурасы: T = T_s·√(R_s/(2d))·(1−A)^¼ */
  const planetTeq = (Ts, Rs, d, albedo = 0) => Ts * Math.sqrt(Rs / (2 * d)) * Math.pow(1 - albedo, 0.25);
  /* CIE 1931 қисықтарының аналитикалық жуықтауы (Вайман–Слоун–Ширли, 2013) */
  const gg = (l, mu, s1, s2) => { const t = (l - mu) / (l < mu ? s1 : s2); return Math.exp(-0.5 * t * t); };
  const xBar = (l) => 1.056 * gg(l, 599.8, 37.9, 31.0) + 0.362 * gg(l, 442.0, 16.0, 26.7) - 0.065 * gg(l, 501.1, 20.4, 26.2);
  const yBar = (l) => 0.821 * gg(l, 568.8, 46.9, 40.5) + 0.286 * gg(l, 530.9, 16.3, 31.1);
  const zBar = (l) => 1.217 * gg(l, 437.0, 11.8, 36.0) + 0.681 * gg(l, 459.0, 26.0, 13.8);
  function blackbodyXYZ(T) { let X = 0, Y = 0, Z = 0; for (let l = 360; l <= 830; l += 1) { const m = planckM(l * 1e-9, T); X += m * xBar(l); Y += m * yBar(l); Z += m * zBar(l); } return [X, Y, Z]; }
  function chromaticity(T) { const [X, Y, Z] = blackbodyXYZ(T), s = X + Y + Z; return { x: X / s, y: Y / s, Y }; }
  const xyz2lin = (X, Y, Z) => [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.2040 * Y + 1.0570 * Z];
  /* қара дененің көрінетін түсі: хроматикалық (max = 1) түс және жарқырау коэффициенті (Дрейпер нүктесі ≈ 798 K-ден бастап) */
  function blackbodyColor(T) {
    const [X, Y, Z] = blackbodyXYZ(T); let rgb = xyz2lin(X, Y, Z).map((v) => Math.max(0, v)); const mx = Math.max(...rgb, 1e-30); rgb = rgb.map((v) => v / mx);
    const Y0 = blackbodyXYZ(750)[1], Y1 = blackbodyXYZ(3200)[1], k = Math.min(1, Math.max(0, Math.log(Y / Y0) / Math.log(Y1 / Y0)));
    return { rgb, glow: Math.pow(k, 0.8), Y };
  }
  /* бір толқын ұзындығының (нм) спектрлік түсі (график үшін): CIE → sRGB, хроматикалық */
  function wavelengthRGB(nm) { let rgb = xyz2lin(xBar(nm), yBar(nm), zBar(nm)).map((v) => Math.max(0, v)); const mx = Math.max(...rgb, 1e-9); return rgb.map((v) => Math.pow(v / mx, 1 / 2.2)); }

  /* ================= 4. ТЕРМОС (жылу сыйымдылықты құрастыру моделі) ================= */
  /* C dT/dt = −G(T−Tₐ) − εσA(T⁴−Tₐ⁴);  T — К.  RK4 */
  function coolStep(T, dt, p) {
    const f = (x) => (-p.G * (x - p.Ta) - p.eps * SIGMA * p.A * (x ** 4 - p.Ta ** 4)) / p.C;
    const k1 = f(T), k2 = f(T + 0.5 * dt * k1), k3 = f(T + 0.5 * dt * k2), k4 = f(T + dt * k3); return T + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4);
  }
  const coolNewton = (T0, Ta, G, C, t) => Ta + (T0 - Ta) * Math.exp(-G * t / C);                  // тек конвекция/өткізгіштік (ε = 0)
  /* тек сәулелену: dT/dt = −a(T⁴−Tₐ⁴), a = εσA/C. Нақты t(T) жабық түрде */
  function radTime(T, T0, Ta, a) { const f = (x) => Math.log(Math.abs((x + Ta) / (x - Ta))) + 2 * Math.atan(x / Ta); return (f(T) - f(T0)) / (4 * a * Ta ** 3); }
  /* оқулықтағы әдісі: екі қабат (екі қабырға) арасындағы сәулелену, ε_эфф = 1/(1/ε₁ + 1/ε₂ − 1) */
  const epsEff = (e1, e2) => 1 / (1 / e1 + 1 / e2 - 1);
  /* үш ыдыс: қарапайым шыны, күмістелген (айналы), вакуумдық термос.  A — сыртқы бет ауданы, C = m·c_су */
  function vessels(volLiters = 0.5) {
    const C = volLiters * 4186, Ta = 293.15, A = 0.04;
    return {
      glass: { name: 'Қарапайым шыны', C, Ta, A, eps: 0.90, G: 5 * A, color: [0.46, 0.70, 0.98] },                    // табиғи конвекция h ≈ 5 Вт/(м²К) + сәулелену ε = 0,9
      mirror: { name: 'Күмістелген ыдыс', C, Ta, A, eps: 0.05, G: 5 * A, color: [0.82, 0.86, 0.92] },                   // сәулелену күшті азайды, конвекция қалды
      flask: { name: 'Термос (вакуум + айна)', C, Ta, A, eps: epsEff(0.02, 0.02), G: 0.045, color: [0.95, 0.30, 0.34] },   // вакуум: конвекция жоқ; мойын арқылы өткізгіштік ≈ 0,045 Вт/К
    };
  }

  return {
    SIGMA, B_WIEN, H, CL, KB, C2, T0K, MAT, T_WAX, alphaOf, conductionPower, wallSteady,
    erf, erfc, erfcinv, semiInf, waxTime, waxFront, rodFourier, finM2, finSteady, rodInit, rodStep, rodFlux,
    rayleigh, FLUID, createCavity, cavityStep, cavityPoisson, cavityVel, cavityNuWall, cavityNuAt, cavityMax, cavitySolve, sampleField, cavityVelocityField,
    stefan, exitance, wienLambda, planckM, bandPower, fracBelow, visibleFraction, planetTeq, blackbodyXYZ, chromaticity, blackbodyColor, wavelengthRGB,
    coolStep, coolNewton, radTime, epsEff, vessels,
  };
});
