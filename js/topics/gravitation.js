/* Тақырып: Тартылыс және ғарыш қозғалысы — серіктің орбитасы, ғарыштық жылдамдықтар, геостационар орбита */
(function () {
  'use strict';
  const { UI, V, Kit } = PL, X = PL.X_gravitation, fmt = UI.fmt, S = 1e-6, RE = X.R_E * S, GM = X.GM;
  const shell = UI.shell({ title: 'Тартылыс және ғарыш қозғалысы', sub: 'Бүкіләлемдік тартылыс заңы · ғарыштық жылдамдықтар · орбита · 9–10-сынып' });
  const eng = UI.boot(shell, { skyTop: [0.05, 0.07, 0.15], skyBot: [0.1, 0.12, 0.22], fogK: 0 });
  window.__eng = eng;
  const M = Kit.meshes(eng);
  const rnd = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rotY = (v, a) => [v[0] * Math.cos(a) + v[2] * Math.sin(a), v[1], -v[0] * Math.sin(a) + v[2] * Math.cos(a)];

  /* ---- сахна: жұлдыздар, Жер ---- */
  const R1 = rnd(7), stars = []; for (let i = 0; i < 320; i++) { const u = R1() * 2 - 1, a = R1() * Math.PI * 2, r = Math.sqrt(1 - u * u), k = 0.55 + R1() * 0.45, s = 0.9 + R1() * 1.6; stars.push(eng.add(M.sphere, { color: [k, k, k * 1.05], emis: [k * 0.7, k * 0.7, k * 0.75], spec: 0, shadow: false, scale: [s, s, s], pos: [Math.cos(a) * r * 700, u * 700, Math.sin(a) * r * 700] })); }
  const earth = eng.add(M.sphere, { color: PL.rgb('#3b6fb0'), spec: 0.12, shin: 30, shadow: false, scale: [RE, RE, RE] });
  const clouds = eng.add(M.sphere, { color: [1, 1, 1], alpha: 0.16, spec: 0, shadow: false, scale: [RE * 1.012, RE * 1.012, RE * 1.012] });
  const atm = eng.add(M.sphere, { color: PL.rgb('#8ec1ff'), alpha: 0.07, emis: [0.08, 0.14, 0.22], spec: 0, shadow: false, scale: [RE * 1.05, RE * 1.05, RE * 1.05] });
  const R2 = rnd(21), patches = []; for (let i = 0; i < 16; i++) { const u = R2() * 1.6 - 0.8, a = R2() * Math.PI * 2, r = Math.sqrt(1 - u * u), w = (0.12 + R2() * 0.18) * RE; patches.push({ n: [Math.cos(a) * r, u, Math.sin(a) * r], w, o: eng.add(M.sphere, { color: PL.rgb(R2() < 0.3 ? '#c8b98a' : '#6fa56a'), spec: 0.05, shadow: false }) }); }
  const pin = eng.add(M.cyl, { color: PL.rgb('#e05555'), spec: 0.3, shadow: false }), pinTop = eng.add(M.sphere, { color: PL.rgb('#ff7a7a'), emis: [0.3, 0.1, 0.1], shadow: false });
  const lPin = eng.label('бақылаушы', [0, 0, 0], 'sm'), lEarth = eng.label('Жер', [0, 0, 0], 'sm'), lSat = eng.label('', [0, 0, 0], 'n'), lG = eng.label('', [0, 0, 0], 'f');
  const sat = eng.add(M.box, { color: PL.rgb('#e8e2d0'), spec: 0.5, shadow: false }), pan1 = eng.add(M.box, { color: PL.rgb('#4f6fb0'), spec: 0.4, shadow: false }), pan2 = eng.add(M.box, { color: PL.rgb('#4f6fb0'), spec: 0.4, shadow: false });
  const trTheory = Kit.trail(eng, '#d9e3f5', 0.4, 0.4), trReal = Kit.trail(eng, '#ff9a4a', 1, 0.6);
  const arrV = Kit.arrow(eng, M, '#6aa9ff'), arrG = Kit.arrow(eng, M, '#ff6a6a');

  /* ---- параметрлер мен күй ---- */
  const vc0 = X.vCirc(X.R_E + 4e5) / 1000;
  const P = { h: 400, v: vc0, warp: 600 };
  let s0 = { x: 1, y: 0 }, s = null, el = null, tSim = 0, running = false, crashed = false, trPts = [], lastPt = null, camD = 40, cum = 0, prevAng = 0, lap = 0, lastLap = null, Tmeas = null, rmin = 0, rmax = 0, E0 = 0, drift = 0;

  const chipT = UI.chip(shell.hud, '', 'big'), chipS = UI.chip(shell.hud, '');
  const pnl = shell.panel, sO = UI.section(pnl, 'Серіктің ұшырылуы (Жер бетінен h биіктікте, жанама бағытта)');
  const slH = UI.slider(sO, { label: 'Биіктік h', min: 200, max: 40000, step: 1, value: P.h, unit: 'км', digits: 0, onInput: (v) => { P.h = v; P.v = X.vCirc(X.R_E + v * 1000) / 1000; slV.set(P.v, true); autoWarp(); refresh(); } });
  const slV = UI.slider(sO, { label: 'Бастапқы жылдамдық v', min: 1, max: 14, step: 0.01, value: P.v, unit: 'км/с', digits: 2, onInput: (v) => { P.v = v; autoWarp(); refresh(); } });
  const sPre = UI.section(pnl, 'Дайын жағдайлар');
  const pre = UI.buttons(sPre, [
    { text: 'Дөңгелек (v₁)', onClick: () => preset(400, 1) }, { text: 'Эллипс', onClick: () => preset(400, 1.22) },
    { text: 'Геостационар', onClick: () => preset(35786, 1) }, { text: 'Қашу (v₂)', onClick: () => preset(400, Math.SQRT2) }, { text: 'Жерге құлау', onClick: () => preset(400, 0.6) }]);
  const sC = UI.section(pnl, 'Басқару');
  const btn = UI.buttons(sC, [{ id: 'go', text: '▶ Іске қосу', cls: 'pri', onClick: () => { if (crashed) refresh(); running = !running; if (tSim === 0) running = true; setBtn(); } }, { text: '↺ Бастапқы күй', onClick: () => refresh() }]);
  const sp = document.createElement('div'); sp.className = 'ctl'; sp.style.marginTop = '12px'; sp.innerHTML = '<div class="row"><span>Уақыт жылдамдығы (нақты 1 с = …)</span></div>'; sC.append(sp);
  const WARPS = [[120, '2 мин'], [600, '10 мин'], [3000, '50 мин'], [15000, '4 сағ']];
  const segW = UI.segment(sp, WARPS.map(([k, t]) => [k, t]), P.warp, (k) => { P.warp = Number(k); });
  const note = UI.note(sC, '');
  const sT = UI.section(pnl, 'Теория (бастапқы шарттардан)'), roT = UI.readout(sT, [['t', 'Орбита түрі', '', true], ['T', 'Период T', ''], ['hp', 'Перигей биіктігі', ''], ['ha', 'Апогей биіктігі', ''], ['e', 'Эксцентриситет e', ''], ['v1', 'Осы биіктікте v₁ (дөңгелек)', ''], ['v2', 'Осы биіктікте v₂ (қашу)', ''], ['g', 'Еркін түсу үдеуі g(h)', '']]);
  const sX = UI.section(pnl, 'Тәжірибе (сандық модель)'), roX = UI.readout(sX, [['T', 'Период T (секундомер)', '', true], ['hp', 'Ең төменгі биіктік', ''], ['ha', 'Ең жоғарғы биіктік', ''], ['dE', 'Энергия ауытқуы ΔE·r₀/GM', '']]);
  UI.theory(pnl, 'Формулалар мен идея', `
    <p><b>Бүкіләлемдік тартылыс заңы:</b> <span class="fm">F = G·m₁·m₂ / r²</span> G = 6.674·10⁻¹¹ Н·м²/кг². Жер бетінде <span class="fm">g = GM/R²</span> биіктікте <span class="fm">g(h) = GM/(R+h)²</span></p>
    <p><b>Бірінші ғарыштық жылдамдық</b> (дөңгелек орбита): тартылыс күші — центрге тартқыш күш, <span class="fm">m v²/r = GMm/r² &nbsp; v₁ = √(GM/r)</span> Жер бетіне жақын ≈ 7.9 км/с. <b>Екінші ғарыштық жылдамдық</b> (қашу): толық энергия нөл, <span class="fm">v₂ = √2 · v₁ ≈ 11.2 км/с</span></p>
    <p><b>Период (Кеплердің 3-заңы):</b> <span class="fm">T = 2π√(a³/GM)</span> T² ∼ a³. Геостационар серіктің T = 23 сағ 56 мин (Жердің айналу периоды), сондықтан ол бақылаушының үстінде «қалықтап» тұрады: <span class="fm">r = (GM·T²/4π²)<sup>1/3</sup> ≈ 42 164 км</span> (биіктігі ≈ 35 786 км).</p>
    <p><b>Орбита түрі</b> v-ға тәуелді: v &lt; v₁ — перигей ұшыру нүктесі, эллипс (v тым аз болса Жерге құлайды); v = v₁ — шеңбер; v₁ &lt; v &lt; v₂ — эллипс (ұшыру нүктесі — перигей); v = v₂ — парабола; v &gt; v₂ — гипербола. Кеплердің 2-заңы: радиус-вектор тең уақытта тең аудан сызады (импульс моменті L = const), сондықтан перигейде серік жылдам, апогейде баяу.</p>
    <p>Ақ сызық — формула бойынша есептелген орбита, қызғылт сары — сандық (RK4) интегралдау нәтижесі; олар сәйкес келеді. Көрсеткі ұзындығы: v — шамаға пропорционал, g — тек бағыт.</p>`);

  function setBtn() { btn.go.textContent = running ? '⏸ Тоқтату' : '▶ Іске қосу'; }
  function autoWarp() { const st = { x: (X.R_E + P.h * 1000), y: 0, vx: 0, vy: P.v * 1000 }, e = X.elements(st), T = isFinite(e.T) ? e.T : 4 * Math.PI * Math.sqrt(Math.pow(e.rp * 3, 3) / GM) * 0.3; let best = WARPS[0][0]; WARPS.forEach(([w]) => { if (Math.abs(Math.log(T / w / 18)) < Math.abs(Math.log(T / best / 18))) best = w; }); P.warp = best; segW.set(best, true); }
  function preset(h, k) { P.h = h; slH.set(h, true); P.v = k * X.vCirc(X.R_E + h * 1000) / 1000; slV.set(Math.min(14, P.v), true); P.v = Math.min(14, P.v); autoWarp(); refresh(); running = true; setBtn(); }
  const hhmm = (sec) => { const m = Math.floor(sec / 60), hh = Math.floor(m / 60); return hh > 0 ? `${hh} сағ ${m % 60} мин` : `${m} мин ${Math.floor(sec % 60)} с`; };
  const alt = (r) => (r - X.R_E) / 1000;
  const kmFmt = (x) => (Math.abs(x) >= 1e5 ? fmt(x / 1000, 0) + ' мың км' : fmt(x, 0) + ' км');

  function conePts(e0, rcap) {
    const pts = []; let numax;
    if (e0.type === 'ellipse' || e0.type === 'circle') numax = Math.PI; else { const c = (e0.p / rcap - 1) / e0.e; numax = Math.acos(Math.max(-1, Math.min(1, c))) * 0.999; }
    const N = 360; for (let i = 0; i <= N; i++) { const nu = -numax + (2 * numax * i) / N, q = X.conicPoint(e0, nu); pts.push([q.x * S, 0, -q.y * S]); }
    return pts;
  }

  function refresh() {
    running = false; tSim = 0; crashed = false; trPts = []; lastPt = null; cum = 0; lap = 0; lastLap = null; Tmeas = null; setBtn();
    const r0 = X.R_E + P.h * 1000; s = { x: r0, y: 0, vx: 0, vy: P.v * 1000 }; el = X.elements(s); prevAng = 0; rmin = rmax = r0; E0 = X.energy(s); drift = 0; s0 = { x: s.x, y: s.y };
    const asp = (eng.cssW || 900) / (eng.cssH || 600), tf = Math.tan(eng.fov / 2), fitR = el.type === 'ellipse' || el.type === 'circle' ? Math.max(el.ra, r0) * S : Math.max(el.rp * S * 5, r0 * S * 1.8);
    camD = Math.max(20, Math.min(360, (fitR * 1.25) / (tf * Math.min(asp, 1.5))));
    eng.flyTo([0, 0, 0], camD, 0.3, 0.5);
    const rcap = Math.max(camD * tf * Math.min(asp, 1) * 1.0, 1) / S;
    trTheory.setPoints(el.type === 'circle' || el.type === 'ellipse' || (el.e > 0 && el.e < 50) ? conePts(el, rcap) : [], camD * 0.003);
    trReal.setPoints([], 0);
    /* теория */
    const typeKz = { circle: 'шеңбер', ellipse: 'эллипс', parabola: 'парабола (қашу)', hyperbola: 'гипербола (қашу)' }[el.type], crashes = el.rp < X.R_E;
    roT.set('t', typeKz + (crashes ? ' — Жерге құлайды' : '')); roT.set('T', isFinite(el.T) ? hhmm(el.T) : '—'); roT.set('hp', kmFmt(alt(el.rp))); roT.set('ha', isFinite(el.ra) ? kmFmt(alt(el.ra)) : '∞'); roT.set('e', fmt(el.e, 4));
    roT.set('v1', fmt(X.vCirc(r0) / 1000, 3) + ' км/с'); roT.set('v2', fmt(X.vEsc(r0) / 1000, 3) + ' км/с'); roT.set('g', fmt(X.gAt(P.h * 1000), 3) + ' м/с²');
    ['T', 'hp', 'ha', 'dE'].forEach((k) => roX.set(k, '—'));
    note.innerHTML = `v / v₁ = <b>${fmt(P.v * 1000 / X.vCirc(r0), 3)}</b>. ${crashes ? '<b style="color:#ffb454">Перигей Жер бетінен төмен — серік атмосфераға кіріп құлайды.</b>' : ''}`;
    pose();
  }

  function stepSim(dtS) {
    let rem = dtS;
    while (rem > 1e-9 && !crashed) {
      const r = Math.hypot(s.x, s.y), d = Math.min(rem, 0.004 * Math.sqrt(r * r * r / GM));
      X.stepRK4(s, d); rem -= d; tSim += d; const r1 = Math.hypot(s.x, s.y);
      if (r1 < X.R_E) { crashed = true; running = false; setBtn(); const k = X.R_E / r1; s.x *= k; s.y *= k; note.innerHTML = '<b style="color:#ffb454">Серік Жерге құлады.</b> Жылдамдық v₁-ден аз: тартылыс күші басым.'; break; }
      rmin = Math.min(rmin, r1); rmax = Math.max(rmax, r1);
      let da = Math.atan2(s.y, s.x) - prevAng; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; const before = cum; cum += da; prevAng += da; while (prevAng > Math.PI) prevAng -= 2 * Math.PI; while (prevAng < -Math.PI) prevAng += 2 * Math.PI;
      const nl = Math.floor(Math.abs(cum) / (2 * Math.PI)); if (nl > lap) { const tc = tSim - d + d * ((nl * 2 * Math.PI - Math.abs(before)) / Math.abs(da)); Tmeas = lastLap == null ? tc : tc - lastLap; lastLap = tc; lap = nl; roX.set('T', hhmm(Tmeas) + ` (${fmt(Tmeas, 1)} с)`); }
      const p = [s.x * S, 0, -s.y * S]; if (!lastPt || Math.hypot(p[0] - lastPt[0], p[2] - lastPt[2]) > camD * 0.01) { trPts.push(p); lastPt = p; if (trPts.length > 1800) trPts.shift(); }
    }
    drift = (X.energy(s) - E0) / (GM / Math.hypot(s0.x, s0.y));
  }

  function pose() {
    const rot = X.W_E * tSim, ss = camD * 0.016, p = [s.x * S, 0, -s.y * S];
    earth.pos = [0, 0, 0]; patches.forEach((q) => { const n = rotY(q.n, rot), c = V.mul(n, RE * 0.985); q.o.pos = c; q.o.R = PL.rotYto(n); q.o.scale = [q.w, RE * 0.035, q.w * 0.8]; });
    clouds.R = PL.rotEuler(0, rot * 1.1, 0);
    const pn = rotY([1, 0, 0], rot); pin.pos = V.mul(pn, RE + 0.45); pin.R = PL.rotYto(pn); pin.scale = [RE * 0.012, 0.9, RE * 0.012]; pinTop.pos = V.mul(pn, RE + 0.95); pinTop.scale = [0.28, 0.28, 0.28];
    lPin.pos = V.mul(pn, RE + 1.6); lPin.visible = camD < 150; lEarth.pos = [0, RE * 1.18, 0]; lEarth.visible = camD >= 22;
    sat.pos = p; sat.scale = [ss, ss * 0.7, ss * 0.7]; pan1.pos = V.add(p, [0, 0, ss * 1.1]); pan1.scale = [ss * 0.75, ss * 0.05, ss * 1.3]; pan2.pos = V.add(p, [0, 0, -ss * 1.1]); pan2.scale = pan1.scale;
    const r = Math.hypot(s.x, s.y), v = Math.hypot(s.vx, s.vy), g = GM / (r * r);
    const vd = [s.vx, 0, -s.vy], vl = V.len(vd), Lv = camD * 0.085 * (v / 8000);
    if (!crashed && vl > 0) { arrV.set(p, V.mul(vd, Lv / vl), camD * 0.0026); lSat.visible = true; lSat.pos = V.add(V.add(p, V.mul(vd, Lv / vl)), [0, camD * 0.02, 0]); lSat.set(`v = ${fmt(v / 1000, 2)} км/с`); } else { arrV.show(false); lSat.visible = false; }
    const gd = V.mul(p, -1 / (r * S)), Lg = camD * 0.06; if (!crashed) { arrG.set(p, V.mul(gd, Lg), camD * 0.0026); lG.visible = true; lG.pos = V.add(V.add(p, V.mul(gd, Lg)), [0, camD * 0.02, 0]); lG.set(`g = ${fmt(g, 2)} м/с²`); } else { arrG.show(false); lG.visible = false; }
    chipT.set(`t = <b>${hhmm(tSim)}</b>`);
    chipS.set(`h = <b>${fmt(alt(r), 0)}</b> км &nbsp; v = <b>${fmt(v / 1000, 2)}</b> км/с &nbsp; g = <b>${fmt(g, 2)}</b> м/с²`);
    if (tSim > 0) { roX.set('hp', kmFmt(alt(rmin))); roX.set('ha', kmFmt(alt(rmax))); roX.set('dE', Math.abs(drift) < 1e-12 ? '< 10⁻¹²' : drift.toExponential(1)); }
  }

  eng.onFrame = (dt) => {
    if (running && !crashed) { stepSim(dt * P.warp); trReal.setPoints(trPts, camD * 0.0024); }
    pose();
  };

  refresh(); eng.snapCamera(); eng.start();
  window.addEventListener('resize', () => refresh());
  window.__grav = { P, refresh, preset, run() { refresh(); running = true; setBtn(); }, get s() { return s; }, get el() { return el; }, get Tmeas() { return Tmeas; }, get t() { return tSim; }, get crashed() { return crashed; }, get rmin() { return rmin; }, get rmax() { return rmax; }, get drift() { return drift; } };
})();
