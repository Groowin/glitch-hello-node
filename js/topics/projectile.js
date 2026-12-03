/* Тақырып: Лақтырылған дене (көкжиекке бұрыш жасай лақтыру) */
(function () {
  'use strict';
  const { Phys, UI, V, Kit } = PL, fmt = UI.fmt;
  const shell = UI.shell({ title: 'Лақтырылған дене', sub: 'Қисықсызықты қозғалыс · 10-сынып §5–6', next: { href: 'dynamics.html', t: 'Динамика' } });
  const eng = UI.boot(shell, { skyTop: [0.42, 0.6, 0.84], skyBot: [0.84, 0.9, 0.95], fogK: 0.0035 });
  window.__eng = eng;
  const M = Kit.meshes(eng), ground = Kit.ground(eng, M, 4000, '#6e8a63'), scenery = Kit.natureAuto(eng, M, { seed: 11 });

  /* ---- күй ---- */
  const BALL = { m: 0.43, r: 0.11, Cd: 0.47 }; // футбол добы
  const P = { v0: 22, ang: 45, h0: 0, planet: 'earth', drag: false, scale: 1, preview: true, vectors: true, target: false };
  const planet = () => Phys.PLANETS[P.planet];
  const kdrag = () => (P.drag ? Phys.dragK(planet().rho, BALL.Cd, BALL.r, BALL.m) : 0);
  const simulate = () => Phys.projSimulate(P.v0, P.ang, P.h0, { g: planet().g, k: kdrag() });

  let preview = null, ideal = null, shot = null, fit = { dist: 40, step: 5, cs: 1, rv: 0.2 }, history = [], targetX = null, targetRes = '';

  /* ---- сахна нысандары ---- */
  const concrete = PL.rgb('#a9b0b8'), steel = PL.rgb('#4a5560'), brass = PL.rgb('#c9a24a');
  const tower = eng.add(M.box, { color: concrete, spec: 0.1 });
  const barrel = eng.add(M.cyl, { color: steel, spec: 0.7, shin: 60 });
  const muzzle = eng.add(M.cyl, { color: PL.rgb('#2c343c'), spec: 0.6, shin: 50 });
  const pivot = eng.add(M.sphere, { color: steel, spec: 0.6, shin: 50 });
  const base = eng.add(M.cyl, { color: PL.rgb('#6b5a3c'), spec: 0.15 });
  const ball = eng.add(M.sphere, { color: PL.rgb('#ff8a3d'), spec: 0.6, shin: 70, emis: [0.05, 0.02, 0] });
  const ring = eng.add(eng.mesh(PL.Geo.torus(1, 0.06, 48, 12)), { color: PL.rgb('#ffffff'), emis: [0.3, 0.3, 0.3], shadow: false }); ring.visible = false;
  const flagPole = eng.add(M.cyl, { color: PL.rgb('#e8e8e8'), spec: 0.3 }), flag = eng.add(M.box, { color: PL.rgb('#ff4d5a'), spec: 0.2 });
  flagPole.visible = flag.visible = false;
  const trail = Kit.trail(eng, '#ff8a3d', 1, 0.35), prevReal = Kit.trail(eng, '#ffb454', 0.55, 0.3), prevIdeal = Kit.trail(eng, '#c49bff', 0.6, 0.3);
  const arrows = { v: Kit.arrow(eng, M, '#ffb454'), vx: Kit.arrow(eng, M, '#6aa9ff'), vy: Kit.arrow(eng, M, '#7ee787') };
  const ticks = [], tickLbl = [];
  for (let i = 0; i < 16; i++) { ticks.push(eng.add(M.box, { color: PL.rgb('#2a3138'), shadow: false })); tickLbl.push(eng.label('', [0, 0, 0], 'sm')); }
  const apexLbl = eng.label('', [0, 0, 0]), landLbl = eng.label('', [0, 0, 0]);
  apexLbl.visible = landLbl.visible = false;

  /* ---- интерфейс ---- */
  const hud = shell.hud;
  const chipT = UI.chip(hud, '', 'big'), chipS = UI.chip(hud, ''), chipMsg = UI.chip(hud, '');
  chipMsg.el.style.display = 'none';
  const graph = UI.graph(shell.stage, { title: 'Жылдамдық құраушылары', yUnit: 'м/с', window: 8, series: [{ name: 'vₓ', color: '#6aa9ff' }, { name: 'v_y', color: '#7ee787' }] });

  const pnl = shell.panel;
  const sec1 = UI.section(pnl, 'Параметрлер');
  const sV = UI.slider(sec1, { label: 'Бастапқы жылдамдық v₀', min: 1, max: 60, step: 0.5, value: P.v0, unit: 'м/с', onInput: (v) => { P.v0 = v; refresh(); } });
  const sA = UI.slider(sec1, { label: 'Лақтыру бұрышы α', min: 0, max: 90, step: 1, value: P.ang, unit: '°', onInput: (v) => { P.ang = v; refresh(); } });
  const sH = UI.slider(sec1, { label: 'Бастапқы биіктік h₀', min: 0, max: 40, step: 0.5, value: P.h0, unit: 'м', onInput: (v) => { P.h0 = v; refresh(); } });
  const planWrap = document.createElement('div'); planWrap.className = 'ctl'; planWrap.innerHTML = '<div class="row"><span>Планета (g және атмосфера)</span></div>'; sec1.append(planWrap);
  UI.segment(planWrap, Object.entries(Phys.PLANETS).map(([k, p]) => [k, `${p.name} ${p.g}`]), P.planet, (k) => { P.planet = k; updateDragNote(); refresh(); });
  const tgDrag = UI.toggle(sec1, 'Ауа кедергісін ескеру (Fкед = ½ρC·A·v²)', P.drag, (v) => { P.drag = v; refresh(); });
  const dragNote = UI.note(sec1, '');
  function updateDragNote() { const pl = planet(); dragNote.innerHTML = pl.rho > 0 ? `Доп: m = ${BALL.m} кг, r = ${BALL.r} м, C = ${BALL.Cd}; ауа тығыздығы ρ = ${pl.rho} кг/м³.` : `<b>${pl.name}да атмосфера жоқ</b> (ρ = 0), сондықтан ауа кедергісі әсер етпейді.`; }
  updateDragNote();

  const sec2 = UI.section(pnl, 'Басқару');
  const bt = UI.buttons(sec2, [
    { id: 'fire', text: '▶ Ату', cls: 'pri', onClick: () => launch() },
    { id: 'clr', text: '↺ Іздерді тазалау', onClick: () => clearAll() },
  ]);
  const spd = document.createElement('div'); spd.className = 'ctl'; spd.style.marginTop = '12px'; spd.innerHTML = '<div class="row"><span>Уақыт жылдамдығы</span></div>'; sec2.append(spd);
  UI.segment(spd, [[0.25, '0.25×'], [0.5, '0.5×'], [1, '1×'], [2, '2×']], 1, (k) => { P.scale = Number(k); });
  UI.toggle(sec2, 'Болжам траекториясын көрсету', P.preview, (v) => { P.preview = v; refresh(); });
  UI.toggle(sec2, 'Жылдамдық векторлары (v, vₓ, v_y)', P.vectors, (v) => { P.vectors = v; });
  UI.toggle(sec2, 'Нысана (🎯 қашықтыққа дәл тию)', P.target, (v) => { P.target = v; if (v) placeTarget(); else { targetX = null; targetRes = ''; } refresh(); });
  UI.legend(sec2, [['#ffb454', 'v — толық жылдамдық'], ['#6aa9ff', 'vₓ — көлденең'], ['#7ee787', 'v_y — тік'], ['#c49bff', 'вакуумдағы жол']]);

  const sec3 = UI.section(pnl, 'Теория (вакуумда, α бойынша)');
  const roT = UI.readout(sec3, [['T', 'Ұшу уақыты T', 'с'], ['H', 'Ең үлкен биіктік H', 'м'], ['R', 'Ұшу қашықтығы R', 'м', true]]);
  const sec4 = UI.section(pnl, 'Тәжірибе (симуляция)');
  const roS = UI.readout(sec4, [['T', 'Ұшу уақыты T', 'с'], ['H', 'Ең үлкен биіктік H', 'м'], ['R', 'Ұшу қашықтығы R', 'м', true], ['v', 'Жерге түсер жылдамдық', 'м/с'], ['d', 'R − R_вакуум', 'м']]);
  UI.theory(pnl, 'Формулалар мен идея', `
    <p>Көлденең бағытта үдеу жоқ, тік бағытта тек ауырлық күші әсер етеді:</p>
    <span class="fm">x = v₀cosα · t &nbsp;&nbsp; y = h₀ + v₀sinα · t − gt²/2</span>
    <span class="fm">vₓ = v₀cosα &nbsp;&nbsp; v_y = v₀sinα − gt</span>
    <p>h₀ = 0 болғанда:</p>
    <span class="fm">T = ${UI.frac('2v₀sinα', 'g')} &nbsp; H = ${UI.frac('v₀²sin²α', '2g')} &nbsp; R = ${UI.frac('v₀²sin2α', 'g')}</span>
    <p>Вакуумда ең алыс ұшу бұрышы 45°. Бастапқы биіктік h₀ &gt; 0 немесе ауа кедергісі болғанда оңтайлы бұрыш 45°-тан кіші болады: тексеріп көріңіз.</p>
    <p>Ауа кедергісі квадраттық заңмен есептеледі, интеграция RK4 әдісімен (қадам 1/480 с).</p>`);
  UI.note(pnl, 'Тышқанмен сүйреп айналдыруға, дөңгелекпен жақындатуға болады (сенсорда: бір саусақ — айналдыру, екі саусақ — масштаб).');

  /* ---- көмекші функциялар ---- */
  function samplePts(res, t) {
    const pts = res.pts; if (t <= 0) return pts[0]; if (t >= res.T) return pts[pts.length - 1];
    let lo = 0, hi = pts.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; (pts[m][2] <= t ? (lo = m) : (hi = m)); }
    const a = pts[lo], b = pts[hi], f = (t - a[2]) / (b[2] - a[2] || 1);
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, t, a[3] + (b[3] - a[3]) * f, a[4] + (b[4] - a[4]) * f];
  }
  const pathPts = (res, tMax) => { const o = []; for (const p of res.pts) { if (p[2] > tMax) break; o.push([p[0], p[1], 0]); } if (tMax > 0) { const s = samplePts(res, Math.min(tMax, res.T)); o.push([s[0], s[1], 0]); } return o; };
  function idealPts() { const a = ideal; const o = []; const n = 160; for (let i = 0; i <= n; i++) { const p = a.at((a.T * i) / n); o.push([p.x, Math.max(p.y, 0), 0]); } return o; }

  function placeTarget() { const r = ideal.R; targetX = Math.round(Math.max(5, r * (0.45 + 0.45 * Math.random()))); }

  function layoutScene() {
    const cs = fit.cs, a = P.ang * Phys.D2R, dir = [Math.cos(a), Math.sin(a), 0], L = 1.5 * cs;
    // мұнара
    tower.visible = P.h0 > 0.05; if (tower.visible) { tower.scale = [2.2 * cs, P.h0, 2.2 * cs]; tower.pos = [0, P.h0 / 2, 0]; }
    // зеңбірек: түтікше ұшы = ату нүктесі (0, h0)
    const lp = [0, P.h0, 0], back = V.mul(dir, -L / 2);
    barrel.R = PL.rotYto(dir); barrel.scale = [0.26 * cs, L, 0.26 * cs]; barrel.pos = V.add(lp, back);
    muzzle.R = barrel.R; muzzle.scale = [0.34 * cs, 0.12 * cs, 0.34 * cs]; muzzle.pos = V.add(lp, V.mul(dir, -0.06 * cs));
    pivot.scale = [0.36 * cs, 0.36 * cs, 0.36 * cs]; pivot.pos = V.add(lp, V.mul(dir, -L * 0.72));
    base.visible = false;
    ball.scale = [fit.rv, fit.rv, fit.rv];
  }

  function updateTicks(span) {
    const step = Kit.niceStep(span, 12); fit.step = step; ground.grid = step >= 5 ? step / 5 : 1;
    for (let i = 0; i < 16; i++) {
      const x = i * step, show = i > 0 && x <= span * 1.25;
      ticks[i].visible = show; tickLbl[i].visible = show;
      if (show) { const h = 0.5 * fit.cs; ticks[i].scale = [0.07 * fit.cs, h, 0.07 * fit.cs]; ticks[i].pos = [x, h / 2, 0]; tickLbl[i].pos = [x, h + 0.1, 0]; tickLbl[i].set(x + ' м'); }
    }
  }

  function refresh() {
    const pl = planet(); ideal = Phys.projAnalytic(P.v0, P.ang, P.h0, pl.g); preview = simulate();
    const span = Math.max(ideal.R, preview.R, 8), height = Math.max(ideal.H, P.h0 + 1, 3), asp = (eng.cssW || 900) / (eng.cssH || 600), th = Math.tan(eng.fov / 2);
    const dist = Math.max((span * 0.62) / (th * asp), (height * 0.95) / th) * 1.08 + 2;
    fit.dist = dist; fit.cs = Math.max(1, dist / 12); fit.rv = Math.max(BALL.r, dist * 0.011);
    eng.flyTo([span / 2, height * 0.38, 0], dist, null, null); eng.shadowCenter = [span / 2, 0, 0]; eng.shadowRadius = Math.max(span, height) * 0.85 + 12;
    scenery.update(fit.cs, [span / 2, 0, 0], { x0: -4 * fit.cs, x1: span + 4 * fit.cs, zFront: 3 * fit.cs, zBack: -3 * fit.cs });
    layoutScene(); updateTicks(span);
    const rt = fit.rv * 0.3;
    if (P.preview) {
      prevReal.visible = true; prevReal.setPoints(pathPts(preview, preview.T), rt * 0.8);
      prevIdeal.visible = P.drag && kdrag() > 0; if (prevIdeal.visible) prevIdeal.setPoints(idealPts(), rt * 0.8);
    } else { prevReal.visible = false; prevIdeal.visible = false; }
    roT.set('T', fmt(ideal.T, 3)); roT.set('H', fmt(ideal.H, 2)); roT.set('R', fmt(ideal.R, 2));
    if (!shot || shot.done) { /* күй сақталады */ } else { clearShotVisual(); }
    if (!shot) placeBallAtStart(); else if (shot.done) { /* тұр */ } else placeBallAtStart();
    layoutTarget();
    const ex = P.drag && kdrag() > 0; sH.el.title = ex ? '' : '';
  }

  function layoutTarget() {
    const on = targetX != null; ring.visible = flagPole.visible = flag.visible = on; if (!on) return;
    ring.scale = [fit.cs, fit.cs, fit.cs]; ring.pos = [targetX, 0.03, 0];
    flagPole.scale = [0.05 * fit.cs, 2.2 * fit.cs, 0.05 * fit.cs]; flagPole.pos = [targetX, 1.1 * fit.cs, 0];
    flag.scale = [0.8 * fit.cs, 0.5 * fit.cs, 0.03 * fit.cs]; flag.pos = [targetX + 0.4 * fit.cs, 1.95 * fit.cs, 0];
  }

  function placeBallAtStart() { ball.pos = [0, P.h0, 0]; ball.visible = true; hideVectors(); trail.setPoints([], 0); apexLbl.visible = landLbl.visible = false; }
  function hideVectors() { for (const k in arrows) arrows[k].show(false); }
  function clearShotVisual() { trail.setPoints([], 0); apexLbl.visible = landLbl.visible = false; shot = null; }

  function launch() {
    // алдыңғы із — тарихқа
    if (shot && shot.res) { const h = Kit.trail(eng, '#ff8a3d', 0.28, 0.1); h.setPoints(pathPts(shot.res, shot.res.T), fit.rv * 0.22); history.push(h); while (history.length > 3) { const o = history.shift(); eng.remove(o); } }
    const res = simulate(); shot = { res, t: 0, running: true, done: false, apexShown: false, cfg: { ...P } };
    graph.clear(); chipMsg.el.style.display = 'none'; apexLbl.visible = landLbl.visible = false; ball.visible = true;
  }
  function clearAll() { history.forEach((o) => eng.remove(o)); history = []; clearShotVisual(); placeBallAtStart(); graph.clear(); chipMsg.el.style.display = 'none'; ['T', 'H', 'R', 'v', 'd'].forEach((k) => roS.set(k, '—')); }

  function finish() {
    const r = shot.res, ideal0 = Phys.projAnalytic(shot.cfg.v0, shot.cfg.ang, shot.cfg.h0, Phys.PLANETS[shot.cfg.planet].g);
    shot.done = true; shot.running = false;
    roS.set('T', fmt(r.T, 3)); roS.set('H', fmt(r.H, 2)); roS.set('R', fmt(r.R, 2)); roS.set('v', fmt(r.vImpact, 2)); roS.set('d', (r.R - ideal0.R >= 0 ? '+' : '') + fmt(r.R - ideal0.R, 2));
    landLbl.pos = [r.R, 0.2, 0]; landLbl.set(`R = ${fmt(r.R, 1)} м`); landLbl.visible = true;
    if (targetX != null) {
      const d = r.R - targetX, hit = Math.abs(d) <= 1.0;
      chipMsg.el.style.display = ''; chipMsg.set(hit ? `🎯 <b>Нысанаға тидің!</b> Алшақтық ${fmt(d, 2)} м` : `Нысана ${targetX} м-де. Алшақтық: <b>${d > 0 ? '+' : ''}${fmt(d, 1)} м</b> (${d > 0 ? 'асып кетті' : 'жетпеді'})`); chipMsg.cls(hit ? 'ok' : 'warn');
    }
  }

  eng.onFrame = (dt) => {
    let t = 0, pos = [0, P.h0], vel = [0, 0];
    if (shot) {
      if (shot.running) { shot.t = Math.min(shot.res.T, shot.t + dt * P.scale); if (shot.t >= shot.res.T) { shot.t = shot.res.T; finish(); } }
      t = shot.t; const s = samplePts(shot.res, t); pos = [s[0], s[1]]; vel = [s[3], s[4]];
      ball.pos = [pos[0], Math.max(pos[1], fit.rv * (shot.done ? 1 : 0)), 0];
      trail.setPoints(pathPts(shot.res, t), fit.rv * 0.3);
      if (!shot.apexShown && t >= shot.res.tH && shot.res.tH > 0) { shot.apexShown = true; }
      if (shot.apexShown) { const a = samplePts(shot.res, shot.res.tH); apexLbl.pos = [a[0], a[1] + fit.rv * 2, 0]; apexLbl.set(`H = ${fmt(shot.res.H, 1)} м`); apexLbl.visible = true; }
      if (shot.running) graph.push(t, [vel[0], vel[1]]);
      graph.draw();
      const k = (fit.dist * 0.16) / Math.max(P.v0, 1), sc = fit.rv * 0.16, bp = [pos[0], pos[1], 0];
      if (P.vectors && !shot.done) {
        arrows.v.set(bp, [vel[0] * k, vel[1] * k, 0], sc); arrows.vx.set(bp, [vel[0] * k, 0, 0], sc * 0.8); arrows.vy.set(bp, [0, vel[1] * k, 0], sc * 0.8);
      } else hideVectors();
    } else graph.draw();
    const sp = Math.hypot(vel[0], vel[1]);
    chipT.set(`t = <b>${fmt(t, 2)}</b> с`);
    chipS.set(`x = <b>${fmt(pos[0], 1)}</b> м &nbsp; y = <b>${fmt(Math.max(pos[1], 0), 1)}</b> м &nbsp; v = <b>${fmt(sp, 1)}</b> м/с`);
  };

  /* басталуы */
  eng.flyTo(null, null, 0.2, 0.2); eng.snapCamera();
  refresh(); eng.snapCamera(); eng.start();
  window.addEventListener('resize', () => refresh());
  window.__proj = { P, get shot() { return shot; }, launch, refresh, simulate, get fit() { return fit; } };
})();
