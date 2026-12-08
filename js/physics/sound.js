/* Дыбыс физикасы (таза математика, DOM жоқ): дыбыс жылдамдығы, қысым/қарқындылық/деңгей (дБ), жаңғырық, жабық түтіктегі резонанс (ауа бағанасы). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else { root.PL = root.PL || {}; root.PL.X_sound = factory(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const TAU = 2 * Math.PI, P0 = 2e-5, I0 = 1e-12;
  /* ауада дыбыс жылдамдығы (идеал газ): v = √(γRT/M) ≈ 331,3·√(1 + t/273,15) м/с */
  const speedAir = (tc) => 331.3 * Math.sqrt(1 + tc / 273.15);
  const rhoAir = (tc, p = 101325) => p / (287.05 * (tc + 273.15));                    // ауа тығыздығы (идеал газ)
  const MEDIA = { air: { name: 'Ауа', v: null }, water: { name: 'Тұщы су (20 °C)', v: 1482, rho: 998 }, sea: { name: 'Теңіз суы', v: 1530, rho: 1025 }, steel: { name: 'Болат', v: 5100, rho: 7850 } };
  /* жазық гармоникалық дыбыс толқыны: ξ = ξ₀ sin(ωt − kx) */
  const pressureAmp = (rho, v, w, xi0) => rho * v * w * xi0;                          // Δp_max = ρvωξ₀
  const intensity = (pAmp, rho, v) => pAmp * pAmp / (2 * rho * v);                    // I = p_max²/(2ρv)
  const levelFromI = (I) => 10 * Math.log10(I / I0), levelFromP = (pAmp) => 20 * Math.log10(pAmp / Math.SQRT2 / P0);
  const noteFreq = (semi) => 440 * Math.pow(2, semi / 12);                            // A4 = 440 Гц, тең темперация
  /* жаңғырық */
  const echoTime = (d, v) => 2 * d / v, echoDistance = (dt, v) => v * dt / 2, minEchoDistance = (v, dt = 0.1) => v * dt / 2;
  /* жабық түтік (бір ұшы су/тығын): L_эфф = L + 0,6r (ашық ұштың түзетуі), f_n = (2n−1)v/(4 L_эфф) */
  const endCorr = (r) => 0.6 * r;
  const closedFreq = (n, v, L, r) => (2 * n - 1) * v / (4 * (L + endCorr(r)));
  const closedLen = (n, lam, r) => (2 * n - 1) * lam / 4 - endCorr(r);                // n-ші резонанс ұзындығы
  /* ашық ұшындағы нүктелік көзбен қозатын түтіктің тұрақталған шешімі (өшумен):
     ξ(x) = ε·sin(k(L−x)) / (k·cos(kL)),  k² = (ω² − iγω)/v² ;  p(x) = ρv²·|ξ'| = ρv²·ε·|cos(k(L−x))/cos(kL)| */
  function complexK(f, v, gamma) { const w = TAU * f, mod = Math.hypot(w * w, gamma * w), arg = Math.atan2(-gamma * w, w * w), kk = Math.sqrt(mod) / v; return [kk * Math.cos(arg / 2), kk * Math.sin(arg / 2)]; }
  const sinAbs = (a, b) => Math.hypot(Math.sin(a) * Math.cosh(b), Math.cos(a) * Math.sinh(b)), cosAbs = (a, b) => Math.hypot(Math.cos(a) * Math.cosh(b), Math.sin(a) * Math.sinh(b));
  function tubeAmp(f, Leff, v, gamma, eps, x) {                                        // |ξ(x)|
    const [kr, ki] = complexK(f, v, gamma), kabs = Math.hypot(kr, ki); return eps * sinAbs(kr * (Leff - x), ki * (Leff - x)) / (kabs * cosAbs(kr * Leff, ki * Leff));
  }
  function tubePressure(f, Leff, v, gamma, eps, rho, x) {                              // |p(x)|
    const [kr, ki] = complexK(f, v, gamma); return rho * v * v * eps * cosAbs(kr * (Leff - x), ki * (Leff - x)) / cosAbs(kr * Leff, ki * Leff);
  }
  /* L бойынша сканерлеу: жабық ұшындағы қысымның максимумдары (резонанс ұзындықтары). Қайтарады L_i (түтіктің нақты ұзындығы) */
  function scanResonances(f, v, r, gamma, eps, rho, Lmin, Lmax, n = 4000) {
    const arr = []; for (let i = 0; i <= n; i++) { const L = Lmin + (Lmax - Lmin) * i / n; arr.push([L, tubePressure(f, L + endCorr(r), v, gamma, eps, rho, L + endCorr(r))]); }
    const out = []; for (let i = 1; i < n; i++) if (arr[i][1] > arr[i - 1][1] && arr[i][1] >= arr[i + 1][1]) out.push(arr[i][0]); return out;
  }
  return { TAU, P0, I0, speedAir, rhoAir, MEDIA, pressureAmp, intensity, levelFromI, levelFromP, noteFreq, echoTime, echoDistance, minEchoDistance, endCorr, closedFreq, closedLen, complexK, tubeAmp, tubePressure, scanResonances };
});
