import '@fontsource/chakra-petch/thai-600.css'; import '@fontsource/chakra-petch/latin-500.css'; import '@fontsource/chakra-petch/latin-600.css'; import '@fontsource/chakra-petch/latin-700.css'; import '@fontsource/chakra-petch/thai-700.css';
import '@fontsource/ibm-plex-sans-thai/thai-400.css'; import '@fontsource/ibm-plex-sans-thai/thai-500.css'; import '@fontsource/ibm-plex-sans-thai/thai-600.css'; import '@fontsource/ibm-plex-sans-thai/latin-400.css'; import '@fontsource/ibm-plex-sans-thai/latin-500.css'; import '@fontsource/ibm-plex-sans-thai/latin-600.css';
import './style.css';
import * as THREE from 'three';
import { createElement as icon, PcCase, Cpu, CircuitBoard, MemoryStick, Gpu, Droplets, Fan, PlugZap, HardDrive, Cable, Lightbulb, Image as Img, Power, RotateCw, Expand, PanelRightOpen, Camera, Share2, Shuffle, ListChecks, Sparkles, Wrench, Monitor, Mouse, Keyboard, RectangleHorizontal, Table2, X, ChevronDown } from 'lucide';
import { Engine } from './core/engine.js';
import { PC } from './parts/pc.js';
import { Setup } from './parts/setup.js';
import { LIFT } from './parts/keyboard.js';
import { setZone, sampleZone } from './core/led.js';
import { setLcd } from './core/lcd.js';
import { load, save, fix, encode, power, PRESETS, applyPreset, randomBuild, ZONE_IDS } from './state.js';
import { CATS, GROUPS, PANELS, summary } from './ui/panels.js';
import { Typing } from './ui/typing.js';
import { KeySound, voiceOf } from './core/keysound.js';
import { kbSpec } from './parts/kb-layout.js';
import { h } from './ui/dom.js';

const $ = (s) => document.querySelector(s), ic = (i, z = 20) => icon(i, { width: z, height: z, 'stroke-width': 1.7, 'aria-hidden': 'true' });
const ICONS = { custom: Wrench, monitor: Monitor, keyboard: Keyboard, mouse: Mouse, pad: RectangleHorizontal, desk: Table2, case: PcCase, cpu: Cpu, board: CircuitBoard, ram: MemoryStick, gpu: Gpu, cooler: Droplets, fans: Fan, psu: PlugZap, ssd: HardDrive, cables: Cable, rgb: Lightbulb, scene: Img };
const ON_DESK = ['monitor', 'keyboard', 'mouse', 'pad', 'desk'];
let S = load(), cat = 'custom', panelOpen = true, sceneKey = '', deskKey = '', img = { scene: null, lcd: null, screen: null }, panelsOff = false, brush = null, typing = null, engine, pc, setup; const sound = new KeySound();
if (S.scene.id === 'photo') S.scene.id = 'studio';
/* รับชุดจากลิงก์แชร์แล้วล้างออกจากที่อยู่เว็บ เพื่อให้โหลดซ้ำแล้วได้ชุดที่แก้ล่าสุด */
if (location.hash.startsWith('#b=')) { save(S); history.replaceState(null, '', location.pathname + location.search); }

