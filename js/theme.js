/* Көзге жайлы тақырып: «кеш» (жұмсақ қараңғы) және «күн» (жылы қағаз). Таңдау сақталады. */
(function () {
  'use strict';
  const G = (window.PL = window.PL || {}), KEY = 'physlab-theme', cbs = [];
  let cur = 'dark';
  try { const s = localStorage.getItem(KEY); if (s === 'light' || s === 'dark') cur = s; else if (window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches) cur = 'light'; } catch (e) { /* сақтау қолжетімсіз */ }
  document.documentElement.setAttribute('data-theme', cur);
  G.Theme = {
    get: () => cur,
    set(t) { cur = t; document.documentElement.setAttribute('data-theme', t); try { localStorage.setItem(KEY, t); } catch (e) { /* ештеңе */ } cbs.forEach((f) => f(t)); },
    toggle() { G.Theme.set(cur === 'dark' ? 'light' : 'dark'); },
    on(f) { cbs.push(f); },
    button() {
      const b = document.createElement('button'); b.className = 'themebtn'; b.type = 'button';
      const upd = () => { b.textContent = cur === 'dark' ? '☀ Күн' : '☾ Кеш'; b.title = 'Көрініс тақырыбын ауыстыру'; };
      upd(); b.addEventListener('click', () => { G.Theme.toggle(); }); cbs.push(upd); return b;
    },
    css: (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim(),
  };
})();
