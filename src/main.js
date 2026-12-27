import '@fontsource/chakra-petch/thai-600.css'; import '@fontsource/chakra-petch/latin-500.css'; import '@fontsource/chakra-petch/latin-600.css'; import '@fontsource/chakra-petch/latin-700.css'; import '@fontsource/chakra-petch/thai-700.css';
import '@fontsource/ibm-plex-sans-thai/thai-400.css'; import '@fontsource/ibm-plex-sans-thai/thai-500.css'; import '@fontsource/ibm-plex-sans-thai/thai-600.css'; import '@fontsource/ibm-plex-sans-thai/latin-400.css'; import '@fontsource/ibm-plex-sans-thai/latin-500.css'; import '@fontsource/ibm-plex-sans-thai/latin-600.css';
import './style.css';
import * as THREE from 'three';
import { createElement as icon, PcCase, Cpu, CircuitBoard, MemoryStick, Gpu, Droplets, Fan, PlugZap, HardDrive, Cable, Lightbulb, Image as Img, Power, RotateCw, Expand, PanelRightOpen, Camera, Share2, Shuffle, ListChecks, Sparkles, Wrench, Monitor, Mouse, Keyboard, RectangleHorizontal, Table2, X, ChevronDown, Laptop, Palette, Layers, Microchip, Trophy, Heart, AppWindow } from 'lucide';
import { Files } from './os/files.js';
import { osSpec } from './os/spec.js';
import { WinScreen } from './os/screen.js';
import { Desktop } from './os/desktop.js';
import { Engine } from './core/engine.js';
import { PC } from './parts/pc.js';
import { Setup } from './parts/setup.js';
import { Unit } from './parts/unit.js';
import { LIFT } from './parts/keyboard.js';
import { setZone, sampleZone } from './core/led.js';
import { setLcd } from './core/lcd.js';
import { load, save as store, fix, sanitize, encode, power, zoneOf, PRESETS, applyPreset, randomBuild, ZONE_IDS, MODES3 } from './state.js';
import { CATS, groupsOf, PANELS, summary } from './ui/panels.js';
import { Tags } from './ui/tags.js';
import { Typing } from './ui/typing.js';
import { Board } from './ui/board.js';
import { drawCard, drawCover, cleanBy, SIZES, BY_MAX } from './ui/card.js';
import { KeySound, voiceOf, lapVoice } from './core/keysound.js';
import { kbSpec } from './parts/kb-layout.js';
import { LAPTOPS, byId } from './data/index.js';
import { h, row, seg } from './ui/dom.js';

const $ = (s) => document.querySelector(s), ic = (i, z = 20) => icon(i, { width: z, height: z, 'stroke-width': 1.7, 'aria-hidden': 'true' });
const ICONS = { custom: Wrench, monitor: Monitor, keyboard: Keyboard, mouse: Mouse, pad: RectangleHorizontal, desk: Table2, case: PcCase, cpu: Cpu, board: CircuitBoard, ram: MemoryStick, gpu: Gpu, cooler: Droplets, fans: Fan, psu: PlugZap, ssd: HardDrive, cables: Cable, rgb: Lightbulb, scene: Img, lapmodel: Laptop, lapspec: Microchip, lapbody: Palette, lapkeys: Keyboard, inside: Layers };
const ON_DESK = ['monitor', 'keyboard', 'mouse', 'pad', 'desk', 'lapmodel'];
let S = load(), cat = 'custom', panelOpen = true, sceneKey = '', deskKey = '', img = { scene: null, lcd: null, screen: null }, panelsOff = false, brush = null, typing = null, engine, pc, unit, setup; const sound = new KeySound();
if (S.scene.id === 'photo') S.scene.id = 'studio';
/* ตอนดูโปรไฟล์คนอื่น เก็บชุดของผู้ใช้ไว้ที่นี่ และไม่บันทึกทับ */
let mine = null; const save = (s) => { if (!mine) store(s); };
/* รับชุดจากลิงก์แชร์แล้วล้างออกจากที่อยู่เว็บ เพื่อให้โหลดซ้ำแล้วได้ชุดที่แก้ล่าสุด */
if (location.hash.startsWith('#b=')) { store(S); history.replaceState(null, '', location.pathname + location.search); }