const wait = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
let busy = false, again = null;
async function sync(prev, opt = {}) {
  if (busy) { again = opt; return; } busy = true;
  try {
    for (const z of ZONE_IDS) setZone(z, S.rgb.zones[z] || S.rgb.all);
    setLcd({ mode: S.cooler.lcd, text: S.cooler.text, a: S.rgb.all.a, b: S.rgb.all.b, img: img.lcd });
    if (!opt.live) {
      if (engine.qn !== S.view.quality) engine.setQuality(S.view.quality); if (engine.cap !== S.view.fps) engine.setFps(S.view.fps);
      const k = JSON.stringify([S.scene.id, S.setup.on, S.scene.id === 'color' && S.scene.color, S.scene.id === 'photo' && img.scene?.width + '' + (img.n || 0)]), first = !sceneKey, move = k !== sceneKey, fade = move && !(S.scene.id === 'color' && sceneKey.includes('"color",' + S.setup.on));
      if (fade) { $('#fade').className = 'on'; await new Promise((r) => setTimeout(r, first ? 0 : 180)); }
      const cs = pc.P?.case.id, u = S.setup, dk = JSON.stringify([u.on, u.spot, u.count, u.monitor, u.desk, u.deskW, u.padSize, S.kb.on, S.kb.id, S.kb.layout, S.kb.rest]), onNow = !!setup.L; pc.vertical = S.gpu.mount === 'vertical'; pc.update(S); setup.update(S, { info: summary(S, true), img: img.screen, n: img.n || 0 }); setup.clear(!!pc.explodeTo);
      if (move) { engine.setScene(S.scene.id, { color: S.scene.color, image: img.scene, setup: u.on }); sceneKey = k; } else engine.placeScene();
      if (typing?.on) { if (dk !== deskKey) engine.poseTyping(true); } else if (!first) { if (onNow !== u.on) engine.view(u.on ? 'all' : 'hero'); else if (dk !== deskKey && panelOpen && ON_DESK.includes(cat)) engine.focus(cat); else if (engine.shown === 'all' && (dk !== deskKey || cs !== pc.P.case.id)) engine.view('all'); else if (cs !== pc.P.case.id) engine.view('hero'); } deskKey = dk; visible();
      if (fade) { await wait(); $('#fade').className = ''; }
    }
    engine.setLook(S.scene.expo, S.scene.bloom); sound.setVol(S.kb.vol); sound.setVoice(voiceOf(kbSpec(S), S.kb.sound));
  } finally { busy = false; }
  if (again) { const o = again; again = null; sync(null, o); }
}
function set(fn, changed = '', live = false) { fn(S); const n = live ? [] : fix(S, changed); save(S); sync(null, { live }); if (!live) { if (document.activeElement?.type !== 'color') draw(); n.forEach(toast); } meter(); }

/* ซ่อนของที่บังชิ้นส่วนที่กำลังเลือก */
function visible() { const dual = pc.L?.dual; pc.show = { panels: !panelsOff && !['cpu'].includes(cat), cooler: cat !== 'cpu' || !panelOpen, back: !(cat === 'psu' && dual && panelOpen) && !panelsOff }; if (cat === 'cpu' && !panelOpen) pc.show.panels = !panelsOff; }

const toastBox = h('div', { class: 'toasts', role: 'status', 'aria-live': 'polite' });
function toast(t) { const e = h('div', {}, t); toastBox.append(e); setTimeout(() => e.classList.add('out'), 3600); setTimeout(() => e.remove(), 4000); }

const body = h('div', { class: 'pbody' }), title = h('h2'), panel = h('aside', { class: 'panel', 'aria-label': 'ตัวเลือก' }, h('header', {}, title, h('button', { type: 'button', class: 'x', 'aria-label': 'ปิดแผง', onclick: () => openCat(cat) }, ic(ChevronDown))), body);
const rail = h('nav', { class: 'rail', 'aria-label': 'หมวดชิ้นส่วน' }, GROUPS.map(([g, ks]) => [g ? h('small', {}, g) : null, ks.map((k) => h('button', { type: 'button', 'data-k': k, onclick: () => openCat(k) }, ic(ICONS[k], 20), h('span', {}, CATS.find((c) => c[0] === k)[1])))]));
body.addEventListener('change', (e) => { if (e.target.type === 'color') setTimeout(() => { e.target.blur(); draw(); }, 90); });
let drawnCat = '';
function draw() {
  const top = body.querySelector('.items')?.scrollTop || 0, bt = body.scrollTop, tab = () => cat + (body.querySelector('[role=tab][aria-selected=true]')?.textContent || ''); title.textContent = CATS.find((c) => c[0] === cat)[1]; body.replaceChildren(...PANELS[cat](S, set, draw, { image: pickImage, open: (k) => { if (k !== cat) openCat(k); }, type: () => typeMode(true), painting: () => brush !== null, brush: (v) => { brush = v; document.body.classList.toggle('brush', v !== null); }, bare, demo: () => setTimeout(() => sound.demo(typing.demoKeys()), 0) }).flat().filter(Boolean));
  const it = body.querySelector('.items'), same = drawnCat === tab(); if (same) { body.scrollTop = bt; if (it) it.scrollTop = top; } else { body.scrollTop = 0; if (it) { const s = it.querySelector('[aria-selected=true]'); if (s) it.scrollTop = Math.max(0, s.offsetTop - it.offsetTop - 60); } } drawnCat = tab();
  rail.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(panelOpen && b.dataset.k === cat)));
}
/* ยกคีย์แคปขึ้นให้เห็นสวิตช์ */
function bare(v) { setup.bare = v; if (setup.rig) setup.rig.liftTo = v ? LIFT : 0; }
let powered = false;
/* โหมดใช้คีย์บอร์ด ซ่อนเมนูทั้งหมดแล้วล็อกมุมมอง */
async function typeMode(on) {
  if (!typing || typing.on === on) return; if (on) { bare(false); brush = null; document.body.classList.remove('brush'); engine.spin = false; press(bSpin, false); if (pc.explodeTo) { pc.explodeTo = 0; press(bEx, false); setup.clear(false); } sound.start(); if (!S.setup.on || !S.kb.on) { set((d) => { d.setup.on = true; d.kb.on = true; }, 'keyboard'); while (!setup.L?.kb || busy) await new Promise((r) => setTimeout(r, 30)); } if (!pc.powerTo) { powered = true; bPw.click(); } document.body.classList.add('typing-on'); typing.open(); }
  else { typing.close(); document.body.classList.remove('typing-on'); if (powered) { powered = false; } layout(); draw(); if (panelOpen && cat === 'keyboard') { engine.focus('keyboard'); bare(false); draw(); } else engine.view('all'); }
}
function openCat(k, move = true) {
  if (k !== 'keyboard' || k !== cat) { bare(false); brush = null; document.body.classList.remove('brush'); }
  if (k === cat && panelOpen) panelOpen = false; else { panelOpen = true; cat = k; } document.body.classList.toggle('open', panelOpen); draw(); layout(); if (pc?.P) { visible(); if (move && pc.explodeTo === 0) engine[cat === 'custom' || !panelOpen ? 'view' : 'focus'](cat === 'custom' || !panelOpen ? 'all' : cat); }
}
const small = matchMedia('(max-width: 860px)');
function layout() { if (!engine) return; if (small.matches) engine.setOffset(0, panelOpen ? innerHeight * 0.235 : 24); else engine.setOffset(panelOpen ? -212 : -42, 0); }

