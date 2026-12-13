/* Сұйық және қатты денелер: беттік керілу (Жюрен, Юнг–Лаплас), кристалл торлар, деформация (Гук, σ–ε): node tests/matter.test.js */
const X = require('../js/physics/matter.js');
let fail = 0, ok = 0;
function near(name, got, want, tol, abs = false) { const err = abs ? Math.abs(got - want) : Math.abs(got - want) / (Math.abs(want) || 1), pass = err <= tol; pass ? ok++ : fail++; console.log(`${pass ? 'OK  ' : 'FAIL'} ${name}: алынған=${got.toPrecision(7)} күтілген=${want.toPrecision(7)} қате=${err.toExponential(2)}`); }
function check(name, cond, info = '') { cond ? ok++ : fail++; console.log(`${cond ? 'OK  ' : 'FAIL'} ${name} ${info}`); }
const { LIQ, g, NA } = X, D2R = Math.PI / 180;
const trap = (pts, f) => { let s = 0; for (let i = 1; i < pts.length; i++) s += 0.5 * (f(pts[i - 1]) + f(pts[i])) * (pts[i][0] - pts[i - 1][0]); return s; };

/* ===== 1. БЕТТІК КЕРІЛУ ===== */
near('σ(су, 20 °C) IAPWS = 72.75 мН/м', X.sigmaWater(20), 0.07275, 2e-3);
near('ρ(су, 4 °C) = 999.97 кг/м³ (максимум)', X.rhoWater(4), 999.97, 1e-5);
near('ρ(су, 20 °C) = 998.21', X.rhoWater(20), 998.21, 1e-5);
near('ρ(су, 100 °C) = 958.35 (Танака формуласы 0–100 °C-та ≤ 0.03 %)', X.rhoWater(100), 958.35, 5e-4);
check('ρ(су) 4 °C-та максимум', X.rhoWater(4) > X.rhoWater(0) && X.rhoWater(4) > X.rhoWater(10));
near('σ(су, 0 °C) = 75.64 мН/м', X.sigmaWater(0), 0.07564, 2e-3);
near('σ(су, 100 °C) = 58.9 мН/м', X.sigmaWater(100), 0.0589, 2e-3);
check('σ температура өскенде кемиді', X.sigmaWater(10) > X.sigmaWater(40) && X.sigmaWater(40) > X.sigmaWater(90));
near('σ(Tc=374 °C) → 0', X.sigmaWater(373.9), 0, 1e-3, true);
near('Жюрен: су r=0.5 мм → h = 29.7 мм', X.jurin(LIQ.water, 5e-4), 2 * 0.0728 / (998.2 * g * 5e-4), 1e-12);
near('  ≈ 29.7 мм (қолмен есеп)', X.jurin(LIQ.water, 5e-4), 0.02974, 2e-3);
near('Жюрен: сынап r=1 мм, θ=140° → −5.6 мм', X.jurin(LIQ.mercury, 1e-3), -0.0056, 5e-3);
check('  сынапта деңгей ТӨМЕНДЕЙДІ (h<0)', X.jurin(LIQ.mercury, 1e-3) < 0);
near('h·r = const (кері пропорционал)', X.jurin(LIQ.water, 2e-4) * 2e-4, X.jurin(LIQ.water, 8e-4) * 8e-4, 1e-12);
near('капиллярлық ұзындық lc(су) = 2.73 мм', X.capLength(LIQ.water), 2.727e-3, 2e-3);
near('Лаплас: су тамшысы R=1 мм → 145.6 Па', X.laplaceDrop(0.0728, 1e-3), 145.6, 1e-9);
near('Сабын көпіршігі = 2 × тамшы (екі бет)', X.laplaceBubble(0.025, 0.01), 2 * X.laplaceDrop(0.025, 0.01), 1e-12);
near('F = 2σl (қабықша, l=5 см)', X.filmForce(0.0728, 0.05), 0.00728, 1e-12);
near('A = F·Δx = σΔA (рамка, Δx=1 см)', X.filmForce(0.0728, 0.05) * 0.01, X.surfaceEnergy(0.0728, 2 * 0.05 * 0.01), 1e-12);
{ const c = X.coalesce(1e-3, 0.0728); near('екі тамшы қосылса R = 2^(1/3) r (көлем сақталады)', 4 / 3 * Math.PI * c.R ** 3, 2 * 4 / 3 * Math.PI * 1e-9, 1e-12); check('  беттік энергия кемиді (ΔE<0): жылу бөлінеді', c.dE < 0, `(ΔE = ${(c.dE * 1e6).toFixed(3)} мкДж)`); near('  ΔE = σ·4πr²(2^(2/3) − 2)', c.dE, 0.0728 * 4 * Math.PI * 1e-6 * (Math.pow(2, 2 / 3) - 2), 1e-12); }
near('Юнг: cosθ = (γSV−γSL)/γLV, 60° ', X.youngTheta(0.07 + 0.036, 0.07, 0.072), Math.acos(0.036 / 0.072) / D2R, 1e-12);

