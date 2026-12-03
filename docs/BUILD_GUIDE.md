# PhysLab 3D: тақырып құрастыру нұсқаулығы

Мақсат: оқулықтағы әр тақырыпқа **физикасы дәл** және **көзге жайлы** интерактивті 3D бет жасау. Үлгі бет: `topic/dynamics.html` + `js/topics/dynamics.js` (қарапайым), `topic/oscillations.html` (серіппе/маятник), `topic/projectile.html`.

## Құрылым (классикалық скрипттер, `window.PL` аттар кеңістігі, құрастыру жоқ, `file://` жұмыс істейді)

Бет: `topic/<slug>.html` — `topic/dynamics.html` көшірмесі, тек `<title>` және соңғы `<script src="../js/topics/<slug>.js">` өзгереді. Физика ядросы бөлек файлда болса, оны `js/topics/<slug>.js`-тен **бұрын** қосыңыз: `<script src="../js/physics/<slug>.js">`.

Файлдар (тек өзіңіздің файлдарыңызды жасаңыз!):
- `topic/<slug>.html`
- `js/topics/<slug>.js` — сахна, UI, анимация
- `js/physics/<slug>.js` — таза физика (DOM-сыз, Node-та тестіленеді). Экспорт: `PL.X_<slug_with_underscores> = {...}` (браузер) және `module.exports` (Node). Мысалы `js/physics.js`-тің соңындағы UMD үлгісін қараңыз.
- `tests/<slug>.test.js` — Node тесті, `node tests/<slug>.test.js` нөлдік емес код қайтарады, егер қате болса.

**Ортақ файлдарды өзгертпеңіз:** `js/engine.js`, `js/kit.js`, `js/ui.js`, `js/physics.js`, `js/theme.js`, `css/style.css`, `index.html`, `data/*`. Басқа агенттер параллель жұмыс істеп жатыр. Егер ортақ кітапханада қате немесе жетіспейтін мүмкіндік көрсеңіз, өз файлыңызда айналып өтіп, соңғы есепте жазыңыз. Кәдімгі CSS қажет болса, беттің `<style>` блогына жазыңыз.

## Қозғалтқыш пен UI API (қысқаша; толық мысал үшін `js/topics/*.js` оқыңыз)

```js
const { Phys, UI, V, Kit } = PL, fmt = UI.fmt;
const shell = UI.shell({ title, sub, prev, next });          // {root, stage, canvas, overlay, hud, tools, panel}
const eng = UI.boot(shell, { skyTop:[r,g,b], skyBot:[r,g,b], fogK:0.004 });   // sRGB 0..1; жұмсақ, қанықтығы төмен
const M = Kit.meshes(eng);                                    // M.box, M.sphere, M.cyl, M.cone (бірлік өлшем)
const obj = eng.add(M.box, { color: PL.rgb('#hex'), spec, shin, emis, alpha, shadow, grid, pos, scale });
// obj.pos, obj.scale=[x,y,z], obj.R (3x3 col-major) немесе obj.euler, obj.color (сызықтық), obj.alpha, obj.visible
eng.mesh(geo, dynamic), eng.updateMesh(m, geo)  // geo = {pos:Float32Array, nor:Float32Array, idx:Uint32Array}
PL.Geo.{box, sphere, cylinder(rTop,rBot,h,seg,caps), plane, torus, prism(poly,depth), tube(pts,r,seg)}
eng.label(text, pos3, cls) -> {el,pos,visible,set(t)}          // 3D→DOM белгі
eng.flyTo(target, dist, yaw, pitch); eng.snapCamera(); eng.start(); eng.onFrame = (dt) => {...};
eng.cssW, eng.cssH, eng.fov, eng.shadowCenter, eng.shadowRadius
Kit.arrow(eng, M, hex) -> {set(from, vec, r), show(v)};  Kit.trail(eng, hex, alpha, emisK) -> obj.setPoints(pts, r, seg)
Kit.ground(eng, M, size, hex) -> тор еден;  Kit.nature(eng, M, {seed, center, scale, clear:{x0,x1,zFront,zBack}}) / Kit.natureAuto
Kit.room(eng, M, {w,h,zBack}).layout(w,h,zBack,windowX);  Kit.space(eng, M, {seed,count,radius})
UI.section(panel,'Атауы'), UI.slider(sec,{label,min,max,step,value,unit,onInput}), UI.segment(parent, [[key,label],...], cur, cb),
UI.toggle(sec,label,val,cb), UI.buttons(sec,[{text,cls:'pri',onClick,id}]) (-> оларға қол жеткізу btn.<id>), UI.readout(sec,[[key,label,unit,hl]]) -> {set(key,txt)},
UI.theory(panel,'Тақырып', html) (формулалар: <span class="fm">…</span>, UI.frac('жоғары','төмен')), UI.note(sec,html), UI.legend(sec,[[hex,text]]),
UI.chip(hud,html,cls) -> {set,cls,el}, UI.graph(stage,{title,series:[{name,color}],window,yUnit}) -> {push(t,[y..]), clear(), draw(), box}
```

Алда кездескен қателер: үлкен 2 үшбұрышты жазықтық жақын камерада бұзылады (Kit.ground тығыз торлы); негізгі кадр буферінің тереңдігі әр кадрда тазаланады (түзетілген). `Math.abs(null)` мәнді графикте `null` аралықты үзеді.