const wait = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
let busy = false, again = null;
async function sync(prev, opt = {}) {
  if (busy) { again = opt; return; } busy = true;
  try {
    for (const z of ZONE_IDS) setZone(z, zoneOf(S, z));
    setLcd({ mode: S.cooler.lcd, text: S.cooler.text, a: S.rgb.all.a, b: S.rgb.all.b, img: img.lcd });
    if (!opt.live) {
      if (engine.qn !== S.view.quality) engine.setQuality(S.view.quality); if (engine.cap !== S.view.fps) engine.setFps(S.view.fps);
      const bench = S.mode !== 'pc', deskOn = S.setup.on || bench, k = JSON.stringify([S.mode, S.scene.id, deskOn, S.scene.id === 'color' && S.scene.color, S.scene.id === 'photo' && img.scene?.width + '' + (img.n || 0)]), first = !sceneKey, move = k !== sceneKey, fade = move && !(S.scene.id === 'color' && sceneKey.startsWith(JSON.stringify([S.mode, 'color', deskOn]).slice(0, -1)));
      if (fade) { $('#fade').className = 'on'; await new Promise((r) => setTimeout(r, first ? 0 : 180)); }
      const cs = pc.P?.case.id, u = S.setup, dk = JSON.stringify([S.mode, bench && [S.lap.id, S.lap.stand], u.on, u.spot, u.count, u.monitor, u.desk, u.deskW, u.padSize, S.kb.on, S.kb.id, S.kb.layout, S.kb.rest]), onNow = !!setup.L; pc.vertical = S.gpu.mount === 'vertical'; pc.root.visible = !bench; if (!bench) pc.update(S); const inf = { info: summary(S, true), img: img.screen, n: img.n || 0 }, SL = setup.update(S, inf); unit.update(S, SL, setup, inf); setup.clear(!!body().explodeTo);
      if (move) { engine.setScene(S.scene.id, { color: S.scene.color, image: img.scene, setup: deskOn }); sceneKey = k; } else engine.placeScene();
      if (typing?.on) { if (dk !== deskKey) engine.poseTyping(true); } else if (!first) { if (onNow !== deskOn) engine.view(deskOn ? 'all' : 'hero'); else if (unit.explodeTo) { /* ดูภายในอยู่ ไม่ขยับกล้อง */ } else if (dk !== deskKey && panelOpen && ON_DESK.includes(cat)) engine.focus(cat); else if (engine.shown === 'all' && (dk !== deskKey || (!bench && cs !== pc.P.case.id))) engine.view('all'); else if (!bench && cs !== pc.P.case.id) engine.view('hero'); } deskKey = dk; visible();
      if (fade) { await wait(); $('#fade').className = ''; }
    }
    engine.setLook(S.scene.expo, S.scene.bloom); sound.setVol(S.kb.vol); voice(); if (unit.own) unit.hands(S, setup);
  } finally { busy = false; }
  if (again) { const o = again; again = null; sync(null, o); }
}
/* เสียงของแป้นที่กำลังใช้: แป้นโน้ตบุ๊กหรือคีย์บอร์ดบนโต๊ะ */
const onLap = () => S.mode === 'lap' && (!S.kb.on || (typing?.on || unit.own ? !!unit.own : cat === 'lapkeys'));
function voice() { sound.setVoice(onLap() ? lapVoice(byId(LAPTOPS, S.lap.id), S.lap.sound) : voiceOf(kbSpec(S), S.kb.sound)); }
/* เครื่องที่กำลังจัดอยู่ */
const body = () => (S.mode === 'pc' ? pc : unit);
function set(fn, changed = '', live = false) { if (mine) return; fn(S); const n = live ? [] : fix(S, changed); save(S); sync(null, { live }); if (!live) { if (document.activeElement?.type !== 'color') draw(); n.forEach(toast); } meter(); }

/* ซ่อนของที่บังชิ้นส่วนที่กำลังเลือก */
function visible() { const dual = pc.L?.dual; pc.show = { panels: !panelsOff && !['cpu'].includes(cat), cooler: cat !== 'cpu' || !panelOpen, back: !(cat === 'psu' && dual && panelOpen) && !panelsOff }; if (cat === 'cpu' && !panelOpen) pc.show.panels = !panelsOff; }

const toastBox = h('div', { class: 'toasts', popover: 'manual', role: 'status', 'aria-live': 'polite' });
function toast(t) { try { toastBox.hidePopover(); toastBox.showPopover(); } catch { try { toastBox.showPopover(); } catch { /* เบราว์เซอร์เก่า */ } } const e = h('div', {}, t); toastBox.append(e); setTimeout(() => e.classList.add('out'), 3600); setTimeout(() => e.remove(), 4000); }

