/* Тақырып: Динамика — Ньютон заңдары, еңіс жазықтықтағы қозғалыс, үйкеліс */
(function () {
  'use strict';
  const { Phys, UI, V, Kit } = PL, fmt = UI.fmt, D2R = Phys.D2R;
  const shell = UI.shell({ title: 'Динамика', sub: 'Ньютон заңдары · үйкеліс · 9-сынып §10–17, 10-сынып §8–13', prev: { href: 'projectile.html', t: 'Лақтырылған дене' }, next: { href: 'oscillations.html', t: 'Механикалық тербеліс' } });
  const eng = UI.boot(shell, { skyTop: [0.3, 0.46, 0.7], skyBot: [0.8, 0.86, 0.93], fogK: 0.004 });
  window.__eng = eng;
  const M = Kit.meshes(eng), ground = Kit.ground(eng, M, 4000, '#5d7260'), room = Kit.room(eng, M);
  const GROUND0 = PL.rgb('#8b7a63'), ICE0 = PL.rgb('#a9c0cf');

  /* ---- күй ---- */
  const P = { m: 5, th: 30, mu: 0.2, planet: 'earth', v0: 0, L: 6, scale: 1, comps: false, net: true };
  const XCAP = 22; // еденде осыдан әрі жүрсе, есеп тоқтатылады (μ ≈ 0 жағдайы)
  const planet = () => Phys.PLANETS[P.planet];
  const geom = () => { const th = P.th * D2R; return { th, Lh: P.L * Math.cos(th), H: P.L * Math.sin(th), d: [Math.cos(th), -Math.sin(th), 0], n: [Math.sin(th), Math.cos(th), 0] }; };
  const prm = () => ({ theta: P.th * D2R, mu: P.mu, g: planet().g, L: P.L });
  let st = Phys.inclineInit(0), running = false, finished = false, msg = '', fit = { b: 0.6, dist: 20, cs: 1, span: 10 };

  /* ---- сахна нысандары ---- */
  const ramp = eng.add(eng.mesh(PL.Geo.box(1, 1, 1), true), { color: PL.rgb('#8a7a66'), spec: 0.08, shin: 10 });
  let rampMesh = ramp.mesh;
  const block = eng.add(M.box, { color: PL.rgb('#4f8cff'), spec: 0.5, shin: 40 });
  const stripe = eng.add(M.box, { color: PL.rgb('#dfe8ff'), spec: 0.3 });
  const wall = eng.add(M.box, { color: PL.rgb('#c9d1da'), spec: 0.1 });
  const ticks = [], tickLbl = [];
  for (let i = 0; i < 16; i++) { ticks.push(eng.add(M.box, { color: PL.rgb('#2a3138'), shadow: false })); tickLbl.push(eng.label('', [0, 0, 0], 'sm')); }
  const COL = { W: '#ffb454', N: '#7ee787', F: '#ff6b6b', R: '#c49bff', c1: '#ffd9a0', c2: '#b9f5c4' };
  const arr = { W: Kit.arrow(eng, M, COL.W), N: Kit.arrow(eng, M, COL.N), F: Kit.arrow(eng, M, COL.F), R: Kit.arrow(eng, M, COL.R), cp: Kit.arrow(eng, M, COL.c1), cn: Kit.arrow(eng, M, COL.c2) };
  const lbl = { W: eng.label('', [0, 0, 0], 'f'), N: eng.label('', [0, 0, 0], 'n'), F: eng.label('', [0, 0, 0], 'fr'), R: eng.label('', [0, 0, 0], 'v'), cp: eng.label('', [0, 0, 0], 'sm'), cn: eng.label('', [0, 0, 0], 'sm') };
  const lThe = eng.label('', [0, 0, 0]), lH = eng.label('', [0, 0, 0], 'sm'), lL = eng.label('', [0, 0, 0], 'sm');
  lbl.W.el.style.color = COL.W; lbl.N.el.style.color = COL.N; lbl.F.el.style.color = COL.F; lbl.R.el.style.color = COL.R;

  /* ---- интерфейс ---- */
  const hud = shell.hud;
  const chipT = UI.chip(hud, '', 'big'), chipS = UI.chip(hud, ''), chipMsg = UI.chip(hud, '');
  const graph = UI.graph(shell.stage, { title: 'Жылдамдық пен үдеу', yUnit: '', window: 6, series: [{ name: 'v, м/с', color: '#6aa9ff' }, { name: 'a, м/с²', color: '#ffb454' }] });

  const pnl = shell.panel;
  const s1 = UI.section(pnl, 'Параметрлер');
  UI.slider(s1, { label: 'Дене массасы m', min: 0.5, max: 20, step: 0.5, value: P.m, unit: 'кг', onInput: (v) => { P.m = v; refresh(); } });
  UI.slider(s1, { label: 'Еңіс бұрышы θ', min: 5, max: 60, step: 1, value: P.th, unit: '°', onInput: (v) => { P.th = v; refresh(); } });
  UI.slider(s1, { label: 'Үйкеліс коэффициенті μ', min: 0, max: 1, step: 0.01, value: P.mu, onInput: (v) => { P.mu = v; refresh(); } });
  UI.slider(s1, { label: 'Еңіс ұзындығы L', min: 3, max: 10, step: 0.5, value: P.L, unit: 'м', onInput: (v) => { P.L = v; refresh(); } });
  UI.slider(s1, { label: 'Бастапқы жылдамдық v₀ (төмен)', min: 0, max: 6, step: 0.5, value: P.v0, unit: 'м/с', onInput: (v) => { P.v0 = v; refresh(); } });
  const pw = document.createElement('div'); pw.className = 'ctl'; pw.innerHTML = '<div class="row"><span>Планета (g)</span></div>'; s1.append(pw);
  UI.segment(pw, Object.entries(Phys.PLANETS).map(([k, p]) => [k, `${p.name} ${p.g}`]), P.planet, (k) => { P.planet = k; refresh(); });
  const note = UI.note(s1, '');

  const s2 = UI.section(pnl, 'Басқару');
  UI.buttons(s2, [{ text: '▶ Жіберу', cls: 'pri', onClick: () => launch() }, { text: '↺ Бастапқы орын', onClick: () => refresh() }]);
  const sp = document.createElement('div'); sp.className = 'ctl'; sp.style.marginTop = '12px'; sp.innerHTML = '<div class="row"><span>Уақыт жылдамдығы</span></div>'; s2.append(sp);
  UI.segment(sp, [[0.25, '0.25×'], [0.5, '0.5×'], [1, '1×'], [2, '2×']], 1, (k) => { P.scale = Number(k); });
  UI.toggle(s2, 'Тең әсерлі күш F = ma', P.net, (v) => { P.net = v; });
  UI.toggle(s2, 'Ауырлық күшінің құраушылары', P.comps, (v) => { P.comps = v; });
  UI.legend(s2, [[COL.W, 'W = mg'], [COL.N, 'N — реакция'], [COL.F, 'Fтр — үйкеліс'], [COL.R, 'F — тең әсерлі']]);

  const s2b = UI.section(pnl, 'Күштер (қазір)');
  const roF = UI.readout(s2b, [['W', 'Ауырлық күші W = mg', 'Н'], ['N', 'Реакция күші N', 'Н'], ['Fr', 'Үйкеліс күші Fтр', 'Н'], ['type', 'Үйкеліс түрі', ''], ['net', 'Тең әсерлі F = ma', 'Н', true]]);
  const s3 = UI.section(pnl, 'Теория');
  const roT = UI.readout(s3, [['a', 'Үдеу a = g(sinθ − μcosθ)', 'м/с²', true], ['t', 'Еңіс бойымен уақыт t', 'с'], ['v', 'Еңіс түбіндегі жылдамдық v', 'м/с'], ['vf', 'Еденге өткен соң v·cosθ', 'м/с'], ['x', 'Еденде тоқтау жолы', 'м']]);
  const s4 = UI.section(pnl, 'Тәжірибе (секундомер)');
  const roS = UI.readout(s4, [['a', 'Үдеу Δv/Δt', 'м/с²', true], ['t', 'Еңіс бойымен уақыт t', 'с'], ['v', 'Еңіс түбіндегі жылдамдық v', 'м/с'], ['vf', 'Еденге өткен соң', 'м/с'], ['x', 'Еденде жүрген жол', 'м']]);
  UI.theory(pnl, 'Формулалар мен идея', `
    <p>Ньютонның екінші заңы: <span class="fm">m·a = ΣF</span> Еңіс жазықтықта осьтерді еңіс бойымен және оған перпендикуляр алады:</p>
    <span class="fm">N = mg·cosθ &nbsp;&nbsp; Fтр = μN = μmg·cosθ</span>
    <span class="fm">m·a = mg·sinθ − μmg·cosθ &nbsp;⇒&nbsp; a = g(sinθ − μcosθ)</span>
    <p>Дене тыныштықта қалады, егер mg·sinθ ≤ μmg·cosθ, яғни <b>tgθ ≤ μ</b>. Бұл кезде үйкеліс күші <i>статикалық</i>: Fтр = mg·sinθ (μN емес!).</p>
    <p>Массаға тәуелділік жоқ: m қысқарады. Сырғу уақыты мен жылдамдығы:</p>
    <span class="fm">t = ${UI.frac('√(v₀² + 2aL) − v₀', 'a')} &nbsp;&nbsp; v = √(v₀² + 2aL)</span>
    <p>Еден мен еңістің түйіскен жерінде дене бағытын өзгертеді: жылдамдықтың еденге перпендикуляр құраушысын еден жұтады, көлденең құраушысы v·cosθ қалады. Содан кейін тек үйкеліс күші тежейді:</p>
    <span class="fm">a = −μg &nbsp;&nbsp; s = ${UI.frac('(v·cosθ)²', '2μg')}</span>
    <p>Модельде дене — материалдық нүкте (массалар центрінің қозғалысы); жылу мен дыбысқа кеткен энергия үйкелістің ішінде.</p>`);

  /* ---- есептеулер ---- */
  const theory = () => Phys.inclineAnalytic(prm(), P.v0);
  function layout() {
    const { th, Lh, H, d } = geom(), b = fit.b;
    // сына: көпбұрыш (CCW, XY), еңіс жоғарыда сәл ұзарады
    const e = b / 2 + 0.2, xt = -e * Math.cos(th), yt = H + e * Math.sin(th), depth = 2.2 * b;
    const poly = [[xt, 0], [Lh, 0], [xt, yt]];
    eng.updateMesh(rampMesh, PL.Geo.prism(poly, depth));
    ramp.scale = [1, 1, 1]; ramp.pos = [0, 0, 0];
    // беттің кедір-бұдырлығы: μ=0 → мұз-көк, μ=1 → кедір-бұдыр қоңыр
    const k = Math.min(1, P.mu), mix = (a, c) => a + (c - a) * k;
    ramp.color = [mix(0.35, 0.28), mix(0.55, 0.19), mix(0.75, 0.1)];
    ground.color = [mix(ICE0[0], GROUND0[0]), mix(ICE0[1], GROUND0[1]), mix(ICE0[2], GROUND0[2])];
    wall.visible = false;
    block.scale = [b, b, b * 1.25];
  }
  function blockPose() {
    const { th, Lh, H, d, n } = geom(), b = fit.b, ph = st.phase;
    const s = Math.min(st.s, P.L), onRamp = ph === 'ramp' || (ph === 'rest' && st.s < P.L - 1e-9);
    const cR = V.add(V.add([0, H, 0], V.mul(d, s)), V.mul(n, b / 2));
    if (onRamp) return { c: cR, ang: -th };
    const x = st.x, f = Math.min(1, x / (b * 1.25)), cF = [Lh + x, b / 2, 0], cR2 = V.add(V.add([0, H, 0], V.mul(d, P.L)), V.mul(n, b / 2));
    return { c: V.add(V.mul(cR2, 1 - f), V.mul(cF, f)), ang: -th * (1 - f) };
  }
  function forces() {
    const { th } = geom(), m = P.m, g = planet().g, onRamp = st.phase === 'ramp' || (st.phase === 'rest' && st.s < P.L - 1e-9);
    if (onRamp) {
      const moving = st.phase === 'ramp' && (st.v > 1e-9);
      const f = Phys.inclineForces(m, th, P.mu, g, moving), net = f.static ? 0 : f.a * m;
      return { ramp: true, W: f.W, N: f.N, Fr: f.Fr, Wpar: f.Wpar, Wperp: f.N, net, a: f.static ? 0 : f.a, static: f.static };
    }
    const mov = st.phase === 'floor' && st.v > 1e-9, Fr = mov ? P.mu * m * g : 0;
    return { ramp: false, W: m * g, N: m * g, Fr, net: -Fr, a: mov ? -P.mu * g : 0, static: false };
  }
  function setArrows(c, ang) {
    const { th, d, n } = geom(), f = forces(), b = fit.b, k = (2.4 * b) / (P.m * planet().g), r = b * 0.06;
    const dirR = f.ramp ? d : [1, 0, 0], nrm = f.ramp ? n : [0, 1, 0];
    const show = (key, from, vec, txt, tipOff) => { const L = V.len(vec); if (L < 1e-3) { arr[key].show(false); lbl[key].visible = false; return; } arr[key].set(from, vec, r); lbl[key].visible = true; lbl[key].pos = V.add(V.add(from, vec), tipOff || [0, 0.18 * b, 0]); lbl[key].set(txt); };
    show('W', c, [0, -f.W * k, 0], `W ${fmt(f.W, 1)} Н`, [0.0, -0.3 * b, 0]);
    show('N', c, V.mul(nrm, f.N * k), `N ${fmt(f.N, 1)} Н`, [0.2 * b, 0.3 * b, 0]);
    const frDir = f.ramp ? V.mul(d, -1) : [-1, 0, 0];
    show('F', c, V.mul(frDir, f.Fr * k), `Fтр ${fmt(f.Fr, 1)} Н`, [-0.8 * b, 0.2 * b, 0]);
    if (P.net) show('R', V.add(c, V.mul(nrm, -b * 0.0)), V.mul(dirR, f.net * k), `F ${fmt(f.net, 1)} Н`, [0.5 * b, -0.35 * b, 0]); else { arr.R.show(false); lbl.R.visible = false; }
    if (P.comps && f.ramp) {
      show('cp', V.add(c, V.mul(n, b * 0.0)), V.mul(d, f.Wpar * k), `mg·sinθ ${fmt(f.Wpar, 1)} Н`, [0.6 * b, -0.5 * b, 0]);
      show('cn', c, V.mul(n, -f.Wperp * k), `mg·cosθ ${fmt(f.Wperp, 1)} Н`, [-0.4 * b, -0.45 * b, 0]);
    } else { arr.cp.show(false); arr.cn.show(false); lbl.cp.visible = lbl.cn.visible = false; }
    roF.set('W', fmt(f.W, 2)); roF.set('N', fmt(f.N, 2)); roF.set('Fr', fmt(f.Fr, 2)); roF.set('net', fmt(f.net, 2));
    roF.set('type', f.Fr < 1e-9 ? '—' : f.static ? 'статикалық (тыныштық)' : 'сырғанау');
    return f;
  }

  function updateNote() {
    const th = P.th * D2R, crit = Math.tan(th), slides = crit > P.mu || P.v0 > 0;
    note.innerHTML = `tgθ = <b>${fmt(crit, 3)}</b>, μ = <b>${fmt(P.mu, 2)}</b> → ` + (crit > P.mu ? '<b style="color:#7ee787">дене сырғиды</b> (tgθ &gt; μ)' : (P.v0 > 0 ? '<b style="color:#ffb454">тежеледі</b> (tgθ ≤ μ), бастапқы жылдамдықпен ғана жүреді' : '<b style="color:#ff8a8a">тыныштықта қалады</b> (tgθ ≤ μ)')) + `.`;
  }

  function refresh() {
    running = false; finished = false; msg = ''; st = Phys.inclineInit(P.v0); chipMsg.el.style.display = 'none';
    const { Lh, H } = geom(), A = theory();
    const xs = A.xStop == null || !Number.isFinite(A.xStop) ? 10 : Math.min(A.xStop, 7);
    const span = Lh + Math.max(xs, 3) + 1.2, asp = (eng.cssW || 900) / (eng.cssH || 600), tf = Math.tan(eng.fov / 2);
    const dist = Math.max((span * 0.53) / (tf * asp), (H + 1.5) / tf * 0.8) * 1.05 + 1.5;
    fit = { b: Math.max(0.7, Math.min(1.3, dist * 0.065)), dist, span, cs: Math.max(1, dist / 14) };
    eng.flyTo([span / 2 - 0.3, Math.max(H * 0.4, 1.3), 0], dist, null, null); eng.shadowCenter = [span / 2, 0, 0]; eng.shadowRadius = span * 0.9 + 10;
    room.layout(span * 2.6, Math.max(H * 3.4, 10), -fit.b * 4, Lh + span * 0.12); layout(); ticksLayout(span); labelsLayout(); updateNote();
    graph.clear(); ['t', 'v', 'vf', 'x', 'a'].forEach((k) => roS.set(k, '—'));
    if (A.slides) roT.set('a', fmt(A.a, 3)); else roT.set('a', '0 (тыныштықта)');
    roT.set('t', A.reaches ? fmt(A.tBottom, 3) : (A.sStop != null && A.tStop ? `тоқтайды: ${fmt(A.sStop, 2)} м, ${fmt(A.tStop, 2)} с` : '—'));
    roT.set('v', A.reaches ? fmt(A.vBottom, 3) : '—'); roT.set('vf', A.reaches ? fmt(A.vFloor, 3) : '—');
    roT.set('x', A.reaches ? (Number.isFinite(A.xStop) ? fmt(A.xStop, 2) : '∞ (μ = 0)') : '—');
    poseApply();
  }
  function ticksLayout(span) {
    const { Lh } = geom(), step = Kit.niceStep(span, 10); ground.grid = step >= 5 ? step / 5 : 1;
    for (let i = 0; i < 16; i++) {
      const x = Lh + i * step, show = i > 0 && x < span + 1, h = 0.4 * fit.cs;
      ticks[i].visible = tickLbl[i].visible = show;
      if (show) { ticks[i].scale = [0.07 * fit.cs, h, 0.07 * fit.cs]; ticks[i].pos = [x, h / 2, 0]; tickLbl[i].pos = [x, h + 0.1, 0]; tickLbl[i].set(i * step + ' м'); }
    }
  }
  function labelsLayout() {
    const { th, Lh, H, d, n } = geom(), b = fit.b, e = b / 2 + 0.2, xt = -e * Math.cos(th), mid = V.add([0, H, 0], V.mul(d, P.L / 2));
    lThe.pos = [Lh - Math.min(1.6, Lh * 0.3), 0.35, 1.2 * b]; lThe.set(`θ = ${P.th}°`);
    lH.pos = [xt - 0.1, H / 2, 1.1 * b]; lH.set(`h = ${fmt(H, 2)} м`);
    lL.pos = V.add(mid, V.mul(n, -0.7 * b)); lL.pos[2] = 1.2 * b; lL.set(`L = ${fmt(P.L, 1)} м`);
  }
  function poseApply() {
    const { c, ang } = blockPose(); block.pos = c; block.R = PL.rotEuler(0, 0, ang);
    stripe.visible = false;
    return setArrows(c, ang);
  }

  function launch() { refresh(); const A = theory(); if (!A.slides) { chipMsg.el.style.display = ''; chipMsg.set('Дене қозғалмайды: tgθ ≤ μ. Бұрышты үлкейтіңіз немесе μ-ді азайтыңыз.'); chipMsg.cls('warn'); return; } running = true; }

  eng.onFrame = (dt) => {
    if (running && !finished) {
      const dts = dt * P.scale, before = st.phase;
      Phys.inclineStep(st, prm(), dts);
      const f = forces();
      graph.push(st.t, [st.v, f.a]);
      if (before === 'ramp' && st.phase !== 'ramp' && st.tBottom != null) { roS.set('t', fmt(st.tBottom, 3)); roS.set('v', fmt(st.vBottom, 3)); roS.set('vf', fmt(st.vBottom * Math.cos(P.th * D2R), 3)); }
      if (st.phase === 'rest') { finished = true; running = false; finish(); }
      else if (st.phase === 'floor' && st.x > XCAP) { finished = true; running = false; chipMsg.el.style.display = ''; chipMsg.set('μ ≈ 0: дене еденде тоқтамайды, есеп тоқтатылды'); chipMsg.cls('warn'); }
    }
    const f = poseApply();
    const onRamp = st.phase === 'ramp' || (st.phase === 'rest' && st.s < P.L - 1e-9), dist = onRamp ? st.s : P.L + st.x;
    chipT.set(`t = <b>${fmt(st.t, 2)}</b> с`);
    chipS.set(`жол = <b>${fmt(dist, 2)}</b> м &nbsp; v = <b>${fmt(st.v, 2)}</b> м/с &nbsp; a = <b>${fmt(f ? f.a : 0, 2)}</b> м/с²`);
    graph.draw();
  };
  function finish() {
    const onRampStop = st.tBottom == null;
    roS.set('x', onRampStop ? '—' : fmt(st.x, 2));
    if (onRampStop) { roS.set('t', `тоқтады (${fmt(st.s, 2)} м)`); chipMsg.el.style.display = ''; chipMsg.set(`Дене еңісте ${fmt(st.s, 2)} м жүріп тоқтады, содан соң статикалық үйкеліс ұстап тұр.`); chipMsg.cls('ok'); }
    else { chipMsg.el.style.display = ''; chipMsg.set(`Түбіне ${fmt(st.tBottom, 2)} с-та жетті, еденде ${fmt(st.x, 2)} м жүріп тоқтады.`); chipMsg.cls('ok'); }
    // үдеуді v–t графигінен емес, бастапқы және соңғы жылдамдықтан бағалау: a = (v_түбі − v0)/t
    if (st.tBottom != null) roS.set('a', fmt((st.vBottom - P.v0) / st.tBottom, 3));
  }

  eng.flyTo(null, null, 0.25, 0.18); eng.snapCamera();
  refresh(); eng.snapCamera(); eng.start();
  window.addEventListener('resize', () => refresh());
  window.__dyn = { P, refresh, launch, get st() { return st; }, theory, get finished() { return finished; }, forces };
})();