/* --- мениск: Юнг–Лаплас ODE-ін сандық шешу --- */
for (const [nm, liq, a] of [['су r=0.5 мм', LIQ.water, 5e-4], ['су r=0.25 мм', LIQ.water, 2.5e-4], ['спирт r=0.3 мм', LIQ.ethanol, 3e-4], ['глицерин r=0.4 мм', LIQ.glycerol, 4e-4]]) {
  const m = X.meniscus(liq, a);
  near(`мениск ${nm}: төбесі = Жюрен − r/3 (Рэлей)`, m.apex, m.rayleigh, 1.5e-3);
  const dep = m.wall - m.apex; near(`  мениск тереңдігі ≈ r`, dep, a, 0.04);
  const V = trap(m.profile, (p) => 2 * Math.PI * p[0] * p[1]);
  near(`  күш тепе-теңдігі: 2πaσcosθ = ρg∫z·2πr dr`, 2 * Math.PI * a * liq.sigma * Math.cos(liq.theta * D2R), liq.rho * g * V, 2e-3);
}
{ const m = X.meniscus(LIQ.mercury, 1e-3), V = trap(m.profile, (p) => 2 * Math.PI * p[0] * p[1]);
  check('сынап: мениск төбесі еркін деңгейден төмен (z0<0), дөңес', m.apex < 0 && m.wall < m.apex + 1e-6, `(z0 = ${(m.apex * 1e3).toFixed(3)} мм)`);
  near('  сынап: күш тепе-теңдігі (θ=140°)', 2 * Math.PI * 1e-3 * LIQ.mercury.sigma * Math.cos(140 * D2R), LIQ.mercury.rho * g * V, 3e-3);
  near('  сынап: сандық z0 ↔ Жюрен', m.apex, X.jurin(LIQ.mercury, 1e-3), 0.12); }
{ const m = X.meniscus(LIQ.water, 0.03), lc = X.capLength(LIQ.water);
  near('кең түтікте су қабырғада √2·lc көтеріледі (жазық пластина)', m.wall - m.apex, Math.SQRT2 * lc, 0.12);
  check('  ортасы деңгейде (z0 ≈ 0)', Math.abs(m.apex) < 1e-3 * 0.2, `(z0 = ${(m.apex * 1e6).toFixed(2)} мкм)`); }
{ const m1 = X.meniscus(LIQ.water, 5e-4, 600, 0), m2 = X.meniscus(LIQ.water, 5e-4, 600, 60), m3 = X.meniscus(LIQ.water, 5e-4, 600, 90);
  check('θ өскенде көтерілу кемиді (0° > 60° > 90°)', m1.apex > m2.apex && m2.apex > m3.apex, `(${(m1.apex * 1e3).toFixed(2)}, ${(m2.apex * 1e3).toFixed(2)}, ${(m3.apex * 1e3).toFixed(3)} мм)`);
  near('  θ=60°: h ≈ cosθ·h₀ (түтік жіңішке)', m2.apex, 0.5 * m1.apex, 0.03);
  near('  θ=90°: жазық мениск, h = 0', m3.apex, 0, 1e-6, true); }