## Дизайн талаптары (көзге жайлы + дәл)

1. **Айнала сахна міндетті.** Фон бос қара/ақ болмасын: сыртқы тақырып → `Kit.nature`; бөлме/зертхана → `Kit.room` + еден; ғарыш/микроәлем → `Kit.space` және қою көк аспан. Фон тартымды, бірақ **назарды бөлмейді**: төмен контраст, ауа тұманы (fogK), ағаштар/заттар негізгі нысаннан кіші және алыс.
2. **Түстер:** қаныққан неон, таза ақ (#fff) және таза қара (#000) жоқ. Негізгі нысандарға ыңғайлы жұмсақ түстер (көк `#4f8cff`, сары `#e0a33a`, жасыл `#7fb07a`, қызыл `#d96a6a`). Жарқыраған (`emis`) тек шынайы жарық көздері үшін (шам, жұлдыз, ыстық жіп), және әлсіз.
3. **Екі тақырып:** беттер `PL.Theme` («Күн»/«Кеш») екеуінде де оқылуы тиіс. Мәтін/панель түстері тек CSS айнымалылары арқылы (`var(--txt)`, `var(--mut)`, `var(--acc)`…). Жеке `<canvas>`-қа сурет салсаңыз, түсті `PL.Theme.css('--txt')` арқылы алыңыз және `PL.Theme.on(cb)` арқылы қайта сызыңыз.
4. **Анимация жұмсақ:** секіру, жыпылықтау, жылдам стробоскоп жоқ. `eng.onFrame(dt)` ішінде физика қадамы `dt`-ге тәуелді, нақты уақыт сақталады; уақыт жылдамдығы сегменті (0.25×–2×) болсын.
5. **Белгілер:** қысқа, қазақша, бірлікпен (`F = 12.3 Н`). Басқару панелінде параметрлер, нәтиже «Теория» және «Тәжірибе» бағандары, «Формулалар мен идея» (`UI.theory`) бөлімі.
6. **Мобильді:** 390 px енінде бет қолданылатын болуы тиіс (CSS бар, камера фреймдеу `eng.cssW/cssH` аспектісін ескеру керек).
7. **Қазақ тілі:** барлық мәтін қазақша, физикалық белгілер халықаралық (F, m, v…). Оқулық сілтемелерін `sub`-та көрсетіңіз (мысалы «9-сынып §10–17»), параграф нөмірлері `data/topics.json` ішіндегі `refs`.

## Физикалық дәлдік (ең маңыздысы)

- Модель физикасы **таза физика модулінде** және теориялық формуламен салыстыру тесттерімен расталады. Тест тавтологиялық болмасын (код өзін өзі тексермесін): аналитикалық шешім, сақталу заңы (энергия, импульс, заряд), шектік жағдай, өлшемдік тексеру.
- Сандық интеграцияда тұрақты әдіс (RK4 немесе дәл қадам, симплектикалық Верле/лягушка, қажет болса); қадам `dt` кадр жиілігіне тәуелді емес (суб-қадамдар).
- Көрінетін шамаларды (оқулық мәндерін) нақты бірліктермен көрсетіңіз. Көрнекілік үшін масштабтау/әсірелеу қажет болса (мысалы, атом үлкейтілген, жарық жылдамдығы баяулатылған), бетте анық жазыңыз («масштаб 10⁻¹⁰ м → 1 м»).
- Жасалған жуықтауларды «Формулалар мен идея» бөлімінде ашық айтыңыз. Нақты физикаға қайшы «әдемі» нәрсені жасамаңыз.
- Қайшылықты немесе оқулықпен келіспейтін жерді тауып қалсаңыз, оны қайта-қайта жасырмай, аяқтау есебінде жазыңыз.

## Тексеру тәртібі (міндетті)

1. `node tests/<slug>.test.js` — барлығы өтеді.
2. Қателерсіз іске қосу және скриншот: `python3 /home/claude/work/shot.py <url> <out.png> "<js>" [w] [h]` (`file:///home/claude/glitch-hello-node/topic/<slug>.html`; 4-ші аргумент — бетте орындалатын JS өрнегі, нәтижесі `RESULT:` ретінде басылады; кеңейтілген `window.__xxx` объектісін тестілеуге ашыңыз). Скриншотты `Read` құралымен **өзіңіз қараңыз**. Шығу жолын `/home/claude/work/shots/<slug>_*.png` етіңіз.
3. Екі тақырыпта (`PL.Theme.set('light'|'dark')`), әр режимде кем дегенде бір күйде (мысалы алғашқы және анимация ортасы), және 390×800 өлшемінде көріңіз.
4. Беттегі сандық көрсеткіштерді теориямен салыстырыңыз (`evaluate` арқылы): сахнадағы өлшенген шама ↔ формула.
5. Консольде `[error]`/`pageerror` жоқ екенін тексеріңіз (shot.py `LOGS`-ты басады; «GPU stall due to ReadPixels» ескертулері зиянсыз).
6. Көргенде сахнаның көзге ауыр немесе шатасатын жерін түзетіңіз (тым ашық, тым кіші, белгілер бір-бірін жауып тұр, нысан кадрдан тыс).

Git-ке **commit жасамаңыз** және push жасамаңыз: оны бас агент жасайды.
