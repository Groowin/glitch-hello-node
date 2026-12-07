/* Тақырып: Айналмалы қозғалыс динамикасы — маховик пен жүк (M=Iε), көлбеуде домалау жарысы (I/mR²), Жуковский орындығы (L=Iω) */
(function () {
  'use strict';
  const { UI, Kit } = PL, X = PL.X_rotation, fmt = UI.fmt, G = 9.81, D2R = Math.PI / 180, rgb = PL.rgb;
  const shell = UI.shell({ title: 'Айналмалы қозғалыс динамикасы', sub: 'Инерция моменті · M = Iε · домалау · импульс моментінің сақталуы · 10-сынып' });
  const eng = UI.boot(shell, { skyTop: [0.42, 0.6, 0.84], skyBot: [0.84, 0.9, 0.95], fogK: 0.004 });
  window.__eng = eng;
  const M = Kit.meshes(eng), ground = Kit.ground(eng, M, 4000, '#7c9470'), scenery = Kit.natureAuto(eng, M, { seed: 31 });
  scenery.update(1, [0, 0, 0], { x0: -6, x1: 6, zFront: 5, zBack: -5 });
  const torusMesh = eng.mesh(PL.Geo.torus(1, 0.13, 40, 14));
  const P = { mode: 'fly', m: 0.4, ra: 4, Mf: 0.6, Rf: 0.2, h: 1.2, al: 22, mu: 0.6, w0: 1.5, rt: 0.9, scale: 1 };
  const objs = { fly: [], roll: [], stool: [] };
  const add = (mode, geo, o) => { const ob = eng.add(geo, o); objs[mode].push(ob); return ob; };
  const lab = (mode, cls) => { const l = eng.label('', [0, 0, 0], cls || 'sm'); objs[mode].push(l); return l; };
  const AXZ = PL.rotYto([0, 0, 1]);

  /* ================= 1. МАХОВИК + ЖҮК ================= */
  const postA = add('fly', M.box, { color: rgb('#8b8e93'), spec: 0.1 }), postB = add('fly', M.box, { color: rgb('#8b8e93'), spec: 0.1 });
  const axle = add('fly', M.cyl, { color: rgb('#c9ced4'), spec: 0.5, shin: 60 }), fdisk = add('fly', M.cyl, { color: rgb('#4f8cff'), spec: 0.4, shin: 40 });
  const fStripes = [0, 1].map(() => add('fly', M.box, { color: rgb('#f2f4f8'), spec: 0.1, shadow: false })), fDot = add('fly', M.sphere, { color: rgb('#d96a6a'), emis: [0.2, 0.05, 0.05], shadow: false });
  const wgt = add('fly', M.box, { color: rgb('#d96a6a'), spec: 0.4, shin: 40 }), strg = add('fly', M.box, { color: rgb('#2e3238'), shadow: false }), padF = add('fly', M.box, { color: rgb('#a88f6a'), spec: 0.05 });
  const lWg = lab('fly'), lFw = lab('fly', 'n');
  let fst = X.flyInit(), fp = null, fAxY = 2, fY0 = 1.5, fS = 0.2;
  const flyP = () => ({ m: P.m, ra: P.ra / 100, I: 0.5 * P.Mf * P.Rf * P.Rf, g: G, h: P.h });

  /* ================= 2. ДОМАЛАУ ЖАРЫСЫ ================= */
  const LS = 4.2, S0 = 0.3, SF = LS - 0.5, RB = 0.2, LANES = [-0.9, -0.3, 0.3, 0.9];
  const BODIES = [{ key: 'sphere', name: 'біртекті шар', k: 0.4, col: '#e0a33a' }, { key: 'disk', name: 'дискі', k: 0.5, col: '#4f8cff' }, { key: 'hollow', name: 'қуыс шар', k: 2 / 3, col: '#b78ae0' }, { key: 'ring', name: 'сақина', k: 1, col: '#d96a6a' }];
  const rampMesh = eng.mesh(PL.Geo.prism([[0, 0], [1, 0], [0, 1]], 1), true), ramp = eng.add(rampMesh, { color: rgb('#a88f6a'), spec: 0.05 }); objs.roll.push(ramp);
  const lanesO = LANES.map(() => add('roll', M.box, { color: rgb('#8c7a58'), shadow: false })), finish = add('roll', M.box, { color: rgb('#ffffff'), emis: [0.2, 0.2, 0.2], shadow: false }), startLn = add('roll', M.box, { color: rgb('#2f6fd8'), shadow: false });
  const bodyO = [add('roll', M.sphere, { color: rgb(BODIES[0].col), spec: 0.4, shin: 40 }), add('roll', M.cyl, { color: rgb(BODIES[1].col), spec: 0.4, shin: 40 }),
    add('roll', M.sphere, { color: rgb(BODIES[2].col), spec: 0.4, shin: 40, alpha: 0.78 }), add('roll', torusMesh, { color: rgb(BODIES[3].col), spec: 0.4, shin: 40 })];
  const marks = BODIES.map(() => add('roll', M.sphere, { color: rgb('#ffffff'), emis: [0.3, 0.3, 0.3], shadow: false })), lBody = BODIES.map(() => lab('roll'));
  let rst = null, rT = [null, null, null, null], rFin = [false, false, false, false], rTime = 0, rRun = false;
  const rp = (k) => ({ m: 1, R: RB, k, alpha: P.al * D2R, mu: P.mu, g: G });

  /* ================= 3. ЖУКОВСКИЙ ОРЫНДЫҒЫ ================= */
  const SP = { Ib: 1.8, m: 2.5, Om: 6, r0: 0.9 };
  const stBase = add('stool', M.cyl, { color: rgb('#8b8e93'), spec: 0.2 }), stPole = add('stool', M.cyl, { color: rgb('#c9ced4'), spec: 0.3 }), stSeat = add('stool', M.cyl, { color: rgb('#4f8cff'), spec: 0.3 });
  const torso = add('stool', M.cyl, { color: rgb('#d9a03a'), spec: 0.1 }), head = add('stool', M.sphere, { color: rgb('#e8c9a0'), spec: 0.1 }), nose = add('stool', M.box, { color: rgb('#c0794a'), shadow: false });
  const arm = add('stool', M.box, { color: rgb('#e8c9a0'), spec: 0.1 }), db = [0, 1].map(() => add('stool', M.sphere, { color: rgb('#2e3238'), spec: 0.5, shin: 60 })), platform = add('stool', M.cyl, { color: rgb('#a88f6a'), spec: 0.05, shadow: false });
  const lSt = lab('stool', 'n');
  let sst = null, sL0 = 0, sW0 = 0, sK0 = 0;

  /* ================= интерфейс ================= */
  const chipT = UI.chip(shell.hud, '', 'big'), chipS = UI.chip(shell.hud, '');
  const graph = UI.graph(shell.stage, { title: 'ω(t), рад/с', series: [{ name: 'модель', color: '#4f8cff' }, { name: 'теория', color: '#d9a03a' }], window: 8 });
  const pnl = shell.panel, sM = UI.section(pnl, 'Тәжірибе');
  UI.segment(sM, [['fly', 'Маховик'], ['roll', 'Домалау'], ['stool', 'Орындық']], P.mode, (k) => { P.mode = k; refresh(); });
  const gF = UI.section(pnl, 'Маховик пен жүк (Обербек)');
  UI.slider(gF, { label: 'Жүктің массасы m', min: 0.1, max: 1.5, step: 0.05, value: P.m, unit: 'кг', onInput: (v) => { P.m = v; fReset(); } });
  UI.slider(gF, { label: 'Білік радиусы r', min: 2, max: 6, step: 0.5, value: P.ra, unit: 'см', onInput: (v) => { P.ra = v; fReset(); } });
  UI.slider(gF, { label: 'Маховик массасы', min: 0.2, max: 3, step: 0.1, value: P.Mf, unit: 'кг', onInput: (v) => { P.Mf = v; fReset(); } });
  UI.slider(gF, { label: 'Маховик радиусы R', min: 0.1, max: 0.4, step: 0.01, value: P.Rf, unit: 'м', onInput: (v) => { P.Rf = v; fReset(); } });
  UI.slider(gF, { label: 'Түсу биіктігі h', min: 0.5, max: 1.6, step: 0.05, value: P.h, unit: 'м', onInput: (v) => { P.h = v; fReset(); } });
  const gR = UI.section(pnl, 'Көлбеудегі жарыс (m = 1 кг, R = 0,2 м — бәріне бірдей)');
  UI.slider(gR, { label: 'Еңіс бұрышы α', min: 5, max: 40, step: 1, value: P.al, unit: '°', onInput: (v) => { P.al = v; rReset(); } });
  UI.slider(gR, { label: 'Үйкеліс коэффициенті μ', min: 0.05, max: 1.0, step: 0.05, value: P.mu, unit: '', onInput: (v) => { P.mu = v; rReset(); } });
  const gS = UI.section(pnl, 'Жуковский орындығы');
  UI.slider(gS, { label: 'Бастапқы бұрыштық жылдамдық ω₀', min: 0.5, max: 3, step: 0.1, value: 1.5, unit: 'рад/с', onInput: (v) => { P.w0 = v; sReset(); } });
  const slRt = UI.slider(gS, { label: 'Қолдың жағдайы (гантель радиусы)', min: 0.2, max: 0.9, step: 0.01, value: P.rt, unit: 'м', onInput: (v) => { P.rt = v; } });
  UI.buttons(gS, [{ text: '✊ Қолды жию', cls: 'pri', onClick: () => { P.rt = 0.25; slRt.set(0.25); } }, { text: '🙌 Қолды жазу', onClick: () => { P.rt = 0.9; slRt.set(0.9); } }, { text: '↺ Бастапқы күй', onClick: () => sReset() }]);
  const sC = UI.section(pnl, 'Басқару'), btnGo = UI.buttons(sC, [{ id: 'go', text: '▶ Іске қосу', cls: 'pri', onClick: () => { if (P.mode === 'fly') { if (fst.landed || fst.t === 0) { fReset(); fRun = true; } else fRun = !fRun; } else if (P.mode === 'roll') { if (rFinAll() || rTime === 0) { rReset(); rRun = true; } else rRun = !rRun; } setBtn(); } }, { text: '↺ Бастапқы күй', onClick: () => { if (P.mode === 'fly') fReset(); else if (P.mode === 'roll') rReset(); else sReset(); setBtn(); } }]);
  const sp = document.createElement('div'); sp.className = 'ctl'; sp.style.marginTop = '12px'; sp.innerHTML = '<div class="row"><span>Уақыт жылдамдығы</span></div>'; sC.append(sp);
  UI.segment(sp, [[0.25, '0.25×'], [0.5, '0.5×'], [1, '1×'], [2, '2×']], 1, (k) => { P.scale = Number(k); });
  const sTF = UI.section(pnl, 'Теория (маховик)'), roTF = UI.readout(sTF, [['a', 'Инерция моменті I = ½MR²', 'кг·м²'], ['b', 'Жүктің үдеуі a', 'м/с²', true], ['c', 'Жіптің керілуі T', 'Н'], ['d', 'Жерге түсу уақыты', 'с', true], ['e', 'Жерге түсу ω', 'рад/с']]);
  const sXF = UI.section(pnl, 'Тәжірибе (маховик)'), roXF = UI.readout(sXF, [['a', 'Қазіргі ω', 'рад/с'], ['b', 'Жерге түсу уақыты', 'с', true], ['c', 'Энергия: mgx − Kт − Kайн', 'Дж']]);
  const sTR = UI.section(pnl, 'Теория (домалау)'), roTR = UI.readout(sTR, [['a', 'Шар t', 'с'], ['b', 'Дискі t', 'с'], ['c', 'Қуыс шар t', 'с'], ['d', 'Сақина t', 'с'], ['e', 'μ_min (сақина)', '']]);
  const sXR = UI.section(pnl, 'Тәжірибе (домалау)'), roXR = UI.readout(sXR, [['a', 'Шар t', 'с', true], ['b', 'Дискі t', 'с', true], ['c', 'Қуыс шар t', 'с', true], ['d', 'Сақина t', 'с', true]]);
  const sTS = UI.section(pnl, 'Теория (орындық)'), roTS = UI.readout(sTS, [['a', 'I = I_адам + 2mr²', 'кг·м²'], ['b', 'L = Iω (бастапқы)', 'кг·м²/с', true], ['c', 'Болжамды ω = L/I', 'рад/с']]);
  const sXS = UI.section(pnl, 'Тәжірибе (орындық)'), roXS = UI.readout(sXS, [['a', 'Қазіргі ω', 'рад/с', true], ['b', 'L (декарттық есеп)', 'кг·м²/с'], ['c', 'Кинетикалық энергия K', 'Дж'], ['d', 'Адам атқарған жұмыс W', 'Дж']]);
  UI.theory(pnl, 'Формулалар мен идея', `
    <p><b>Инерция моменті</b> <span class="fm">I = Σ mᵢrᵢ²</span> — айналу кезіндегі «инертті» өлшемі. Біртекті дискі <span class="fm">½mR²</span>, сақина <span class="fm">mR²</span>, шар <span class="fm">⅖mR²</span>, жұқа қабықты шар <span class="fm">⅔mR²</span>, стержень (ортасы) <span class="fm">mL²/12</span>, (ұшы) <span class="fm">mL²/3</span>. Штейнер: <span class="fm">I = I₀ + md²</span>.</p>
    <p><b>Айналу динамикасының негізгі теңдеуі:</b> <span class="fm">M = I·ε</span>. Маховик пен жүк: жүк үшін <span class="fm">ma = mg − T</span>, маховик үшін <span class="fm">Iε = T·r</span>, жіп созылмайды <span class="fm">a = ε·r</span>. Бұдан <span class="fm">a = ${UI.frac('mg', 'm + I/r²')}</span>. Энергия: <span class="fm">mgx = ½mv² + ½Iω²</span>.</p>
    <p><b>Домалау.</b> Сырғымай домалағанда <span class="fm">v = ωR</span>, толық кинетикалық энергия <span class="fm">½mv² + ½Iω²</span>, ал үдеу <span class="fm">a = ${UI.frac('g·sinα', '1 + I/(mR²)')}</span>. Массасы мен радиусы бірдей денелерден I/(mR²) аз болғаны (шар 0,4) бірінші жетеді, ең көбі (сақина 1) — соңғы. Домалау үшін үйкеліс жеткілікті болуы керек: <span class="fm">μ ≥ tgα·${UI.frac('k', '1 + k')}</span>, мұндағы k = I/(mR²). Әйтпесе дене сырғиды, үйкеліс жылу бөледі.</p>
    <p><b>Импульс моментінің сақталуы.</b> Сыртқы момент болмаса <span class="fm">L = Iω = const</span>. Орындықтағы адам қолын жисе, I кемиді, ω артады: <span class="fm">ω₂ = ω₁·I₁/I₂</span>. Кинетикалық энергия да артады (<span class="fm">K = L²/(2I)</span>), себебі қолды тартуға адам жұмыс істейді.</p>
    <p>Модельде үйкеліссіз біліктер, созылмайтын салмақсыз жіп, қатты біртекті денелер; орындықта сыртқы моменттер жоқ.</p>`);

  /* ================= маховик ================= */
  let fRun = false;
  function fReset() {
    fRun = false; fst = X.flyInit(); fp = flyP(); graph.clear(); graph.push(0, [0, 0]); setBtn();
    fS = 0.12 + 0.05 * Math.cbrt(P.m / 0.1) * 0.9; fY0 = 0.12 + fS / 2 + P.h; fAxY = fY0 + 0.32;
  }
  function poseFly() {
    const ra = fp.ra, R = P.Rf, th = fst.th, p = fp, ya = fAxY;
    postA.pos = [0, ya / 2, 0.42]; postA.scale = [0.06, ya + 0.05, 0.06]; postB.pos = [0, ya / 2, -0.42]; postB.scale = [0.06, ya + 0.05, 0.06];
    axle.R = AXZ; axle.pos = [0, ya, 0]; axle.scale = [Math.max(ra, 0.02), 0.95, Math.max(ra, 0.02)];
    fdisk.R = AXZ; fdisk.pos = [0, ya, 0]; fdisk.scale = [R, 0.1, R];
    fStripes.forEach((s, i) => { s.pos = [0, ya, 0.056]; s.scale = [2 * R * 0.96, 0.035, 0.012]; s.euler = [0, 0, -th + i * Math.PI / 2]; });
    fDot.pos = [R * 0.8 * Math.sin(th + 0.0), ya + R * 0.8 * Math.cos(th), 0.07]; fDot.scale = [0.035, 0.035, 0.035];
    const wy = fY0 - fst.x; wgt.pos = [ra, wy, 0.2]; wgt.scale = [fS, fS, fS]; padF.pos = [ra, 0.06, 0.2]; padF.scale = [0.5, 0.12, 0.5];
    const top = wy + fS / 2, len = Math.max(0.01, ya - top);
    strg.visible = !fst.landed; strg.pos = [ra, top + len / 2, 0.2]; strg.scale = [0.012, len, 0.012];
    lWg.pos = [ra + 0.35, wy + 0.1, 0.2]; lWg.set(`m = ${fmt(P.m, 2)} кг`); lFw.pos = [-R - 0.25, ya + R * 0.9, 0.1]; lFw.set(`ω = ${fmt(fst.w, 2)} рад/с`);
    const e = X.flyEnergy(p, fst), th_ = fmtTheoryFly();
    roXF.set('a', fmt(fst.w, 3)); roXF.set('b', fst.tLand == null ? '—' : fmt(fst.tLand, 3)); roXF.set('c', fst.landed ? '—' : fmt(e.Ep - e.Kt - e.Kr, 6));
    chipT.set(`t = <b>${fmt(fst.t, 2)}</b> с`); chipS.set(`v = <b>${fmt(fst.v, 2)}</b> м/с &nbsp; ω = <b>${fmt(fst.w, 2)}</b> рад/с &nbsp; x = <b>${fmt(fst.x, 2)}</b> м`);
  }
  function fmtTheoryFly() {
    const p = fp, a = X.flyAccel(p), T = X.flyTension(p), tL = Math.sqrt(2 * p.h / a);
    roTF.set('a', fmt(p.I, 4)); roTF.set('b', fmt(a, 3)); roTF.set('c', fmt(T, 3)); roTF.set('d', fmt(tL, 3)); roTF.set('e', fmt(a * tL / p.ra, 2)); return { a, tL };
  }

  /* ================= домалау ================= */
  function rReset() {
    rRun = false; rTime = 0; rT = [null, null, null, null]; rFin = [false, false, false, false];
    rst = BODIES.map((b) => ({ p: rp(b.k), s: X.rollInit(0, 0), pr: X.rollTheory(rp(b.k), SF - S0) })); sc.set(S0); setBtn();
    graph.clear();
  }
  const rFinAll = () => rFin.every(Boolean);
  const sc = { s: S0, set(v) { this.s = v; } };
  function poseRoll(dt) {
    const al = P.al * D2R, d = [Math.cos(al), -Math.sin(al)], n = [Math.sin(al), Math.cos(al)], A = [-LS / 2 * Math.cos(al), LS * Math.sin(al) + 0.05], B = [A[0] + LS * d[0], A[1] + LS * d[1]];
    eng.updateMesh(rampMesh, PL.Geo.prism([[A[0], 0], [B[0] + 0.0, 0], [A[0], A[1]]].map((q, i) => i === 1 ? [B[0], 0] : q), 2.5)); ramp.pos = [0, 0, 0]; ramp.scale = [1, 1, 1];
    const on = (s, z, off) => [A[0] + s * d[0] + off * n[0], A[1] + s * d[1] + off * n[1], z];
    lanesO.forEach((l, i) => { const c = on(LS / 2, LANES[i], 0.003); l.pos = c; l.scale = [LS, 0.006, 0.46]; l.euler = [0, 0, -al]; });
    const f = on(SF, 0, 0.006); finish.pos = f; finish.scale = [0.05, 0.008, 2.3]; finish.euler = [0, 0, -al]; const st0 = on(S0, 0, 0.006); startLn.pos = st0; startLn.scale = [0.04, 0.008, 2.3]; startLn.euler = [0, 0, -al];
    if (rRun && dt > 0) {
      let rem = dt; const h = 0.0005;
      while (rem > 1e-12 && !rFinAll()) {
        const step = Math.min(h, rem); rTime += step;
        rst.forEach((b, i) => { if (rFin[i]) return; const s0 = b.s.s; X.rollStep(b.p, b.s, step); if (b.s.s >= SF - S0) { const fr = (SF - S0 - s0) / (b.s.s - s0); rT[i] = rTime - step + fr * step; rFin[i] = true; } });
        rem -= step;
      }
      if (rFinAll()) { rRun = false; setBtn(); }
    }
    BODIES.forEach((b, i) => {
      const s = rst[i].s, th = s.th, C = on(S0 + Math.min(s.s, SF - S0), LANES[i], RB + 0.006), o = bodyO[i];
      if (i === 0 || i === 2) { o.pos = C; o.scale = [RB, RB, RB]; } else if (i === 1) { o.R = AXZ; o.pos = C; o.scale = [RB, 0.3, RB]; } else { o.R = AXZ; o.pos = C; o.scale = [RB * 0.87, RB * 0.87, RB * 0.87]; }
      const ang = Math.PI / 2 - th - 0.0, mr = i === 3 ? RB * 0.87 : RB; marks[i].pos = [C[0] + mr * Math.cos(ang), C[1] + mr * Math.sin(ang), C[2] + (i === 1 ? 0.16 : i === 3 ? 0.0 : 0.0)]; marks[i].scale = [0.035, 0.035, 0.035];
      lBody[i].pos = [C[0] + 0.0, C[1] + RB + 0.25 + i * 0.22, C[2]]; lBody[i].set(`${b.name}${rT[i] != null ? ` · ${fmt(rT[i], 2)} с` : ''}`);
    });
    const names = ['a', 'b', 'c', 'd'];
    rst.forEach((b, i) => { roTR.set(names[i], rolls(b) ? fmt(b.pr.t, 3) : fmt(b.pr.t, 3) + ' (сырғиды)'); roXR.set(names[i], rT[i] == null ? '—' : fmt(rT[i], 3)); });
    roTR.set('e', fmt(Math.tan(P.al * D2R) * 0.5, 3));
    const lead = rst.reduce((m, b) => Math.max(m, b.s.s), 0);
    chipT.set(`t = <b>${fmt(rTime, 2)}</b> с`); chipS.set(`α = <b>${fmt(P.al, 0)}</b>° · μ = <b>${fmt(P.mu, 2)}</b> · жол ${fmt(lead, 2)} м`);
  }
  const rolls = (b) => b.pr.rolls;

  /* ================= орындық ================= */
  function sReset() { sst = X.stoolInit({ ...SP, w0: P.w0 }); sL0 = X.stoolLcart({ ...SP, w0: P.w0 }, sst); sK0 = X.stoolK({ ...SP, w0: P.w0 }, sst); graph.clear(); graph.push(0, [P.w0, P.w0]); }
  const spp = () => ({ ...SP, w0: P.w0 });
  function poseStool(dt) {
    const p = spp();
    if (dt > 0) { let rem = dt; while (rem > 1e-12) { const h = Math.min(0.002, rem); X.stoolStep(p, sst, h, P.rt); rem -= h; } }
    const r = sst.r, phi = sst.phi, yA = 1.25;
    platform.pos = [0, 0.02, 0]; platform.scale = [1.6, 0.04, 1.6]; stBase.pos = [0, 0.09, 0]; stBase.scale = [0.4, 0.1, 0.4]; stPole.pos = [0, 0.3, 0]; stPole.scale = [0.05, 0.5, 0.05]; stSeat.pos = [0, 0.58, 0]; stSeat.scale = [0.3, 0.08, 0.3];
    torso.pos = [0, 0.95, 0]; torso.scale = [0.2, 0.62, 0.2]; head.pos = [0, 1.43, 0]; head.scale = [0.13, 0.13, 0.13];
    nose.pos = [0.14 * Math.cos(phi + Math.PI / 2 * 0 + Math.PI / 2), 1.43, -0.14 * Math.sin(phi + Math.PI / 2)]; nose.scale = [0.04, 0.04, 0.04];
    arm.pos = [0, yA, 0]; arm.scale = [2 * r, 0.07, 0.07]; arm.euler = [0, phi, 0];
    db.forEach((o, i) => { const sg = i ? -1 : 1; o.pos = [sg * r * Math.cos(phi), yA, -sg * r * Math.sin(phi)]; o.scale = [0.1, 0.1, 0.1]; });
    lSt.pos = [r * Math.cos(phi) + 0.15, yA + 0.2, -r * Math.sin(phi)]; lSt.set(`r = ${fmt(r, 2)} м`);
    const I = X.stoolI(p, r), L0 = sL0, Lc = X.stoolLcart(p, sst), K = X.stoolK(p, sst);
    roTS.set('a', fmt(I, 3)); roTS.set('b', fmt(L0, 3)); roTS.set('c', fmt(L0 / I, 3));
    roXS.set('a', fmt(sst.w, 3)); roXS.set('b', fmt(Lc, 4)); roXS.set('c', fmt(K, 2)); roXS.set('d', fmt(sst.W, 2));
    graph.push(sst.t, [sst.w, L0 / I]);
    chipT.set(`ω = <b>${fmt(sst.w, 2)}</b> рад/с`); chipS.set(`L = <b>${fmt(Lc, 3)}</b> кг·м²/с (тұрақты) · I = <b>${fmt(I, 2)}</b> кг·м²`);
  }

  /* ================= жалпы ================= */
  function setBtn() { btnGo.go.textContent = (P.mode === 'fly' ? fRun : rRun) ? '⏸ Тоқтату' : '▶ Іске қосу'; }
  function frame(cx, cy, halfW, halfH, yaw, pitch) {
    const asp = (eng.cssW || 900) / (eng.cssH || 600), tf = Math.tan(eng.fov / 2), dd = Math.max(halfW / (tf * Math.min(asp, 1.4)), halfH / tf);
    eng.flyTo([cx, cy, 0], dd, yaw, pitch);
  }
  function refresh() {
    ['fly', 'roll', 'stool'].forEach((k) => objs[k].forEach((o) => { o.visible = k === P.mode; }));
    const f = P.mode === 'fly', r = P.mode === 'roll', s = P.mode === 'stool';
    gF.style.display = sTF.style.display = sXF.style.display = f ? '' : 'none';
    gR.style.display = sTR.style.display = sXR.style.display = r ? '' : 'none';
    gS.style.display = sTS.style.display = sXS.style.display = s ? '' : 'none';
    sC.style.display = s ? 'none' : '';
    graph.box.style.display = f || s ? '' : 'none';
    graph.box.querySelector('.gt b').textContent = f ? 'ω(t), рад/с' : 'ω(t), рад/с · L/I';
    graph.clear();
    if (f) { fReset(); frame(0.2, fAxY * 0.55, 1.5, 1.45, 0.14, 0.1); }
    if (r) { rReset(); const al = P.al * D2R; frame(0, LS * Math.sin(al) * 0.5 + 0.2, 3.0, 1.9, 0.3, 0.5); }
    if (s) { sReset(); frame(0, 0.9, 1.5, 1.3, 0.2, 0.6); }
    setBtn(); eng.snapCamera();
  }
  eng.onFrame = (dt) => {
    const d = Math.min(dt, 0.1) * P.scale;
    if (P.mode === 'fly') {
      if (fRun) { X.flyStep(fp, fst, d); const a = X.flyAccel(fp); graph.push(fst.t, [fst.w, fst.landed ? fst.w : a / fp.ra * fst.t]); if (fst.landed && fst.t > fst.tLand + 1.5) { fRun = false; setBtn(); } }
      poseFly();
    } else if (P.mode === 'roll') poseRoll(d); else poseStool(d);
    graph.draw();
    eng.shadowCenter = [0, 1, 0]; eng.shadowRadius = 9;
  };
  window.__rot = { P, get fst() { return fst; }, get rst() { return rst; }, get rT() { return rT; }, get sst() { return sst; }, get sL0() { return sL0; }, setMode(m) { P.mode = m; refresh(); }, runFly() { fReset(); fRun = true; setBtn(); }, runRoll() { rReset(); rRun = true; setBtn(); }, refresh, sReset };
  refresh(); eng.start();
})();