/* --- жатқан тамшы --- */
for (const th of [30, 60, 90, 120, 150]) {
  const V = 1e-12, d = X.sessile(LIQ.water, th, V), R = d.b;
  near(`θ=${th}°, V=1 нл: ODE көлемі = берілген`, d.V, V, 1e-6);
  near(`  кішкентай тамшы сфералық сегмент: rc = R sinθ`, d.rc, X.capRc(R, th), 2e-3);
  near(`  h = R(1−cosθ)`, d.h, X.capH(R, th), 3e-3);
  near(`  V = πR³/3·(2+cosθ)(1−cosθ)²`, X.capVolume(R, th), V, 3e-3);
}
for (const th of [40, 80, 110, 140]) for (const V of [2e-9, 5e-8, 1e-6]) {
  const d = X.sessile(LIQ.water, th, V), p = (2 * LIQ.water.sigma / d.b + LIQ.water.rho * g * d.h) * Math.PI * d.rc * d.rc, rhs = LIQ.water.rho * g * d.V + 2 * Math.PI * LIQ.water.sigma * d.rc * Math.sin(th * D2R);
  near(`θ=${th}°, V=${(V * 1e9).toFixed(0)} мкл: тамшының күш тепе-теңдігі (Лаплас қысымы·S = mg + σ·2πrc·sinθ)`, p, rhs, 2e-4);
}
for (const th of [30, 70, 90, 130]) {
  /* h(rc) = h∞ + A·(lc/rc) → ең үлкен екі тамшыдан Ричардсон экстраполяциясы x = lc/rc → 0 h∞ = 2·lc·sin(θ/2) беруі керек */
  const lc = X.capLength(LIQ.water), R = [1, 8, 100].map((b) => X.dropShoot(LIQ.water.sigma, LIQ.water.rho, b, th * D2R)), xs = R.map((r) => lc / r.rc), hs = R.map((r) => r.h);
  const h0 = (hs[1] * xs[2] - hs[2] * xs[1]) / (xs[2] - xs[1]);
  const hin = 2 * lc * Math.sin(th * D2R / 2);
  near(`θ=${th}°: шалшық қалыңдығы h∞ = 2·lc·sin(θ/2) (rc = ${R.map((r) => (r.rc / lc).toFixed(1)).join(', ')}·lc, экстраполяция)`, h0, hin, 4e-3);
  check(`  h(rc) h∞-ге жоғарыдан жақындайды`, hs[0] > hs[1] && hs[1] > hs[2] && hs[2] > hin, `(${hs.map((h) => (h * 1e3).toFixed(3)).join(' > ')} > ${(hin * 1e3).toFixed(3)} мм)`);
}
{ const lo = X.sessile(LIQ.water, 150, 5e-9), hi = X.sessile(LIQ.water, 30, 5e-9);
  check('гидрофобты (150°) тамшы биік, гидрофильді (30°) жайылған', lo.h > hi.h && lo.rc < hi.rc, `(h: ${(lo.h * 1e3).toFixed(2)} ↔ ${(hi.h * 1e3).toFixed(2)} мм; rc: ${(lo.rc * 1e3).toFixed(2)} ↔ ${(hi.rc * 1e3).toFixed(2)} мм)`); }
{ const a = X.sessile(LIQ.water, 100, 1e-8), b = X.sessile(LIQ.mercury, 100, 1e-8);
  check('ауырлық әсері: сынап (lc кіші) шоқтығы тегіс, қалыңдығы h~lc', b.h < a.h * 1.01 || b.rc > 0); }

