/* Сұйық және қатты денелер: (1) беттік керілу — Лаплас қысымы, Жюрен заңы, нақты мениск пен жатқан тамшы
   (Юнг–Лаплас теңдеуін сандық шешу), (2) кристалл торлар (SC, BCC, FCC, HCP, алмаз, NaCl): көршілер, тығыздау, тығыздық, RDF,
   Линдеман критерийі, (3) деформация: Гук заңы, σ–ε диаграммасы (созылу, ағу, беріктену, мойындану, үзілу), жүктен босату, серіппелер.
   Бірліктер: СИ (м, Н, Па, кг), кристалл геометриясы тор тұрақтысы a бірлігінде. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else { root.PL = root.PL || {}; root.PL.X_matter = factory(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const g = 9.81, NA = 6.02214076e23, D2R = Math.PI / 180;

  /* ================= 1. БЕТТІК КЕРІЛУ ================= */
  const LIQ = {
    water: { name: 'Су', rho: 998.2, sigma: 0.0728, theta: 0 },
    ethanol: { name: 'Спирт', rho: 789, sigma: 0.0223, theta: 0 },
    mercury: { name: 'Сынап', rho: 13534, sigma: 0.4855, theta: 140 },
    glycerol: { name: 'Глицерин', rho: 1261, sigma: 0.0634, theta: 0 },
  };
  /* судың беттік керілуі T-ға тәуелді (IAPWS 1994): σ = B (1−T/Tc)^μ [1 + b (1−T/Tc)], T °C */
  const sigmaWater = (Tc) => { const tau = 1 - (Tc + 273.15) / 647.096; return 0.2358 * Math.pow(tau, 1.256) * (1 - 0.625 * tau); };
  /* судың тығыздығы (Танака, 2001), T °C → кг/м³ */
  const rhoWater = (T) => 999.97495 * (1 - (T + 288.9414) * (T - 3.9863) * (T - 3.9863) / (508929.2 * (T + 68.12963)));
  const capLength = (liq) => Math.sqrt(liq.sigma / (liq.rho * g));                         // капиллярлық ұзындық
  const laplaceDrop = (sigma, R) => 2 * sigma / R;                                         // тамшы (бір бет)
  const laplaceBubble = (sigma, R) => 4 * sigma / R;                                       // сабын көпіршігі (екі бет)
  const jurin = (liq, r) => 2 * liq.sigma * Math.cos(liq.theta * D2R) / (liq.rho * g * r); // Жюрен: көтерілу (+) / төмендеу (−)
  const filmForce = (sigma, l) => 2 * sigma * l;                                           // екі беті бар қабықша: F = 2σl
  const surfaceEnergy = (sigma, dA) => sigma * dA;

  /* RK4: y' = f(y) */
  function rk4(f, y, h) { const k1 = f(y), y2 = y.map((v, i) => v + h / 2 * k1[i]), k2 = f(y2), y3 = y.map((v, i) => v + h / 2 * k2[i]), k3 = f(y3), y4 = y.map((v, i) => v + h * k3[i]), k4 = f(y4); return y.map((v, i) => v + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])); }
  /* Мениск түтікте: z — еркін деңгейден жоғары, s — доға ұзындығы. dφ/ds = z/lc² − sinφ/r; төбесінде φ = z0 s/(2 lc²) */
  function menShoot(lc2, a, z0, N, keep) {
    const ds = a / N, pts = keep ? [[0, z0]] : null; let st = [ds, z0, z0 / (2 * lc2) * ds];                         // [r, z, φ]
    const f = (y) => [Math.cos(y[2]), Math.sin(y[2]), y[1] / lc2 - Math.sin(y[2]) / Math.max(y[0], 1e-12)];
    if (keep) pts.push([st[0], st[1]]);
    for (let n = 0; n < 40 * N; n++) {
      if (st[2] >= Math.PI / 2 - 1e-9) return { f: 10, pts, st }; if (st[2] <= -Math.PI / 2 + 1e-9) return { f: -10, pts, st };
      const nx = rk4(f, st, ds);
      if (nx[0] >= a) { const w = (a - st[0]) / (nx[0] - st[0]), e = [a, st[1] + (nx[1] - st[1]) * w, st[2] + (nx[2] - st[2]) * w]; if (keep) pts.push([e[0], e[1]]); return { f: e[2], pts, st: e }; }
      st = nx; if (keep) pts.push([st[0], st[1]]);
    }
    return { f: 0, pts, st };
  }
  function meniscus(liq, a, N = 600, thetaDeg) {
    const th = (thetaDeg === undefined ? liq.theta : thetaDeg) * D2R, lc2 = liq.sigma / (liq.rho * g), target = Math.PI / 2 - th, hJ = Math.abs(2 * liq.sigma * Math.cos(th) / (liq.rho * g * a)), L = 4 * Math.max(hJ, 0.5 * Math.sqrt(lc2), a);
    let lo = -L, hi = L; const flo = menShoot(lc2, a, lo, N).f - target;
    for (let it = 0; it < 100; it++) { const mid = 0.5 * (lo + hi), fm = menShoot(lc2, a, mid, N).f - target; if ((fm > 0) === (flo > 0)) lo = mid; else hi = mid; }
    const z0 = 0.5 * (lo + hi), r = menShoot(lc2, a, z0, N, true), jr = 2 * liq.sigma * Math.cos(th) / (liq.rho * g * a);
    return { apex: z0, wall: r.st[1], profile: r.pts, jurin: jr, rayleigh: jr - a / 3, lc: Math.sqrt(lc2), a, theta: th / D2R };
  }
  /* Башфорт–Адамс: жатқан тамшы, z — төбесінен төмен; төбесінің қисықтық радиусы b. Күй [r, z, φ, V]; φ = θ болғанда тоқтайды */
  function dropShoot(sigma, rho, b, theta, keep) {
    const k = rho * g / sigma, lc = Math.sqrt(sigma / (rho * g)), ds = Math.min(b / 500, lc / 50);
    const f = (y) => [Math.cos(y[2]), Math.sin(y[2]), 2 / b + k * y[1] - Math.sin(y[2]) / Math.max(y[0], 1e-12), Math.PI * y[0] * y[0] * Math.sin(y[2])];
    let st = [ds, 0, ds / b, Math.PI * ds * ds * 0.0], pts = keep ? [[0, 0], [ds, 0]] : null, rmax = ds;
    for (let n = 0; n < 2000000; n++) {
      let nx = rk4(f, st, ds);
      if (nx[2] >= theta) {
        let h = ds * (theta - st[2]) / (nx[2] - st[2]);
        for (let it = 0; it < 6; it++) { nx = rk4(f, st, h); const d = f(nx)[2]; h += (theta - nx[2]) / d; }
        nx = rk4(f, st, h); if (keep) pts.push([nx[0], nx[1]]);
        return { V: nx[3], rc: nx[0], h: nx[1], rmax: Math.max(rmax, nx[0]), pts };
      }
      st = nx; rmax = Math.max(rmax, st[0]); if (keep) pts.push([st[0], st[1]]);
      if (st[2] < 0 || st[1] > 1) break;
    }
    return { V: st[3], rc: st[0], h: st[1], rmax, pts, fail: true };
  }
  function sessile(liq, thetaDeg, Vm3) {
    const th = thetaDeg * D2R; let lo = 1e-5, hi = 2e3;
    for (let i = 0; i < 80; i++) { const mid = Math.sqrt(lo * hi), r = dropShoot(liq.sigma, liq.rho, mid, th); if (r.V < Vm3) lo = mid; else hi = mid; }
    const b = Math.sqrt(lo * hi), r = dropShoot(liq.sigma, liq.rho, b, th, true);
    return Object.assign(r, { b, theta: thetaDeg, rhoGh: liq.rho * g * r.h, pApex: 2 * liq.sigma / b });
  }
  /* сфералық сегмент (g → 0): көлем және биіктік */
  const capVolume = (R, thetaDeg) => { const c = Math.cos(thetaDeg * D2R); return Math.PI * R * R * R / 3 * (2 + c) * (1 - c) * (1 - c); };
  const capRc = (R, thetaDeg) => R * Math.sin(thetaDeg * D2R), capH = (R, thetaDeg) => R * (1 - Math.cos(thetaDeg * D2R));
  const capRadiusFromV = (V, thetaDeg) => Math.cbrt(V / capVolume(1, thetaDeg));
  /* Юнг теңдеуі: cosθ = (γ_SV − γ_SL)/γ_LV */
  const youngTheta = (gSV, gSL, gLV) => Math.acos(Math.max(-1, Math.min(1, (gSV - gSL) / gLV))) / D2R;
  const coalesce = (r, sigma) => { const R2 = Math.cbrt(2) * r, A0 = 2 * 4 * Math.PI * r * r, A1 = 4 * Math.PI * R2 * R2; return { R: R2, dA: A1 - A0, dE: sigma * (A1 - A0) }; };

  /* ================= 2. КРИСТАЛЛ ТОРЛАР ================= */
  const s3 = Math.sqrt(3);
  const FCC = [[0, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]];
  const CR = {
    sc: { name: 'Қарапайым куб (SC)', basis: [[0, 0, 0, 0]], apc: 1, cn: 6, nn: 1, pf: Math.PI / 6, ex: 'Po (полоний)', a: 3.35e-10, M: 208.98, Tm: 527, cubic: true },
    bcc: { name: 'Көлемі центрленген куб (BCC)', basis: [[0, 0, 0, 0], [0.5, 0.5, 0.5, 0]], apc: 2, cn: 8, nn: s3 / 2, pf: s3 * Math.PI / 8, ex: 'Fe (α-темір)', a: 2.866e-10, M: 55.845, Tm: 1811, cubic: true },
    fcc: { name: 'Жағы центрленген куб (FCC)', basis: FCC.map((b) => [...b, 0]), apc: 4, cn: 12, nn: Math.SQRT1_2, pf: Math.PI / (3 * Math.SQRT2), ex: 'Cu (мыс)', a: 3.615e-10, M: 63.546, Tm: 1358, cubic: true },
    hcp: { name: 'Гексагоналды тығыз (HCP)', basis: [[0, 0, 0, 0], [1 / 3, 2 / 3, 0.5, 0]], apc: 2, cn: 12, nn: 1, pf: Math.PI / (3 * Math.SQRT2), ex: 'Mg (магний)', a: 3.209e-10, c: 5.211e-10, M: 24.305, Tm: 923, cubic: false, hex: true },
    diamond: { name: 'Алмаз типті тор', basis: FCC.map((b) => [...b, 0]).concat(FCC.map((b) => [b[0] + 0.25, b[1] + 0.25, b[2] + 0.25, 1])), apc: 8, cn: 4, nn: s3 / 4, pf: s3 * Math.PI / 16, ex: 'Si (кремний)', a: 5.431e-10, M: 28.086, Tm: 1687, cubic: true },
    nacl: { name: 'Тас тұзы (NaCl)', basis: FCC.map((b) => [...b, 0]).concat(FCC.map((b) => [b[0] + 0.5, b[1], b[2], 1])), apc: 8, cn: 6, nn: 0.5, pf: NaN, ex: 'NaCl', a: 5.640e-10, M: 58.44, Z: 4, Tm: 1074, cubic: true },
  };
  /* сұйықтау: HCP үшін c/a — нақты Mg мәні (1.624) */
  const hexCA = (type) => (type === 'hcp' ? CR.hcp.c / CR.hcp.a : 1);
  const IDEAL_CA = Math.sqrt(8 / 3);
  /* торды құру: [x,y,z,түр] (a бірлігінде; hex үшін a₁ = (1,0,0), a₂ = (−½, √3/2, 0), c = ca·a). Блок: nx×ny×nz ұяшық */
  function build(type, nx, ny, nz, opt = {}) {
    const d = CR[type], out = [], eps = 1e-9, ca = opt.ca || hexCA(type), top = opt.closed ? eps : -eps;
    for (let i = -1; i <= nx; i++) for (let j = -1; j <= ny; j++) for (let k = -1; k <= nz; k++) for (const b of d.basis) {
      const u = i + b[0], v = j + b[1], w = k + b[2];
      if (u > nx + top || v > ny + top || w > nz + top || u < -eps || v < -eps || w < -eps) continue;
      const p = d.hex ? [u - 0.5 * v, v * s3 / 2, w * ca] : [u, v, w]; out.push({ x: p[0], y: p[1], z: p[2], s: b[3] });
    }
    return out;
  }
  const cellVolume = (type, ca) => (CR[type].hex ? (s3 / 2) * (ca || hexCA(type)) : 1);            // a³ бірлігінде
  /* периодты кубтық суперұяшық (RDF үшін): n×n×n ұяшық, жәшік жағы L = n */
  function buildPeriodic(type, n) { const d = CR[type], out = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) for (const b of d.basis) out.push({ x: i + b[0] % 1, y: j + b[1] % 1, z: k + b[2] % 1, s: b[3] }); return { atoms: out, L: n }; }
  /* көрші қабықтар: ортадағы атомнан қашықтықтар бойынша топтау */
  function shells(type, opt = {}) {
    const n = 6, rmax = opt.rmax || 2.05, at = build(type, n, n, n, { closed: true, ca: opt.ca });
    let mx = 0, my = 0, mz = 0; for (const p of at) { mx += p.x; my += p.y; mz += p.z; } mx /= at.length; my /= at.length; mz /= at.length;
    let c = at[0], best = 1e9; for (const p of at) { const q = Math.hypot(p.x - mx, p.y - my, p.z - mz); if (q < best) { best = q; c = p; } }
    const ds = []; for (const p of at) { if (p === c) continue; const r = Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z); if (r < rmax) ds.push([r, p.s]); }
    ds.sort((x, y) => x[0] - y[0]); const sh = [];
    for (const [r, sp] of ds) { const l = sh[sh.length - 1]; if (l && Math.abs(l.r - r) < 1e-6) { l.n++; l.same += sp === c.s ? 1 : 0; } else sh.push({ r, n: 1, same: sp === c.s ? 1 : 0 }); }
    return { shells: sh, centre: c, nn: sh[0].r, cn: sh[0].n };
  }
  /* тығыздау коэффициенті: көрші қашықтығының жартысына тең шарлар */
  function packing(type, ca) { const d = CR[type], nn = shells(type, { ca, rmax: 1.2 }).nn; return d.apc * 4 / 3 * Math.PI * Math.pow(nn / 2, 3) / cellVolume(type, ca); }
  /* тығыздық: ρ = Z·M/(N_A V_ұяшық); M г/моль, a, c метр */
  function density(type, a, M, c) { const d = CR[type], V = d.hex ? (s3 / 2) * a * a * (c || a * hexCA(type)) : a * a * a, Z = d.Z || d.apc; return Z * M * 1e-3 / (NA * V); }
  /* Линдеман: rms ығысу (3D) = δ·d_nn·√(T/Tm); әр координатаға σ = rms/√3 */
  const lindemann = (T, Tm, dnn, delta = 0.1) => delta * dnn * Math.sqrt(T / Tm);
  function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  const gauss = (r) => { let u = 0, v = 0; while (u === 0) u = r(); v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  function displace(atoms, sigma, seed) { const r = rng(seed); return atoms.map((p) => ({ x: p.x + sigma * gauss(r), y: p.y + sigma * gauss(r), z: p.z + sigma * gauss(r), s: p.s })); }
  /* RDF g(r): периодты жәшік L (сан немесе [Lx,Ly,Lz]), тығыздық N/V; қадам dr, rmax. Ең кіші бейне (min image) */
  function rdf(atoms, L, rmax = 2.2, nb = 110) {
    const Lv = Array.isArray(L) ? L : [L, L, L], N = atoms.length, dr = rmax / nb, h = new Float64Array(nb), rho = N / (Lv[0] * Lv[1] * Lv[2]);
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { let dx = atoms[i].x - atoms[j].x, dy = atoms[i].y - atoms[j].y, dz = atoms[i].z - atoms[j].z; dx -= Lv[0] * Math.round(dx / Lv[0]); dy -= Lv[1] * Math.round(dy / Lv[1]); dz -= Lv[2] * Math.round(dz / Lv[2]); const r = Math.sqrt(dx * dx + dy * dy + dz * dz); if (r < rmax) h[Math.floor(r / dr)] += 2; }
    const gr = []; for (let k = 0; k < nb; k++) { const r0 = k * dr, r1 = r0 + dr, shell = 4 / 3 * Math.PI * (r1 * r1 * r1 - r0 * r0 * r0); gr.push([(r0 + r1) / 2, h[k] / (N * rho * shell)]); }
    return gr;
  }
  /* HCP ортогексагоналды ұяшық (a × √3a × c), 4 атом; nx×ny×nz қайталау. Жәшік жағы [nx, ny√3, nz·c/a] */
  function buildPeriodicHex(nx, ny, nz, ca) {
    const c = ca || hexCA('hcp'), bs = [[0, 0, 0], [0.5, 0.5, 0], [0.5, 1 / 6, 0.5], [0, 2 / 3, 0.5]], out = [];
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) for (const b of bs) out.push({ x: i + b[0], y: (j + b[1]) * s3, z: (k + b[2]) * c, s: 0 });
    return { atoms: out, L: [nx, ny * s3, nz * c] };
  }
  /* бір кубтық ұяшыққа тиесілі үлес: төбесінде ⅛, қырында ¼, жағында ½, іште 1 (тек кубтық торлар) */
  function cellShare(type) {
    const d = CR[type], at = build(type, 1, 1, 1, { closed: true }), out = []; let sum = 0;
    for (const p of at) { const on = [p.x, p.y, p.z].filter((v) => v < 1e-9 || v > 1 - 1e-9).length, w = 1 / Math.pow(2, on); out.push({ x: p.x, y: p.y, z: p.z, s: p.s, w, on }); sum += w; }
    return { atoms: out, sum, apc: d.apc };
  }
  /* аморфты: тор түйіндерін үлкен кездейсоқ ығыстыру (қатқан бейберекеттік) */
  const amorphous = (atoms, sigma, seed) => displace(atoms, sigma, seed);

  /* ================= 3. ДЕФОРМАЦИЯ ================= */
  const MAT = {
    steel: { name: 'Болат', E: 200e9, sy: 250e6, su: 400e6, eL: 0.02, eu: 0.17, ef: 0.27, fN: 0.7, nu: 0.30, ductile: true },
    copper: { name: 'Мыс', E: 120e9, sy: 70e6, su: 220e6, eL: 0, eu: 0.35, ef: 0.45, fN: 0.75, nu: 0.34, ductile: true },
    aluminium: { name: 'Алюминий (6061-T6)', E: 69e9, sy: 276e6, su: 310e6, eL: 0, eu: 0.10, ef: 0.12, fN: 0.8, nu: 0.33, ductile: true },
    glass: { name: 'Шыны', E: 70e9, sf: 50e6, nu: 0.22, ductile: false },
  };
  const yieldStrain = (m) => (m.ductile ? m.sy / m.E : m.sf / m.E);
  const fractureStrain = (m) => (m.ductile ? m.ef : m.sf / m.E);
  /* инженерлік кернеу: жүктеу қисығы */
  function sigmaLoad(m, e) {
    if (e <= 0) return m.E * e;
    if (!m.ductile) return e >= m.sf / m.E ? 0 : m.E * e;
    const ey = m.sy / m.E;
    if (e <= ey) return m.E * e;
    if (e <= ey + m.eL) return m.sy;
    const e0 = ey + m.eL;
    if (e <= m.eu) { const x = (e - e0) / (m.eu - e0); return m.sy + (m.su - m.sy) * (1 - (1 - x) * (1 - x)); }
    if (e <= m.ef) return m.su - (m.su - m.fN * m.su) * (e - m.eu) / (m.ef - m.eu);
    return 0;
  }
  /* үлгі күйі: жүктеу (өсімі) және жүктен босату (E еңісі бойынша) */
  function specimen(m) { return { m, eps: 0, epsMax: 0, epsP: 0, broken: false, sigma: 0 }; }
  function specStep(s, e) {
    const m = s.m; s.eps = e; if (s.broken) { s.sigma = 0; return s; }
    if (e >= s.epsMax) {
      s.epsMax = e;
      if (e >= fractureStrain(m)) { const sl = m.ductile ? sigmaLoad(m, fractureStrain(m) * (1 - 1e-9)) : m.sf; s.sigmaF = sl; s.broken = true; s.sigma = 0; s.epsP = m.ductile ? Math.max(0, fractureStrain(m) - sl / m.E) : 0; } else { s.sigma = sigmaLoad(m, e); s.epsP = Math.max(0, e - s.sigma / m.E); }
    } else { s.eps = Math.max(e, s.epsP); s.sigma = m.E * (s.eps - s.epsP); } /* жүк түскенде үлгі σ=0 болғанда ε_п-де қалады (қысылмайды) */
    return s;
  }
  const phaseOf = (s) => { const m = s.m; if (s.broken) return 'broken'; if (!m.ductile) return 'elastic'; const e = s.epsMax; if (e <= m.sy / m.E) return 'elastic'; if (e <= m.eu) return 'plastic'; return 'neck'; };
  /* сым: күш, ұзару (Гук): Δl = F L/(E A) */
  const wireStretch = (F, L, d, E) => F * L / (E * Math.PI * d * d / 4);
  const wireK = (E, d, L) => E * Math.PI * d * d / 4 / L;
  const stress = (F, d) => F / (Math.PI * d * d / 4);
  /* көлденең деформация: ε⊥ = −ν ε_серпімді − ½ ε_пластикалық (пластикалық ағуда көлем тұрақты) */
  const lateralStrain = (m, eps, sigma) => { const ee = sigma / m.E; return -(m.nu * ee + 0.5 * Math.max(0, eps - ee)); };
  const springSeries = (k1, k2) => k1 * k2 / (k1 + k2), springParallel = (k1, k2) => k1 + k2;
  const springEnergy = (k, x) => 0.5 * k * x * x;
  /* ∫σ dε — трапеция */
  function areaUnder(f, a, b, n = 20000) { let s = 0, h = (b - a) / n; for (let i = 0; i < n; i++) s += 0.5 * (f(a + i * h) + f(a + (i + 1) * h)) * h; return s; }

  return { g, NA, LIQ, sigmaWater, rhoWater, capLength, laplaceDrop, laplaceBubble, jurin, filmForce, surfaceEnergy, meniscus, dropShoot, sessile, capVolume, capRc, capH, capRadiusFromV, youngTheta, coalesce,
    CR, IDEAL_CA, build, buildPeriodic, buildPeriodicHex, cellShare, cellVolume, shells, packing, density, lindemann, rng, gauss, displace, rdf, amorphous, hexCA,
    MAT, yieldStrain, fractureStrain, sigmaLoad, specimen, specStep, phaseOf, wireStretch, wireK, stress, lateralStrain, springSeries, springParallel, springEnergy, areaUnder };
});