const pbody = h('div', { class: 'pbody' }), title = h('h2'), panel = h('aside', { class: 'panel', 'aria-label': 'ตัวเลือก' }, h('header', {}, title, h('button', { type: 'button', class: 'x', 'aria-label': 'ปิดแผง', onclick: () => openCat(cat) }, ic(ChevronDown))), pbody);
/* ส่องชั้นเดียว ค่าว่างคือกลับมาดูครบทุกชั้น */
function near(id) { if (!unit.explodeTo) explode(true, false); if (id) unit.only(id); else unit.hide = {}; engine.view(id ? `layer:${id}` : 'inside'); if (cat === 'inside') draw(); }
const rail = h('nav', { class: 'rail', 'aria-label': 'หมวดชิ้นส่วน' }); let railKey = '';
function drawRail() { const g0 = groupsOf(S), k0 = JSON.stringify(g0); if (k0 === railKey) return; railKey = k0; if (!g0.some(([, ks]) => ks.includes(cat))) cat = 'custom'; rail.replaceChildren(...g0.map(([g, ks]) => [g ? h('small', {}, g) : null, ks.map((k) => h('button', { type: 'button', 'data-k': k, onclick: () => openCat(k) }, ic(ICONS[k], 20), h('span', {}, CATS.find((c) => c[0] === k)[1])))]).flat(2).filter(Boolean)); }
pbody.addEventListener('change', (e) => { if (e.target.type === 'color') setTimeout(() => { e.target.blur(); draw(); }, 90); });
let drawnCat = '';
function draw() {
  drawRail(); drawMode();
  const top = pbody.querySelector('.items')?.scrollTop || 0, bt = pbody.scrollTop, tab = () => S.mode + cat + (pbody.querySelector('[role=tab][aria-selected=true]')?.textContent || ''); title.textContent = CATS.find((c) => c[0] === cat)[1]; pbody.replaceChildren(...PANELS[cat](S, set, draw, { image: pickImage, open: (k) => { if (k !== cat) openCat(k); }, type: () => typeMode(true, cat === 'keyboard' && S.kb.on), painting: () => brush !== null, brush: (v) => { brush = v; document.body.classList.toggle('brush', v !== null); }, bare, unit, explode, near, angle: (v) => { unit.shut = false; press(bGl, false); unit.angTo = v; set((d) => { d.lap.angle = v; }, '', true); }, demo: () => setTimeout(() => { voice(); sound.demo(typing.demoKeys()); }, 0) }).flat().filter(Boolean)); if (cat === 'custom') pbody.append(h('button', { type: 'button', class: 'btn ghost cardb', onclick: () => share() }, 'ทำการ์ดอวดสเปก'), h('button', { type: 'button', class: 'btn pubb', onclick: () => board.publish() }, 'เผยแพร่ขึ้นกระดานอันดับ'));
  const it = pbody.querySelector('.items'), same = drawnCat === tab(); if (same) { pbody.scrollTop = bt; if (it) it.scrollTop = top; } else { pbody.scrollTop = 0; if (it) { const s = it.querySelector('[aria-selected=true]'); if (s) it.scrollTop = Math.max(0, s.offsetTop - it.offsetTop - 60); } } drawnCat = tab();
  rail.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(panelOpen && b.dataset.k === cat)));
}
/* ยกคีย์แคปขึ้นให้เห็นสวิตช์ */
function bare(v) { setup.bare = v; if (setup.rig) setup.rig.liftTo = v ? LIFT : 0; }
let powered = false, tags;
/* โหมดใช้คีย์บอร์ด ซ่อนเมนูทั้งหมดแล้วล็อกมุมมอง */
async function typeMode(on, ext = false) {
  if (os.on || busyOs || !typing || typing.on === on || mine) return; if (on) { unit.own = S.mode === 'lap' && !ext; bare(false); brush = null; document.body.classList.remove('brush'); engine.spin = false; press(bSpin, false); if (body().explodeTo) { body().explodeTo = 0; press(bEx, false); setup.clear(false); } if (S.mode !== 'pc') { engine.turnTo(0); unit.shut = false; press(bGl, false); unit.pose(S); unit.hands(S, setup); } voice(); sound.start(); if (S.mode !== 'lap' && (!S.setup.on || !S.kb.on)) { set((d) => { d.setup.on = true; d.kb.on = true; }, 'keyboard'); while (!setup.L?.kb || busy) await new Promise((r) => setTimeout(r, 30)); } if (!body().powerTo) { powered = true; bPw.click(); } document.body.classList.add('typing-on'); typing.open(); }
  else { typing.close(); if (S.mode === 'lap') { unit.own = false; unit.pose(S); unit.hands(S, setup); } document.body.classList.remove('typing-on'); if (powered) { powered = false; } layout(); draw(); if (panelOpen && (cat === 'keyboard' || cat === 'lapkeys')) { engine.focus(cat); bare(false); draw(); } else engine.view('all'); }
}
/* โหมดใช้คอม: บินเข้าหาจอแล้ววางเดสก์ท็อปจำลองทับพอดี ไฟล์เก็บในเบราว์เซอร์เท่านั้น */
let safe = null; try { safe = localStorage; } catch { /* เบราว์เซอร์ปิดที่เก็บข้อมูล */ }
const files = new Files(safe); let busyOs = false; const os = new Desktop({ files, spec: () => osSpec(S), exit: () => osMode(false), onLook: () => { setup?.win.fit(); } });
async function osMode(on) {
  if (!engine || busyOs || os.on === on || mine || typing?.on) return; busyOs = true;
  try {
    if (on) {
      bare(false); brush = null; document.body.classList.remove('brush'); press(bSpin, false); if (body().explodeTo) { body().explodeTo = 0; press(bEx, false); setup.clear(false); } if (S.mode !== 'pc') { unit.shut = false; press(bGl, false); unit.ang = unit.angTo; unit.cur?.open(unit.ang); } if (!body().powerTo) bPw.click();
      if (S.mode === 'pc' && !S.setup.on) set((d) => { d.setup.on = true; }); while (busy || !setup.panel()) await new Promise((r) => setTimeout(r, 30));
      document.body.classList.add('os-on'); setup.desk(true); engine.onScreen = (r) => { if (os.on) os.place(r); }; engine.lockScreen(true); await new Promise((r) => setTimeout(r, 1150)); engine.poseScreen(true); os.show(engine.rect); setTimeout(() => { if (os.on) engine.setFps(30); }, 400);
    } else { os.close(); engine.setFps(S.view.fps); engine.onScreen = null; setup.desk(false); engine.lockScreen(false); document.body.classList.remove('os-on'); layout(); engine.view('all'); }
  } finally { busyOs = false; }
}
function openCat(k, move = true) {
  if (mine) return;
  if (k !== 'keyboard' || k !== cat) { bare(false); brush = null; document.body.classList.remove('brush'); }
  const was = cat; if (k === cat && panelOpen) panelOpen = false; else { panelOpen = true; cat = k; } document.body.classList.toggle('open', panelOpen); draw(); layout(); if (pc?.P || unit?.cur) { visible(); if (S.mode !== 'pc') { if (panelOpen && k === 'inside') { if (!unit.explodeTo) { explode(true); draw(); } else if (move) engine.view('inside'); return; } if (was === 'inside' && unit.explodeTo && k !== 'inside') explode(false, false); } if (move && body().explodeTo === 0) engine[cat === 'custom' || !panelOpen ? 'view' : 'focus'](cat === 'custom' || !panelOpen ? 'all' : cat); }
}
const small = matchMedia('(max-width: 860px)');
function layout() { if (!engine) return; if (small.matches) engine.setOffset(0, mine ? innerHeight * 0.21 : panelOpen ? innerHeight * 0.235 : 24); else engine.setOffset(mine ? -180 : panelOpen ? -212 : -42, 0); }