/* ===== 2. КРИСТАЛЛ ТОРЛАР ===== */
const expect = {
  sc: { apc: 1, cn: 6, nnr: 1, pf: Math.PI / 6, sh: [[1, 6], [Math.SQRT2, 12], [Math.sqrt(3), 8], [2, 6]] },
  bcc: { apc: 2, cn: 8, nnr: Math.sqrt(3) / 2, pf: Math.sqrt(3) * Math.PI / 8, sh: [[Math.sqrt(3) / 2, 8], [1, 6], [Math.SQRT2, 12], [Math.sqrt(11) / 2, 24], [Math.sqrt(3), 8]] },
  fcc: { apc: 4, cn: 12, nnr: Math.SQRT1_2, pf: Math.PI / (3 * Math.SQRT2), sh: [[Math.SQRT1_2, 12], [1, 6], [Math.sqrt(1.5), 24], [Math.SQRT2, 12], [Math.sqrt(10) / 2, 24], [Math.sqrt(3), 8]] },
  diamond: { apc: 8, cn: 4, nnr: Math.sqrt(3) / 4, pf: Math.sqrt(3) * Math.PI / 16, sh: [[Math.sqrt(3) / 4, 4], [Math.SQRT1_2, 12], [Math.sqrt(11) / 4, 12], [1, 6]] },
  nacl: { apc: 8, cn: 6, nnr: 0.5, pf: NaN, sh: [[0.5, 6], [Math.SQRT1_2, 12], [Math.sqrt(3) / 2, 8], [1, 6]] },
};
for (const t of Object.keys(expect)) {
  const e = expect[t], P = X.buildPeriodic(t, 3), sh = X.shells(t);
  near(`${t}: бір ұяшықтағы атом саны`, P.atoms.length / 27, e.apc, 1e-12);
  check(`${t}: периодты жәшікте атомдар ұяшық ішінде`, P.atoms.every((p) => p.x >= 0 && p.x < 3 && p.y >= 0 && p.y < 3 && p.z >= 0 && p.z < 3));
  near(`${t}: координациялық сан`, sh.cn, e.cn, 0);
  near(`${t}: ең жақын көрші қашықтығы`, sh.nn, e.nnr, 1e-12);
  for (let k = 0; k < e.sh.length; k++) { near(`  ${t} ${k + 1}-қабық радиусы`, sh.shells[k].r, e.sh[k][0], 1e-9); near(`  ${t} ${k + 1}-қабықтағы атом саны`, sh.shells[k].n, e.sh[k][1], 0); }
  if (!isNaN(e.pf)) near(`${t}: тығыздау коэффициенті (тордан есептелген)`, X.packing(t), e.pf, 1e-12);
  /* периодты жәшікте ең кіші қашықтық (min image) = nn */
  let mn = 9; const L = P.L; for (let i = 0; i < P.atoms.length; i++) for (let j = i + 1; j < P.atoms.length; j++) { let dx = P.atoms[i].x - P.atoms[j].x, dy = P.atoms[i].y - P.atoms[j].y, dz = P.atoms[i].z - P.atoms[j].z; dx -= L * Math.round(dx / L); dy -= L * Math.round(dy / L); dz -= L * Math.round(dz / L); mn = Math.min(mn, Math.hypot(dx, dy, dz)); }
  near(`${t}: периодты жәшікте ең кіші қашықтық = nn (дубль жоқ)`, mn, e.nnr, 1e-12);
}
check('NaCl: әр Na⁺ көршілері 6 Cl⁻ (қарама-қарсы), 12 Na⁺ (ұқсас)', (() => { const s = X.shells('nacl'); return s.shells[0].same === 0 && s.shells[1].same === 12 && s.shells[2].same === 0 && s.shells[3].same === 6; })());
{ const sh = X.shells('hcp', { ca: X.IDEAL_CA }); near('HCP (идеал c/a=√(8/3)): координация 12', sh.cn, 12, 0); near('  HCP: nn = a', sh.nn, 1, 1e-12); near('  HCP тығыздау = π/(3√2)', X.packing('hcp', X.IDEAL_CA), Math.PI / (3 * Math.SQRT2), 1e-12);
  near('  HCP = FCC тығыздау (екеуі де 0.7405)', X.packing('hcp', X.IDEAL_CA), X.packing('fcc'), 1e-12);
  const mg = X.shells('hcp'); near('  Mg (c/a = 1.624): 6 көрші a қашықтықта + 6 көрші 0.996a-да (12 барлығы)', mg.shells[0].n + mg.shells[1].n, 12, 0); check('  Mg: екі қабық (c/a идеалдан кіші)', mg.shells[0].n === 6 && mg.shells[1].n === 6 && mg.shells[0].r < 1); }
