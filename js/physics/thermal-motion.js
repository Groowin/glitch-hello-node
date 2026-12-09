/* Жылулық қозғалыс — молекулалық динамика (қатты серпімді сфералар) және идеал газдың кинетикалық теориясы.
   Бірліктер: ұзындық нм, уақыт пс, жылдамдық нм/пс (= 1000 м/с), масса кг. Таза физика (DOM-сыз). */
(function (root, factory) {
  const P = factory();
  if (typeof module === 'object' && module.exports) module.exports = P;
  else { root.PL = root.PL || {}; root.PL.X_thermal_motion = P; }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const KB = 1.380649e-23, NA = 6.02214076e23, R = KB * NA, VU = 1e3; // VU: нм/пс → м/с
  /* M — молярлық масса, г/моль */
  const SPECIES = {
    H2: { name: 'Сутегі H₂', M: 2.016 }, He: { name: 'Гелий He', M: 4.003 }, N2: { name: 'Азот N₂', M: 28.014 },
    Ar: { name: 'Аргон Ar', M: 39.948 }, CO2: { name: 'Көмірқышқыл газы CO₂', M: 44.01 },
  };
  const molMass = (key) => (SPECIES[key].M * 1e-3) / NA; // бір молекуланың массасы, кг

  function rng(seed) { // mulberry32
    let a = seed | 0;
    return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function gauss(rand) { let u = 0; while (u === 0) u = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand()); }

  /* Максвелл үлестірімі (жылдамдық модулі бойынша), f(v) 1/(м/с) */
  const maxwellPdf = (v, m, T) => 4 * Math.PI * Math.pow(m / (2 * Math.PI * KB * T), 1.5) * v * v * Math.exp((-m * v * v) / (2 * KB * T));
  const vrms = (m, T) => Math.sqrt((3 * KB * T) / m);
  const vmean = (m, T) => Math.sqrt((8 * KB * T) / (Math.PI * m));
  const vmp = (m, T) => Math.sqrt((2 * KB * T) / m);
  /* Қатты сфералар газының күй теңдеуі (Карнахан–Старлинг): Z = pV/(NkT) */
  const zCS = (eta) => (1 + eta + eta * eta - eta * eta * eta) / Math.pow(1 - eta, 3);

  /* o: {N, species, T, L:[Lx,Ly,Lz] нм, d (молекула диаметрі, нм; 0 = нүктелік), start:'equal'|'maxwell', seed, tracer:{M (молекула массасымен), R (нм)}|null}
     Молекулалар орталықтары қабырғамен шағылысады (қолжетімді көлем V = LxLyLz). Броундық бөлшек — индекс 0 (nb = 1). */
  function createGas(o) {
    const rand = rng(o.seed || 1), m0 = molMass(o.species || 'N2'), L = o.L.slice(), nb = o.tracer ? 1 : 0, N = o.N + nb, d = o.d || 0;
    const s = { N, nb, X: new Float64Array(N), Y: new Float64Array(N), Z: new Float64Array(N), VX: new Float64Array(N), VY: new Float64Array(N), VZ: new Float64Array(N),
      m: new Float64Array(N).fill(m0), rad: new Float64Array(N).fill(d / 2), wo: new Float64Array(N), L, uw: 0, t: 0, nColl: 0, imp: new Float64Array(6), tImp: 0, m0, species: o.species || 'N2', d, x0: [0, 0, 0] };
    if (nb) { s.m[0] = m0 * o.tracer.M; s.rad[0] = o.tracer.R; s.wo[0] = o.tracer.R; }
    for (let i = 0; i < N; i++) { // бір-бірімен және Броундық бөлшекпен қиылыспайтын орындар
      for (let tries = 0; tries < 400; tries++) {
        const w = s.wo[i];
        s.X[i] = w + rand() * (L[0] - 2 * w); s.Y[i] = w + rand() * (L[1] - 2 * w); s.Z[i] = w + rand() * (L[2] - 2 * w);
        let ok = true;
        for (let j = 0; j < i && ok; j++) { const dx = s.X[i] - s.X[j], dy = s.Y[i] - s.Y[j], dz = s.Z[i] - s.Z[j], q = s.rad[i] + s.rad[j]; if (dx * dx + dy * dy + dz * dz < q * q * 1.05) ok = false; }
        if (ok) break;
      }
    }
    if (nb) { s.X[0] = L[0] / 2; s.Y[0] = L[1] / 2; s.Z[0] = L[2] / 2; s.x0 = [s.X[0], s.Y[0], s.Z[0]]; }
    initVelocities(s, o.T, o.start || 'maxwell', rand);
    return s;
  }
  function initVelocities(s, T, start, rand) {
    for (let i = s.nb; i < s.N; i++) {
      if (start === 'equal') { // барлық молекуланың жылдамдық модулі бірдей, бағыты кездейсоқ
        const v = vrms(s.m[i], T) / VU, u = 2 * rand() - 1, ph = 2 * Math.PI * rand(), q = Math.sqrt(1 - u * u);
        s.VX[i] = v * q * Math.cos(ph); s.VY[i] = v * q * Math.sin(ph); s.VZ[i] = v * u;
      } else { const sg = Math.sqrt((KB * T) / s.m[i]) / VU; s.VX[i] = sg * gauss(rand); s.VY[i] = sg * gauss(rand); s.VZ[i] = sg * gauss(rand); }
    }
    if (s.nb) { const sg = Math.sqrt((KB * T) / s.m[0]) / VU; s.VX[0] = sg * gauss(rand); s.VY[0] = sg * gauss(rand); s.VZ[0] = sg * gauss(rand); }
    scaleToT(s, T); // бастапқы температура дәл берілген мәнге тең
  }
  function scaleVelocities(s, lam) { for (let i = s.nb; i < s.N; i++) { s.VX[i] *= lam; s.VY[i] *= lam; s.VZ[i] *= lam; } }
  function scaleToT(s, T) { const Tn = temperature(s); if (Tn > 0) scaleVelocities(s, Math.sqrt(T / Tn)); }

  /* Бір қадам: еркін ұшу → қабырғалармен шағылысу (оң жақ x-қабырға — поршень, жылдамдығы uw) → жұп соқтығыстар */
  function step(s, dt) {
    const { N, X, Y, Z, VX, VY, VZ, m, rad, wo, L, imp, nb } = s, uw = s.uw;
    if (uw) L[0] += uw * dt;
    for (let i = 0; i < N; i++) {
      X[i] += VX[i] * dt; Y[i] += VY[i] * dt; Z[i] += VZ[i] * dt;
      const w = wo[i], mol = i >= nb, mi = m[i];
      let hi = L[0] - w;
      if (X[i] < w) { if (mol) imp[0] += 2 * mi * -VX[i]; X[i] = 2 * w - X[i]; VX[i] = -VX[i]; }
      else if (X[i] > hi) { const vr = VX[i] - uw; if (mol && vr > 0) imp[1] += 2 * mi * vr; X[i] = 2 * hi - X[i]; VX[i] = 2 * uw - VX[i]; if (X[i] < w) X[i] = w; }
      hi = L[1] - w;
      if (Y[i] < w) { if (mol) imp[2] += 2 * mi * -VY[i]; Y[i] = 2 * w - Y[i]; VY[i] = -VY[i]; }
      else if (Y[i] > hi) { if (mol) imp[3] += 2 * mi * VY[i]; Y[i] = 2 * hi - Y[i]; VY[i] = -VY[i]; }
      hi = L[2] - w;
      if (Z[i] < w) { if (mol) imp[4] += 2 * mi * -VZ[i]; Z[i] = 2 * w - Z[i]; VZ[i] = -VZ[i]; }
      else if (Z[i] > hi) { if (mol) imp[5] += 2 * mi * VZ[i]; Z[i] = 2 * hi - Z[i]; VZ[i] = -VZ[i]; }
    }
    const qmax = Math.max(s.d, nb ? rad[0] + s.d / 2 : 0);
    if (qmax > 0) {
      const collide = (i, j) => {
        const dx = X[j] - X[i], dy = Y[j] - Y[i], dz = Z[j] - Z[i], q = rad[i] + rad[j];
        if (q === 0) return;
        const r2 = dx * dx + dy * dy + dz * dz;
        if (r2 < q * q && r2 > 0) {
          const rv = (VX[i] - VX[j]) * dx + (VY[i] - VY[j]) * dy + (VZ[i] - VZ[j]) * dz;
          if (rv > 0) { // жақындап келе жатыр: нормаль бойынша серпімді соққы
            const dd = Math.sqrt(r2), J = (2 * m[i] * m[j]) / (m[i] + m[j]) * (rv / dd), ux = dx / dd, uy = dy / dd, uz = dz / dd;
            VX[i] -= (J / m[i]) * ux; VY[i] -= (J / m[i]) * uy; VZ[i] -= (J / m[i]) * uz;
            VX[j] += (J / m[j]) * ux; VY[j] += (J / m[j]) * uy; VZ[j] += (J / m[j]) * uz; s.nColl++;
          }
        }
      };
      const nx = Math.floor(L[0] / qmax), ny = Math.floor(L[1] / qmax), nz = Math.floor(L[2] / qmax);
      if (s.brute || N < 60 || nx < 3 || ny < 3 || nz < 3) { for (let i = 0; i < N - 1; i++) for (let j = i + 1; j < N; j++) collide(i, j); }
      else { // көрші ұяшықтар тізімі: өлшемі ≥ ең үлкен жанасу арақашықтығы
        if (!s._head || s._head.length !== nx * ny * nz) s._head = new Int32Array(nx * ny * nz);
        if (!s._next || s._next.length !== N) s._next = new Int32Array(N);
        const head = s._head, next = s._next; head.fill(-1);
        const cx = (x) => Math.min(nx - 1, Math.max(0, (x / L[0] * nx) | 0)), cy = (y) => Math.min(ny - 1, Math.max(0, (y / L[1] * ny) | 0)), cz = (z) => Math.min(nz - 1, Math.max(0, (z / L[2] * nz) | 0));
        for (let i = 0; i < N; i++) { const c = (cx(X[i]) * ny + cy(Y[i])) * nz + cz(Z[i]); next[i] = head[c]; head[c] = i; }
        for (let i = 0; i < N; i++) {
          const ix = cx(X[i]), iy = cy(Y[i]), iz = cz(Z[i]);
          for (let a = Math.max(0, ix - 1); a <= Math.min(nx - 1, ix + 1); a++) for (let b = Math.max(0, iy - 1); b <= Math.min(ny - 1, iy + 1); b++) for (let c = Math.max(0, iz - 1); c <= Math.min(nz - 1, iz + 1); c++) {
            for (let j = head[(a * ny + b) * nz + c]; j >= 0; j = next[j]) if (j > i) collide(i, j);
          }
        }
      }
    }
    s.t += dt; s.tImp += dt;
  }

  /* ---- өлшемдер ---- */
  const nMol = (s) => s.N - s.nb;
  const volume = (s) => s.L[0] * s.L[1] * s.L[2] * 1e-27; // м³
  function sumMV2(s) { let a = 0; for (let i = s.nb; i < s.N; i++) a += s.m[i] * (s.VX[i] ** 2 + s.VY[i] ** 2 + s.VZ[i] ** 2); return a * VU * VU; }
  const meanKE = (s) => (0.5 * sumMV2(s)) / nMol(s);                 // Дж
  const temperature = (s) => sumMV2(s) / (3 * nMol(s) * KB);          // ⟨Eк⟩ = 3/2 kT
  const pressureKinetic = (s) => sumMV2(s) / (3 * volume(s));         // p = (1/3) n m⟨v²⟩
  const impulseTotal = (s) => s.imp.reduce((a, b) => a + b, 0);
  function pressureWall(s) { // барлық қабырғаға берілген импульстен: p = ΣΔp/(S·t)
    const A = 2 * (s.L[1] * s.L[2] + s.L[0] * s.L[2] + s.L[0] * s.L[1]);
    return s.tImp > 0 ? (impulseTotal(s) * 1e3) / (A * 1e-18 * s.tImp * 1e-12) : 0;
  }
  function pressurePiston(s) { // тек поршеньге (оң x-қабырға)
    return s.tImp > 0 ? (s.imp[1] * 1e3) / (s.L[1] * s.L[2] * 1e-18 * s.tImp * 1e-12) : 0;
  }
  function resetImpulse(s) { s.imp.fill(0); s.tImp = 0; }
  const speeds = (s) => { const a = []; for (let i = s.nb; i < s.N; i++) a.push(Math.sqrt(s.VX[i] ** 2 + s.VY[i] ** 2 + s.VZ[i] ** 2) * VU); return a; };
  function histogram(vals, nbins, vmax) { const h = new Float64Array(nbins); for (const v of vals) { const k = Math.floor((v / vmax) * nbins); if (k >= 0 && k < nbins) h[k]++; } return h; }
  function totalKE(s) { let a = 0; for (let i = 0; i < s.N; i++) a += 0.5 * s.m[i] * (s.VX[i] ** 2 + s.VY[i] ** 2 + s.VZ[i] ** 2); return a * VU * VU; }
  function momentum(s) { let px = 0, py = 0, pz = 0; for (let i = 0; i < s.N; i++) { px += s.m[i] * s.VX[i]; py += s.m[i] * s.VY[i]; pz += s.m[i] * s.VZ[i]; } return [px * VU, py * VU, pz * VU]; }
  const tracerKE = (s) => (s.nb ? 0.5 * s.m[0] * (s.VX[0] ** 2 + s.VY[0] ** 2 + s.VZ[0] ** 2) * VU * VU : 0);
  const tracerR2 = (s) => (s.nb ? (s.X[0] - s.x0[0]) ** 2 + (s.Y[0] - s.x0[1]) ** 2 + (s.Z[0] - s.x0[2]) ** 2 : 0); // нм²
  const packing = (s) => (nMol(s) * (Math.PI / 6) * s.d ** 3) / (s.L[0] * s.L[1] * s.L[2]);
  /* Орташа соқтығысу аралығы λ = 1/(√2 π d² n), нм */
  const meanFreePath = (s) => 1 / (Math.SQRT2 * Math.PI * s.d * s.d * (nMol(s) / (s.L[0] * s.L[1] * s.L[2])));

  /* Энског: қатты сфералар қоспасындағы жанасу тығыздығы және диффузия коэффициенттері (нм²/пс; n нм⁻³, d нм, m кг) */
  const gCS = (eta) => (1 - eta / 2) / Math.pow(1 - eta, 3);
  const etaOf = (n, d) => (n * Math.PI * d ** 3) / 6;
  function dSelf(m, d, n, Tk) { return (3 / (8 * n * d * d * gCS(etaOf(n, d)))) * Math.sqrt((KB * Tk) / (Math.PI * m)) / VU; }
  function dTracer(m, d, n, Tk, M, Rt) { // ауыр бөлшек (M·m массалы, радиусы Rt) қатты сфералар газында
    const sig = d / 2 + Rt, mu = (m * m * M) / (m * (1 + M)), eta = etaOf(n, d), z2 = (Math.PI / 6) * n * d * d;
    const g12 = 1 / (1 - eta) + ((3 * (d * 2 * Rt)) / (d + 2 * Rt)) * z2 / ((1 - eta) * (1 - eta));
    return (3 / (8 * n * sig * sig)) * Math.sqrt((KB * Tk) / (2 * Math.PI * mu)) / VU / g12;
  }
  /* 1D диффузия, шағылатын қабырғалар: [0,L], t=0-де сол жақ жартысы белгіленген; белгіленген молекулалардың оң жарты қорапта үлесі */
  function fracRight(D, t, L, terms = 200) { let sum = 0; for (let k = 0; k < terms; k++) { const n = 2 * k + 1, q = (n * Math.PI) ** 2; sum += (4 / q) * Math.exp((-D * q * t) / (L * L)); } return 0.5 - sum; }
  return { gCS, etaOf, dSelf, dTracer, fracRight, KB, NA, R, VU, SPECIES, molMass, rng, gauss, maxwellPdf, vrms, vmean, vmp, zCS, createGas, initVelocities, scaleVelocities, scaleToT, step,
    nMol, volume, meanKE, temperature, pressureKinetic, pressureWall, pressurePiston, resetImpulse, impulseTotal, speeds, histogram, totalKE, momentum, tracerKE, tracerR2, packing, meanFreePath };
});