const live = h('i', { class: 'live' });
const tb = (i, t, on, extra = {}) => h('button', { type: 'button', title: t, 'aria-label': t, onclick: on, ...extra }, ic(i, 19), h('span', {}, t));
const press = (b, v) => b.setAttribute('aria-pressed', String(v));
const bSpin = tb(RotateCw, 'หมุนเอง', () => { engine.spin = !engine.spin; press(bSpin, engine.spin); }), bEx = tb(Expand, 'แยกชิ้น', () => { pc.explodeTo = pc.explodeTo ? 0 : 1; press(bEx, !!pc.explodeTo); setup.clear(!!pc.explodeTo); if (pc.explodeTo) engine.turnTo(0); const L = pc.L; if (pc.explodeTo) engine.goto(new THREE.Vector3(0.4, L.H * 0.0052, 0.6), new THREE.Vector3(9.5, 6, 15.5)); else engine.view('hero'); }), bGl = tb(PanelRightOpen, 'ถอดฝา', () => { panelsOff = !panelsOff; press(bGl, panelsOff); visible(); }), bPw = tb(Power, 'เปิดเครื่อง', () => { pc.powerTo = pc.powerTo ? 0 : 1; setLcd({ power: pc.powerTo }); press(bPw, !!pc.powerTo); });
[bSpin, bEx, bGl].forEach((b) => press(b, false)); press(bPw, true);
const ang = h('input', { type: 'range', min: '0', max: '360', step: '1', 'aria-label': 'หมุนเคส 360 องศา', oninput: () => { engine.spin = false; engine.turn = null; press(bSpin, false); pc.root.rotation.y = ang.value * Math.PI / 180; angT.textContent = `${ang.value}°`; } }), angT = h('output', {}, '0°'); ang.value = 0;
const dock = h('div', { class: 'dock' }, h('div', { class: 'turn' }, h('span', {}, 'หมุนเคส'), ang, angT), h('div', { class: 'views' }, [['all', 'ทั้งโต๊ะ'], ['hero', 'เฉียง'], ['side', 'กระจก'], ['front', 'หน้า'], ['right', 'หลังถาด'], ['back', 'หลัง'], ['top', 'บน'], ['low', 'พื้น']].map(([k, t]) => h('button', { type: 'button', onclick: () => { if (!S.setup.on) resetView(); engine.spin = false; press(bSpin, false); engine.view(k); } }, t))), h('div', { class: 'acts' }, bSpin, bEx, bGl, bPw, tb(Camera, 'ถ่ายรูป', shot)));

