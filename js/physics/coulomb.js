/* Электр заряды және Кулон заңы: (1) Кулон заңы мен суперпозиция (ε ортасы, потенциалдық энергия, өріс/потенциал),
   (2) тепе-теңдік: үшінші зарядтың орны, шаршы центріндегі заряд, орнықтылық (Гессиан, Ирншоу), (3) электрлену:
   үйкеліс, сыйымдылықтар арқылы заряд бөлісу, индукция және жерге қосу, электроскоп жапырақшасының бұрышы, ілінген шариктер,
   (4) Кулон бұралма таразысы, (5) атомдағы Кулон күші (сутегі) және N денелі динамика (RK4).
   Бірліктер: СИ (м, Н, Кл, В, Ф, кг, с). Күш таңбасы: F > 0 — тебілу, F < 0 — тартылу. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else { root.PL = root.PL || {}; root.PL.X_coulomb = factory(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const EPS0 = 8.8541878128e-12, K = 1 / (4 * Math.PI * EPS0), E_CH = 1.602176634e-19, ME = 9.1093837015e-31, MP = 1.67262192369e-27, G_N = 6.6743e-11, A0 = 5.29177210903e-11, g = 9.81, HBAR = 1.054571817e-34, C_LIGHT = 299792458;
  /* сыртқы орталардың диэлектрлік өтімділігі (20 °C шамасында, кестелік мәндер) */
  const MEDIA = { vacuum: { n: 'Вакуум', eps: 1 }, air: { n: 'Ауа', eps: 1.00059 }, kerosene: { n: 'Керосин', eps: 2.1 }, oil: { n: 'Трансформатор майы', eps: 2.2 }, glass: { n: 'Шыны', eps: 7 }, ethanol: { n: 'Спирт', eps: 25 }, water: { n: 'Су', eps: 81 } };
  const E_BREAK_AIR = 3e6; /* ауаның электрлік беріктігі, В/м */

  /* ================= 1. КУЛОН ЗАҢЫ ================= */
  const force = (q1, q2, r, eps = 1) => K * q1 * q2 / (eps * r * r);
  /* a нүктесіндегі зарядқа b әсер ететін күш векторы; a,b = {q,x,y,z} */
  function forceVec(a, b, eps = 1) {
    const dx = (a.x || 0) - (b.x || 0), dy = (a.y || 0) - (b.y || 0), dz = (a.z || 0) - (b.z || 0), r2 = dx * dx + dy * dy + dz * dz, r = Math.sqrt(r2), f = K * a.q * b.q / (eps * r2 * r);
    return r === 0 ? [0, 0, 0] : [f * dx, f * dy, f * dz];
  }
  function netForce(list, i, eps = 1) { let fx = 0, fy = 0, fz = 0; for (let j = 0; j < list.length; j++) { if (j === i) continue; const f = forceVec(list[i], list[j], eps); fx += f[0]; fy += f[1]; fz += f[2]; } return [fx, fy, fz]; }
  const netForces = (list, eps = 1) => list.map((_, i) => netForce(list, i, eps));
  function energy(list, eps = 1) { let U = 0; for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const r = Math.hypot((list[i].x || 0) - (list[j].x || 0), (list[i].y || 0) - (list[j].y || 0), (list[i].z || 0) - (list[j].z || 0)); U += K * list[i].q * list[j].q / (eps * r); } return U; }
  function fieldAt(list, p, eps = 1) { let ex = 0, ey = 0, ez = 0; for (const s of list) { const dx = p[0] - (s.x || 0), dy = p[1] - (s.y || 0), dz = p[2] - (s.z || 0), r = Math.hypot(dx, dy, dz), f = K * s.q / (eps * r * r * r); ex += f * dx; ey += f * dy; ez += f * dz; } return [ex, ey, ez]; }
  const potentialAt = (list, p, eps = 1) => list.reduce((s, c) => s + K * c.q / (eps * Math.hypot(p[0] - (c.x || 0), p[1] - (c.y || 0), p[2] - (c.z || 0))), 0);

  /* ================= 2. ТЕПЕ-ТЕҢДІК ================= */
  /* q1 (x = 0) және q2 (x = d) зарядтары түзуінде үшінші заряд тепе-теңдігінің орны (оның шамасы мен таңбасы маңызды емес) */
  function thirdEq(q1, q2, d) {
    const a1 = Math.abs(q1), a2 = Math.abs(q2), s1 = Math.sqrt(a1), s2 = Math.sqrt(a2);
    if (q1 * q2 > 0) return { x: d * s1 / (s1 + s2), where: 'between' };
    if (a1 === a2) return { x: null, where: 'none' };
    if (a1 < a2) return { x: -d * s1 / (s2 - s1), where: 'beyond1' };
    return { x: d + d * s2 / (s1 - s2), where: 'beyond2' };
  }
  /* бірдей q зарядтары шаршы төбелерінде болғанда, оның центріндегі зарядтың тепе-теңдік шамасы */
  const squareCenterCharge = (q) => -q * (1 + 2 * Math.SQRT2) / 4;
  /* симметриялық матрицаның меншікті мәндері (Якоби әдісі) */
  function eigSym(A0_) {
    const n = A0_.length, A = A0_.map((r) => r.slice()); for (let sweep = 0; sweep < 60; sweep++) {
      let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += A[i][j] * A[i][j]; if (off < 1e-24) break;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
        if (Math.abs(A[p][q]) < 1e-300) continue; const th = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < n; k++) { const kp = A[k][p], kq = A[k][q]; A[k][p] = c * kp - s * kq; A[k][q] = s * kp + c * kq; }
        for (let k = 0; k < n; k++) { const pk = A[p][k], qk = A[q][k]; A[p][k] = c * pk - s * qk; A[q][k] = s * pk + c * qk; }
      }
    }
    return A.map((r, i) => r[i]).sort((a, b) => a - b);
  }
  /* жүйенің толық потенциалдық энергиясының Гессианы (қозғалмалы зарядтардың координаталары бойынша); dims — қай координаталар ('xy', 'xyz') */
  function energyHessian(list, free, eps = 1, dims = 'xyz', h) {
    const idx = []; free.forEach((i) => { for (const c of dims) idx.push([i, c]); }); const n = idx.length, H = Array.from({ length: n }, () => new Array(n).fill(0));
    let scale = 1e30; for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) scale = Math.min(scale, Math.hypot((list[i].x || 0) - (list[j].x || 0), (list[i].y || 0) - (list[j].y || 0), (list[i].z || 0) - (list[j].z || 0)));
    const st = h || scale * 2e-3, U = () => energy(list, eps), get = (a) => list[a[0]][a[1]], put = (a, v) => { list[a[0]][a[1]] = v; };
    for (let a = 0; a < n; a++) for (let b = a; b < n; b++) {
      const A = idx[a], B = idx[b], a0 = get(A), b0 = get(B); let v;
      if (a === b) { put(A, a0 + st); const up = U(); put(A, a0 - st); const dn = U(); put(A, a0); v = (up - 2 * U() + dn) / (st * st); }
      else { put(A, a0 + st); put(B, b0 + st); const pp = U(); put(B, b0 - st); const pm = U(); put(A, a0 - st); const mm = U(); put(B, b0 + st); const mp = U(); put(A, a0); put(B, b0); v = (pp - pm - mp + mm) / (4 * st * st); }
      H[a][b] = H[b][a] = v;
    }
    return H;
  }

  /* ================= 3. ЭЛЕКТРЛЕНУ ================= */
  const electronsFor = (q) => q / E_CH;
  /* үйкеліс: n соққыдан кейінгі заряд, қанығу q_sat (ауаның электрлік беріктігімен шектелген) */
  const rubCharge = (n, qsat, n0) => qsat * (1 - Math.exp(-n / n0));
  const sigmaMax = (eps = 1) => EPS0 * eps * E_BREAK_AIR;
  /* екі бірдей өткізгіш шар жанасқанда: заряд теңдей бөлінеді; жалпы жағдайда сыйымдылыққа пропорционал */
  const shareEqual = (q1, q2) => (q1 + q2) / 2;
  const shareCap = (Qtot, Cs) => { const S = Cs.reduce((a, b) => a + b, 0); return Cs.map((c) => Qtot * c / S); };
  const capEnergy = (qs, Cs) => qs.reduce((s, q, i) => s + q * q / (2 * Cs[i]), 0);
  /* Электроскоп: өткізгіш (қақпақ C_c + шыбық пен жапырақшалар C_l) — бір потенциалда.
     Сыртқы зарядталған дене Q_b қашықтықтары d_c (қақпаққа) және d_l (жапырақшаға) болғанда сыртқы потенциалдар V_c = kQ/d_c, V_l = kQ/d_l.
     Өткізгіш: q_c = C_c(V0 − V_c), q_l = C_l(V0 − V_l); оқшауланған болса q_c + q_l = Q_n, жерге қосулы болса V0 = 0. */
  function scopeSolve({ Cc, Cl, Qb = 0, dc = Infinity, dl = Infinity, Qn = 0, grounded = false }) {
    const Vc = isFinite(dc) ? K * Qb / dc : 0, Vl = isFinite(dl) ? K * Qb / dl : 0; let V0;
    if (grounded) V0 = 0; else V0 = (Qn + Cc * Vc + Cl * Vl) / (Cc + Cl);
    const qc = Cc * (V0 - Vc), ql = Cl * (V0 - Vl); return { V0, qc, ql, Qn: qc + ql, Vc, Vl };
  }
  /* жанастыру: Q_b зарядты өткізгіш шар (C_b) электроскопқа (C_c + C_l) түйіседі, жалпы заряд сыйымдылыққа пропорционал бөлінеді */
  function scopeContact({ Cc, Cl, Cb, Qb, Qn }) { const [qb, qe] = shareCap(Qb + Qn, [Cb, Cc + Cl]); return { Qb: qb, Qn: qe, V: qe / (Cc + Cl) }; }
  /* жапырақша: ұзындығы l, массасы m, әрқайсысының заряды q, нүктелік модель (зарядтың бәрі ұшында).
     Момент теңдігі: m g (l/2) sinθ = F l cosθ, F = k q²/(2 l sinθ)²  ⇒  sin³θ / cosθ = k q² / (2 m g l²) */
  function leafAngle(q, m, l) {
    const t = K * q * q / (2 * m * g * l * l); if (t <= 0) return 0; let a = 0, b = Math.PI / 2 - 1e-9;
    for (let i = 0; i < 200; i++) { const mid = (a + b) / 2, f = Math.pow(Math.sin(mid), 3) / Math.cos(mid); if (f < t) a = mid; else b = mid; }
    return (a + b) / 2;
  }
  /* екі ілінген шарик: ілу нүктелері D қашықтықта, жіп ұзындығы L, массасы m; r = D + 2L sinθ; tanθ = F(r)/(mg) */
  function pendEq(q1, q2, m, L, D, eps = 1) {
    if (q1 * q2 <= 0) return null; const f = (th) => Math.tan(th) - force(q1, q2, D + 2 * L * Math.sin(th), eps) / (m * g); let a = 0, b = Math.PI / 2 - 1e-9;
    for (let i = 0; i < 200; i++) { const mid = (a + b) / 2; if (f(mid) < 0) a = mid; else b = mid; } return (a + b) / 2;
  }

  /* ================= 4. КУЛОН ТАРАЗЫСЫ ================= */
  /* қол радиусы L, түйін бұрышы α (бекітілген шариктен), r = 2L sin(α/2); момент F·L·cos(α/2) = κ(α + β) (β — бастиек бұрышы) */
  const balR = (L, alpha) => 2 * L * Math.sin(alpha / 2);
  const balTorque = (q1, q2, L, alpha, eps = 1) => force(q1, q2, balR(L, alpha), eps) * L * Math.cos(alpha / 2);
  function balanceAlpha({ q1, q2, L, kappa, beta = 0, eps = 1, rBall = 0 }) {
    const amin = rBall > 0 ? 2 * Math.asin(Math.min(1, rBall / L)) : 1e-6; if (q1 * q2 <= 0) return amin;
    const gF = (a) => kappa * (a + beta) - balTorque(q1, q2, L, a, eps); let lo = amin, hi = Math.PI;
    if (gF(lo) >= 0) return lo; for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; if (gF(mid) < 0) lo = mid; else hi = mid; } return (lo + hi) / 2;
  }
  /* берілген α кезінде қажетті бастиек бұрышы β = F L cos(α/2)/κ − α */
  const balanceTwist = ({ q1, q2, L, kappa, alpha, eps = 1 }) => balTorque(q1, q2, L, alpha, eps) / kappa - alpha;

  /* ================= 5. ДИНАМИКА ================= */
  /* бөлшектер жүйесі: state = {bodies:[{q,m,x,y,z,vx,vy,vz,fixed}], eps, drag, dims} ; RK4, drag — сызықтық үйкеліс (1/с) */
  function accel(bodies, eps, drag, out) {
    for (let i = 0; i < bodies.length; i++) {
      const b = bodies[i]; if (b.fixed) { out[i] = [0, 0, 0]; continue; } const f = netForce(bodies, i, eps); out[i] = [f[0] / b.m - drag * b.vx, f[1] / b.m - drag * b.vy, f[2] / b.m - drag * b.vz];
    }
  }
  function stepSystem(st, dt) {
    const B = st.bodies, n = B.length, eps = st.eps || 1, drag = st.drag || 0, planar = st.dims === 'xy' || st.dims === 'xz';
    const s0 = B.map((b) => [b.x, b.y, b.z, b.vx, b.vy, b.vz]), ks = [];
    const apply = (k, h) => { B.forEach((b, i) => { if (b.fixed) return; const s = s0[i], d = k ? ks[k - 1][i] : null; b.x = s[0] + (d ? h * d[0] : 0); b.y = s[1] + (d ? h * d[1] : 0); b.z = s[2] + (d ? h * d[2] : 0); b.vx = s[3] + (d ? h * d[3] : 0); b.vy = s[4] + (d ? h * d[4] : 0); b.vz = s[5] + (d ? h * d[5] : 0); }); };
    const deriv = () => { const a = new Array(n); accel(B, eps, drag, a); if (st.dims === 'xy') a.forEach((v) => { v[2] = 0; }); if (st.dims === 'xz') a.forEach((v) => { v[1] = 0; }); return B.map((b, i) => (b.fixed ? [0, 0, 0, 0, 0, 0] : [b.vx, b.vy, b.vz, a[i][0], a[i][1], a[i][2]])); };
    apply(0, 0); const k1 = deriv(); ks[0] = k1; apply(1, dt / 2); const k2 = deriv(); ks[1] = k2; apply(2, dt / 2); const k3 = deriv(); ks[2] = k3; apply(3, dt); const k4 = deriv();
    B.forEach((b, i) => { if (b.fixed) return; const s = s0[i]; b.x = s[0] + dt / 6 * (k1[i][0] + 2 * k2[i][0] + 2 * k3[i][0] + k4[i][0]); b.y = s[1] + dt / 6 * (k1[i][1] + 2 * k2[i][1] + 2 * k3[i][1] + k4[i][1]); b.z = s[2] + dt / 6 * (k1[i][2] + 2 * k2[i][2] + 2 * k3[i][2] + k4[i][2]); b.vx = s[3] + dt / 6 * (k1[i][3] + 2 * k2[i][3] + 2 * k3[i][3] + k4[i][3]); b.vy = s[4] + dt / 6 * (k1[i][4] + 2 * k2[i][4] + 2 * k3[i][4] + k4[i][4]); b.vz = s[5] + dt / 6 * (k1[i][5] + 2 * k2[i][5] + 2 * k3[i][5] + k4[i][5]); });
    if (planar) B.forEach((b) => { if (st.dims === 'xy') { b.z = 0; b.vz = 0; } else { b.vy = 0; } });
    return st;
  }
  const kinetic = (B) => B.reduce((s, b) => s + 0.5 * b.m * (b.vx * b.vx + b.vy * b.vy + b.vz * b.vz), 0);

  /* Кулон бұралма таразысының динамикасы: I α'' = −κ(α+β) + F L cos(α/2) − c α' ; α ≥ α_min (шариктер жанасады) */
  function balanceStep(s, p, dt) {
    const f = (a, w) => { const T = balTorque(p.q1, p.q2, p.L, Math.max(a, 1e-6), p.eps || 1) - p.kappa * (a + p.beta) - p.c * w; return T / p.I; };
    const amin = p.rBall > 0 ? 2 * Math.asin(Math.min(1, p.rBall / p.L)) : 1e-6;
    const a0 = s.a, w0 = s.w, k1a = w0, k1w = f(a0, w0), k2a = w0 + dt / 2 * k1w, k2w = f(a0 + dt / 2 * k1a, k2a), k3a = w0 + dt / 2 * k2w, k3w = f(a0 + dt / 2 * k2a, k3a), k4a = w0 + dt * k3w, k4w = f(a0 + dt * k3a, k4a);
    s.a = a0 + dt / 6 * (k1a + 2 * k2a + 2 * k3a + k4a); s.w = w0 + dt / 6 * (k1w + 2 * k2w + 2 * k3w + k4w); if (s.a < amin) { s.a = amin; if (s.w < 0) s.w = 0; } if (s.a > Math.PI) { s.a = Math.PI; s.w = Math.min(s.w, 0); } return s;
  }
  /* ілінген екі шарик (жазық): θ'' = [−g sinθ + F·t̂/m]/L − c θ', t̂ = (cosθ, sinθ), ілу нүктелері x = ∓D/2 */
  function pendStep(s, p, dt) {
    const ac = (th1, th2, w1, w2) => {
      const x1 = -p.D / 2 + p.L * Math.sin(th1), y1 = -p.L * Math.cos(th1), x2 = p.D / 2 + p.L * Math.sin(th2), y2 = -p.L * Math.cos(th2);
      const F = forceVec({ q: p.q1, x: x1, y: y1, z: 0 }, { q: p.q2, x: x2, y: y2, z: 0 }, p.eps || 1), t1 = [Math.cos(th1), Math.sin(th1)], t2 = [Math.cos(th2), Math.sin(th2)];
      return [(-g * Math.sin(th1) + (F[0] * t1[0] + F[1] * t1[1]) / p.m) / p.L - p.c * w1, (-g * Math.sin(th2) + (-F[0] * t2[0] - F[1] * t2[1]) / p.m) / p.L - p.c * w2];
    };
    const y0 = [s.th1, s.th2, s.w1, s.w2], d = (y) => { const a = ac(y[0], y[1], y[2], y[3]); return [y[2], y[3], a[0], a[1]]; };
    const add = (y, k, h) => y.map((v, i) => v + h * k[i]), k1 = d(y0), k2 = d(add(y0, k1, dt / 2)), k3 = d(add(y0, k2, dt / 2)), k4 = d(add(y0, k3, dt));
    const yn = y0.map((v, i) => v + dt / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])); s.th1 = yn[0]; s.th2 = yn[1]; s.w1 = yn[2]; s.w2 = yn[3]; return s;
  }
  const pendPos = (s, p) => ({ x1: -p.D / 2 + p.L * Math.sin(s.th1), y1: -p.L * Math.cos(s.th1), x2: p.D / 2 + p.L * Math.sin(s.th2), y2: -p.L * Math.cos(s.th2) });

  /* ================= 6. АТОМ ================= */
  const H = { F: () => K * E_CH * E_CH / (A0 * A0), Fg: () => G_N * ME * MP / (A0 * A0) };
  const reducedMass = (m1, m2) => m1 * m2 / (m1 + m2);
  /* дөңгелек орбита (Кулон күші центрге тартқыш): v = √(k e² / (μ r)), T = 2π r / v, E = −k e²/(2r) */
  function circular(r, q1 = E_CH, q2 = -E_CH, mu = reducedMass(ME, MP)) { const v = Math.sqrt(K * Math.abs(q1 * q2) / (mu * r)); return { v, T: 2 * Math.PI * r / v, E: -K * Math.abs(q1 * q2) / (2 * r) }; }

  return { EPS0, K, E_CH, ME, MP, G_N, A0, g, HBAR, C_LIGHT, MEDIA, E_BREAK_AIR, force, forceVec, netForce, netForces, energy, fieldAt, potentialAt, thirdEq, squareCenterCharge, eigSym, energyHessian,
    electronsFor, rubCharge, sigmaMax, shareEqual, shareCap, capEnergy, scopeSolve, scopeContact, leafAngle, pendEq, balR, balTorque, balanceAlpha, balanceTwist, balanceStep, pendStep, pendPos, stepSystem, kinetic, accel, H, reducedMass, circular };
});