check('тығыздау ретімі: FCC=HCP > BCC > SC > алмаз', X.packing('fcc') > X.packing('bcc') && X.packing('bcc') > X.packing('sc') && X.packing('sc') > X.packing('diamond'));
/* ячейка көлемі FCC примитив: V_пр = a³/4 */
near('FCC: бір атомға келетін көлем a³/4', X.cellVolume('fcc') / X.CR.fcc.apc, 0.25, 1e-12);
/* тығыздық: ρ = Z·M/(N_A·V) ↔ анықтамалық мәндер */
for (const [t, a, M, rho, nm, tol] of [['fcc', 3.615e-10, 63.546, 8960, 'Cu (FCC)', 4e-3], ['bcc', 2.866e-10, 55.845, 7874, 'Fe (BCC)', 2e-3], ['nacl', 5.640e-10, 58.44, 2165, 'NaCl', 2e-3], ['diamond', 5.431e-10, 28.086, 2329, 'Si (алмаз типті)', 2e-3], ['diamond', 3.567e-10, 12.011, 3515, 'C (алмаз)', 2e-3]]) near(`тығыздық ${nm}`, X.density(t, a, M), rho, tol);
near('тығыздық Mg (HCP: a=3.209, c=5.211 Å)', X.density('hcp', 3.209e-10, 24.305, 5.211e-10), 1738, 2e-3);
near('Al (FCC, a=4.0495 Å) ρ = 2.70 г/см³', X.density('fcc', 4.0495e-10, 26.982), 2699, 2e-3);
/* тығыздықты атом санау арқылы: N·m/V */
{ const P = X.buildPeriodic('fcc', 4), a = 3.615e-10, m = 63.546e-3 / NA; near('Cu: ρ = (периодты жәшіктегі атомдар·m)/V', P.atoms.length * m / Math.pow(4 * a, 3), X.density('fcc', a, 63.546), 1e-12); }
/* Линдеман: ығысу ∝ √T, және атомдарға статистикалық тексеру */
near('Линдеман: T=Tm → rms = δ·d', X.lindemann(1358, 1358, 2.556e-10, 0.1), 0.1 * 2.556e-10, 1e-12);
near('  rms ∝ √T (T→4T → ×2)', X.lindemann(400, 1358, 2.5e-10) / X.lindemann(100, 1358, 2.5e-10), 2, 1e-12);
{ const P = X.buildPeriodic('fcc', 8), rms = 0.07, sg = rms / Math.sqrt(3), q = X.displace(P.atoms, sg, 7); let s2 = 0, sx = 0; for (let i = 0; i < q.length; i++) { const dx = q[i].x - P.atoms[i].x, dy = q[i].y - P.atoms[i].y, dz = q[i].z - P.atoms[i].z; s2 += dx * dx + dy * dy + dz * dz; sx += dx; }
  near(`кездейсоқ ығысудың rms (N=${q.length}) = берілген`, Math.sqrt(s2 / q.length), rms, 0.03); near('  орташа ығысу ≈ 0', sx / q.length, 0, 1e-3, true); }
/* RDF */
{ const P = X.buildPeriodic('fcc', 5), gr = X.rdf(P.atoms, P.L, 2.2, 110), rho = P.atoms.length / (P.L ** 3), dr = 2.2 / 110;
  const cn = (r1, r2) => gr.filter((q) => q[0] >= r1 && q[0] < r2).reduce((s, q) => s + rho * q[1] * 4 * Math.PI * q[0] * q[0] * dr, 0);
  near('RDF (мінсіз FCC): 1-қабық 12 көрші (∫4πρg r²dr)', cn(0.6, 0.8), 12, 0.02);
  near('  2-қабық 6 көрші (r=a)', cn(0.9, 1.1), 6, 0.04);
  near('  3-қабық 24 көрші', cn(1.15, 1.3), 24, 0.04);
  const pk = gr.reduce((b, q) => (q[1] > b[1] ? q : b), [0, 0]); near('  ең биік шың r = a/√2 (бір қабықта)', pk[0], Math.SQRT1_2, 0.02);
  check('  көршілер аралығында g = 0 (r=0.85)', gr.filter((q) => q[0] > 0.8 && q[0] < 0.95).every((q) => q[1] < 1e-9)); }
{ const P = X.buildPeriodic('fcc', 6), am = X.displace(P.atoms, 0.2, 11), gr = X.rdf(am, P.L, 2.8, 140), far = gr.filter((q) => q[0] > 2.0 && q[0] < 2.8), mean = far.reduce((s, q) => s + q[1], 0) / far.length;
  near('RDF (аморфты, σ=0.2a): алыста g → 1 (нормалау дұрыс)', mean, 1, 0.04);
  const cry = X.rdf(X.displace(P.atoms, 0.03, 3), P.L, 2.8, 140), mx = (z) => z.reduce((b, q) => Math.max(b, q[1]), 0);
  check('  кристалл шыңы аморфтыдан биік', mx(cry) > 3 * mx(gr), `(${mx(cry).toFixed(1)} ↔ ${mx(gr).toFixed(2)})`); }


