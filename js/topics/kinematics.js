/* Тақырып: Түзусызықты қозғалыс — көлік пен жүгіруші, еркін түсу, Галилей түрлендіруі */
(function () {
  'use strict';
  const { Phys, UI, V, Kit } = PL, K = PL.X_kinematics, fmt = UI.fmt, G = Phys.PLANETS;
  const shell = UI.shell({ title: 'Түзусызықты қозғалыс', sub: 'Жол, жылдамдық, үдеу · еркін түсу · 9–10-сынып' });
  const eng = UI.boot(shell, { skyTop: [0.42, 0.6, 0.84], skyBot: [0.84, 0.9, 0.95], fogK: 0.004 });
  window.__eng = eng;
  const M = Kit.meshes(eng), ground = Kit.ground(eng, M, 4000, '#7c9470'), scenery = Kit.natureAuto(eng, M, { seed: 5 });
  const P = { mode: 'road', a: 1.5, v0: 0, vr: 6, d: 30, h: 45, vy0: 0, planet: 'earth', tau: 0.5, scale: 1 };
  let running = false, t = 0, c = { x: 0, v: 0 }, r = { x: 0 }, y = { x: 0, v: 0 }, tMeet = null, tHit = null, vHit = null, fit = { cs: 1, dist: 30, xmax: 60 }, ghosts = [], nextGhost = 1, gap0 = 0;

  /* ---- нысандар: жол ---- */
  const road = eng.add(M.box, { color: PL.rgb('#6b6f74'), spec: 0.04, shadow: false });
  const dash = []; for (let i = 0; i < 40; i++) dash.push(eng.add(M.box, { color: PL.rgb('#d8d4c4'), shadow: false }));
  const body = eng.add(M.box, { color: PL.rgb('#d96a6a'), spec: 0.5, shin: 50 }), cab = eng.add(M.box, { color: PL.rgb('#c75a5a'), spec: 0.5 }), glass = eng.add(M.box, { color: PL.rgb('#9fb6c8'), spec: 0.8 });
  const wheels = [0, 1, 2, 3].map(() => eng.add(M.cyl, { color: PL.rgb('#2e3238'), spec: 0.1 })), hubs = [0, 1, 2, 3].map(() => eng.add(M.box, { color: PL.rgb('#c9ced4'), spec: 0.2 }));
  const rBody = eng.add(M.cyl, { color: PL.rgb('#4f8cff'), spec: 0.1 }), rHead = eng.add(M.sphere, { color: PL.rgb('#e8c9a0'), spec: 0.1 }), leg1 = eng.add(M.box, { color: PL.rgb('#3b4a66') }), leg2 = eng.add(M.box, { color: PL.rgb('#3b4a66') });
  const meetPost = eng.add(M.box, { color: PL.rgb('#e0a33a'), shadow: false, emis: [0.18, 0.12, 0.02] });
  const lCar = eng.label('', [0, 0, 0], 'f'), lRun = eng.label('', [0, 0, 0], 'n'), lMeet = eng.label('', [0, 0, 0], 'v');
  /* ---- нысандар: еркін түсу ---- */
  const tower = eng.add(M.box, { color: PL.rgb('#b9b2a2'), spec: 0.05 }), ballM = eng.add(M.sphere, { color: PL.rgb('#4f8cff'), spec: 0.6, shin: 50 });
  const rulerTicks = []; for (let i = 0; i < 20; i++) rulerTicks.push({ o: eng.add(M.box, { color: PL.rgb('#3d4650'), shadow: false }), l: eng.label('', [0, 0, 0], 'sm') });
  const ghostObs = []; for (let i = 0; i < 14; i++) ghostObs.push({ o: eng.add(M.sphere, { color: PL.rgb('#c49bff'), alpha: 0.7, shadow: false }), l: eng.label('', [0, 0, 0], 'sm') });
  const lBall = eng.label('', [0, 0, 0], 'f');

  /* ---- интерфейс ---- */
  const chipT = UI.chip(shell.hud, '', 'big'), chipS = UI.chip(shell.hud, '');
  const graph = UI.graph(shell.stage, { title: 'x(t)', series: [{ name: 'көлік', color: '#d96a6a' }, { name: 'жүгіруші', color: '#4f8cff' }], window: 20 });
  const pnl = shell.panel, sM = UI.section(pnl, 'Тәжірибе');
  UI.segment(sM, [['road', 'Көлік және жүгіруші'], ['fall', 'Еркін түсу']], P.mode, (k) => { P.mode = k; sync(); refresh(); });
  const gR = UI.section(pnl, 'Көлік пен жүгіруші');
  UI.slider(gR, { label: 'Көліктің үдеуі a', min: -5, max: 5, step: 0.1, value: P.a, unit: 'м/с²', onInput: (v) => { P.a = v; refresh(); } });
  UI.slider(gR, { label: 'Көліктің бастапқы жылдамдығы v₀', min: 0, max: 25, step: 0.5, value: P.v0, unit: 'м/с', onInput: (v) => { P.v0 = v; refresh(); } });
  UI.slider(gR, { label: 'Жүгірушінің жылдамдығы v', min: 0, max: 12, step: 0.5, value: P.vr, unit: 'м/с', onInput: (v) => { P.vr = v; refresh(); } });
  UI.slider(gR, { label: 'Бастапқы қашықтық d (жүгіруші алда)', min: 0, max: 100, step: 1, value: P.d, unit: 'м', onInput: (v) => { P.d = v; refresh(); } });
  const gF = UI.section(pnl, 'Еркін түсу');
  UI.slider(gF, { label: 'Мұнараның биіктігі h', min: 5, max: 80, step: 1, value: P.h, unit: 'м', onInput: (v) => { P.h = v; refresh(); } });
  UI.slider(gF, { label: 'Бастапқы жылдамдық (жоғары оң)', min: -15, max: 15, step: 1, value: P.vy0, unit: 'м/с', onInput: (v) => { P.vy0 = v; refresh(); } });
  UI.slider(gF, { label: 'Стробоскоп аралығы τ', min: 0.2, max: 1, step: 0.1, value: P.tau, unit: 'с', onInput: (v) => { P.tau = v; refresh(); } });
  const pw = document.createElement('div'); pw.className = 'ctl'; pw.innerHTML = '<div class="row"><span>Планета (g)</span></div>'; gF.append(pw);
  UI.segment(pw, Object.entries(G).map(([k, p]) => [k, `${p.name} ${p.g}`]), P.planet, (k) => { P.planet = k; refresh(); });
  const sC = UI.section(pnl, 'Басқару');
  const btn = UI.buttons(sC, [{ id: 'go', text: '▶ Іске қосу', cls: 'pri', onClick: () => { if (t > 0 && !running && !done()) { running = true; setBtn(); } else if (done() || t === 0) { refresh(); running = true; setBtn(); } else { running = !running; setBtn(); } } }, { text: '↺ Бастапқы күй', onClick: () => refresh() }]);
  const sp = document.createElement('div'); sp.className = 'ctl'; sp.style.marginTop = '12px'; sp.innerHTML = '<div class="row"><span>Уақыт жылдамдығы</span></div>'; sC.append(sp);
  UI.segment(sp, [[0.25, '0.25×'], [0.5, '0.5×'], [1, '1×'], [2, '2×']], 1, (k) => { P.scale = Number(k); });
  const note = UI.note(sC, '');
  const sT = UI.section(pnl, 'Теория'), roT = UI.readout(sT, [['a', 'Кездесу уақыты t', 'с', true], ['b', 'Кездесу орны x', 'м'], ['c', 'Арақашықтық ең үлкен болатын сәт', 'с'], ['d', 'Ең үлкен арақашықтық', 'м']]);
  const sX = UI.section(pnl, 'Тәжірибе (секундомер)'), roX = UI.readout(sX, [['a', 'Кездесу уақыты t', 'с', true], ['b', 'Кездесу орны x', 'м'], ['c', 'Жылдамдықтар (көлік | жүгіруші)', 'м/с']]);
  const sTF = UI.section(pnl, 'Теория (түсу)'), roTF = UI.readout(sTF, [['a', 'Жерге түсу уақыты t', 'с', true], ['b', 'Жерге түсу жылдамдығы v', 'м/с'], ['c', 'Ең үлкен биіктік', 'м'], ['d', 'Стробоскоп жолдары', '']]);
  const sXF = UI.section(pnl, 'Тәжірибе (түсу, секундомер)'), roXF = UI.readout(sXF, [['a', 'Жерге түсу уақыты t', 'с', true], ['b', 'Жерге түсу жылдамдығы v', 'м/с']]);
  UI.theory(pnl, 'Формулалар мен идея', `
    <p><b>Тұрақты үдеумен қозғалыс:</b> <span class="fm">v = v₀ + a·t &nbsp; x = x₀ + v₀t + at²/2 &nbsp; v² − v₀² = 2a·Δx</span>
    v–t графигінің астындағы аудан орын ауыстыруға тең; x–t графигінің көлбеуі жылдамдыққа тең.</p>
    <p><b>Кездесу:</b> көлік пен жүгірушінің координаталары теңеседі: <span class="fm">½a·t² + (v₀ − v)·t − d = 0</span> Түбірлер болмаса, көлік жүгірушіге жетпейді. Арақашықтық жылдамдықтар теңескенде ең үлкен болады.</p>
    <p><b>Еркін түсу:</b> a = g, <span class="fm">t = (v₀ + √(v₀² + 2gh))/g &nbsp; v = √(v₀² + 2gh)</span> Тыныштықтан түскенде тең уақыт аралықтарында өтетін жолдар 1 : 3 : 5 : 7 … қатынасындай (стробоскоп күлгін шарлары), жол t²-қа пропорционал. Ауа кедергісі ескерілмейді; Айда барлығы √(9.81/1.62) ≈ 2.46 есе баяу түседі.</p>
    <p>Көлік тоқтағанда артқа кетпейді (тежелу шектелген): тоқтау жолы v₀²/(2|a|).</p>`);

  function sync() { const rd = P.mode === 'road'; gR.style.display = rd ? '' : 'none'; gF.style.display = rd ? 'none' : ''; sT.style.display = sX.style.display = rd ? '' : 'none'; sTF.style.display = sXF.style.display = rd ? 'none' : ''; }
  const done = () => (P.mode === 'road' ? t > fit.tEnd : tHit != null && t > tHit + 0.5);
  function setBtn() { btn.go.textContent = running ? '⏸ Тоқтату' : '▶ Іске қосу'; }
  const g = () => G[P.planet].g;
  const carC = { x0: 0 };

  function refresh() {
    running = false; setBtn(); t = 0; tMeet = null; tHit = null; vHit = null; nextGhost = 1; graph.clear();
    ['a', 'b', 'c', 'd'].forEach((k) => { roT.set(k, '—'); roX.set(k, '—'); });
    const road_ = P.mode === 'road', asp = (eng.cssW || 900) / (eng.cssH || 600), tf = Math.tan(eng.fov / 2);
    [road, body, cab, glass, rBody, rHead, leg1, leg2, meetPost, ...wheels, ...hubs, ...dash].forEach((o) => { o.visible = road_; }); lCar.visible = lRun.visible = lMeet.visible = false;
    [tower, ballM].forEach((o) => { o.visible = !road_; }); rulerTicks.forEach((q) => { q.o.visible = q.l.visible = false; }); ghostObs.forEach((q) => { q.o.visible = q.l.visible = false; }); lBall.visible = false;
    if (road_) {
      c = { x: 0, v: P.v0 }; r = { x: P.d }; const car0 = { x0: 0, v0: P.v0, a: P.a }, run = { x0: P.d, v: P.vr }, roots = K.meet(car0, run), stop = K.carStop(car0);
      const A = roots.length ? roots[0] : null, tm = K.maxGapTime(car0, run), tmax = tm != null && tm > 0 && (!stop || tm < stop.t) ? tm : null;
      roT.set('a', A != null ? fmt(A, 3) : 'кездеспейді'); roT.set('b', A != null ? fmt(P.d + P.vr * A, 2) : '—');
      if (tmax != null) { roT.set('c', fmt(tmax, 3)); roT.set('d', fmt(P.d + P.vr * tmax - K.uam(car0, tmax).x, 2)); } else { roT.set('c', '—'); roT.set('d', '—'); }
      const xEnd = Math.max(P.d + 20, (A != null ? P.d + P.vr * A : 0) + 25, stop ? stop.s + 10 : 0, P.v0 * 6 * 0.5 + P.d * 0.5), cap = 400; fit.xmax = Math.min(cap, xEnd);
      fit.tEnd = A != null ? A + 3 : Math.min(40, stop ? stop.t + 3 : 25);
      fit.xmax = Math.min(cap, Math.max(fit.xmax, P.d + P.vr * fit.tEnd * 0.6, K.car(car0, fit.tEnd).x * 0.5 + 10));
      const span = fit.xmax + 10; fit.dist = Math.max(span * 0.55 / (tf * asp), 14); fit.cs = Math.max(1, fit.dist / 24);
      eng.flyTo([P.d / 2, 1.5, 0], fit.dist, 0.2, 0.17); eng.shadowCenter = [span / 2, 0, 0]; eng.shadowRadius = span * 0.8 + 12;
      road.scale = [span + 40, 0.04, 7 * fit.cs]; road.pos = [span / 2 - 5, 0.02, 0];
      const step = Kit.niceStep(span, 12) * 0.5; dash.forEach((o, i) => { const x = -10 + i * step; o.visible = x < span + 10; o.scale = [step * 0.4, 0.045, 0.18 * fit.cs]; o.pos = [x, 0.03, 0]; });
      scenery.update(fit.cs, [span / 2, 0, 0], { x0: -15 * fit.cs, x1: span + 15 * fit.cs, zFront: 6 * fit.cs, zBack: -6 * fit.cs });
      ground.grid = 0; graph.box.querySelector('.gt b').textContent = 'x(t), м';
      graph.box.querySelectorAll('.gt span').forEach((e) => { e.style.display = ''; });
      note.innerHTML = A != null ? `Көлік жүгірушіні <b>${fmt(A, 2)} с</b>-та қуып жетеді.` : '<b style="color:#ffb454">Көлік жүгірушіге жете алмайды.</b> Үдеуді арттырыңыз немесе бастапқы қашықтықты азайтыңыз.';
    } else {
      y = { x: P.h, v: P.vy0 }; const F = K.fall(P.h, P.vy0, g());
      roTF.set('a', fmt(F.tHit, 3)); roTF.set('b', fmt(F.vHit, 3)); roTF.set('c', fmt(F.Hmax, 2)); roTF.set('d', P.vy0 === 0 ? 'жолдар 1 : 3 : 5' : '—'); roXF.set('a', '—'); roXF.set('b', '—');
      const H = Math.max(F.Hmax, P.h), span = H + 6; fit.dist = Math.max(span * 0.6 / tf, 14); fit.cs = Math.max(1, fit.dist / 24); fit.tEnd = F.tHit + 1;
      eng.flyTo([2.2 * fit.cs, H * 0.5, 0], fit.dist, 0.45, 0.12); eng.shadowCenter = [0, H / 2, 0]; eng.shadowRadius = span * 0.9 + 10;
      tower.scale = [3 * fit.cs, P.h, 3 * fit.cs]; tower.pos = [-3.0 * fit.cs, P.h / 2, 0];
      const st = Kit.niceStep(H, 8); rulerTicks.forEach((q, i) => { const yy = i * st, vis = yy <= H + 1e-9; q.o.visible = q.l.visible = vis; if (vis) { q.o.scale = [0.9 * fit.cs, 0.07 * fit.cs, 0.07 * fit.cs]; q.o.pos = [0.8 * fit.cs, yy, 0]; q.l.pos = [1.6 * fit.cs, yy, 0]; q.l.set(`${yy} м`); } });
      scenery.update(fit.cs, [0, 0, 0], { x0: -12 * fit.cs, x1: 12 * fit.cs, zFront: 6 * fit.cs, zBack: -6 * fit.cs });
      ground.grid = 1; graph.box.querySelector('.gt b').textContent = 'y(t), м';
      graph.box.querySelectorAll('.gt span').forEach((e) => { e.style.display = 'none'; });
      note.innerHTML = `Планета: <b>${G[P.planet].name}</b>, g = ${G[P.planet].g} м/с². ${P.vy0 === 0 ? 'Күлгін шарлар τ сайын қалатын орындар: аралықтары 1:3:5 қатынасында.' : ''}`;
    }
    pose();
  }

  function followCam() {
    const asp = (eng.cssW || 900) / (eng.cssH || 600), tf = Math.tan(eng.fov / 2), lo = Math.min(c.x, r.x), hi = Math.max(c.x, r.x), span = hi - lo + 18;
    eng.flyTo([(lo + hi) / 2 + 1.5, 1.6, 0], Math.max((span * 0.55) / (tf * asp), 13), null, null);
  }
  function pose() {
    const cs = fit.cs;
    if (P.mode === 'road') {
      const cx = c.x, L = 4.2, W = 1.9, H = 0.9, rw = 0.38, wy = rw;
      body.scale = [L, H, W]; body.pos = [cx, wy + H / 2 + 0.05, 0]; cab.scale = [L * 0.5, 0.7, W * 0.92]; cab.pos = [cx - L * 0.08, wy + H + 0.4, 0]; glass.scale = [L * 0.52, 0.5, W * 0.94]; glass.pos = [cx - L * 0.08, wy + H + 0.42, 0]; glass.scale = [L * 0.4, 0.46, W * 0.96];
      const phi = -cx / rw;
      wheels.forEach((w, i) => { const wx = cx + (i < 2 ? 1.3 : -1.3), wz = i % 2 ? 0.88 : -0.88; w.R = PL.rotYto([0, 0, 1]); w.scale = [rw, 0.25, rw]; w.pos = [wx, wy, wz]; const h = hubs[i]; h.scale = [0.08, 0.08, 0.06]; h.pos = [wx + Math.cos(phi) * rw * 0.75, wy + Math.sin(phi) * rw * 0.75, wz + (wz > 0 ? 0.14 : -0.14)]; });
      const rx = r.x, ph = (rx / 1.4) * Math.PI, sw = Math.sin(ph) * (P.vr > 0 ? 0.5 : 0);
      rBody.scale = [0.32, 1.0, 0.32]; rBody.pos = [rx, 1.25, 0]; rHead.scale = [0.22, 0.22, 0.22]; rHead.pos = [rx, 1.95, 0];
      [[leg1, 1], [leg2, -1]].forEach(([l, s]) => { l.scale = [0.14, 0.75, 0.14]; l.pos = [rx + Math.sin(sw * s) * 0.35, 0.4, 0]; l.R = PL.rotEuler(0, 0, sw * s); });
      lCar.pos = [cx, 2.8, 0]; lCar.set(`v = ${fmt(c.v, 1)} м/с`); lCar.visible = true; lRun.pos = [rx, 2.6, 0]; lRun.set(`v = ${fmt(P.vr, 1)} м/с`); lRun.visible = true;
      if (tMeet != null) { const xm = P.d + P.vr * tMeet; meetPost.scale = [0.1 * cs, 3.2, 0.1 * cs]; meetPost.pos = [xm, 1.6, 3.2 * cs]; meetPost.visible = true; lMeet.pos = [xm, 3.5, 3.2 * cs]; lMeet.set(`кездесу: x = ${fmt(xm, 1)} м`); lMeet.visible = true; } else { meetPost.visible = false; lMeet.visible = false; }
    } else {
      const rb = 0.5 * cs; ballM.scale = [rb, rb, rb]; ballM.pos = [0, Math.max(y.x, rb), 0]; lBall.pos = [1.6 * cs, Math.max(y.x, rb) + rb, 0]; lBall.visible = true; lBall.set(`y = ${fmt(Math.max(y.x, 0), 1)} м   v = ${fmt(y.v, 1)} м/с`);
    }
  }

  eng.onFrame = (dt) => {
    if (running) {
      let rem = dt * P.scale; const h = 1 / 960;
      while (rem > 1e-12 && !done()) {
        const d = Math.min(h, rem);
        if (P.mode === 'road') {
          const before = c.x - r.x; K.step(c, P.a, d, true); r.x += P.vr * d; t += d; const after = c.x - r.x;
          if (tMeet == null && before < 0 && after >= 0) { tMeet = t - d + (d * -before) / (after - before); roX.set('a', fmt(tMeet, 3)); roX.set('b', fmt(P.d + P.vr * tMeet, 2)); roX.set('c', `${fmt(K.uam({ x0: 0, v0: P.v0, a: P.a }, tMeet).v, 2)} | ${fmt(P.vr, 2)}`); }
        } else {
          const before = y.x; if (tHit == null) K.step(y, -g(), d, false); const ny = y.x; t += d;
          if (tHit == null && before > 0 && ny <= 0) { const f = before / (before - ny); tHit = t - d + d * f; y.v += g() * d * (1 - f); vHit = Math.abs(y.v); y.x = 0; roXF.set('a', fmt(tHit, 3)); roXF.set('b', fmt(vHit, 3)); }
          while (nextGhost * P.tau <= t && nextGhost <= ghostObs.length) { const q = ghostObs[nextGhost - 1], yy = K.fall(P.h, P.vy0, g()).at(nextGhost * P.tau).y; q.o.visible = q.l.visible = yy > -0.01; q.o.scale = [0.4 * fit.cs, 0.4 * fit.cs, 0.4 * fit.cs]; q.o.pos = [0, Math.max(yy, 0.3), 0]; q.l.pos = [-1.4 * fit.cs, Math.max(yy, 0.3), 0]; q.l.set(`${nextGhost * P.tau > 0 ? fmt(yy, 1) : ''} м`); nextGhost++; }
          if (y.x <= 0) { y.x = 0; }
        }
        rem -= d;
      }
      graph.push(t, P.mode === 'road' ? [c.x, r.x] : [Math.max(y.x, 0), null]);
      if (done()) { running = false; setBtn(); }
    }
    if (P.mode === 'road') { followCam(); eng.shadowCenter = [(c.x + r.x) / 2, 0, 0]; eng.shadowRadius = Math.abs(r.x - c.x) + 40; }
    pose();
    chipT.set(`t = <b>${fmt(t, 2)}</b> с`);
    chipS.set(P.mode === 'road' ? `көлік x = <b>${fmt(c.x, 1)}</b> м &nbsp; жүгіруші x = <b>${fmt(r.x, 1)}</b> м &nbsp; арақашықтық = <b>${fmt(r.x - c.x, 1)}</b> м` : `y = <b>${fmt(Math.max(y.x, 0), 2)}</b> м &nbsp; v = <b>${fmt(y.v, 2)}</b> м/с`);
    graph.draw();
  };

  sync(); eng.flyTo(null, null, 0.2, 0.17); eng.snapCamera(); refresh(); eng.snapCamera(); eng.start();
  window.addEventListener('resize', () => refresh());
  window.__kin = { P, refresh, run() { refresh(); running = true; setBtn(); }, get t() { return t; }, get tMeet() { return tMeet; }, get tHit() { return tHit; }, get c() { return c; }, get r() { return r; }, get y() { return y; }, get done() { return done(); } };
})();