const mW = h('b'), mT = h('span'), mBar = h('i'), fps = h('small', { class: 'fps' });
const meterEl = h('button', { type: 'button', class: 'meter', 'aria-label': 'ดูกำลังไฟ', onclick: () => { if (!(cat === 'psu' && panelOpen)) openCat('psu'); } }, h('span', { class: 'mt' }, mW, mT), h('span', { class: 'mb' }, mBar));
function meter() { const p = power(S); mW.textContent = `${p.load} วัตต์`; mT.textContent = `จาก ${S.psu.watt}`; mBar.style.width = `${Math.min(100, p.load / S.psu.watt * 100)}%`; meterEl.classList.toggle('bad', !p.ok); }
const dlg = h('dialog', { onclick: (e) => { if (e.target === dlg) dlg.close(); } });
function modal(t, ...kids) { dlg.replaceChildren(h('div', { class: 'dl' }, h('header', {}, h('h2', {}, t), h('button', { type: 'button', class: 'x', 'aria-label': 'ปิด', onclick: () => dlg.close() }, ic(X))), ...kids)); dlg.showModal(); }
const copy = async (t, ok) => { try { await navigator.clipboard.writeText(t); toast(ok); } catch { modal('คัดลอกเอง', h('textarea', { readonly: true, rows: '6' }, t)); } };
function resetView() { engine.turn = null; pc.root.rotation.y = 0; ang.value = 0; angT.textContent = '0°'; }
const head = h('div', { class: 'head' }, h('h1', {}, 'จัดคอม 3 มิติ'), h('div', { class: 'hb' },
  h('button', { type: 'button', class: 'main', onclick: () => { if (!(cat === 'custom' && panelOpen)) openCat('custom'); } }, ic(Wrench, 17), h('b', {}, 'คัสตอม')),
  h('button', { type: 'button', class: 'key', title: 'ใช้คีย์บอร์ด', onclick: () => typeMode(true) }, ic(Keyboard, 18), h('b', {}, 'ใช้คีย์บอร์ด')),
  h('button', { type: 'button', onclick: () => modal('ชุดสำเร็จ', h('div', { class: 'presets' }, PRESETS.map((p) => h('button', { type: 'button', onclick: () => { dlg.close(); S = applyPreset(p, S.view, S.setup, S.kb); save(S); resetView(); sync().then(() => engine.view('all')); draw(); meter(); } }, h('i', {}, p.sw.map((c) => h('b', { style: { background: c } }))), h('span', {}, p.name))))) }, ic(Sparkles, 17), h('span', {}, 'ชุดสำเร็จ')),
  h('button', { type: 'button', onclick: () => { S = randomBuild(S); save(S); sync(); draw(); meter(); } }, ic(Shuffle, 17), h('span', {}, 'สุ่ม')),
  h('button', { type: 'button', onclick: () => { const l = summary(S), p = power(S); modal('สรุปสเปก', h('dl', {}, l.map(([a, b]) => [h('dt', {}, a), h('dd', {}, b)])), h('p', { class: `hint ${p.ok ? '' : 'bad'}` }, p.ok ? `กินไฟราว ${p.load} วัตต์ เพาเวอร์ ${S.psu.watt} วัตต์พอเหลือ` : `กินไฟราว ${p.load} วัตต์ ควรใช้เพาเวอร์ ${p.rec} วัตต์ขึ้นไป`), h('button', { type: 'button', class: 'btn', onclick: () => copy(l.map((x) => x.join(': ')).join('\n'), 'คัดลอกสเปกแล้ว') }, 'คัดลอกรายการ')); } }, ic(ListChecks, 17), h('span', {}, 'สรุป')),
  h('button', { type: 'button', onclick: () => copy(`${location.origin}${location.pathname}#b=${encode(S)}`, 'คัดลอกลิงก์แล้ว') }, ic(Share2, 17), h('span', {}, 'แชร์'))), meterEl);