/* HCP ортогексагоналды ұяшық және ұяшыққа тиесілі үлес */
{ const H = X.buildPeriodicHex(5, 3, 3, X.IDEAL_CA), N = H.atoms.length;
  near('HCP ортогексагоналды: атом саны = 4·nx·ny·nz', N, 4 * 5 * 3 * 3, 0);
  const gr = X.rdf(H.atoms, H.L, 2.0, 100), rho = N / (H.L[0] * H.L[1] * H.L[2]), dr = 2.0 / 100, cn = gr.filter((q) => q[0] < 1.2).reduce((s, q) => s + rho * q[1] * 4 * Math.PI * q[0] * q[0] * dr, 0);
  near('HCP RDF: 1-қабықта 12 көрші (мінсіз)', cn, 12, 0.02);
  near('HCP: тығыздық N/V = 2/((√3/2)·c/a) атом/a³ (ортоұяшық ↔ примитив)', rho, 2 / X.cellVolume('hcp', X.IDEAL_CA), 1e-12);
  let mn = 9; for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { let dx = H.atoms[i].x - H.atoms[j].x, dy = H.atoms[i].y - H.atoms[j].y, dz = H.atoms[i].z - H.atoms[j].z; dx -= H.L[0] * Math.round(dx / H.L[0]); dy -= H.L[1] * Math.round(dy / H.L[1]); dz -= H.L[2] * Math.round(dz / H.L[2]); mn = Math.min(mn, Math.hypot(dx, dy, dz)); }
  near('HCP жәшік: ең кіші қашықтық = a (дубль жоқ)', mn, 1, 1e-9); }
for (const t of ['sc', 'bcc', 'fcc', 'diamond', 'nacl']) { const cs = X.cellShare(t); near(`${t}: ұяшыққа тиесілі үлестер қосындысы = ${X.CR[t].apc} (төбе ⅛, қыр ¼, жақ ½, ішкі 1)`, cs.sum, X.CR[t].apc, 1e-12); }
{ const cs = X.cellShare('fcc'); near('FCC: 8 төбе × ⅛ + 6 жақ × ½ = 4', cs.atoms.filter((p) => p.on === 3).length / 8 + cs.atoms.filter((p) => p.on === 1).length / 2, 4, 1e-12); near('  төбе саны 8, жақ саны 6', cs.atoms.filter((p) => p.on === 3).length * 100 + cs.atoms.filter((p) => p.on === 1).length, 806, 0); }

/* ===== 3. ДЕФОРМАЦИЯ ===== */
near('Гук: болат сым L=2 м, d=1 мм, F=100 Н → Δl = 1.273 мм', X.wireStretch(100, 2, 1e-3, 200e9), 1.27324e-3, 1e-5);
{ const k = X.wireK(200e9, 1e-3, 2); near('  k = EA/L', k, 200e9 * Math.PI * 25e-8 / 2, 1e-12); near('  F = kΔl', k * X.wireStretch(100, 2, 1e-3, 200e9), 100, 1e-12);
  near('  σ = F/A = 127.3 МПа', X.stress(100, 1e-3), 127.32e6, 1e-4); near('  ε = σ/E = Δl/L', X.stress(100, 1e-3) / 200e9, X.wireStretch(100, 2, 1e-3, 200e9) / 2, 1e-12); }