const live = h('i', { class: 'live' });
const tb = (i, t, on, extra = {}) => h('button', { type: 'button', title: t, 'aria-label': t, onclick: on, ...extra }, ic(i, 19), h('span', {}, t));
const press = (b, v) => b.setAttribute('aria-pressed', String(v));
const bSpin = tb(RotateCw, 'หมุนเอง', () => { engine.spin = !engine.spin; press(bSpin, engine.spin); }), bEx = tb(Expand, 'แยกชิ้น', () => { explode(!body().explodeTo); if (cat === 'inside') draw(); }), bGl = tb(PanelRightOpen, 'ถอดฝา', () => { if (S.mode === 'lap') { unit.shut = !unit.shut; press(bGl, unit.shut); return; } panelsOff = !panelsOff; press(bGl, panelsOff); visible(); }), bPw = tb(Power, 'เปิดเครื่อง', () => { pc.powerTo = unit.powerTo = body().powerTo ? 0 : 1; setLcd({ power: pc.powerTo }); press(bPw, !!pc.powerTo); });
/* แยกชั้นหรือประกอบกลับ */
function explode(v, cam = true) { const b = body(); b.explodeTo = v ? 1 : 0; press(bEx, v); setup.clear(v); unit.hide = {}; if (v) unit.shut = false; if (!cam) return; if (v) engine.turnTo(0); if (S.mode !== 'pc') { engine.view(v ? 'inside' : 'hero'); return; } const L = pc.L; if (v) engine.goto(new THREE.Vector3(0.4, L.H * 0.0052, 0.6), new THREE.Vector3(9.5, 6, 15.5)); else engine.view('hero'); }
[bSpin, bEx, bGl].forEach((b) => press(b, false)); press(bPw, true);
const ang = h('input', { type: 'range', min: '0', max: '360', step: '1', 'aria-label': 'หมุนเครื่อง 360 องศา', oninput: () => { engine.spin = false; engine.turn = null; press(bSpin, false); body().root.rotation.y = ang.value * Math.PI / 180; angT.textContent = `${ang.value}°`; } }), angT = h('output', {}, '0°'); ang.value = 0;
const views = h('div', { class: 'views' }), dock = h('div', { class: 'dock' }, h('div', { class: 'turn' }, h('span', {}, 'หมุนเครื่อง'), ang, angT), views, h('div', { class: 'acts' }, bSpin, bEx, bGl, bPw, tb(Camera, 'ถ่ายรูป', shot)));
const VIEWS = { pc: [['all', 'ทั้งโต๊ะ'], ['hero', 'เฉียง'], ['side', 'กระจก'], ['front', 'หน้า'], ['right', 'หลังถาด'], ['back', 'หลัง'], ['top', 'บน'], ['low', 'พื้น']], lap: [['all', 'ทั้งโต๊ะ'], ['hero', 'เฉียง'], ['front', 'หน้า'], ['side', 'ข้าง'], ['back', 'หลังจอ'], ['top', 'บน'], ['inside', 'ภายใน']] };
const goView = (k) => { engine.spin = false; press(bSpin, false); if (S.mode !== 'pc') { const v = k === 'inside'; if (v !== !!unit.explodeTo) { explode(v, false); if (cat === 'inside') draw(); } } else if (!S.setup.on) resetView(); engine.view(k); };
/* ปุ่มสลับโหมดและข้อความที่เปลี่ยนตามโหมด */
const modeBar = h('div', { class: 'modes3', role: 'group', 'aria-label': 'โหมดเครื่อง' }, MODES3.map(([k, t]) => h('button', { type: 'button', 'data-m': k, onclick: () => setMode(k) }, t))); let modeKey = '';
function drawMode() {
  if (modeKey === S.mode) return; modeKey = S.mode; modeBar.querySelectorAll('button').forEach((b) => press(b, b.dataset.m === S.mode)); views.replaceChildren(...VIEWS[S.mode].map(([k, t]) => h('button', { type: 'button', onclick: () => goView(k) }, t)));
  const nm = { pc: 'ถอดฝา', lap: 'พับจอ' }[S.mode], ex = S.mode === 'pc' ? 'แยกชิ้น' : 'แยกเลเยอร์'; for (const [b, n] of [[bGl, nm], [bEx, ex]]) { b.title = n; b.setAttribute('aria-label', n); b.lastChild.textContent = n; } press(bGl, S.mode === 'pc' ? panelsOff : false); press(bEx, false); document.body.dataset.mode = S.mode;
}
/* เริ่มมุมมองใหม่ก่อนเปลี่ยนเครื่อง */
function calm() { if (pc) pc.explodeTo = 0; if (unit) Object.assign(unit, { explodeTo: 0, explode: 0, shut: false, hide: {} }); setup.clear(false); engine.spin = false; [bSpin, bEx].forEach((b) => press(b, false)); bare(false); resetView(); }
function setMode(m) { if (m === S.mode || mine) return; calm(); cat = 'custom'; set((d) => { d.mode = m; }, 'mode'); layout(); after(() => engine.view('all')); }
/* ดูชุดของคนอื่น: อ่านอย่างเดียว ชุดของผู้ใช้กลับมาเหมือนเดิมเมื่อออก */
const board = new Board({ get: () => mine?.S || S, modal: (...a) => modal(...a), close: () => dlg.close(), toast, copy: (...a) => copy(...a), summary: (s) => summary(s), icons: { x: () => ic(X), heart: () => ic(Heart, 16) },
  visit: (b, name) => { mine ||= { S, open: panelOpen }; calm(); S = sanitize({ ...b, view: mine.S.view }); fix(S); panelOpen = false; document.body.classList.remove('open'); document.body.classList.add('visit'); history.replaceState(null, '', `#u=${encodeURIComponent(name)}`); swap(); },
  leave: () => { if (!mine) return; S = mine.S; back(); }, use: (b) => { if (!mine) return; S = sanitize({ ...b, view: mine.S.view }); back(); save(S); toast('ใช้ชุดนี้แล้ว แต่งต่อได้เลย'); } });
