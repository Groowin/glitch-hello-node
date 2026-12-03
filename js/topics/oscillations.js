/* Тақырып: Механикалық тербеліс — серіппелі және математикалық маятник */
(function () {
  'use strict';
  const { Phys, UI, V, Kit } = PL, fmt = UI.fmt, D2R = Phys.D2R, TAU = Math.PI * 2;
  const shell = UI.shell({ title: 'Механикалық тербеліс', sub: 'Маятниктер · кезең, жиілік, энергия · 9-сынып §26–29', prev: { href: 'dynamics.html', t: 'Динамика' } });
  const eng = UI.boot(shell, { skyTop: [0.22, 0.3, 0.5], skyBot: [0.62, 0.7, 0.82], fogK: 0.01 });
  window.__eng = eng;
  const M = Kit.meshes(eng), ground = Kit.ground(eng, M, 4000, '#7a766b'), room = Kit.room(eng, M);

  /* ---- күй ---- */
  const P = { mode: 'spring', m: 0.5, k: 30, A: 0.12, c: 0, L: 1.2, th0: 40, b: 0, planet: 'earth', scale: 1, compare: true };
  const BOB_M = 0.5, LN = 0.35; // маятник жүгі, серіппенің созылмаған ұзындығы
  const g = () => Phys.PLANETS[P.planet].g;
  let s = [0, 0], sl = [0, 0], t = 0, running = false, meter = Phys.periodMeter(), E0 = 1, fit = { cs: 1, H: 2 }, derivF = null, derivL = null;

  /* ---- нысандар ---- */
  const steel = PL.rgb('#9aa6b2'), dark = PL.rgb('#2c343c');
  const beam = eng.add(M.box, { color: PL.rgb('#c9d1da'), spec: 0.2 });
  const spring = Kit.trail(eng, '#d6dde6', 1, 0.05);
  const hook = eng.add(M.cyl, { color: steel, spec: 0.6 });
  const weight = eng.add(M.cyl, { color: PL.rgb('#e0a33a'), spec: 0.5, shin: 40 });
  const string = eng.add(M.cyl, { color: PL.rgb('#dfe6ee'), spec: 0.1 });
  const bob = eng.add(M.sphere, { color: PL.rgb('#4f8cff'), spec: 0.6, shin: 60 });
  const bobG = eng.add(M.sphere, { color: PL.rgb('#c49bff'), alpha: 0.55, spec: 0.3 });
  const stringG = eng.add(M.cyl, { color: PL.rgb('#c49bff'), alpha: 0.4 });
  const mkLine = (hex) => eng.add(M.box, { color: PL.rgb(hex), emis: PL.rgb(hex).map((v) => v * 0.5), shadow: false });
  const eqLine = mkLine('#7ee787'), upLine = mkLine('#ffb454'), dnLine = mkLine('#ffb454'), vertRef = mkLine('#7ee787');
  const lEq = eng.label('', [0, 0, 0], 'n'), lAmp = eng.label('', [0, 0, 0], 'f'), lTh = eng.label('', [0, 0, 0]);

  /* ---- интерфейс ---- */
  const hud = shell.hud;
  const chipT = UI.chip(hud, '', 'big'), chipS = UI.chip(hud, '');
  const graph = UI.graph(shell.stage, { title: 'Ауытқу x(t)', yUnit: '', window: 6, series: [{ name: 'тәжірибе', color: '#6aa9ff' }, { name: 'сызықтық жуықтау', color: '#c49bff' }] });
  const pnl = shell.panel;
  const sM = UI.section(pnl, 'Маятник түрі');
  UI.segment(sM, [['spring', 'Серіппелі'], ['pend', 'Математикалық']], P.mode, (k) => { P.mode = k; syncVisibility(); refresh(); });

  const gS = UI.section(pnl, 'Серіппелі маятник');
  UI.slider(gS, { label: 'Жүк массасы m', min: 0.1, max: 1, step: 0.05, value: P.m, unit: 'кг', onInput: (v) => { P.m = v; refresh(); } });
  UI.slider(gS, { label: 'Серіппе қатаңдығы k', min: 10, max: 100, step: 1, value: P.k, unit: 'Н/м', onInput: (v) => { P.k = v; refresh(); } });
  UI.slider(gS, { label: 'Амплитуда A', min: 0.02, max: 0.25, step: 0.01, value: P.A, unit: 'м', onInput: (v) => { P.A = v; refresh(); } });
  UI.slider(gS, { label: 'Өшу коэффициенті c', min: 0, max: 2, step: 0.05, value: P.c, unit: 'кг/с', onInput: (v) => { P.c = v; refresh(); } });
  const gP = UI.section(pnl, 'Математикалық маятник');
  UI.slider(gP, { label: 'Жіп ұзындығы L', min: 0.3, max: 3, step: 0.1, value: P.L, unit: 'м', onInput: (v) => { P.L = v; refresh(); } });
  UI.slider(gP, { label: 'Бастапқы ауытқу бұрышы θ₀', min: 2, max: 170, step: 1, value: P.th0, unit: '°', onInput: (v) => { P.th0 = v; refresh(); } });
  UI.slider(gP, { label: 'Өшу (ауа кедергісі) b', min: 0, max: 0.5, step: 0.01, value: P.b, unit: '1/с', onInput: (v) => { P.b = v; refresh(); } });
  UI.toggle(gP, 'Кіші бұрыш жуықтауымен салыстыру (күлгін)', P.compare, (v) => { P.compare = v; refresh(); });

  const sC = UI.section(pnl, 'Басқару');
  const pw = document.createElement('div'); pw.className = 'ctl'; pw.innerHTML = '<div class="row"><span>Планета (g)</span></div>'; sC.append(pw);
  UI.segment(pw, Object.entries(Phys.PLANETS).map(([k, p]) => [k, `${p.name} ${p.g}`]), P.planet, (k) => { P.planet = k; refresh(); });
  const btn = UI.buttons(sC, [{ id: 'go', text: '▶ Іске қосу', cls: 'pri', onClick: () => toggleRun() }, { text: '↺ Бастапқы күй', onClick: () => refresh() }]);
  const sp = document.createElement('div'); sp.className = 'ctl'; sp.style.marginTop = '12px'; sp.innerHTML = '<div class="row"><span>Уақыт жылдамдығы</span></div>'; sC.append(sp);
  UI.segment(sp, [[0.1, '0.1×'], [0.25, '0.25×'], [0.5, '0.5×'], [1, '1×']], 1, (k) => { P.scale = Number(k); });
  const note = UI.note(sC, '');

  const sE = UI.section(pnl, 'Энергия');
  const bars = {};
  const mkBar = (key, label, color) => { const r = document.createElement('div'); r.className = 'ctl'; r.innerHTML = `<div class="row"><span>${label}</span><output>0%</output></div><div style="height:8px;border-radius:5px;background:#1a222c;overflow:hidden"><div style="height:100%;width:0;background:${color}"></div></div>`; sE.append(r); bars[key] = { out: r.querySelector('output'), bar: r.querySelector('div>div') }; };
  mkBar('k', 'Кинетикалық Eк', '#6aa9ff'); mkBar('p', 'Потенциалдық Eп', '#ffb454'); mkBar('e', 'Толық E = Eк + Eп', '#7ee787');

  const sT = UI.section(pnl, 'Теория');
  const roT = UI.readout(sT, [['w', 'Циклдік жиілік ω₀', 'рад/с'], ['T0', 'Кезең T₀ (кіші ауытқу)', 'с', true], ['Te', 'Кезең T (дәл)', 'с'], ['f', 'Жиілік ν = 1/T', 'Гц'], ['x0', 'Статикалық созылу mg/k', 'см']]);
  const sX = UI.section(pnl, 'Тәжірибе (кезеңді өлшеу)');
  const roX = UI.readout(sX, [['T', 'Өлшенген кезең T', 'с', true], ['d', 'Теориядан ауытқуы', '%'], ['n', 'Өлшенген тербеліс саны', ''], ['amp', 'Амплитуда қазір', '']]);
  UI.theory(pnl, 'Формулалар мен идея', `
    <p><b>Серіппелі маятник.</b> Гук заңы мен Ньютонның екінші заңынан: <span class="fm">m·a = −k·x &nbsp;⇒&nbsp; x(t) = A·cos(ω₀t)</span>
    <span class="fm">ω₀ = √(k/m) &nbsp;&nbsp; T = 2π√(m/k)</span>
    Тік серіппеде ауырлық күші тек тепе-теңдік нүктесін mg/k-ға төмен жылжытады, ал <b>кезең g-ға тәуелді емес</b> (планетаны ауыстырып көріңіз!).</p>
    <p><b>Математикалық маятник.</b> Кіші бұрыштарда sinθ ≈ θ және
    <span class="fm">T = 2π√(L/g)</span> Кезең массаға және амплитудаға тәуелді емес.</p>
    <p>Бірақ нақты теңдеу θ'' = −(g/L)·sinθ. Үлкен бұрыштарда кезең үлкейеді (бұл модельде сандық интегралдау RK4):
    <span class="fm">T = ${UI.frac('2π√(L/g)', 'AGM(1, cos(θ₀/2))')}</span>
    θ₀ = 90° болғанда T шамамен 18% артық, ал θ₀ = 170° болғанда екі еседен астам.</p>
    <p>Өшусіз тербелісте E = Eк + Eп тұрақты: энергия бір түрден екінші түрге өтеді. Өшу болса, E азаяды (жылуға өтеді).</p>`);

  function syncVisibility() { gS.style.display = P.mode === 'spring' ? '' : 'none'; gP.style.display = P.mode === 'pend' ? '' : 'none'; graph.box.style.display = ''; }

  /* ---- күй және теория ---- */
  function theory() {
    if (P.mode === 'spring') {
      const w = Math.sqrt(P.k / P.m), T0 = TAU / w, gam = P.c / (2 * P.m), wd = Math.sqrt(Math.max(w * w - gam * gam, 1e-12)), Td = TAU / wd;
      return { w, T0, Te: P.c > 0 ? Td : T0, x0: (P.m * g() * 100) / P.k, over: P.c >= 2 * Math.sqrt(P.k * P.m) };
    }
    const th0 = P.th0 * D2R, w = Math.sqrt(g() / P.L), T0 = TAU / w, Te = Phys.pendPeriodExact(P.L, g(), th0);
    return { w, T0, Te, x0: null, over: false };
  }
  function initState() {
    if (P.mode === 'spring') { derivF = Phys.springDeriv({ k: P.k, m: P.m, c: P.c }); s = [-P.A, 0]; sl = [-P.A, 0]; E0 = 0.5 * P.k * P.A * P.A; }
    else {
      const th = P.th0 * D2R; derivF = Phys.pendDeriv({ g: g(), L: P.L, b: P.b });
      derivL = Phys.springDeriv({ k: g() / P.L, m: 1, c: P.b });
      s = [-th, 0]; sl = [-th, 0]; E0 = BOB_M * g() * P.L * (1 - Math.cos(th));
    }
    t = 0; meter = Phys.periodMeter();
  }
  function energies() {
    if (P.mode === 'spring') return { K: 0.5 * P.m * s[1] * s[1], U: 0.5 * P.k * s[0] * s[0] };
    return { K: 0.5 * BOB_M * P.L * P.L * s[1] * s[1], U: BOB_M * g() * P.L * (1 - Math.cos(s[0])) };
  }

  function refresh() {
    running = false; btn.go.textContent = '▶ Іске қосу'; initState(); graph.clear();
    const th = theory(), spr = P.mode === 'spring', asp = (eng.cssW || 900) / (eng.cssH || 600), tf = Math.tan(eng.fov / 2);
    let H, dist, tgt;
    if (spr) { const d0 = (P.m * g()) / P.k, bh = 0.09 + 0.07 * Math.cbrt(P.m); fit.bh = bh; H = LN + d0 + P.A + bh + 0.4; fit.H = H; fit.d0 = d0; dist = Math.max((H * 0.5) / tf, 1.0 / (tf * asp)) * 1.0 + 0.4; tgt = [0, H * 0.5, 0]; }
    else { H = P.L + 0.5; fit.H = H; const wmax = P.L * Math.sin(Math.min(P.th0 * D2R, Math.PI / 2)) + 0.3; dist = Math.max((H * 0.6) / tf, (wmax * 1.05) / (tf * asp)) * 1.12 + 0.6; tgt = [0, H * 0.5, 0]; }
    fit.dist = dist; fit.cs = Math.max(0.6, dist / 6);
    eng.flyTo(tgt, dist, 0.35, 0.12); eng.shadowCenter = [0, H / 2, 0]; eng.shadowRadius = Math.max(H, 3) * 1.1 + 4;
    ground.grid = spr ? 0.1 : 0.5; room.layout(Math.max(H * 2.6, 5), H + 1.4, -Math.max(H * 0.6, 1.2), Math.max(H * 0.5, 1.2));
    const spans = spr ? ['0', '1'] : null;
    beam.scale = [1.4 * fit.cs, 0.07 * fit.cs, 0.5 * fit.cs]; beam.pos = [0, H + 0.035 * fit.cs, 0];
    const vis = (o, v) => { o.visible = v; };
    [spring, hook, weight, eqLine, upLine, dnLine].forEach((o) => vis(o, spr)); [string, bob, vertRef].forEach((o) => vis(o, !spr)); vis(bobG, !spr && P.compare); vis(stringG, !spr && P.compare); lTh.visible = !spr; lAmp.visible = spr; lEq.visible = spr;
    graph.box.querySelectorAll('.gt span')[1].style.display = !spr && P.compare ? '' : 'none';
    graph.box.querySelector('.gt b').textContent = spr ? 'Ауытқу x(t), см' : 'Бұрыш θ(t), °';
    // тор сызықтар
    if (spr) {
      const w = 0.5 * fit.cs, h = 0.006 * fit.cs, y0 = H - LN - fit.d0;
      eqLine.scale = [w, h, h]; eqLine.pos = [0.32 * fit.cs, y0, 0]; upLine.scale = [w * 0.6, h, h]; upLine.pos = [0.32 * fit.cs, y0 + P.A, 0]; dnLine.scale = [w * 0.6, h, h]; dnLine.pos = [0.32 * fit.cs, y0 - P.A, 0];
      lEq.pos = [0.62 * fit.cs, y0, 0]; lEq.set('тепе-теңдік'); lAmp.pos = [0.62 * fit.cs, y0 + P.A + 0.04, 0]; lAmp.set(`A = ${fmt(P.A * 100, 0)} см`);
      roT.set('w', fmt(th.w, 3)); roT.set('T0', fmt(th.T0, 4)); roT.set('Te', P.c > 0 ? (th.over ? 'тербеліс жоқ' : fmt(th.Te, 4)) : fmt(th.T0, 4)); roT.set('f', fmt(1 / (P.c > 0 ? th.Te : th.T0), 3)); roT.set('x0', fmt(th.x0, 1));
      note.innerHTML = th.over ? '<b style="color:#ffb454">Күшті өшу:</b> c ≥ 2√(km), апериодты қозғалыс — тербеліс болмайды.' : `T = 2π√(m/k) = <b>${fmt(th.T0, 3)} с</b> — g-ға тәуелді емес. Планетаны ауыстырсаңыз тек тепе-теңдік орны өзгереді.`;
    } else {
      vertRef.scale = [0.004 * fit.cs, P.L, 0.004 * fit.cs]; vertRef.pos = [0, H - P.L / 2, 0];
      roT.set('w', fmt(th.w, 3)); roT.set('T0', fmt(th.T0, 4)); roT.set('Te', fmt(th.Te, 4)); roT.set('f', fmt(1 / th.Te, 3)); roT.set('x0', '—');
      note.innerHTML = `T(θ₀=${P.th0}°) / T₀ = <b>${fmt((th.Te / th.T0) * 100 - 100, 1)}%</b> артық. ${P.b > 0 ? 'Өшу болғандықтан өлшенген T сәл үлкен болады.' : ''}`;
    }
    ['T', 'd', 'n', 'amp'].forEach((k) => roX.set(k, '—')); roX.set('n', '0');
    pose(); updateBars(0, 0);
  }

  function pose() {
    const spr = P.mode === 'spring', H = fit.H, cs = fit.cs;
    if (spr) {
      const d0 = fit.d0, y = s[0], len = LN + d0 + y, bh = fit.bh, yEnd = H - len, rad = 0.085 * cs, pts = [], N = 15, n = 360;
      for (let i = 0; i <= n; i++) {
        const u = i / n, R = rad * Math.min(1, u / 0.03, (1 - u) / 0.03), a = TAU * N * u;
        pts.push([R * Math.cos(a), H - u * len, R * Math.sin(a)]);
      }
      spring.setPoints(pts, 0.011 * cs, 6);
      hook.scale = [0.012 * cs, 0.05, 0.012 * cs]; hook.pos = [0, yEnd - 0.02, 0];
      weight.scale = [bh * 1.1, bh, bh * 1.1]; weight.pos = [0, yEnd - 0.045 - bh / 2, 0];
    } else {
      const th = s[0], L = P.L, piv = [0, H, 0], d = [Math.sin(th), -Math.cos(th), 0], c = V.add(piv, V.mul(d, L)), rb = 0.045 + 0.05 * Math.cbrt(BOB_M) * 1.0 * (fit.cs * 0.55 + 0.45);
      fit.rb = rb; string.R = PL.rotYto(d); string.scale = [0.004 * cs, L, 0.004 * cs]; string.pos = V.add(piv, V.mul(d, L / 2));
      bob.scale = [rb, rb, rb]; bob.pos = c;
      if (P.compare) { const dg = [Math.sin(sl[0]), -Math.cos(sl[0]), 0], cg = V.add(piv, V.mul(dg, L)); stringG.R = PL.rotYto(dg); stringG.scale = [0.003 * cs, L, 0.003 * cs]; stringG.pos = V.add(piv, V.mul(dg, L / 2)); bobG.scale = [rb * 0.95, rb * 0.95, rb * 0.95]; bobG.pos = cg; }
      lTh.pos = V.add(c, [0.0, rb * 1.8, 0]); lTh.set(`θ = ${fmt(th / D2R, 1)}°`);
    }
  }
  function updateBars(K, U) {
    const tot = Math.max(E0, 1e-12), set = (b, v) => { const p = Math.max(0, Math.min(1.0, v / tot)); b.bar.style.width = p * 100 + '%'; b.out.textContent = fmt(v * 1000, 1) + ' мДж'; };
    set(bars.k, K); set(bars.p, U); set(bars.e, K + U);
  }

  function toggleRun() { running = !running; btn.go.textContent = running ? '⏸ Тоқтату' : '▶ Іске қосу'; }

  eng.onFrame = (dt) => {
    if (running) {
      let rem = dt * P.scale; const h = 1 / 960;
      while (rem > 1e-12) {
        const d = Math.min(h, rem); s = Phys.rk4(s, d, derivF); if (P.mode === 'pend' && P.compare) sl = Phys.rk4(sl, d, derivL); t += d; rem -= d; meter.feed(t, s[0]);
      }
      const spr = P.mode === 'spring', val = spr ? s[0] * 100 : s[0] / D2R;
      graph.push(t, [val, P.mode === 'pend' && P.compare ? sl[0] / D2R : null]);
      if (meter.T != null) {
        const th = theory(); roX.set('T', fmt(meter.T, 4)); roX.set('d', (meter.T / th.Te - 1 >= 0 ? '+' : '') + fmt((meter.T / th.Te - 1) * 100, 2)); roX.set('n', String(meter.n));
      }
    }
    pose();
    const e = energies(); updateBars(e.K, e.U);
    const spr = P.mode === 'spring';
    roX.set('amp', spr ? fmt(Math.abs(s[0]) * 100, 1) + ' см' : fmt(Math.abs(s[0]) / D2R, 1) + ' °');
    chipT.set(`t = <b>${fmt(t, 2)}</b> с`);
    chipS.set(spr ? `x = <b>${fmt(s[0] * 100, 1)}</b> см &nbsp; v = <b>${fmt(s[1], 2)}</b> м/с` : `θ = <b>${fmt(s[0] / D2R, 1)}</b>° &nbsp; v = <b>${fmt(Math.abs(s[1]) * P.L, 2)}</b> м/с`);
    graph.draw();
  };

  syncVisibility(); eng.flyTo(null, null, 0.35, 0.12); eng.snapCamera(); refresh(); eng.snapCamera(); eng.start();
  window.addEventListener('resize', () => refresh());
  window.__osc = { P, refresh, toggleRun, theory, get s() { return s; }, get meter() { return meter; }, get t() { return t; }, get running() { return running; }, energies };
})();