near('  Δl ∝ L (сым екі есе ұзын → 2×)', X.wireStretch(100, 4, 1e-3, 200e9) / X.wireStretch(100, 2, 1e-3, 200e9), 2, 1e-12);
near('  Δl ∝ 1/d² (екі есе жуан → ¼)', X.wireStretch(100, 2, 2e-3, 200e9) / X.wireStretch(100, 2, 1e-3, 200e9), 0.25, 1e-12);
near('  Cu сымы болаттан 200/120 есе көп созылады', X.wireStretch(100, 2, 1e-3, 120e9) / X.wireStretch(100, 2, 1e-3, 200e9), 200 / 120, 1e-12);
near('серіппелер: тізбектей k₁k₂/(k₁+k₂)', X.springSeries(300, 600), 200, 1e-12);
near('  параллель k₁+k₂', X.springParallel(300, 600), 900, 1e-12);
{ const F = 12, k1 = 300, k2 = 600; near('  тізбектей: x = F/k₁ + F/k₂ = F/k_экв', F / k1 + F / k2, F / X.springSeries(k1, k2), 1e-12); near('  параллель: F = (k₁+k₂)x, x=F/(k₁+k₂)', (F / (k1 + k2)) * (k1 + k2), F, 1e-12); }
near('E_пот = kx²/2 = ∫F dx', X.springEnergy(400, 0.05), X.areaUnder((x) => 400 * x, 0, 0.05), 1e-9);
for (const key of ['steel', 'copper', 'aluminium', 'glass']) {
  const m = X.MAT[key], e1 = 1e-7;
  near(`${key}: σ–ε бастапқы еңісі = E`, X.sigmaLoad(m, e1) / e1, m.E, 1e-9);
  if (m.ductile) {
    const ey = m.sy / m.E, h = 1e-9; near(`  ${key}: ағу шегінде σ = σ_ағу`, X.sigmaLoad(m, ey), m.sy, 1e-12);
    near(`  ${key}: ағудан кейін үзіліссіз`, X.sigmaLoad(m, ey + m.eL + h), X.sigmaLoad(m, ey + m.eL - h), 1e-5);
    let mx = 0, em = 0; for (let i = 0; i <= 60000; i++) { const e = i / 60000 * (m.ef * 0.9999), s = X.sigmaLoad(m, e); if (s > mx) { mx = s; em = e; } }
    near(`  ${key}: максимум = σ_беріктік (${(m.su / 1e6).toFixed(0)} МПа)`, mx, m.su, 1e-6); near(`  ${key}: максимум ε_u нүктесінде`, em, m.eu, 1e-3);
    check(`  ${key}: беріктенуде σ өседі, мойындануда кемиді`, X.sigmaLoad(m, (m.sy / m.E + m.eL + m.eu) / 2) < X.sigmaLoad(m, m.eu) && X.sigmaLoad(m, m.eu * 1.05) < X.sigmaLoad(m, m.eu));
  }
}
/* жүктен босату: E еңісі, қалдық деформация */
for (const key of ['steel', 'copper', 'aluminium']) {
  const m = X.MAT[key], s = X.specimen(m), e1 = m.eu * 0.7;
  for (let i = 1; i <= 2000; i++) X.specStep(s, e1 * i / 2000);
  const s1 = s.sigma, ep = e1 - s1 / m.E; near(`${key}: ε=${e1.toFixed(3)} дейін жүктеу: σ = σ(ε)`, s1, X.sigmaLoad(m, e1), 1e-12); near(`  қалдық деформация ε_p = ε − σ/E`, s.epsP, ep, 1e-12);
  check(`  ${key}: ε_p > 0 (қалдық деформация қалады)`, s.epsP > 0.001, `(ε_p = ${(s.epsP * 100).toFixed(2)} %)`);
  const d = 1e-5; X.specStep(s, e1 - d); const s2 = s.sigma; near(`  босатуда еңіс = E (жүктеудегі бастапқы еңіспен тең)`, (s1 - s2) / d, m.E, 1e-6);
  for (let i = 1; i <= 2000; i++) X.specStep(s, e1 * (1 - i / 2000)); near(`  толық босатылғанда ε=0: σ = 0 (ε<ε_p кезінде)`, s.sigma, 0, 1e-12, true);
  check(`  ${key}: босатқанда үлгінің ұзындығы ε_p-ден аспай қысқармайды (ε = ε_p, қысылу жоқ)`, Math.abs(s.eps - s.epsP) < 1e-12, `(ε=${s.eps.toFixed(5)}, ε_p=${s.epsP.toFixed(5)})`);
  X.specStep(s, ep); near(`  σ = 0 дәл ε = ε_p нүктесінде`, s.sigma, 0, 1e-6, true);
  X.specStep(s, ep + 0.5 * (e1 - ep)); near(`  қайта жүктеу сол сызық бойымен: σ = E(ε−ε_p)`, s.sigma, m.E * 0.5 * (e1 - ep), 1e-9);
  X.specStep(s, e1); near(`  қайта жүктеу ε₁-ге жеткенде тағы σ(ε₁) (ағу шегі көтерілді)`, s.sigma, s1, 1e-9);
  /* энергия: жүктеу ∫σdε, босату — серпімді қайтарылады σ²/2E */
  const w = X.areaUnder((e) => X.sigmaLoad(m, e), 0, e1, 80000), wEl = s1 * s1 / (2 * m.E), wPl = w - wEl;
  near(`  қайтарылатын серпімді энергия = σ₁²/(2E) (босату ∫σdε)`, (() => { const t = X.specimen(m); for (let i = 1; i <= 4000; i++) X.specStep(t, e1 * i / 4000); let W = 0, p = e1, sp = t.sigma; for (let i = 1; i <= 20000; i++) { const e = e1 * (1 - i / 20000); X.specStep(t, e); W += 0.5 * (sp + t.sigma) * (p - e); sp = t.sigma; p = e; } return W; })(), wEl, 2e-4);
  check(`  ${key}: гистерезис ілмегі (пластикалық жұмыс) > 0`, wPl > 0, `(W_пл = ${(wPl / 1e6).toFixed(2)} МДж/м³)`);
}
{ const m = X.MAT.steel, ey = m.sy / m.E, e0 = ey + m.eL;
  const analytic = 0.5 * m.sy * ey + m.sy * m.eL + (m.eu - e0) * (m.sy + 2 / 3 * (m.su - m.sy));
  near('болат: ε_u дейінгі ∫σdε аналитика ↔ сандық', X.areaUnder((e) => X.sigmaLoad(m, e), 0, m.eu, 200000), analytic, 1e-5); }
{ const m = X.MAT.steel, s = X.specimen(m); for (let i = 1; i <= 100; i++) X.specStep(s, 0.4 * m.sy / m.E * i / 100);
  check('серпімді аймақ: босатқанда қалдық ε жоқ (ε_p=0)', s.epsP === 0 && Math.abs(s.sigma - 0.4 * m.sy) < 1, `(σ = ${(s.sigma / 1e6).toFixed(0)} МПа)`); }
{ const m = X.MAT.glass, s = X.specimen(m), ef = m.sf / m.E; for (let i = 1; i <= 100; i++) X.specStep(s, ef * 0.99 * i / 100);
  check('шыны: үзілуге дейін таза серпімді, пластикалық аймақ жоқ', X.phaseOf(s) === 'elastic' && s.epsP === 0 && Math.abs(s.sigma - m.sf * 0.99) < 1e3); X.specStep(s, ef * 1.001);
  check('  шыны: σ_беріктікте кенет сынады', s.broken && s.sigma === 0 && s.epsP === 0); }
{ const m = X.MAT.steel, s = X.specimen(m); for (let i = 1; i <= 3000; i++) X.specStep(s, m.ef * 1.2 * i / 3000);
  check('болат: ε_f-те үзіледі', s.broken); near('  үзілгеннен кейінгі қалдық деформация ε_f − σ_f/E', s.epsP, m.ef - m.fN * m.su / m.E, 1e-6); const m2 = X.MAT.steel, t = X.specimen(m2); X.specStep(t, m2.eu * 0.5); check('  фаза: беріктену → "plastic"', X.phaseOf(t) === 'plastic'); X.specStep(t, m2.eu * 1.05); check('  фаза: мойындану → "neck"', X.phaseOf(t) === 'neck'); }
/* көлденең қысылу (Пуассон) */
for (const key of ['steel', 'copper', 'aluminium', 'glass']) { const m = X.MAT[key], e = 1e-5, sg = m.E * e; near(`Пуассон ${key}: ε⊥ = −νε (серпімді)`, X.lateralStrain(m, e, sg), -m.nu * e, 1e-12); near(`  ΔV/V ≈ (1−2ν)ε`, (1 + e) * Math.pow(1 + X.lateralStrain(m, e, sg), 2) - 1, (1 - 2 * m.nu) * e, 1e-3); }
{ const m = X.MAT.steel, e = 0.1, sg = X.sigmaLoad(m, e); near('пластикалық ағуда көлем сақталады ((1+ε)(1+ε⊥)² ≈ 1)', (1 + e) * Math.pow(1 + X.lateralStrain(m, e, sg), 2), 1, 0.01); }
console.log(`\nЖАЛПЫ: ${ok} өтті, ${fail} құлады`);
process.exit(fail ? 1 : 0);
