/* Тақырып: Импульс және реактивті қозғалыс — соқтығысу (e), серіппелі арбалар, шар шығаратын зымыран */
(function () {
  'use strict';
  const { UI, V, Kit } = PL, X = PL.X_momentum, fmt = UI.fmt;
  const shell = UI.shell({ title: 'Импульс және реактивті қозғалыс', sub: 'Импульстің сақталуы · соқтығысу · кері тебу · зымыран · 9–10-сынып' });
  const eng = UI.boot(shell, { skyTop: [0.42, 0.6, 0.84], skyBot: [0.84, 0.9, 0.95], fogK: 0.004 });
  window.__eng = eng;
  const M = Kit.meshes(eng), ground = Kit.ground(eng, M, 4000, '#7c9470'), scenery = Kit.natureAuto(eng, M, { seed: 17 });
  const P = { mode: 'collide', m1: 3, m2: 2, v1: 4, v2: -1, e: 1, E: 40, mf: 50, u: 200, Tb: 8, N: 40, grav: 9.81, scale: 1 };
  const M0 = 100, RL = 8 /* соқтығысу жолының жартылай ұзындығы */;
  const cb = (m) => Math.max(0.6, Math.min(1.5, Math.cbrt(m / 3))), hl = (m) => 0.85 * cb(m) /* арбаның жартылай ұзындығы */;
  const col = { c1: '#d96a6a', c2: '#4f8cff' };

  /* ---- нысандар: арбалар ---- */
  const rail = eng.add(M.box, { color: PL.rgb('#7b8088'), spec: 0.1, shadow: false }), sleep = []; for (let i = 0; i < 30; i++) sleep.push(eng.add(M.box, { color: PL.rgb('#a88f6a'), shadow: false }));
  function mkCart(hex) { return { b: eng.add(M.box, { color: PL.rgb(hex), spec: 0.4, shin: 40 }), top: eng.add(M.box, { color: PL.rgb('#ffffff'), alpha: 0.18, shadow: false }), w: [0, 1, 2, 3].map(() => eng.add(M.cyl, { color: PL.rgb('#2e3238'), spec: 0.1 })) }; }
  const cA = mkCart(col.c1), cB = mkCart(col.c2), spring = eng.add(M.box, { color: PL.rgb('#e0a33a'), emis: [0.15, 0.1, 0.02], shadow: false });
  const aV1 = Kit.arrow(eng, M, '#c84a4a'), aV2 = Kit.arrow(eng, M, '#2f6fd8');
  const lM1 = eng.label('', [0, 0, 0], 'sm'), lM2 = eng.label('', [0, 0, 0], 'sm'), lV1 = eng.label('', [0, 0, 0], 'f'), lV2 = eng.label('', [0, 0, 0], 'n');
  /* ---- нысандар: зымыран ---- */
  const rBody = eng.add(M.cyl, { color: PL.rgb('#e8e4da'), spec: 0.4, shin: 40 }), rNose = eng.add(M.cone, { color: PL.rgb('#d96a6a'), spec: 0.4 }), rBand = eng.add(M.cyl, { color: PL.rgb('#4f8cff'), spec: 0.3 });
  const fins = [0, 1, 2].map(() => eng.add(M.box, { color: PL.rgb('#d96a6a'), spec: 0.2 })), flame = eng.add(M.cone, { color: PL.rgb('#ffb454'), emis: [0.9, 0.5, 0.1], alpha: 0.9, shadow: false });
  const pad = eng.add(M.cyl, { color: PL.rgb('#8b8e93'), spec: 0.05 });
  const pellets = []; for (let i = 0; i < 60; i++) pellets.push(eng.add(M.sphere, { color: PL.rgb('#ff9a4a'), emis: [0.5, 0.25, 0.05], shadow: false }));
  const lR = eng.label('', [0, 0, 0], 'n'), lH = eng.label('', [0, 0, 0], 'sm');
  const marks = []; for (let i = 0; i < 16; i++) marks.push({ o: eng.add(M.box, { color: PL.rgb('#c98a2e'), shadow: false }), l: eng.label('', [0, 0, 0], 'sm') });
  const allCart = [rail, ...sleep, cA.b, cA.top, ...cA.w, cB.b, cB.top, ...cB.w, spring, lM1, lM2, lV1, lV2], allRocket = [rBody, rNose, rBand, ...fins, flame, pad, ...pellets, lR, lH, ...marks.flatMap((m) => [m.o, m.l])];

  /* ---- интерфейс ---- */
  const chipT = UI.chip(shell.hud, '', 'big'), chipS = UI.chip(shell.hud, '');
  const graph = UI.graph(shell.stage, { title: 'v(t)', series: [{ name: 'модель', color: '#4f8cff' }, { name: 'Циолковский', color: '#d9a03a' }], window: 25 });
  const pnl = shell.panel, sM = UI.section(pnl, 'Тәжірибе');
  UI.segment(sM, [['collide', 'Соқтығысу'], ['explode', 'Кері тебу'], ['rocket', 'Зымыран']], P.mode, (k) => { P.mode = k; sync(); refresh(); });
  const gC = UI.section(pnl, 'Арбалар');
  UI.slider(gC, { label: 'Бірінші арбаның массасы m₁', min: 1, max: 10, step: 0.5, value: P.m1, unit: 'кг', onInput: (v) => { P.m1 = v; refresh(); } });
  UI.slider(gC, { label: 'Екінші арбаның массасы m₂', min: 1, max: 10, step: 0.5, value: P.m2, unit: 'кг', onInput: (v) => { P.m2 = v; refresh(); } });
  const gV = UI.section(pnl, 'Соқтығысу');
  UI.slider(gV, { label: 'v₁ (оңға оң)', min: -6, max: 6, step: 0.5, value: P.v1, unit: 'м/с', onInput: (v) => { P.v1 = v; refresh(); } });
  UI.slider(gV, { label: 'v₂', min: -6, max: 6, step: 0.5, value: P.v2, unit: 'м/с', onInput: (v) => { P.v2 = v; refresh(); } });
  const slE = UI.slider(gV, { label: 'Қалпына келу коэффициенті e', min: 0, max: 1, step: 0.05, value: P.e, unit: '', onInput: (v) => { P.e = v; refresh(); } });
  UI.buttons(gV, [{ text: 'Серпімсіз (e = 0)', onClick: () => { P.e = 0; slE.set(0); } }, { text: 'Серпімді (e = 1)', onClick: () => { P.e = 1; slE.set(1); } }]);
  const gX = UI.section(pnl, 'Серіппелі арбалар (тыныштықта)');
  UI.slider(gX, { label: 'Серіппенің энергиясы E', min: 5, max: 100, step: 1, value: P.E, unit: 'Дж', onInput: (v) => { P.E = v; refresh(); } });
  const gR = UI.section(pnl, `Зымыран (толық масса ${M0} кг)`);
  UI.slider(gR, { label: 'Жанармай массасы', min: 10, max: 90, step: 1, value: P.mf, unit: 'кг', onInput: (v) => { P.mf = v; refresh(); } });
  UI.slider(gR, { label: 'Ағын жылдамдығы u (зымыранға қатысты)', min: 50, max: 400, step: 5, value: P.u, unit: 'м/с', onInput: (v) => { P.u = v; refresh(); } });
  UI.slider(gR, { label: 'Жану уақыты T', min: 2, max: 20, step: 0.5, value: P.Tb, unit: 'с', onInput: (v) => { P.Tb = v; refresh(); } });
  UI.slider(gR, { label: 'Шығарылатын шарлар саны N', min: 4, max: 60, step: 1, value: P.N, unit: '', onInput: (v) => { P.N = v; refresh(); } });
  const gg = document.createElement('div'); gg.className = 'ctl'; gg.innerHTML = '<div class="row"><span>Ортасы</span></div>'; gR.append(gg);
  UI.segment(gg, [[0, 'Ғарыш (g = 0)'], [9.81, 'Жер (g = 9.81)']], P.grav, (k) => { P.grav = Number(k); refresh(); });
  const sC = UI.section(pnl, 'Басқару');
  const btn = UI.buttons(sC, [{ id: 'go', text: '▶ Іске қосу', cls: 'pri', onClick: () => { if (done() || t === 0) { refresh(); running = true; } else running = !running; setBtn(); } }, { text: '↺ Бастапқы күй', onClick: () => refresh() }]);
  const sp = document.createElement('div'); sp.className = 'ctl'; sp.style.marginTop = '12px'; sp.innerHTML = '<div class="row"><span>Уақыт жылдамдығы</span></div>'; sC.append(sp);
  UI.segment(sp, [[0.25, '0.25×'], [0.5, '0.5×'], [1, '1×'], [2, '2×']], 1, (k) => { P.scale = Number(k); });
  const note = UI.note(sC, '');
  /* ---- сақталу заңы: бұрын / қазір жолақтары ---- */
  const sB = UI.section(pnl, 'Импульс пен энергияның сақталуы'), bars = document.createElement('div'); bars.className = 'ebars';
  bars.innerHTML = [['pb', 'Σp бұрын'], ['pa', 'Σp қазір'], ['kb', 'ΣK бұрын'], ['ka', 'ΣK қазір']].map(([k, n]) => `<div class="er ${k[0]}"><span class="en">${n}</span><div class="et"><i class="a"></i><i class="b"></i><s></s></div><b class="ev"></b></div>`).join('');
  sB.append(bars); const lgB = document.createElement('div'); sB.append(lgB); UI.legend(lgB, [['#4f8cff', 'кинетикалық энергия ΣK'], ['#e0a33a', 'ішкі энергия (қызу, деформация) / серіппе']]);
  const bR = document.createElement('div'); bR.className = 'ebars'; bR.innerHTML = [['r', 'p зымыран'], ['q', 'p шарлар'], ['s', 'Σp']].map(([k, n]) => `<div class="er p"><span class="en">${n}</span><div class="et"><i class="a"></i><i class="b"></i><s></s></div><b class="ev"></b></div>`).join('');
  sB.append(bR); const rbEl = [...bR.querySelectorAll('.er')].map((r_) => ({ a: r_.querySelector('.a'), v: r_.querySelector('.ev') }));
  function setRBars(pr, pq, ext, note_) {
    const pm = Math.max(Math.abs(pr), Math.abs(pq), 1e-9);
    [[pr, ''], [pq, ''], [pr + pq, note_]].forEach(([v, n_], i) => { const el = rbEl[i]; el.a.style.left = v >= 0 ? '50%' : (50 + v / pm * 50) + '%'; el.a.style.width = Math.min(50, Math.abs(v) / pm * 50) + '%'; el.v.textContent = fmt(v, 1) + ' кг·м/с' + n_; });
  }
  const barEl = {}; bars.querySelectorAll('.er').forEach((r, i) => { barEl[['pb', 'pa', 'kb', 'ka'][i]] = { a: r.querySelector('.a'), b: r.querySelector('.b'), v: r.querySelector('.ev') }; });
  let b0 = { pb: 0, Kb: 0, Eb: 0 };
  function setBars(pt, Kt, loss, spring) {
    const pm = Math.max(Math.abs(b0.pb), Math.abs(pt), 1e-9), km = Math.max(b0.Kb + b0.Eb, Kt + loss + spring, 1e-9), sg = (el, v) => { el.a.style.left = v >= 0 ? '50%' : (50 + v / pm * 50) + '%'; el.a.style.width = Math.abs(v) / pm * 50 + '%'; el.b.style.width = '0'; };
    sg(barEl.pb, b0.pb); barEl.pb.v.textContent = fmt(b0.pb, 2) + ' кг·м/с'; sg(barEl.pa, pt); barEl.pa.v.textContent = fmt(pt, 2) + ' кг·м/с';
    const kk = (el, K, X, txt) => { el.a.style.left = '0'; el.a.style.width = K / km * 100 + '%'; el.b.style.left = K / km * 100 + '%'; el.b.style.width = X / km * 100 + '%'; el.v.textContent = txt; };
    kk(barEl.kb, b0.Kb, b0.Eb, b0.Eb > 0 ? `${fmt(b0.Eb, 1)} Дж (серіппе)` : fmt(b0.Kb, 2) + ' Дж'); kk(barEl.ka, Kt, loss + spring, (loss > 0.005 ? `${fmt(Kt, 2)} + ${fmt(loss, 2)} Дж жылу` : spring > 0 ? `${fmt(spring, 1)} Дж (серіппе)` : fmt(Kt, 2) + ' Дж'));
  }
  const sT = UI.section(pnl, 'Теория'), roT = UI.readout(sT, [['a', '', '', true], ['b', '', ''], ['c', '', ''], ['d', '', ''], ['e', '', ''], ['f', '', '']]);
  const sX = UI.section(pnl, 'Тәжірибе (өлшеу)'), roX = UI.readout(sX, [['a', '', '', true], ['b', '', ''], ['c', '', ''], ['d', '', '']]);
  function labels(ro, arr) { 'abcdef'.split('').forEach((k, i) => { const c = ro.cells[k]; if (!c) return; const tr = c.parentElement.parentElement; tr.firstChild.textContent = arr[i] || ''; tr.style.display = arr[i] ? '' : 'none'; if (!arr[i]) c.textContent = ''; }); }
  UI.theory(pnl, 'Формулалар мен идея', `
    <p><b>Импульс</b> <span class="fm">p = m·v</span> (вектор). Жабық жүйеде сыртқы күштер болмаса, жалпы импульс сақталады: <span class="fm">m₁v₁ + m₂v₂ = m₁v₁′ + m₂v₂′</span></p>
    <p><b>Соқтығысу.</b> Қалпына келу коэффициенті <span class="fm">e = (v₂′ − v₁′)/(v₁ − v₂)</span> Абсолютті серпімді: e = 1, кинетикалық энергия да сақталады. Абсолютті серпімсіз: e = 0, арбалар бірге қозғалады, <span class="fm">v′ = (m₁v₁ + m₂v₂)/(m₁ + m₂)</span> Энергия ішкі энергияға (қызу, деформация) айналады: <span class="fm">ΔK = −(1 − e²)·μ·(v₁ − v₂)²/2 &nbsp; μ = m₁m₂/(m₁ + m₂)</span></p>
    <p><b>Кері тебу.</b> Бастапқыда Σp = 0 болса, кейін де Σp = 0: <span class="fm">m₁v₁ = −m₂v₂</span> Жеңіл арба жылдамырақ ұшады және серіппенің энергиясының көбін алады: K₁ : K₂ = m₂ : m₁.</p>
    <p><b>Реактивті қозғалыс.</b> Әр шарды шығарғанда импульс сақталады: <span class="fm">m·v = (m − Δm)·v′ + Δm·(v′ − u) &nbsp; v′ = v + u·Δm/m</span> Шарлар көп (Δm → 0) болғанда — Циолковский формуласы: <span class="fm">v = u·ln(m₀/m) − g·T</span> Көтерілу үшін тарту күші u·q (q — жанармай шығыны) салмақ m₀g-дан артық болуы керек.</p>`);

  /* ---- күй ---- */
  let running = false, t = 0, st = null, rk = null, hist = [], tc = null, pred = null, meas = { v1: null, v2: null }, ended = false, rkMax = 0, vBurn = null, fit = { dist: 20, cs: 1 }, gT = 0;
  const done = () => ended;
  function setBtn() { btn.go.textContent = running ? '⏸ Тоқтату' : '▶ Іске қосу'; }
  function sync() { gC.style.display = P.mode !== 'rocket' ? '' : 'none'; gV.style.display = P.mode === 'collide' ? '' : 'none'; gX.style.display = P.mode === 'explode' ? '' : 'none'; gR.style.display = P.mode === 'rocket' ? '' : 'none'; graph.box.style.display = P.mode === 'rocket' ? '' : 'none'; bars.style.display = lgB.style.display = P.mode === 'rocket' ? 'none' : ''; bR.style.display = P.mode === 'rocket' ? '' : 'none'; }
  const rp = () => ({ m0: M0, fuel: P.mf, u: P.u, N: Math.round(P.N), Tb: P.Tb, g: P.grav });

  function refresh() {
    running = false; ended = false; t = 0; tc = null; hist = []; meas = { v1: null, v2: null }; rkMax = 0; vBurn = null; setBtn(); graph.clear();
    const asp = (eng.cssW || 900) / (eng.cssH || 600), tf = Math.tan(eng.fov / 2);
    allCart.forEach((o) => { o.visible = P.mode !== 'rocket'; }); if (P.mode === 'rocket') { aV1.show(false); aV2.show(false); } allRocket.forEach((o) => { o.visible = P.mode === 'rocket'; });
    if (P.mode !== 'rocket') {
      const w1 = hl(P.m1), w2 = hl(P.m2);
      if (P.mode === 'collide') st = { x1: -4.5, v1: P.v1, x2: 4.5, v2: P.v2, m1: P.m1, m2: P.m2, hit: false };
      else { const r = X.explode(P.m1, P.m2, P.E); st = { x1: -w1 - 0.05, v1: 0, x2: w2 + 0.05, v2: 0, m1: P.m1, m2: P.m2, hit: false, rel: r }; }
      const e = P.mode === 'collide' ? P.e : 1, th = P.mode === 'collide' ? X.collide(P.m1, P.v1, P.m2, P.v2, e) : st.rel, pb = P.m1 * P.v1 + P.m2 * P.v2;
      if (P.mode === 'collide') {
        const Kb = X.K(P.m1, P.v1) + X.K(P.m2, P.v2), Ka = X.K(P.m1, th.v1) + X.K(P.m2, th.v2), meets = P.v1 > P.v2, tcc = meets ? (9 - w1 - w2) / (P.v1 - P.v2) : null;
        pred = { th, meets, tcc, Kb, Ka, pb }; b0 = { pb, Kb, Eb: 0 };
        labels(roT, ['Соқтығысу уақыты', 'v₁′ (теория)', 'v₂′ (теория)', 'Σp бұрын → кейін', 'ΣK бұрын → кейін', 'ΔK']); labels(roX, ['v₁′ (өлшеу)', 'v₂′ (өлшеу)', 'Σp кейін (өлшеу)', 'e өлшенген']);
        roT.set('a', meets ? fmt(tcc, 2) + ' с' : 'соқтығыспайды'); roT.set('b', fmt(th.v1, 3) + ' м/с'); roT.set('c', fmt(th.v2, 3) + ' м/с'); roT.set('d', `${fmt(pb, 2)} → ${fmt(P.m1 * th.v1 + P.m2 * th.v2, 2)} кг·м/с`); roT.set('e', `${fmt(Kb, 2)} → ${fmt(Ka, 2)} Дж`); roT.set('f', fmt(Ka - Kb, 2) + ' Дж');
        ['a', 'b', 'c', 'd'].forEach((k) => roX.set(k, '—'));
        note.innerHTML = !meets ? '<b style="color:#ffb454">Бірінші арба екіншіні қуып жетпейді (v₁ ≤ v₂) — соқтығыс болмайды.</b>' : e === 0 ? 'Абсолютті серпімсіз: арбалар жабысып, бірге қозғалады; кинетикалық энергияның бір бөлігі жоғалады.' : e === 1 ? 'Абсолютті серпімді: импульс те, кинетикалық энергия да сақталады.' : `e = ${fmt(e, 2)}: импульс сақталады, энергияның бір бөлігі жоғалады.`;
      } else {
        const Ka = X.K(P.m1, th.v1) + X.K(P.m2, th.v2); pred = { th, Ka }; b0 = { pb: 0, Kb: 0, Eb: P.E };
        labels(roT, ['v₁′ (теория)', 'v₂′ (теория)', 'Σp бастапқы → кейін', 'K₁ : K₂', 'Σ K = E', '']); labels(roX, ['v₁′ (өлшеу)', 'v₂′ (өлшеу)', 'Σp (өлшеу)', 'ΣK (өлшеу)']);
        roT.set('a', fmt(th.v1, 3) + ' м/с'); roT.set('b', fmt(th.v2, 3) + ' м/с'); roT.set('c', `0 → ${fmt(P.m1 * th.v1 + P.m2 * th.v2, 3)} кг·м/с`); roT.set('d', `${fmt(X.K(P.m1, th.v1), 2)} : ${fmt(X.K(P.m2, th.v2), 2)} Дж`); roT.set('e', fmt(P.E, 1) + ' Дж'); ['a', 'b', 'c', 'd'].forEach((k) => roX.set(k, '—'));
        note.innerHTML = 'Жеңіл арба жылдамырақ ұшады: m₁v₁ = −m₂v₂. Σp екі жағдайда да нөл.';
      }
      eng.fogK = 0.004; scenery.update(1, [0, 0, 0], { x0: -RL - 3, x1: RL + 3, zFront: 3.5, zBack: -3.5 }); ground.grid = 0;
      rail.scale = [2 * RL + 6, 0.12, 1.5]; rail.pos = [0, 0.06, 0]; sleep.forEach((o, i) => { const x = -RL - 2 + i * ((2 * RL + 4) / 29); o.scale = [0.22, 0.08, 2.0]; o.pos = [x, 0.02, 0]; });
      fit.dist = Math.max(14, (RL + 2.2) / (tf * Math.min(asp, 1.8))); fit.cs = 1;
      eng.flyTo([0, 1.0, 0], fit.dist, 0.12, 0.3); eng.shadowCenter = [0, 0, 0]; eng.shadowRadius = RL + 6;
    } else {
      const p = rp(); rk = X.rocketInit(p); const lift = X.canLift(p), s_ = X.rocketInit(p); let hm = 0, vmax = 1;
      for (let i = 0; i < 400000; i++) { X.rocketStep(p, s_, 0.01); hm = Math.max(hm, s_.y); vmax = Math.max(vmax, Math.abs(s_.v)); if (p.g === 0 ? s_.t > p.Tb + 8 : (s_.t > p.Tb + 0.5 && s_.onGround) || s_.t > 600) break; }
      const vT = X.tsiolkovsky(p), vD = X.vDiscrete(p), q = p.fuel / p.Tb, a0 = p.u * q / p.m0 - p.g; pred = { vT, vD, hm, lift, hv: hm };
      /* биіктік белгілері: қадам ≈ 0.5·v_max («әдемі» сан), камера қашықтығы қадамға сәйкес: көрініс ≈ 2 қадам; зымыран экранда бірдей көлемде */
      fit.step = [10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000].find((v) => v >= vmax * 0.5) || 5000;
      fit.dist = Math.min(400, Math.max(30, fit.step * 2.2)); fit.cs = 1.6 * fit.dist / 30; fit.xm = -fit.dist * tf * Math.min(asp, 1.3) * 0.72; fit.yaw = 0.2;
      eng.goal.yaw = 0.2; eng.goal.pitch = 0.1; eng.goal.dist = fit.dist; eng.shadowCenter = [0, fit.dist * 0.4, 0]; eng.shadowRadius = fit.dist * 0.9; camFollow(true);
      eng.fogK = 0.004 / fit.cs; scenery.update(fit.cs, [0, 0, 0], { x0: -12 * fit.cs, x1: 12 * fit.cs, zFront: 8 * fit.cs, zBack: -6 * fit.cs }); ground.grid = 0; ground.pos = [0, 0, 0];
      labels(roT, ['v шығарудан кейін (Циолковский)', 'v (N шармен, формула)', 'Тарту күші / салмақ', 'Бастапқы үдеу', 'Ең үлкен биіктік (модель)', '']); labels(roX, ['v (жану соңында)', 'Ең үлкен биіктік', 'Σp (шарлар+зымыран)', '']);
      graph.push(0, [0, 0]); roT.set('a', fmt(vT, 2) + ' м/с'); roT.set('b', fmt(vD, 2) + ' м/с'); roT.set('c', `${fmt(p.u * q, 0)} Н / ${fmt(p.m0 * p.g, 0)} Н`); roT.set('d', lift ? fmt(a0, 2) + ' м/с²' : '< 0'); roT.set('e', fmt(hm, 1) + ' м'); ['a', 'b', 'c'].forEach((k) => roX.set(k, '—'));
      note.innerHTML = lift ? `N = ${p.N} шар: v = ${fmt(vD, 1)} м/с, ал N → ∞ болса Циолковский формуласы ${fmt(vT, 1)} м/с береді.` : '<b style="color:#ffb454">Тарту күші салмақтан аз — зымыран көтерілмейді.</b> Жанармайды көбейтіңіз, ағын жылдамдығын арттырыңыз немесе жану уақытын азайтыңыз.';
      graph.box.querySelector('.gt b').textContent = 'v(t), м/с';
    }
    pose();
  }

  const RL_ = 0.55;
  function cartPose(c, x, m, hex) {
    const k = cb(m), L = 1.7 * k, W = 1.2 * k, H = 0.55 * k, rw = 0.24 * k;
    c.b.scale = [L, H, W]; c.b.pos = [x, rw * 2 + H / 2, 0]; c.top.visible = false;
    c.w.forEach((w, i) => { w.R = PL.rotYto([0, 0, 1]); w.scale = [rw, 0.1 * k, rw]; w.pos = [x + (i < 2 ? 0.36 * L : -0.36 * L), rw, (i % 2 ? 0.5 : -0.5) * W]; });
    return { top: rw * 2 + H, k };
  }
  function camFollow(snap) { const y = rk ? rk.y : 0, ty = Math.max(fit.dist * 0.3, y + fit.dist * 0.1); eng.goal.target = [0, ty, 0]; eng.cam.target[0] = 0; eng.cam.target[1] = ty; eng.cam.target[2] = 0; if (snap) eng.snapCamera(); }
  function pose() {
    chipT.set(`t = <b>${fmt(t, 2)}</b> с`);
    if (P.mode !== 'rocket') {
      const a = cartPose(cA, st.x1, st.m1, col.c1), b = cartPose(cB, st.x2, st.m2, col.c2), W1 = hl(st.m1), W2 = hl(st.m2);
      spring.visible = P.mode === 'explode' && !st.hit; if (spring.visible) { spring.scale = [0.1, 0.18, 0.5]; spring.pos = [(st.x1 + st.x2) / 2, 0.6, 0]; }
      const ka = 0.3, vy = 1.5 + 0.35;
      aV1.set([st.x1, vy, 0], [st.v1 * ka, 0, 0], 0.05); aV2.set([st.x2, vy + 0.0, 0.0], [st.v2 * ka, 0, 0], 0.05);
      lM1.visible = lM2.visible = lV1.visible = lV2.visible = true; lM1.pos = [st.x1, 0.15, 0.9]; lM1.set(`m₁ = ${fmt(st.m1, 1)} кг`); lM2.pos = [st.x2, 0.15, 0.9]; lM2.set(`m₂ = ${fmt(st.m2, 1)} кг`);
      lV1.pos = [st.x1 + st.v1 * ka * 0.5, vy + 0.55, 0]; lV1.set(`v₁ = ${fmt(st.v1, 2)}`); lV2.pos = [st.x2 + st.v2 * ka * 0.5, vy + 1.05, 0]; lV2.set(`v₂ = ${fmt(st.v2, 2)}`);
      if (Math.abs(st.v1) < 1e-9) { aV1.show(false); } if (Math.abs(st.v2) < 1e-9) aV2.show(false);
      const pt = st.m1 * st.v1 + st.m2 * st.v2, Kt = X.K(st.m1, st.v1) + X.K(st.m2, st.v2);
      chipS.set(`Σp = <b>${fmt(pt, 2)}</b> кг·м/с &nbsp; ΣK = <b>${fmt(Kt, 2)}</b> Дж`);
      setBars(pt, Kt, P.mode === 'collide' && st.hit ? Math.max(0, b0.Kb - Kt) : 0, P.mode === 'explode' && !st.hit ? P.E : 0);
    } else {
      const cs = fit.cs, p = rp(), s = rk, hh = 2.6 * cs, y = s.y, burning = s.k < p.N && s.t < p.Tb && !s.onGround || (s.k < p.N && s.t < p.Tb);
      pad.scale = [1.4 * cs, 0.2, 1.4 * cs]; pad.pos = [0, 0.1, 0];
      const yc = y + 0.2 + hh * 0.5, rad = 0.3 * cs;
      rBody.scale = [rad, hh, rad]; rBody.pos = [0, yc, 0]; rNose.scale = [rad, hh * 0.3, rad]; rNose.pos = [0, yc + hh * 0.5 + hh * 0.15, 0]; rBand.scale = [rad * 1.02, hh * 0.1, rad * 1.02]; rBand.pos = [0, yc + hh * 0.18, 0];
      fins.forEach((f, i) => { const a = (i * 2 * Math.PI) / 3 + 0.5; f.scale = [rad * 1.9, hh * 0.25, 0.07 * cs]; f.R = PL.rotEuler(0, -a, 0); f.pos = [Math.cos(a) * rad * 0.75, yc - hh * 0.38, -Math.sin(a) * rad * 0.75]; });
      const act = s.k < p.N && s.t <= p.Tb; flame.visible = act && !(s.onGround && !pred.lift); if (flame.visible) { const L = hh * (0.8 + 0.25 * Math.sin(t * 40)); flame.R = PL.rotEuler(Math.PI, 0, 0); flame.scale = [rad * 0.8, L, rad * 0.8]; flame.pos = [0, yc - hh * 0.5 - L / 2, 0]; }
      pellets.forEach((o, i) => { const q = s.pellets[i]; if (q && !q.dead) { o.visible = true; const r = 0.2 * cs * Math.cbrt((p.fuel / p.N) / 1.2); o.scale = [r, r, r]; o.pos = [((i * 7919) % 13 - 6) * 0.025 * cs, q.y + 0.2, ((i * 104729) % 11 - 5) * 0.025 * cs]; } else o.visible = false; });
      const cy = eng.cam.target[1], hd = fit.dist * 0.5, k0 = Math.floor((cy - hd) / fit.step) + 1;
      marks.forEach((m, i) => { const h_ = (k0 + i) * fit.step, on = h_ > 0 && h_ < cy + hd && i < 6; m.o.visible = m.l.visible = on; if (on) { m.o.scale = [2.4 * cs, 0.08 * cs, 0.08 * cs]; m.o.pos = [fit.xm, h_, 0]; m.l.pos = [fit.xm, h_ + 0.5 * cs, 0]; m.l.set(h_ >= 1000 ? `${fmt(h_ / 1000, 1)} км` : `${h_} м`); } });
      lR.visible = true; lR.pos = [rad * 4, yc + hh * 0.2, 0]; lR.set(`v = ${fmt(s.v, 1)} м/с`); lH.visible = y > 0.5; lH.pos = [rad * 4, yc - hh * 0.4, 0]; lH.set(`y = ${fmt(y, 0)} м`);
      chipS.set(`m = <b>${fmt(s.m, 1)}</b> кг &nbsp; v = <b>${fmt(s.v, 1)}</b> м/с &nbsp; y = <b>${fmt(s.y, 0)}</b> м`);
    }
  }

  function stepCart(d) {
    const w1 = hl(st.m1), w2 = hl(st.m2);
    if (P.mode === 'explode' && !st.hit) { st.hit = true; st.v1 = st.rel.v1; st.v2 = st.rel.v2; tc = t; hist = []; }
    if (P.mode === 'collide' && !st.hit && st.v1 > st.v2) {
      const gap = st.x2 - st.x1 - w1 - w2, tt = gap / (st.v1 - st.v2);
      if (tt <= d) { st.x1 += st.v1 * tt; st.x2 += st.v2 * tt; t += tt; const r = X.collide(st.m1, st.v1, st.m2, st.v2, P.e); st.v1 = r.v1; st.v2 = r.v2; st.hit = true; tc = t; hist = []; const rest = d - tt; st.x1 += st.v1 * rest; st.x2 += st.v2 * rest; t += rest; return; }
    }
    st.x1 += st.v1 * d; st.x2 += st.v2 * d; t += d;
    if (st.hit) { hist.push([t, st.x1, st.x2]); while (hist.length > 2 && hist[0][0] < t - 0.4) hist.shift();
      if (t - tc > 0.45 && hist.length > 5) { const a = hist[0], b = hist[hist.length - 1], dt = b[0] - a[0]; meas.v1 = (b[1] - a[1]) / dt; meas.v2 = (b[2] - a[2]) / dt; } }
  }
  function updateMeas() {
    if (P.mode === 'rocket' || meas.v1 == null) return;
    roX.set('a', fmt(meas.v1, 3) + ' м/с'); roX.set('b', fmt(meas.v2, 3) + ' м/с');
    if (P.mode === 'collide') { roX.set('c', fmt(P.m1 * meas.v1 + P.m2 * meas.v2, 3) + ' кг·м/с'); const rel = P.v1 - P.v2; roX.set('d', rel !== 0 ? fmt((meas.v2 - meas.v1) / rel, 3) : '—'); }
    else { roX.set('c', fmt(P.m1 * meas.v1 + P.m2 * meas.v2, 3) + ' кг·м/с'); roX.set('d', fmt(X.K(P.m1, meas.v1) + X.K(P.m2, meas.v2), 2) + ' Дж'); }
  }

  eng.onFrame = (dt) => {
    if (running && !ended) {
      let rem = dt * P.scale; const h = P.mode === 'rocket' ? 1 / 240 : 1 / 480;
      while (rem > 1e-12 && !ended) {
        const d = Math.min(h, rem);
        if (P.mode === 'rocket') {
          const p = rp(); X.rocketStep(p, rk, d); t = rk.t; rkMax = Math.max(rkMax, rk.y); gT += 0;
          if (vBurn == null && rk.t >= p.Tb) { vBurn = rk.v; roX.set('a', fmt(vBurn, 2) + ' м/с'); }
          roX.set('c', fmt(X.totalMomentum(rk), 2) + (p.g > 0 ? ` (−M·g·t = ${fmt(-p.m0 * p.g * rk.t, 1)})` : ' кг·м/с')); roX.set('b', fmt(rkMax, 1) + ' м');
          const mT = Math.max(p.m0 - p.fuel * Math.min(rk.t, p.Tb) / p.Tb, p.m0 - p.fuel), vTc = rk.t <= p.Tb ? p.u * Math.log(p.m0 / mT) - p.g * rk.t : X.tsiolkovsky(p) - p.g * (rk.t - p.Tb);
          if (!rk.onGround || rk.t < p.Tb) graph.push(rk.t, [rk.v, pred.lift ? vTc : 0]);
          if (rk.t > p.Tb + 0.5 && rk.onGround) ended = true; if (p.g === 0 && rk.t > p.Tb + 8) ended = true;
        } else {
          stepCart(d); if (Math.abs(st.x1) > RL + 2.5 && Math.abs(st.x2) > RL + 2.5 || t > 40) ended = true; if (P.mode === 'collide' && pred && !pred.meets && Math.abs(st.x1) > RL + 2 && Math.abs(st.x2) > RL + 2) ended = true;
        }
        rem -= d;
      }
      if (P.mode !== 'rocket') updateMeas();
      if (ended) { running = false; setBtn(); }
    }
    if (P.mode === 'rocket') { camFollow(false); const p_ = rp(), pr = rk.m * rk.v, pq = rk.pellets.reduce((a, q) => a + q.m * q.v, 0); setRBars(pr, pq, 0, p_.g > 0 ? `  (−M₀·g·t = ${fmt(-p_.m0 * p_.g * rk.t, 1)})` : ''); }
    pose(); graph.draw();
  };

  sync(); refresh(); eng.snapCamera(); eng.start();
  window.addEventListener('resize', () => refresh());
  window.__mom = { P, refresh, run() { refresh(); running = true; setBtn(); }, get st() { return st; }, get rk() { return rk; }, get meas() { return meas; }, get t() { return t; }, get done() { return ended; }, get pred() { return pred; }, get vBurn() { return vBurn; }, get rkMax() { return rkMax; } };
})();