function back() { panelOpen = mine.open; mine = null; cat = 'custom'; calm(); document.body.classList.remove('visit'); document.body.classList.toggle('open', panelOpen); history.replaceState(null, '', location.pathname + location.search); swap(); }
function swap() { draw(); meter(); layout(); sync(); after(() => engine.view('all')); }
/* เปิดโปรไฟล์จากลิงก์ */
function fromHash() { if (!location.hash.startsWith('#u=')) return; let n = ''; try { n = decodeURIComponent(location.hash.slice(3)); } catch { /* ลิงก์เสีย */ } if (n) board.show(n).then((ok) => { if (!ok && !mine) history.replaceState(null, '', location.pathname + location.search); }); }
/* รอให้ฉากสร้างเสร็จก่อนค่อยทำต่อ */
function after(fn) { const t = () => (busy ? setTimeout(t, 30) : fn()); setTimeout(t, 0); }

const mW = h('b'), mT = h('span'), mBar = h('i'), fps = h('small', { class: 'fps' });
const meterEl = h('button', { type: 'button', class: 'meter', 'aria-label': 'ดูกำลังไฟ', onclick: () => { const k = { pc: 'psu', lap: 'lapspec' }[S.mode]; if (!(cat === k && panelOpen)) openCat(k); } }, h('span', { class: 'mt' }, mW, mT), h('span', { class: 'mb' }, mBar));
function meter() { const p = power(S); mW.textContent = `${p.load} วัตต์`; mT.textContent = `จาก ${p.cap}`; mBar.style.width = `${Math.min(100, p.load / p.cap * 100)}%`; meterEl.classList.toggle('bad', !p.ok); }
const dlg = h('dialog', { onclick: (e) => { if (e.target === dlg) dlg.close(); } });
function modal(t, ...kids) { dlg.classList.remove('cardd'); dlg.replaceChildren(h('div', { class: 'dl' }, h('header', {}, h('h2', {}, t), h('button', { type: 'button', class: 'x', 'aria-label': 'ปิด', onclick: () => dlg.close() }, ic(X))), ...kids)); dlg.showModal(); }
const copy = async (t, ok) => { try { await navigator.clipboard.writeText(t); toast(ok); } catch { modal('คัดลอกเอง', h('textarea', { readonly: true, rows: '6' }, t)); } };
function resetView() { engine.turn = null; pc.root.rotation.y = unit.root.rotation.y = 0; ang.value = 0; angT.textContent = '0°'; }
const head = h('div', { class: 'head' }, h('h1', {}, 'จัดคอม 3 มิติ'), modeBar, h('div', { class: 'hb' },
  h('button', { type: 'button', class: 'main', onclick: () => { if (!(cat === 'custom' && panelOpen)) openCat('custom'); } }, ic(Wrench, 17), h('b', {}, 'คัสตอม')),
  h('button', { type: 'button', class: 'key', title: 'ใช้คีย์บอร์ด', onclick: () => typeMode(true) }, ic(Keyboard, 18), h('b', {}, 'ใช้คีย์บอร์ด')),
  h('button', { type: 'button', class: 'key', title: 'ใช้คอม', onclick: () => osMode(true) }, ic(AppWindow, 18), h('b', {}, 'ใช้คอม')),
  h('button', { type: 'button', class: 'rank', title: 'กระดานอันดับ', onclick: () => board.open() }, ic(Trophy, 17), h('b', {}, 'อันดับ')),
  h('button', { type: 'button', class: 'pconly', onclick: () => modal('ชุดสำเร็จ', h('div', { class: 'presets' }, PRESETS.map((p) => h('button', { type: 'button', onclick: () => { dlg.close(); S = applyPreset(p, S.view, S.setup, S.kb); save(S); resetView(); sync().then(() => engine.view('all')); draw(); meter(); } }, h('i', {}, p.sw.map((c) => h('b', { style: { background: c } }))), h('span', {}, p.name))))) }, ic(Sparkles, 17), h('span', {}, 'ชุดสำเร็จ')),
  h('button', { type: 'button', onclick: () => { S = randomBuild(S); save(S); sync(); draw(); meter(); } }, ic(Shuffle, 17), h('span', {}, 'สุ่ม')),
  h('button', { type: 'button', onclick: () => { const l = summary(S), p = power(S); modal('สรุปสเปก', h('dl', {}, l.map(([a, b]) => [h('dt', {}, a), h('dd', {}, b)])), h('p', { class: `hint ${p.ok ? '' : 'bad'}` }, S.mode !== 'pc' ? `กินไฟสูงสุดราว ${p.load} วัตต์ ${S.mode === 'lap' ? 'อะแดปเตอร์' : 'ภาคจ่ายไฟ'}ราว ${p.cap} วัตต์ (ประมาณการ)` : p.ok ? `กินไฟราว ${p.load} วัตต์ เพาเวอร์ ${S.psu.watt} วัตต์พอเหลือ` : `กินไฟราว ${p.load} วัตต์ ควรใช้เพาเวอร์ ${p.rec} วัตต์ขึ้นไป`), h('button', { type: 'button', class: 'btn', onclick: () => copy(l.map((x) => x.join(': ')).join('\n'), 'คัดลอกสเปกแล้ว') }, 'คัดลอกรายการ')); } }, ic(ListChecks, 17), h('span', {}, 'สรุป')),
  h('button', { type: 'button', onclick: () => share() }, ic(Share2, 17), h('span', {}, 'แชร์'))), meterEl);

