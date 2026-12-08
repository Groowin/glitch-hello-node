/* PhysLab 3D — интерфейс құрамдастары */
(function (G) {
  'use strict';
  const PL = (G.PL = G.PL || {});
  const $ = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const fmt = (v, d = 2) => (Number.isFinite(v) ? v.toFixed(d).replace('-0.00', '0.00') : '—');
  const UI = (PL.UI = { fmt });

  UI.frac = (n, d) => `<span class="frac"><span>${n}</span><span>${d}</span></span>`;

  /* Бет қаңқасы: жоғарғы жолақ, сахна (canvas), оң жақ панель */
  UI.shell = function ({ title, sub, prev, next }) {
    const root = document.getElementById('app');
    root.className = 'app';
    root.innerHTML = '';
    const top = $('header', 'top');
    top.innerHTML = `<a class="back" href="../index.html">← Тақырыптар</a><h1>${title}</h1><span class="sub">${sub || ''}</span><span class="sp"></span><span class="nav">${prev ? `<a href="${prev.href}">← ${prev.t}</a>` : ''}${next ? `<a href="${next.href}">${next.t} →</a>` : ''}</span>`;
    if (PL.Theme) top.append(PL.Theme.button());
    const stage = $('div', 'stage');
    const canvas = $('canvas'); const overlay = $('div', 'overlay'); const hud = $('div', 'hud');
    const tools = $('div', 'tools'); const togp = $('button', 'togp', '⚙ Параметрлер');
    stage.append(canvas, overlay, hud, tools, togp);
    const panel = $('aside', 'panel');
    root.append(top, stage, panel);
    togp.onclick = () => root.classList.toggle('collapsed');
    return { root, stage, canvas, overlay, hud, tools, panel };
  };

  UI.section = (parent, title) => { const s = $('section', 'sec'); if (title) s.append($('h3', '', title)); parent.append(s); return s; };

  UI.slider = function (parent, { label, min, max, step = 1, value, unit = '', digits, onInput }) {
    const d = digits != null ? digits : Math.max(0, (String(step).split('.')[1] || '').length);
    const wrap = $('div', 'ctl'), row = $('div', 'row'), out = $('output'), lab = $('span', '', label);
    const inp = $('input'); inp.type = 'range'; inp.min = min; inp.max = max; inp.step = step; inp.value = value;
    row.append(lab, out); wrap.append(row, inp); parent.append(wrap);
    const paint = () => { out.textContent = Number(inp.value).toFixed(d) + (unit ? ' ' + unit : ''); inp.style.setProperty('--p', ((inp.value - min) / (max - min)) * 100 + '%'); };
    inp.addEventListener('input', () => { paint(); onInput && onInput(Number(inp.value)); });
    paint();
    return { get: () => Number(inp.value), set(v, silent) { inp.value = v; paint(); if (!silent) onInput && onInput(Number(inp.value)); }, el: wrap };
  };

  UI.segment = function (parent, items, value, onChange) {
    const seg = $('div', 'seg'); let cur = value;
    const btns = items.map(([k, t]) => { const b = $('button', k === cur ? 'on' : '', t); b.onclick = () => set(k); seg.append(b); return [k, b]; });
    function set(k, silent) { cur = k; btns.forEach(([kk, b]) => b.classList.toggle('on', kk === k)); if (!silent) onChange && onChange(k); }
    parent.append(seg); return { set, get: () => cur };
  };

  UI.toggle = function (parent, label, value, onChange) {
    const l = $('label', 'chk'), c = $('input'); c.type = 'checkbox'; c.checked = value; l.append(c, $('span', '', label));
    c.onchange = () => onChange && onChange(c.checked); parent.append(l);
    return { get: () => c.checked, set(v) { c.checked = v; onChange && onChange(v); } };
  };

  UI.buttons = function (parent, defs) {
    const row = $('div', 'btns'); const out = {};
    defs.forEach(({ id, text, cls, onClick }) => { const b = $('button', 'btn ' + (cls || ''), text); b.onclick = () => onClick(b); row.append(b); if (id) out[id] = b; });
    parent.append(row); return out;
  };

  /* Нәтижелер кестесі: rows = [[key,label,unit,highlight?]] */
  UI.readout = function (parent, rows) {
    const t = $('table', 'ro'), cells = {};
    rows.forEach(([k, label, unit, hl]) => {
      const tr = $('tr', hl ? 'hl' : ''); const td1 = $('td', '', label), td2 = $('td'); const v = $('span', '', '—'); td2.append(v);
      if (unit) td2.append($('span', 'u', unit)); tr.append(td1, td2); t.append(tr); cells[k] = v;
    });
    parent.append(t); return { set(k, text) { if (cells[k]) cells[k].textContent = text; }, cells };
  };

  UI.theory = function (parent, summary, html) { const d = $('details', 'theory'); d.innerHTML = `<summary>${summary}</summary>${html}`; parent.append(d); return d; };
  UI.note = (parent, html) => { const n = $('div', 'note', html); parent.append(n); return n; };
  UI.legend = (parent, items) => { const l = $('div', 'legend'); items.forEach(([c, t]) => l.append($('span', '', `<i style="background:${c}"></i>${t}`))); parent.append(l); };

  UI.chip = (hud, html, cls = '') => { const c = $('div', 'chip ' + cls, html); hud.append(c); return { el: c, set(h) { if (c._h !== h) { c.innerHTML = h; c._h = h; } }, cls(k) { c.className = 'chip ' + k; } }; };

  /* Уақыттық график (2D canvas). series: [{name,color}] */
  const shade = (hex) => { const n = parseInt(hex.slice(1), 16), f = 0.68; return `rgb(${Math.round(((n >> 16) & 255) * f)},${Math.round(((n >> 8) & 255) * f)},${Math.round((n & 255) * f)})`; };
  UI.graph = function (stage, { title, w = 330, h = 140, window: win = 8, yUnit = '', series }) {
    const box = $('div', 'graphbox'); const gt = $('div', 'gt', `<b style="color:var(--txt)">${title}</b>` + series.map((s) => `<span><i style="background:${s.color}"></i>${s.name}</span>`).join(''));
    const cv = $('canvas'); const dpr = Math.min(window.devicePixelRatio || 1, 2); cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px';
    box.append(gt, cv); stage.append(box); const c = cv.getContext('2d'); c.scale(dpr, dpr);
    let data = series.map(() => []), ymax = 1e-6, tNow = 0;
    function draw() {
      c.clearRect(0, 0, w, h); const L = 34, R = 6, T = 6, B = 16, pw = w - L - R, ph = h - T - B;
      c.strokeStyle = PL.Theme.css('--line'); c.fillStyle = PL.Theme.css('--mut'); c.font = '10px system-ui'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(L, T + ph / 2); c.lineTo(L + pw, T + ph / 2); c.stroke();
      c.beginPath(); c.moveTo(L, T); c.lineTo(L, T + ph); c.stroke();
      c.textAlign = 'right'; c.fillText('+' + ymax.toPrecision(2), L - 3, T + 8); c.fillText('−' + ymax.toPrecision(2), L - 3, T + ph); c.fillText('0', L - 3, T + ph / 2 + 3);
      c.textAlign = 'left'; const t0 = Math.max(0, tNow - win); const ft = (v) => (win < 1 ? v.toFixed(3) : win < 10 ? v.toFixed(1) : v.toFixed(0)); c.fillText(ft(t0) + ' с', L, h - 3); c.textAlign = 'right'; c.fillText(ft(tNow) + ' с ' + yUnit, w - R, h - 3);
      series.forEach((s, i) => {
        c.strokeStyle = PL.Theme.get() === 'light' ? shade(s.color) : s.color; c.lineWidth = 1.8; c.beginPath(); let first = true;
        for (const [t, y] of data[i]) { if (t < t0) continue; if (y == null) { first = true; continue; } const px = L + ((t - t0) / win) * pw, py = T + ph / 2 - (y / ymax) * (ph / 2); if (first) { c.moveTo(px, py); first = false; } else c.lineTo(px, py); }
        c.stroke();
      });
    }
    return {
      push(t, ys) { tNow = t; ys.forEach((y, i) => { data[i].push([t, y]); if (data[i].length > 4000) data[i].shift(); if (Math.abs(y) > ymax) ymax = Math.abs(y) * 1.1; }); },
      clear() { data = series.map(() => []); ymax = 1e-6; tNow = 0; draw(); }, setWindow(w) { win = w; }, draw, box,
    };
  };

  /* Сахнаны іске қосу: қозғалтқыш + орбита және т.б. */
  UI.boot = function (shell, opts) {
    try { const eng = new PL.Engine(shell.canvas, opts); return eng; }
    catch (e) { shell.stage.innerHTML = `<div style="padding:40px;max-width:520px;margin:auto;color:var(--acc2)">3D көрсету үшін WebGL2 қажет. Браузеріңізді жаңартыңыз (Chrome, Edge, Firefox, Safari 15+).<br><br><small>${e.message}</small></div>`; throw e; }
  };

  /* Ортақ материалдар */
  PL.mats = {
    ground: { color: PL.rgb ? PL.rgb('#8c9a8a') : [0.4, 0.5, 0.4], spec: 0.05, shin: 8, grid: 1 },
  };
})(typeof window !== 'undefined' ? window : globalThis);
