import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { buildScene, makeEnv, sky } from '../scenes/index.js';
import { dispose } from './builder.js';
import { tickLeds } from './led.js';
import { tickLcd } from './lcd.js';

/* pr = เพดานความละเอียดต่อพิกเซลจอ ค่าอนันต์คือเต็มจริงของจอนั้น */
const Q = { low: { pr: 1, msaa: 0, bloom: false, min: 0.7 }, auto: { pr: Infinity, msaa: 4, bloom: true, min: 0.6 }, high: { pr: Infinity, msaa: 4, bloom: true, min: 1 }, ultra: { pr: Infinity, msaa: 8, bloom: true, min: 1, reflect: true } };

export class Engine {
  constructor(el, pc, unit, setup, getState) {
    this.el = el; this.pc = pc; this.unit = unit; this.setup = setup; this.floor = 0; this.get = getState; this.fps = 60;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false, stencil: false });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.info.autoReset = false; el.append(r.domElement); r.domElement.setAttribute('aria-label', 'โมเดลสามมิติของคอมพิวเตอร์ ลากเพื่อหมุน');
    this.scene = new THREE.Scene(); this.scene.add(pc.root, unit.root, setup.root);
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.3, 900);
    const c = this.controls = new OrbitControls(this.camera, r.domElement); c.enableDamping = true; c.dampingFactor = 0.07; c.minDistance = 1.6; c.maxDistance = 22; c.maxPolarAngle = Math.PI * 0.53; c.enablePan = true; c.screenSpacePanning = true; c.rotateSpeed = 0.8; c.zoomSpeed = 0.8;
    this.key = new THREE.DirectionalLight('#fff', 1.4); this.key.position.set(5, 11, 9); this.hemi = new THREE.HemisphereLight('#fff', '#222', 0.4); this.rim = new THREE.DirectionalLight('#fff', 0.5); this.rim.position.set(-8, -0.4, -9); this.scene.add(this.key, this.hemi, this.rim);
    this.composer = null; this.spin = false; this.fly = null; this.off = [0, 0]; this.t = 0; this.acc = 0; this.n = 0; this.pr = 1; this.cap = 120; this.next = 0; this.slow = 0; this.home = { target: new THREE.Vector3(0, 2.35, 0), pos: new THREE.Vector3(5.2, 4.1, 11.6) };
    this.camera.position.copy(this.home.pos); c.target.copy(this.home.target); c.addEventListener('start', () => { this.fly = null; this.shown = ''; });
    new ResizeObserver(() => this.resize()).observe(el); this.last = performance.now(); this.onTick = [];
    r.setAnimationLoop((t) => this.frame(t));
  }
  /* เครื่องที่กำลังจัดอยู่ เป็นเคสหรือโน้ตบุ๊ก */
  get body() { return this.unit.root.visible ? this.unit : this.pc; }
  get bench() { return this.unit.root.visible; }
  /* ความละเอียดเต็มของจอที่กำลังใช้อยู่ */
  native() { this.dpr = devicePixelRatio || 1; const mobile = matchMedia('(pointer:coarse)').matches; this.maxPr = Math.min(this.dpr, mobile ? 2 : 3, this.q.pr); this.pr = this.maxPr; this.probe = null; this.hold = this.t + 2; }
  setFps(cap) { this.cap = cap; this.next = 0; this.probe = null; }
  setQuality(q) {
    this.q = Q[q] || Q.auto; this.qn = q; this.native();
    this.composer?.dispose(); this.composer?.renderTarget1.dispose(); this.composer?.renderTarget2.dispose(); this.bloom?.dispose();
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: this.q.msaa }); const co = this.composer = new EffectComposer(this.renderer, rt);
    co.addPass(new RenderPass(this.scene, this.camera)); this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.35, 0.5, 1.0); this.bloom.enabled = this.q.bloom; co.addPass(this.bloom); co.addPass(new OutputPass());
    this.size = ''; this.resize(); this.makeReflect();
  }
  resize() {
    if (this.q && this.dpr !== (devicePixelRatio || 1)) this.native();
    const w = this.el.clientWidth || 1, h = this.el.clientHeight || 1; if (!this.composer) return; const k = `${w}x${h}@${this.pr.toFixed(2)}`; if (k !== this.size) { this.size = k; this.renderer.setPixelRatio(this.pr); this.renderer.setSize(w, h); this.composer.setPixelRatio(this.pr); this.composer.setSize(w, h); const b = Math.min(0.5 * this.pr, 1100 / w); this.bloom.setSize(w * b, h * b); }
    this.camera.aspect = w / h; const turned = this.w !== w || this.h !== h; this.w = w; this.h = h; this.applyOffset(); if (this.lock && turned) { if (this.lock === 'screen') { this.poseScreen(true); this.onScreen?.(this.rect); } else this.poseTyping(true); }
  }
  /* เลื่อนจุดกึ่งกลางภาพให้พ้นแผงควบคุม */
  setOffset(x, y) { this.off = [x, y]; this.applyOffset(); }
  applyOffset() { const { w, h } = this; if (!w) return; if (this.lock) { this.camera.fov = 48; this.camera.clearViewOffset(); this.camera.updateProjectionMatrix(); return; } const vis = Math.max(0.4, Math.min((w - Math.abs(this.off[0]) * 2) / Math.max(h - Math.abs(this.off[1]) * 2, 1), 1.5)); this.camera.fov = vis < 1.05 ? Math.min(58, 2 * Math.atan(Math.tan(16 * Math.PI / 180) * 1.05 / vis) * 180 / Math.PI) : 32; if (this.off[1]) this.camera.fov = Math.min(62, this.camera.fov * h / (h - Math.abs(this.off[1]) * 2)); this.camera.setViewOffset(w, h, this.off[0], this.off[1], w, h); this.camera.updateProjectionMatrix(); }

  setScene(id, opt) {
    if (this.set) { this.scene.remove(this.set.group); dispose(this.set.group); this.set.extra?.forEach((x) => x.dispose()); this.set.env.rt.dispose(); this.dome && dispose(this.dome); this.dome = null; }
    const S = this.set = buildScene(id, { renderer: this.renderer, opt }); this.scene.add(S.group); S.env.rt = makeEnv(this.renderer, S.env); this.scene.environment = S.env.rt.texture;
    this.scene.background = S.bg || S.cover || (S.bgColor ? new THREE.Color(S.bgColor) : new THREE.Color('#08090b')); this.scene.backgroundRotation.set(0, 0, 0); if (S.bgSky) { this.dome = sky(S.bgSky); this.scene.add(this.dome); }
    this.cover = S.cover; this.key.color.set(S.key[0]); this.key.intensity = S.key[1]; this.hemi.color.set(S.hemi[0]); this.hemi.groundColor.set(S.hemi[1]); this.hemi.intensity = S.hemi[2]; this.rim.intensity = S.key[1] * 0.7; this.controls.maxDistance = S.maxDist; this.pc.shadow.material.opacity = S.light ? 0.5 : 0.85; this.pc.under.visible = !S.light; this.makeReflect(); this.placeScene();
  }
  /* เลื่อนฉากให้พื้นอยู่ใต้โต๊ะ และขยายแท่นให้รับโต๊ะได้พอดี */
  placeScene() {
    const S = this.set, L = this.setup.L; if (!S) return; const f = this.floor = L ? L.floor * 0.01 : 0, b = L?.box; this.controls.maxDistance = L ? 46 : S.maxDist; this.controls.minDistance = this.bench ? 0.8 : 1.6; if (this.refl) this.refl.position.y = f + 0.004;
    if (!L) { S.group.position.y = S.baseY ??= S.group.position.y; return; }
    const U = { cx: (b.x0 + b.x1) / 2, w: b.x1 - b.x0, floor: L.floor, z0: Math.min(b.z0, L.onDesk ? b.z0 : -this.pc.L.W / 2), cz: L.cz, d: L.d };
    if (S.place) S.place(U); else S.group.position.set(U.cx * 0.01, f, U.cz * 0.01);
    if (S.plat) { const r = Math.hypot(U.w, U.d) * 0.005 + 0.9, q = S.platR, box = Array.isArray(q); S.plat.scale.set(0.01 * (box ? (U.w * 0.005 + 1.6) / q[0] : r / q), 0.01, 0.01 * (box ? (U.d * 0.005 + 1.8) / q[1] : r / q)); }
  }
  setLook(expo, bloom) { this.renderer.toneMappingExposure = expo * (this.set?.light ? 0.92 : 1.08); if (this.bloom) this.bloom.strength = bloom * 0.6 * (this.set?.light ? 0.5 : 1); }
  makeReflect() {
    if (this.refl) { this.refl.dispose?.(); this.refl.geometry.dispose(); this.refl.removeFromParent(); this.refl = null; } if (!this.q?.reflect || !this.set?.reflect) return;
    const m = this.refl = new Reflector(new THREE.CircleGeometry(14, 48), { textureWidth: 768, textureHeight: 768, multisample: 0, shader: { name: 'soft', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, k: { value: this.set.reflect } }, vertexShader: 'uniform mat4 textureMatrix; varying vec4 v; varying vec2 p; void main(){ v=textureMatrix*vec4(position,1.); p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform sampler2D tDiffuse; uniform float k; varying vec4 v; varying vec2 p; void main(){ vec2 u=v.xy/v.w; vec3 c=vec3(0.); for(int i=-2;i<=2;i++) for(int j=-2;j<=2;j++) c+=min(texture2D(tDiffuse,u+vec2(float(i),float(j))*.0028).rgb,vec3(3.)); gl_FragColor=vec4(c/25.*k*smoothstep(13.,3.,length(p)),1.); }' } });
    m.material.transparent = true; m.material.blending = THREE.AdditiveBlending; m.material.depthWrite = false; m.rotation.x = -Math.PI / 2; m.position.y = this.floor + 0.004; m.renderOrder = 1; this.scene.add(m);
  }

  goto(target, pos, time = 0.9) { this.fly = { a: this.controls.target.clone(), b: target.clone(), s: new THREE.Spherical().setFromVector3(this.camera.position.clone().sub(this.controls.target)), e: new THREE.Spherical().setFromVector3(pos.clone().sub(target)), t: 0, d: matchMedia('(prefers-reduced-motion:reduce)').matches ? 0.01 : time }; const f = this.fly; let d = f.e.theta - f.s.theta; d = ((d + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; f.dt = d; }
  /* ระยะกล้องที่เห็นกรอบขนาดที่กำหนด (มม.) เต็มพื้นที่ซึ่งไม่ถูกแผงบัง */
  fit([w, h]) { const t = Math.tan(this.camera.fov * Math.PI / 360), vw = (this.w - Math.abs(this.off[0]) * 2) / this.h, vh = 1 - Math.abs(this.off[1]) * 2 / this.h; return Math.max(w * 0.005 / (t * Math.max(0.25, vw)), h * 0.005 / (t * vh)); }
  frameSetup(cat) {
    const f = this.setup.focus(cat); if (!f) return false; const H = this.set?.hero, dir = (f.dir || new THREE.Vector3(...(H ? [H[0] * 0.8, Math.max(0.1, H[1]), H[2]] : [-0.2 * this.setup.L.side, 0.17, 1]))).clone().normalize();
    this.goto(f.target, f.target.clone().addScaledVector(dir, this.fit(f.size) + (cat === 'all' ? this.setup.L.d * (this.bench ? 0.0022 : 0.004) : 0))); return true;
  }
  /* มุมของโน้ตบุ๊ก */
  frameUnit(name) { const c = this.unit.cam(name); if (!c) return false; this.turnTo(c.turn); this.goto(c.target, c.target.clone().addScaledVector(c.dir, this.fit(c.size) + c.size[0] * 0.0016)); return true; }
  view(name) {
    this.shown = name;
    if (name === 'all' && this.bench) this.turnTo(0); if (name === 'all' && this.frameSetup('all')) return;
    if (this.bench) { if (!this.frameUnit(name)) this.frameUnit('hero'); return; }
    if (this.setup.L) { const a = { front: -Math.PI / 2 + 0.2, back: Math.PI / 2 - 0.2, right: Math.PI }[name]; this.turnTo(a || 0); if (a) name = 'side'; }
    const L = this.pc.L, c = new THREE.Vector3(0, (L.foot + L.H / 2) * 0.01, 0), d = Math.max(L.H, L.D) * 0.01 * (name === 'hero' ? this.set?.hero?.[3] || 3.15 : 2.75), V = { hero: this.set?.hero || [0.46, 0.13, 1], side: [0, 0.03, 1], front: [1, 0.08, 0.12], back: [-1, 0.12, -0.35], right: [0.15, 0.1, -1], top: [0.25, 1.35, 0.8], low: [0.5, -0.035, 1] }[name] || [0.46, 0.13, 1];
    this.goto(c, c.clone().add(new THREE.Vector3(V[0], V[1], V[2]).normalize().multiplyScalar(d)));
  }
  /* หมุนตัวเครื่องแทนการอ้อมกล้อง เพราะด้านหลังโต๊ะเป็นผนังและด้านข้างเป็นจอ */
  turnTo(a) { const c = this.body.root.rotation.y, T = Math.PI * 2; this.turn = c + ((((a - c) % T) + T * 1.5) % T - Math.PI); }
  focus(cat) { this.shown = cat; if (this.bench) { if (this.frameUnit(cat)) return; if (!['mouse', 'pad', 'desk', 'keyboard'].includes(cat) || (cat === 'keyboard' && !this.get().kb.on)) return this.view('all'); this.turnTo(0); } if (['monitor', 'mouse', 'pad', 'desk', 'keyboard'].includes(cat)) { if (!this.frameSetup(cat)) this.view('hero'); return; } const f = this.pc.focus(cat); if (!f) return this.view('hero'); const q = this.pc.root.quaternion.clone(); if (this.setup.L) { const a = f.dir.z < -0.5 ? Math.PI : 0; this.turnTo(a); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), a); } const t = f.target.clone().applyQuaternion(q).add(this.pc.root.position), p = f.dir.clone().applyQuaternion(q).multiplyScalar(f.dist).add(t); p.y = Math.max(p.y, 0.25); this.goto(t, p); }

  /* ล็อกมุมก้มลง 30 องศาจากหน้าโต๊ะ เห็นคีย์บอร์ดเต็มและขอบล่างของจอ */
  lockTyping(on) {
    this.lock = on; this.controls.enabled = !on; this.spin = on ? false : this.spin; if (on) { this.shown = 'typing'; this.applyOffset(); this.poseTyping(); } else { this.applyOffset(); }
  }
  /* ล็อกกล้องให้ตั้งฉากกับจอ เพื่อวางหน้าต่างเว็บทับพอดีกับภาพบนจอ */
  lockScreen(on) { this.lock = on ? 'screen' : false; this.controls.enabled = !on; if (on) { this.spin = false; this.turn = null; this.body.root.rotation.y = 0; this.shown = 'screen'; this.onTurn?.(); } this.applyOffset(); if (on) this.poseScreen(); }
  poseScreen(snap = false) {
    const o = this.setup.panel(); if (!o) return; o.updateWorldMatrix(true, false); o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox, M = o.matrixWorld, V = (x, y, z) => new THREE.Vector3(x, y, z), k = M.getMaxScaleOnAxis(), sw = (b.max.x - b.min.x) * k, sh = (b.max.y - b.min.y) * k, up = V(0, 1, 0).transformDirection(M), n = V(0, 0, 1).transformDirection(M);
    const top = 52, gap = 12, { w, h } = this, f = Math.min((w - gap * 2) / sw, (h - top - gap) / sh), c = V((b.min.x + b.max.x) / 2, (b.min.y + b.max.y) / 2, b.min.z).applyMatrix4(M), W = sw * f, H = sh * f; this.rect = { x: (w - W) / 2, y: top + (h - top - gap - H) / 2, w: W, h: H }; const tgt = c.addScaledVector(up, (this.rect.y + H / 2 - h / 2) / f), pos = tgt.clone().addScaledVector(n, h / 2 / Math.tan(this.camera.fov * Math.PI / 360) / f);
    if (W < 700 || H < 480) this.rect = { x: 0, y: top, w, h: h - top, full: true }; if (snap) { this.fly = null; this.controls.target.copy(tgt); this.camera.position.copy(pos); } else this.goto(tgt, pos, 1.1);
  }
  /* แก้สมการหาจุดยืนกล้อง: ขอบบนภาพพอดีส่วนล่างของจอ ขอบล่างพอดีหน้าคีย์บอร์ด โดยมุมก้มคงที่ */
  poseTyping(snap = false) {
    const L = this.setup.L, K = L?.kb; if (!K) return; const t = Math.tan(this.camera.fov * Math.PI / 360), asp = this.w / this.h, a = Math.PI / 6, S = Math.sin(a), C = Math.cos(a), at = (y, z) => [y * C - z * S, -y * S - z * C];
    const m = L.mons.reduce((q, x) => (Math.abs(x.p[0] - K.p[0]) < Math.abs(q.p[0] - K.p[0]) ? x : q)), M = at(m.p[1] - L.sh * 0.21, m.p[2]), F = at(K.p[1] + 6, K.p[2] + K.d / 2 + (K.rest ? 40 : 6)), top = 0.98 * t, low = (asp < 1 ? 0.7 : 0.8) * t;
    let f = (F[0] + low * F[1] - M[0] + top * M[1]) / (top + low); const near = K.w / 2 / (t * asp), far = [near / 0.95, near / 0.6]; f = F[1] - Math.min(Math.max(F[1] - f, far[0]), Math.max(far[1], far[0])); const v = F[0] + low * (F[1] - f), pos = new THREE.Vector3(K.p[0], v * C - f * S, -v * S - f * C).multiplyScalar(0.01), tgt = pos.clone().add(new THREE.Vector3(0, -S, -C).multiplyScalar((F[1] - f) * 0.01));
    if (snap) { this.fly = null; this.controls.target.copy(tgt); this.camera.position.copy(pos); } else this.goto(tgt, pos, 1.1);
  }
  /* ปุ่มคีย์บอร์ดที่อยู่ใต้เคอร์เซอร์ */
  pickKey(x, y) { const r = this.setup.rig; if (!r) return null; const h = this.ray(x, y).intersectObject(r.caps, false)[0]; return h ? r.keyAt(h.face) : null; }
  ray(x, y) { const b = this.el.getBoundingClientRect(), rc = this.rc ||= new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2((x - b.left) / b.width * 2 - 1, -(y - b.top) / b.height * 2 + 1), this.camera); return rc; }

  frame(now) {
    // จำกัดเฟรมตามที่ตั้งไว้ โดยยึดจังหวะจริงของจอ
    this.ticks = (this.ticks || 0) + 1; if (now - (this.t0 || 0) > 1000) { this.hz = Math.max((this.hz || 60) * 0.995, this.ticks * 1000 / (now - (this.t0 || now - 1000))); this.t0 = now; this.ticks = 0; }
    if (this.cap) { const iv = 1000 / this.cap; if (now < this.next - 1.2) return; this.next = now - this.next > iv ? now + iv : this.next + iv; }
    const raw = (now - this.last) / 1000; this.last = now; if (!this.set || !this.composer || !(this.pc.P || this.unit.cur)) return; const dt = Math.min(0.05, Math.max(0, raw)); this.t += dt; const s = this.get();
    if (this.turn != null) { const a = this.body.root.rotation, d = this.turn - a.y; a.y += d * (1 - Math.exp(-dt * 6)); if (Math.abs(d) < 0.003) { a.y = this.turn; this.turn = null; } this.onTurn?.(); }
    if (this.spin) this.body.root.rotation.y += dt * 0.42;
    if (this.fly) { const f = this.fly; f.t = Math.min(1, f.t + dt / f.d); const k = f.t < 0.5 ? 4 * f.t ** 3 : 1 - (-2 * f.t + 2) ** 3 / 2; this.controls.target.lerpVectors(f.a, f.b, k); const sp = new THREE.Spherical(f.s.radius + (f.e.radius - f.s.radius) * k, f.s.phi + (f.e.phi - f.s.phi) * k, f.s.theta + f.dt * k); this.camera.position.setFromSpherical(sp).add(this.controls.target); if (f.t >= 1) this.fly = null; }
    this.controls.dampingFactor = 1 - Math.exp(-dt * 5); this.controls.update(dt); const lo = this.floor + 0.12; if (this.camera.position.y < lo) this.camera.position.y = lo;
    if (this.bench) this.unit.tick(dt, s); else this.pc.tick(dt, s); this.setup.tick(dt); tickLeds(dt, this.body.power, this.body.inv); tickLcd(this.t); this.set.tick?.(this.t, dt, this.scene);
    this.fitCover();
    this.renderer.info.reset(); this.composer.render(dt); for (const f of this.onTick) f(this.t, dt);
    // ปรับความละเอียดอัตโนมัติเมื่อเฟรมเรตตก
    if (raw < 0.1) { this.acc += raw; this.n++; } if (this.acc > 0.8) { this.fps = this.n / this.acc; this.acc = 0; this.n = 0; if (this.qn === 'auto' && !document.hidden) this.adapt(); }
  }
  /* ลดความละเอียดเมื่อช้า แต่ถ้าลดแล้วไม่เร็วขึ้นแปลว่าไม่ได้ติดที่การ์ดจอ ให้คืนความคมชัดแล้วพักการปรับ */
  adapt() {
    const f = this.fps, goal = Math.min(this.cap || 999, this.hz || 60), set = (pr) => { this.pr = pr; this.cool = this.t; this.resize(); };
    if (this.t < (this.hold || 0)) return;
    if (this.probe) { const p = this.probe; if (++p.n < 2) return; this.probe = null; if (f < p.fps * 1.06) { this.hold = this.t + 45; set(p.pr); return; } this.rest = this.t + 40; }
    const low = this.dpr * this.q.min;
    if (f < goal * 0.86) { if (++this.slow > 1 && this.pr > low) { this.slow = 0; this.probe = { fps: f, pr: this.pr, n: 0 }; set(Math.max(low, this.pr * 0.88)); } return; }
    this.slow = 0; if (f > goal * 0.96 && this.pr < this.maxPr && this.t > (this.rest || 0)) { this.rest = this.t + 40; set(Math.min(this.maxPr, this.pr * 1.12)); }
  }
  shot() { this.composer.render(0); return new Promise((r) => this.renderer.domElement.toBlob(r, 'image/png')); }
  fitCover() { if (!this.cover?.image) return; const i = this.cover.image, a = this.w / this.h, b = i.width / i.height; this.cover.matrixAutoUpdate = true; if (a > b) { this.cover.repeat.set(1, b / a); this.cover.offset.set(0, (1 - b / a) / 2); } else { this.cover.repeat.set(a / b, 1); this.cover.offset.set((1 - a / b) / 2, 0); } }
  /* ภาพนิ่งตามขนาดที่ขอ ทำจบในจังหวะเดียวแล้วคืนกล้องกับขนาดจอเดิม จึงไม่เห็นภาพกระตุก
     view ว่างคือใช้มุมที่ดูอยู่ shift คือเลื่อนตัวเครื่องไปด้านข้างเป็นพิกเซล */
  still(w, h, view = '', shift = 0) {
    const cam = this.camera, tg = this.controls.target, root = this.body.root, k = matchMedia('(pointer:coarse)').matches ? 1 : 2, keep = { p: cam.position.clone(), q: cam.quaternion.clone(), t: tg.clone(), a: root.rotation.y, fly: this.fly, shown: this.shown, turn: this.turn, off: this.off, w: this.w, h: this.h };
    const out = document.createElement('canvas'); out.width = w; out.height = h;
    try {
      this.w = w; this.h = h; cam.aspect = w / h; this.off = [shift, 0]; this.applyOffset();
      if (view) { this.view(view); if (this.turn != null) root.rotation.y = this.turn; if (this.fly) { tg.copy(this.fly.b); cam.position.setFromSpherical(this.fly.e).add(tg); } cam.position.y = Math.max(cam.position.y, this.floor + 0.12); cam.lookAt(tg); }
      this.renderer.setPixelRatio(k); this.renderer.setSize(w, h, false); this.composer.setPixelRatio(k); this.composer.setSize(w, h); this.bloom.setSize(w / 2, h / 2); this.fitCover(); this.composer.render(0);
      const g = out.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(this.renderer.domElement, 0, 0, w, h);
    } finally {
      cam.position.copy(keep.p); cam.quaternion.copy(keep.q); tg.copy(keep.t); root.rotation.y = keep.a; Object.assign(this, { fly: keep.fly, shown: keep.shown, turn: keep.turn, off: keep.off, w: keep.w, h: keep.h }); this.size = ''; this.resize(); this.fitCover(); this.composer.render(0);
    }
    return out;
  }
  pick(x, y) { const rc = this.ray(x, y), hits = rc.intersectObjects([this.body.root, this.setup.root].filter((r) => r.visible), true); for (const h of hits) { let o = h.object; if (h.object.material?.transparent && h.object.material.depthWrite === false) continue; if (!o.visible) continue; while (o && !o.userData.part && o !== this.body.root && o !== this.setup.root) { if (!o.visible) break; o = o.parent; } if (o?.visible && o.userData.part) return o.userData.part; } return null; }
}