/* การ์ดอวดสเปกและลิงก์แชร์ ชื่อบนการ์ดจำไว้ในเบราว์เซอร์นี้ */
const SHOTS = [['hero', 'ตัวเครื่อง'], ['all', 'ทั้งโต๊ะ'], ['', 'มุมที่ดูอยู่']]; let cardOpt = { size: 'tall', view: 'hero' };
function share() {
  if (!engine || busy || !(pc.P || unit.cur)) return; let by = ''; try { by = cleanBy(safe?.getItem('pc3d-by')); } catch { /* เบราว์เซอร์ปิดที่เก็บข้อมูล */ }
  const url = `${location.origin}${location.pathname}#b=${encode(S)}`, pic = h('div', { class: 'cardpic' }), opts = h('div', { class: 'cardopt' }), cache = {}; let cv, t;
  const file = () => new Promise((r) => cv.toBlob((b) => r(b && new File([b], 'my-pc-card.png', { type: 'image/png' })), 'image/png'));
  const paint = () => { const o = cardOpt; cv = drawCard(S, summary(S), { size: o.size, by, pic: (w, hh) => (cache[o.size + o.view] ||= engine.still(w, hh, o.view)) }); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'ตัวอย่างการ์ดสเปก'); pic.replaceChildren(cv); };
  const pick = (k) => (v) => { cardOpt = { ...cardOpt, [k]: v }; bar(); paint(); }, bar = () => opts.replaceChildren(row('ขนาด', seg(Object.entries(SIZES).map(([k, z]) => [k, z.name]), cardOpt.size, pick('size'), 'ขนาดการ์ด')), row('มุมกล้อง', seg(SHOTS.filter(([k]) => k !== 'all' || S.setup.on || S.mode === 'lap'), cardOpt.view, pick('view'), 'มุมกล้อง')));
  if (cardOpt.view === 'all' && !(S.setup.on || S.mode === 'lap')) cardOpt.view = 'hero';
  const inp = h('input', { type: 'text', id: 'cardby', autocomplete: 'off', spellcheck: 'false', maxlength: String(BY_MAX), placeholder: 'ไม่ใส่ก็ได้', oninput: () => { by = cleanBy(inp.value); clearTimeout(t); t = setTimeout(() => { paint(); try { safe?.setItem('pc3d-by', by); } catch { /* ที่เก็บเต็มหรือถูกปิด */ } }, 150); } }); inp.value = by;
  const fail = () => toast('สร้างรูปไม่สำเร็จ ลองใหม่อีกครั้ง'), can = !!navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] }) && matchMedia('(pointer:coarse)').matches;
  const saveIt = async () => { const f = await file(); if (!f) return fail(); const a = h('a', { href: URL.createObjectURL(f), download: f.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('บันทึกการ์ดแล้ว'); };
  const send = async () => { const f = await file(); if (!f) return fail(); try { await navigator.share({ files: [f] }); } catch (e) { if (e.name !== 'AbortError') toast('แชร์ไม่สำเร็จ ลองบันทึกรูปแทน'); } };
  const copyPic = async () => { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': file() })]); toast('คัดลอกรูปแล้ว วางในโพสต์หรือแชทได้เลย'); } catch { toast('เบราว์เซอร์นี้คัดลอกรูปไม่ได้ ใช้บันทึกรูปแทน'); } };
  bar(); paint(); modal('แชร์สเปก', h('div', { class: 'cardwrap' }, pic, h('div', { class: 'cardside' }, opts, h('label', { class: 'cardby', for: 'cardby' }, h('span', {}, 'ชื่อบนการ์ด'), inp), h('button', { type: 'button', class: 'btn', onclick: saveIt }, 'บันทึกรูป'), h('button', { type: 'button', class: 'btn ghost', onclick: can ? send : copyPic }, can ? 'ส่งรูปไปแอปอื่น' : 'คัดลอกรูป'), h('button', { type: 'button', class: 'btn ghost', onclick: () => copy(url, 'คัดลอกลิงก์แล้ว') }, 'คัดลอกลิงก์ชุดนี้'), h('p', { class: 'hint' }, 'คนที่เปิดลิงก์จะเห็นชุดนี้และแต่งต่อได้')))); dlg.classList.add('cardd');
}

async function shot() { const b = await engine.shot(), a = h('a', { href: URL.createObjectURL(b), download: 'my-gaming-pc.png' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('บันทึกรูปแล้ว'); }
/* รูปอยู่ในเครื่องผู้ใช้เท่านั้น ไม่ถูกส่งออก */
function pickImage(kind) {
  const f = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp' }); f.onchange = async () => { const x = f.files[0]; if (!x) return; if (!/^image\/(png|jpeg|webp)$/.test(x.type) || x.size > 25e6) { toast('ใช้ได้เฉพาะรูป PNG, JPG, WebP ไม่เกิน 25 MB'); return; } try { const k = kind === 'lcd' ? 512 : 2560, o = await createImageBitmap(x), q = Math.min(1, k / Math.max(o.width, o.height)), c = document.createElement('canvas'); c.width = o.width * q; c.height = o.height * q; c.getContext('2d').drawImage(o, 0, 0, c.width, c.height); o.close(); img[kind] = c; img.n = (img.n || 0) + 1; set((d) => { if (kind === 'scene') d.scene.id = 'photo'; else if (kind === 'screen') d.setup.screen = 'image'; else d.cooler.lcd = 'image'; }); } catch { toast('เปิดรูปนี้ไม่ได้ ลองรูปอื่น'); } }; f.click();
}

async function start() {
  await Promise.all(['500', '600', '700'].map((w) => document.fonts.load(`${w} 40px "Chakra Petch"`, 'Aก')).concat(document.fonts.load('600 20px "IBM Plex Sans Thai"', 'Aก')));
  $('#ui').append(rail, panel, board.side, head, dock, board.el, dlg, live, fps, toastBox); document.body.classList.toggle('open', panelOpen);
  try { pc = new PC(); unit = new Unit(); setup = new Setup(); setup.win = new WinScreen(() => ({ ...files.prefs, items: files.children('desktop').map((n) => [n.dir ? 'folder' : 'note', n.name]) })); engine = new Engine($('#view'), pc, unit, setup, () => S); tags = new Tags(engine, unit, near); $('#ui').prepend(tags.el); } catch (e) { console.error(e); $('#fade').className = 'on err'; $('#fade').firstChild.textContent = 'เบราว์เซอร์นี้เปิดภาพสามมิติไม่ได้ ลองเปิดการเร่งด้วยการ์ดจอในตั้งค่า'; return; }
  typing = new Typing({ engine, setup, sound, get: () => S, set, exit: () => typeMode(false), own: () => onLap(), icons: { x: ic(X, 16) } }); $('#ui').append(typing.el, os.el, os.top); setInterval(() => { if (!document.hidden && (S.setup.screen === 'win' || os.on)) setup.win.fit(); }, 5000);
  if (small.matches) panelOpen = false; document.body.classList.toggle('open', panelOpen);
  draw(); meter(); layout(); await sync(); engine.view('all'); fromHash(); addEventListener('hashchange', fromHash); small.addEventListener('change', layout); addEventListener('resize', layout);
  const c = new THREE.Color(); let n = 0; const dial = () => { const d = Math.round(((body().root.rotation.y * 180 / Math.PI) % 360 + 360) % 360); ang.value = d; angT.textContent = `${d}°`; }; engine.onTurn = dial; engine.onTick.push((t) => { tags.tick(); if (engine.spin) dial(); if (n++ % 8 === 0) { sampleZone(S.mode === 'lap' ? 'laptop' : 'fans', 120, 220, c); const m = Math.max(c.r, c.g, c.b, 0.001); if (body().power > 0.3) document.documentElement.style.setProperty('--live', `rgb(${c.r / m * 255 | 0} ${c.g / m * 255 | 0} ${c.b / m * 255 | 0})`); fps.textContent = `${Math.round(engine.fps)} FPS · ${Math.round(engine.w * engine.pr)}×${Math.round(engine.h * engine.pr)}`; } });
  // คลิกชิ้นส่วนเพื่อเปิดหมวดนั้น
  let dn = null; const el = $('#view'); const free = (e) => { const f = held.get(e.pointerId); if (f) { held.delete(e.pointerId); f(); } }, held = new Map(); addEventListener('pointerup', free); addEventListener('pointercancel', free);
  el.addEventListener('pointerdown', (e) => { if (typing.on) { e.preventDefault(); const k = engine.pickKey(e.clientX, e.clientY); if (k) { typing.tap(k, e.pointerId); held.set(e.pointerId, typing.tapUp); } else typing.box.focus({ preventScroll: true }); return; } dn = [e.clientX, e.clientY, performance.now()]; }); el.addEventListener('pointerup', (e) => { if (typing.on) return; if (brush && dn && Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) < 6) { const k = engine.pickKey(e.clientX, e.clientY); if (k) { set((d) => { if (d.kb.paint[k.code] === brush) delete d.kb.paint[k.code]; else d.kb.paint[k.code] = brush; }); return; } } if (!dn || Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) > 5 || performance.now() - dn[2] > 350) return; const hit = engine.pick(e.clientX, e.clientY); if (hit && PANELS[hit] && !(hit === cat && panelOpen)) openCat(hit, false); });
  if (import.meta.env.DEV) window.__pc = { cover: () => drawCover((w, hh, x) => engine.still(w, hh, 'hero', x)), share, engine, pc, unit, setup, setMode, goView, explode, sound, typing, typeMode, os, osMode, files, board, get S() { return S; }, set, sync, open: openCat, load: (x) => { S = x; return sync(); }, preset: async (i) => { S = applyPreset(PRESETS[i], S.view, S.setup, S.kb); resetView(); await sync(); draw(); meter(); } };
}
start();