async function shot() { const b = await engine.shot(), a = h('a', { href: URL.createObjectURL(b), download: 'my-gaming-pc.png' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('บันทึกรูปแล้ว'); }
/* รูปอยู่ในเครื่องผู้ใช้เท่านั้น ไม่ถูกส่งออก */
function pickImage(kind) {
  const f = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp' }); f.onchange = async () => { const x = f.files[0]; if (!x) return; if (!/^image\/(png|jpeg|webp)$/.test(x.type) || x.size > 25e6) { toast('ใช้ได้เฉพาะรูป PNG, JPG, WebP ไม่เกิน 25 MB'); return; } try { const k = kind === 'lcd' ? 512 : 2560, o = await createImageBitmap(x), q = Math.min(1, k / Math.max(o.width, o.height)), c = document.createElement('canvas'); c.width = o.width * q; c.height = o.height * q; c.getContext('2d').drawImage(o, 0, 0, c.width, c.height); o.close(); img[kind] = c; img.n = (img.n || 0) + 1; set((d) => { if (kind === 'scene') d.scene.id = 'photo'; else if (kind === 'screen') d.setup.screen = 'image'; else d.cooler.lcd = 'image'; }); } catch { toast('เปิดรูปนี้ไม่ได้ ลองรูปอื่น'); } }; f.click();
}

async function start() {
  await Promise.all(['500', '600', '700'].map((w) => document.fonts.load(`${w} 40px "Chakra Petch"`, 'Aก')).concat(document.fonts.load('600 20px "IBM Plex Sans Thai"', 'Aก')));
  $('#ui').append(rail, panel, head, dock, toastBox, dlg, live, fps); document.body.classList.toggle('open', panelOpen);
  try { pc = new PC(); setup = new Setup(); engine = new Engine($('#view'), pc, setup, () => S); } catch (e) { console.error(e); $('#fade').className = 'on err'; $('#fade').firstChild.textContent = 'เบราว์เซอร์นี้เปิดภาพสามมิติไม่ได้ ลองเปิดการเร่งด้วยการ์ดจอในตั้งค่า'; return; }
  typing = new Typing({ engine, setup, sound, get: () => S, set, exit: () => typeMode(false), icons: { x: ic(X, 16) } }); $('#ui').append(typing.el);
  if (small.matches) panelOpen = false; document.body.classList.toggle('open', panelOpen);
  draw(); meter(); layout(); await sync(); engine.view('all'); small.addEventListener('change', layout); addEventListener('resize', layout);
  const c = new THREE.Color(); let n = 0; const dial = () => { const d = Math.round(((pc.root.rotation.y * 180 / Math.PI) % 360 + 360) % 360); ang.value = d; angT.textContent = `${d}°`; }; engine.onTurn = dial; engine.onTick.push((t) => { if (engine.spin) dial(); if (n++ % 8 === 0) { sampleZone('fans', 120, 220, c); const m = Math.max(c.r, c.g, c.b, 0.001); if (pc.power > 0.3) document.documentElement.style.setProperty('--live', `rgb(${c.r / m * 255 | 0} ${c.g / m * 255 | 0} ${c.b / m * 255 | 0})`); fps.textContent = `${Math.round(engine.fps)} FPS · ${Math.round(engine.w * engine.pr)}×${Math.round(engine.h * engine.pr)}`; } });
  // คลิกชิ้นส่วนเพื่อเปิดหมวดนั้น
  let dn = null; const el = $('#view'); const free = (e) => { const f = held.get(e.pointerId); if (f) { held.delete(e.pointerId); f(); } }, held = new Map(); addEventListener('pointerup', free); addEventListener('pointercancel', free);
  el.addEventListener('pointerdown', (e) => { if (typing.on) { e.preventDefault(); const k = engine.pickKey(e.clientX, e.clientY); if (k) { typing.tap(k, e.pointerId); held.set(e.pointerId, typing.tapUp); } else typing.box.focus({ preventScroll: true }); return; } dn = [e.clientX, e.clientY, performance.now()]; }); el.addEventListener('pointerup', (e) => { if (typing.on) return; if (brush && dn && Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) < 6) { const k = engine.pickKey(e.clientX, e.clientY); if (k) { set((d) => { if (d.kb.paint[k.code] === brush) delete d.kb.paint[k.code]; else d.kb.paint[k.code] = brush; }); return; } } if (!dn || Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) > 5 || performance.now() - dn[2] > 350) return; const p = engine.pick(e.clientX, e.clientY); if (p && PANELS[p] && !(p === cat && panelOpen)) openCat(p, false); });
  if (import.meta.env.DEV) window.__pc = { engine, pc, setup, sound, typing, typeMode, get S() { return S; }, set, sync, open: openCat, load: (x) => { S = x; return sync(); }, preset: async (i) => { S = applyPreset(PRESETS[i], S.view, S.setup, S.kb); resetView(); await sync(); draw(); meter(); } };
}
start();
