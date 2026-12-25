import * as THREE from 'three';
import { Builder, cbox, disc, extr, plane, rrect, revolve } from '../core/builder.js';
import { calm, plastic, metal, dark, rubber, paint, label, ink, isLight, shade } from '../core/materials.js';
import { ledMat, ledGLSL, ledPc, zones } from '../core/led.js';
import { canvas, blob } from '../core/textures.js';
import { chars, KEY_NAMES } from '../data/index.js';
import { U, kbSize, capColor, legColor } from './kb-layout.js';
import { deskWood } from '../scenes/props.js';

const UP = [-Math.PI / 2, 0, 0], HITS = 6;
/* ระยะยกคีย์แคปตอนดูสวิตช์ ยิ่งสูงยิ่งจาง */
export const LIFT = 34;
/* ---------- รูปทรงคีย์แคป ----------
   h ความสูงและ a มุมเอียงของแต่ละแถว (แถวฟังก์ชัน ตัวเลข Q A Z ล่าง), top ระยะหดด้านบน, dish ความลึกแอ่ง, sph แอ่งกลม, r มุมมน */
const PROFILE = {
  cherry: { h: [9.4, 9.4, 7.9, 7.3, 7.7, 7.7], a: [9, 9, 4, -1, -6, -6], top: 5.6, back: 1.1, dish: 0.85, sph: false, r: 1.6, e: 0.5 },
  oem: { h: [11.2, 11.2, 9.4, 8.7, 9.1, 9.1], a: [11, 11, 6, 1, -5, -5], top: 5.8, back: 1.3, dish: 0.85, sph: false, r: 1.4, e: 0.45 },
  osa: { h: [10.6, 10.6, 9.1, 8.4, 8.8, 8.8], a: [9, 9, 4, 0, -6, -6], top: 5, back: 0.7, dish: 1, sph: true, r: 2.6, e: 0.9 },
  sa: { h: [14.2, 14.2, 12.6, 11.9, 12.6, 12.6], a: [12, 12, 6, 0, -7, -7], top: 5.6, back: 0.4, dish: 1.2, sph: true, r: 2.2, e: 0.8 },
  mda: { h: [11, 11, 9.6, 9, 9.6, 9.6], a: [9, 9, 4, 0, -5, -5], top: 3.9, back: 0.3, dish: 0.9, sph: true, r: 3, e: 1 },
  xda: { h: [8.6, 8.6, 8.6, 8.6, 8.6, 8.6], a: [0, 0, 0, 0, 0, 0], top: 3.4, back: 0, dish: 0.7, sph: true, r: 3, e: 1 },
  lap: { h: [1.5, 1.5, 1.5, 1.5, 1.5, 1.5], a: [0, 0, 0, 0, 0, 0], top: 0.7, back: 0, dish: 0.22, sph: true, r: 1.9, e: 0.25 },
  low: { h: [4.4, 4.4, 4.4, 4.4, 4.4, 4.4], a: [0, 0, 0, 0, 0, 0], top: 2.6, back: 0, dish: 0.45, sph: true, r: 2.2, e: 0.6 },
};
const ARC = 4, EDGE = 3, RING = 4 * (ARC + EDGE);
/* วงสี่เหลี่ยมมุมมน จำนวนจุดคงที่ เริ่มจากมุมขวาหน้า */
function ring(hx, hz, r) {
  r = Math.max(0.001, Math.min(r, hx, hz)); const o = [], C = [[hx - r, hz - r, 0], [-hx + r, hz - r, 1], [-hx + r, -hz + r, 2], [hx - r, -hz + r, 3]];
  C.forEach(([x, z, q], i) => { for (let j = 0; j <= ARC; j++) { const a = (q + j / ARC) * Math.PI / 2; o.push([x + Math.cos(a) * r, z + Math.sin(a) * r]); } const [x1, z1, q1] = C[(i + 1) % 4], a = q1 * Math.PI / 2, s = o.at(-1), t = [x1 + Math.cos(a) * r, z1 + Math.sin(a) * r]; for (let j = 1; j < EDGE; j++) o.push([s[0] + (t[0] - s[0]) * j / EDGE, s[1] + (t[1] - s[1]) * j / EDGE]); });
  return o;
}
/* คีย์แคปหนึ่งขนาด: ผิวต่อเนื่องจากฐาน ผ่านขอบมน ถึงแอ่งนิ้ว */
function capShape(w, d, row, pf, space, pitch = U, gap = 0.45) {
  const P = PROFILE[pf], hx = w * pitch / 2 - gap, hz = d * pitch / 2 - gap, H = P.h[row], tan = Math.tan(P.a[row] * Math.PI / 180), tx = hx - P.top / 2, tz = hz - P.top / 2, off = -P.back, pos = [], top = [], N = RING;
  const topY = (x, z) => { const u = x / tx, v = (z - off) / tz, g = d > 1.5 ? 0.3 : 1; const dish = space ? -0.7 * (v * v - 0.4) : P.sph ? P.dish * (Math.max(0, (Math.abs(x) - tx + 6.5) / 6.5) ** 2 * 0.5 + v * v * 0.5 * g) : P.dish * Math.max(0, (Math.abs(x) - Math.max(0, tx - 6.6)) / 6.6) ** 2; void u; return H - tan * (z - off) + dish - P.dish * 0.5; };
  const put = (rg, f, t) => { for (const [x, z] of rg) { const [a, b, c] = f(x, z); pos.push(a, b, c); top.push(t); } };
  // ผนังข้าง: ไล่จากฐานขึ้นไปใต้ขอบ
  const mix = (a, b, k) => a + (b - a) * k, lip = P.e;
  for (const k of [0, 0.5, 0.96]) put(ring(mix(hx, tx + lip * 0.5, k), mix(hz, tz + lip * 0.5, k), mix(P.r * 0.6, P.r + lip * 0.5, k)), (x, z) => [x, k * (topY(x, z + off * k) - lip), z + off * k], 0);
  for (const [q, y] of [[0.42, -0.62], [0.12, -0.2]]) put(ring(tx + lip * (q - 0.12), tz + lip * (q - 0.12), P.r + lip * q), (x, z) => [x, topY(x, z + off) + lip * y, z + off], q < 0.2 ? 0.9 : 0.4);
  const b = Math.min(tx, tz); for (const s of [0.07, 0.3, 0.62, 1]) put(ring(tx - b * s + 0.002, tz - b * s + 0.002, P.r * (1 - s)), (x, z) => [x, topY(x, z + off), z + off], 1);
  const rows = pos.length / 3 / N, idx = []; for (let i = 0; i < rows - 1; i++) for (let j = 0; j < N; j++) { const a = i * N + j, b2 = i * N + (j + 1) % N, c = a + N, e = b2 + N; idx.push(a, c, b2, b2, c, e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  // วงในสุดยุบเป็นเส้น ให้ใช้แนวฉากขึ้นตรงแทนค่าเพี้ยน
  const nor = g.attributes.normal; for (let j = (rows - 1) * N; j < rows * N; j++) nor.setXYZ(j, 0, 1, tan); return { pos: g.attributes.position.array, nor: nor.array, idx, top, H, off, tx, tz };
}

/* ---------- ตัวอักษรบนคีย์แคป ---------- */
const GRID = [16, 8];
const icon = {
  left: (c, s) => { c.moveTo(s, 0); c.lineTo(-s, 0); c.moveTo(-s * 0.2, -s * 0.7); c.lineTo(-s, 0); c.lineTo(-s * 0.2, s * 0.7); }, right: (c, s) => { c.moveTo(-s, 0); c.lineTo(s, 0); c.moveTo(s * 0.2, -s * 0.7); c.lineTo(s, 0); c.lineTo(s * 0.2, s * 0.7); }, up: (c, s) => { c.moveTo(0, s); c.lineTo(0, -s); c.moveTo(-s * 0.7, -s * 0.2); c.lineTo(0, -s); c.lineTo(s * 0.7, -s * 0.2); }, down: (c, s) => { c.moveTo(0, -s); c.lineTo(0, s); c.moveTo(-s * 0.7, s * 0.2); c.lineTo(0, s); c.lineTo(s * 0.7, s * 0.2); },
  back: (c, s) => icon.left(c, s * 1.15), menu: (c, s) => { for (const y of [-0.6, 0, 0.6]) { c.moveTo(-s * 0.8, y * s); c.lineTo(s * 0.8, y * s); } }, win: (c, s) => { for (const x of [-1, 0.12]) for (const y of [-1, 0.12]) c.rect(x * s * 0.9, y * s * 0.9, s * 0.79, s * 0.79); },
};
function legendTexture(sp, renderer) {
  const px = matchMedia('(pointer:coarse)').matches ? 128 : 192, [cv, c] = canvas(GRID[0] * px, GRID[1] * px); c.fillStyle = '#000'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = c.strokeStyle = '#fff'; c.lineCap = c.lineJoin = 'round';
  const put = (t, x, y, size, ax = 'left', ay = 'top') => { const mark = /^[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]$/.test(t); c.font = `600 ${size}px "IBM Plex Sans Thai", sans-serif`; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; const s = mark ? '\u00a0' + t : t, m = c.measureText(s), l = -m.actualBoundingBoxLeft, r = m.actualBoundingBoxRight, a = m.actualBoundingBoxAscent, d = m.actualBoundingBoxDescent; const w = r - l, h = a + d; c.fillText(s, x - l - (ax === 'center' ? w / 2 : ax === 'right' ? w : 0), y + a - (ay === 'middle' ? h / 2 : ay === 'bottom' ? h : 0)); };
  if (sp.legend !== 'none') sp.keys.forEach((k, i) => {
    if (i + 1 >= GRID[0] * GRID[1]) return; const x0 = ((i + 1) % GRID[0]) * px, y0 = Math.floor((i + 1) / GRID[0]) * px, q = px / 100; c.save(); c.beginPath(); c.rect(x0 + 2, y0 + 2, px - 4, px - 4); c.clip(); c.translate(x0, y0); c.scale(q, q);
    const ch = chars(k.code), nm = sp.names?.[k.code] ?? KEY_NAMES[k.code], wide = k.w > 1.1, num = k.code.startsWith('Numpad') && ch;
    if (num) put(ch[0], 50, 48, 40, 'center', 'middle');
    else if (ch && k.code !== 'Space') {
      const letter = /^Key/.test(k.code), th = sp.legend === 'th' && ch[2];
      if (th) { if (letter) put(ch[1], 14, 14, 41); else { put(ch[1], 15, 13, 28); put(ch[0], 15, 87, 32, 'left', 'bottom'); } put(ch[2], 87, 87, 35, 'right', 'bottom'); put(ch[3], 87, 14, 26, 'right', 'top'); }
      else if (letter) put(ch[1], 50, 46, 52, 'center', 'middle'); else { put(ch[1], 50, 15, 32, 'center'); put(ch[0], 50, 85, 34, 'center', 'bottom'); }
    } else if (icon[nm]) { c.translate(wide && nm === 'back' ? 30 : 50, 50); c.lineWidth = 5.5; c.beginPath(); icon[nm](c, 19); if (nm === 'win') c.fill(); else c.stroke(); }
    else { const t = nm ?? k.code; if (wide) put(t, 13, 50, 27, 'left', 'middle'); else put(t, 50, 50, t.length > 4 ? 23 : t.length > 3 ? 25 : 30, 'center', 'middle'); }
    c.restore();
  });
  const t = new THREE.CanvasTexture(cv); t.format = THREE.RedFormat; t.colorSpace = THREE.NoColorSpace; t.anisotropy = renderer?.capabilities.getMaxAnisotropy?.() || 8; t.flipY = false; return t;
}

/* ---------- วัสดุที่รู้จักการกดปุ่มและแสงไฟ ---------- */
const FX = `varying vec3 vPk, vLoc; varying float vU; uniform vec4 uHits[${HITS}]; uniform int uReact; uniform float uGlow; ${ledGLSL}
vec3 kbLight(){ vec3 b=led(vU,vec3(vPk.x,-vPk.z*1.6,0.)); vec3 c=b; 
  if(uReact>0){ float s=0.; for(int i=0;i<${HITS};i++){ float t=uHits[i].z; if(t>1.6) continue; float d=distance(vLoc.xz,uHits[i].xy); if(uReact==1) s+=exp(-d*d/420.)*exp(-t*4.5)*1.6; else { float e=(d-t*300.)/15.; s+=exp(-e*e)*exp(-t*2.8)*1.7+exp(-d*d/260.)*exp(-t*9.); } } s=min(s,2.); c=b*(.62+s*1.1)+mix(vec3(1.),hue(vLoc.x*.004+uT*.1),.35)*s*.75; }
  return c*uBright*uPower*uGlow*step(.001,uBright); }`;
function keyed(mat, K, kind) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, zones[K.zone || 'keyboard'].u, K.u, { uPc: ledPc, uSh: K.shine });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float aKey; uniform sampler2D uPress; uniform float uLift, uSpan; uniform mat4 uPc; varying vec3 vPk, vLoc; varying float vU; ${kind === 'cap' ? 'attribute vec4 aLeg; attribute vec3 aTop; attribute vec3 aInk; varying vec4 vLeg; varying vec3 vTop, vInk;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      ${kind === 'deck' ? '' : `transformed.y += ${kind === 'cap' ? 'uLift*(1.+.3*sin(aKey*2.4))' : '0.'} - texelFetch(uPress, ivec2(int(aKey+.5),0),0).x;`}
      vLoc=transformed; vU=position.x/uSpan+.5; vPk=(uPc*modelMatrix*vec4(position,1.)).xyz; ${kind === 'cap' ? 'vLeg=aLeg; vTop=aTop; vInk=aInk;' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      ${FX} uniform sampler2D uLeg; uniform vec2 uSh; uniform float uLift; ${kind === 'cap' ? 'varying vec4 vLeg; varying vec3 vTop, vInk; float gLeg, gSide;' : ''}`);
    if (kind === 'cap') s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `if(uLift>.01&&h11(floor(gl_FragCoord.x*.5)+floor(gl_FragCoord.y*.5)*113.)<uLift/${LIFT}.) discard;
      #include <color_fragment>
      vec2 q=vLeg.xy, dx=dFdx(q)/vec2(${GRID}.), dy=dFdy(q)/vec2(${GRID}.); float inn=step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.)*smoothstep(.9,.99,vTop.x);
      gLeg=textureGrad(uLeg,(vLeg.zw+clamp(q,.01,.99))/vec2(${GRID}.),dx,dy).r*inn; gSide=(1.-smoothstep(.2,.95,vTop.x));
      diffuseColor.rgb*=mix(.42,1.,smoothstep(-.05,.85,vTop.y)); diffuseColor.rgb=mix(diffuseColor.rgb,vInk,gLeg);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n vec3 kl=kbLight(); totalEmissiveRadiance+=kl*(gLeg*uSh.x*1.15+gSide*uSh.y*(.95-.45*vTop.y))+kl*(1.-vTop.y)*gSide*.10*step(.001,uBright);');
    if (kind === 'sw') s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=kbLight()*uSh.x;');
    if (kind === 'deck') s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float gm=texture2D(uLeg,vec2(vLoc.x,vLoc.z)/vec2(uSh)+.5).r; totalEmissiveRadiance+=kbLight()*gm*.8;').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb*=.26;');
  };
  mat.customProgramCacheKey = () => 'kb-' + kind; return mat;
}
/* แสงใต้ปุ่ม: สว่างใต้สวิตช์แล้วจางออก */
function glowMask(sp, Z) { const U = Z.P || 19.05, k = 2.4, [cv, c] = canvas(Math.ceil(Z.W * k), Math.ceil(Z.H * k)); c.fillStyle = '#000'; c.fillRect(0, 0, cv.width, cv.height); c.globalCompositeOperation = 'lighter'; for (const q of sp.keys) { const n = q.w > 3 ? 5 : q.w >= 1.75 ? 2 : 1; for (let i = 0; i < n; i++) { const x = (q.x + q.w * (i + 0.5) / n) * U * k, y = (q.y + q.h / 2) * U * k, r = 15 * k, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(0.5, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); } } const t = new THREE.CanvasTexture(cv); t.format = THREE.RedFormat; t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; }

/* ---------- ตัวเคส ---------- */
/* ผิวระหว่างวงสองวง แนวฉากเรียบตามเส้นรอบวง */
function skirt(A, B) { const n = A.length, pos = [], nor = [], idx = [], a = new THREE.Vector3(), b = new THREE.Vector3(); for (let i = 0; i <= n; i++) { const j = i % n, p = A[(j + n - 1) % n], q = A[(j + 1) % n]; a.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]); b.set(B[j][0] - A[j][0], B[j][1] - A[j][1], B[j][2] - A[j][2]); a.cross(b).normalize(); if (a.x * A[j][0] + a.z * A[j][2] < 0) a.negate(); pos.push(...A[j], ...B[j]); nor.push(a.x, a.y, a.z, a.x, a.y, a.z); if (i < n) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2)); g.setIndex(idx); return g; }
/* ขยายรูตามแนวฉากของแต่ละมุม ใช้ได้กับรูปหลายเหลี่ยมมุมฉาก */
const grow = (pts, e) => pts.map((p, i) => { const n = pts.length, a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], u = [Math.sign(p[0] - a[0]), Math.sign(p[1] - a[1])], v = [Math.sign(b[0] - p[0]), Math.sign(b[1] - p[1])]; return [p[0] + (u[1] + v[1]) * e, p[1] - (u[0] + v[0]) * e]; });
/* มุมรูที่มนเล็กน้อย */
function holePath(pts, r) { const h = new THREE.Path(), n = pts.length; pts.forEach((p, i) => { const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), s = [p[0] + (a[0] - p[0]) / la * r, p[1] + (a[1] - p[1]) / la * r], t = [p[0] + (b[0] - p[0]) / lb * r, p[1] + (b[1] - p[1]) / lb * r]; if (i) h.lineTo(...s); else h.moveTo(...s); h.quadraticCurveTo(...p, ...t); }); h.closePath(); return h; }
class Wire extends THREE.Curve { constructor(p) { super(); this.c = new THREE.CatmullRomCurve3(p, false, 'catmullrom', 0.5); this.arcLengthDivisions = p.length * 6; } getPoint(t, o) { return this.c.getPoint(t, o); } }

/* คีย์แคปทั้งชุดรวมเป็นเมชเดียว ใช้ร่วมกันทั้งคีย์บอร์ดแยกและแป้นโน้ตบุ๊ก */
function capMesh(sp, { W, H, P = U }, { u, gap, own, side = 0.45, zone }) {
  const shapes = new Map(), list = sp.keys.map((k) => { const id = `${k.w}|${k.h}|${k.row}|${k.code === 'Space'}`; if (!shapes.has(id)) shapes.set(id, capShape(k.w, k.h, k.row, sp.profile, k.code === 'Space', P, side)); return shapes.get(id); });
  const nv = list.reduce((q, s) => q + s.pos.length / 3, 0), ni = list.reduce((q, s) => q + s.idx.length, 0), pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), inkA = new Float32Array(nv * 3), legA = new Float32Array(nv * 4), topA = new Float32Array(nv * 3), keyA = new Float32Array(nv), idx = new Uint32Array(ni), C = new THREE.Color(), D = new THREE.Color(); let vo = 0, io = 0;
  sp.keys.forEach((k, i) => {
    const s = list[i], c = s.pos.length / 3, x = (k.x + k.w / 2) * P - W / 2, z = (k.y + k.h / 2) * P - H / 2, hx = capColor(sp, k.code); C.set(calm(hx, 0.6)); if (isLight(hx)) C.multiplyScalar(0.86); D.set(legColor(sp, k.code)); if (sp.paint[k.code]) D.set(isLight(hx) ? '#2a2c31' : '#e6e8ec'); if (isLight('#' + D.getHexString())) D.multiplyScalar(0.72);
    k.p = [x, z]; const wide = k.w > 1.1, S = P - PROFILE[sp.profile].top - 0.6 - (side - 0.45) * 2, lx = wide && !chars(k.code) ? -s.tx + S / 2 : 0, gx = (i + 1) % GRID[0], gy = Math.floor((i + 1) / GRID[0]);
    for (let j = 0; j < c; j++) { const v = vo + j, X = s.pos[j * 3], Y = s.pos[j * 3 + 1], Q = s.pos[j * 3 + 2]; pos.set([X + x, Y + gap, Q + z], v * 3); nor.set([s.nor[j * 3], s.nor[j * 3 + 1], s.nor[j * 3 + 2]], v * 3); col.set([C.r, C.g, C.b], v * 3); inkA.set([D.r, D.g, D.b], v * 3); legA.set([(X - lx) / S + 0.5, (Q - s.off) / S + 0.5, gx, gy], v * 4); topA.set([s.top[j], Y / s.H, 0], v * 3); keyA[v] = i; }
    for (const q of s.idx) idx[io++] = q + vo; vo += c;
  });
  const cg = new THREE.BufferGeometry(); for (const [nm, arr, sz] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['aInk', inkA, 3], ['aLeg', legA, 4], ['aTop', topA, 3], ['aKey', keyA, 1]]) cg.setAttribute(nm, new THREE.BufferAttribute(arr, sz)); cg.setIndex(new THREE.BufferAttribute(idx, 1)); cg.computeBoundingSphere();
  const shine = { value: new THREE.Vector2(sp.shine === 'legend' ? 1 : sp.shine === 'pudding' ? 0.35 : 0, sp.shine === 'pudding' ? 0.8 : 0) }, cm = keyed(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: sp.profile === 'sa' ? 0.38 : 0.58, metalness: 0 }), { u, shine, zone }, 'cap'), caps = new THREE.Mesh(cg, cm); caps.name = 'caps'; own.push(cm); return { caps, keyA };
}
/* ข้อมูลการกดหนึ่งพิกเซลต่อหนึ่งปุ่ม และค่าที่เชดเดอร์ใช้ร่วมกัน */
function pressData(sp, W, own) {
  const press = new Float32Array(128 * 4), pt = new THREE.DataTexture(press, 128, 1, THREE.RGBAFormat, THREE.FloatType); pt.needsUpdate = true; const hits = Array.from({ length: HITS }, () => new THREE.Vector4(0, 0, 9, 0)), leg = legendTexture(sp); own.push(pt, leg);
  return { press, pt, hits, u: { uPress: { value: pt }, uLift: { value: 0 }, uSpan: { value: W }, uHits: { value: hits }, uReact: { value: 0 }, uGlow: { value: sp.led ? 1 : 0 }, uLeg: { value: leg } } };
}
/* แป้นโน้ตบุ๊ก: ปุ่มเตี้ยเรียบในร่อง แสงลอดตัวอักษรและรอบปุ่ม จุดกำเนิดอยู่กลางร่องที่ระดับพื้นร่อง */
export function buildLapKeys(sp, zone = 'laptop') {
  const own = [], Z = { W: sp.L.w * sp.P, H: sp.L.h * sp.P, P: sp.P }, D = pressData(sp, Z.W, own), mask = glowMask(sp, Z), root = new THREE.Group(); own.push(mask);
  const { caps, keyA } = capMesh(sp, Z, { u: D.u, gap: 0.9, own, side: 1.15, zone }); root.add(caps);
  const pm = new THREE.MeshStandardMaterial({ color: sp.well, roughness: 0.6, metalness: 0 }), dg = new THREE.PlaneGeometry(Z.W + 1.6, Z.H + 1.6); dg.rotateX(-Math.PI / 2); dg.setAttribute('aKey', new THREE.BufferAttribute(new Float32Array(4).fill(127), 1)); keyed(pm, { zone, u: { ...D.u, uLeg: { value: mask } }, shine: { value: new THREE.Vector2(Z.W, Z.H) } }, 'deck'); own.push(pm); const deck = new THREE.Mesh(dg, pm); deck.position.y = 0.1; root.add(deck);
  const lamp = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#111' })), ck = sp.keys.find((k) => k.code === 'CapsLock'); lamp.position.set((ck.x + ck.w) * sp.P - Z.W / 2 - 3.2, 2.6, ck.y * sp.P - Z.H / 2 + 3.2); own.push(lamp.material); root.add(lamp);
  return { group: root, own, rig: new Rig(sp, { ...D, caps, lamp, keyA }), Z };
}

export function buildKeyboard(sp, shadowTo) {
  const Z = kbSize(sp), { W, H, a } = Z, root = new THREE.Group(), tilt = new THREE.Group(), n = sp.keys.length, own = [], cz = (Z.mf - Z.mb) / 2, cs = Math.cos(a), sn = Math.sin(a), lift = Z.front + sn * (Z.d / 2);
  tilt.rotation.x = a; tilt.position.y = lift; root.add(tilt);
  const lite = isLight(sp.body), body = sp.mat === 'alu' ? paint(calm(sp.body, 0.72), 0.5) : sp.mat === 'acr' ? plastic(calm(sp.body, 0.7), 0.18) : plastic(calm(sp.body, 0.66), 0.5), acc = paint(shade(calm(sp.accent, 0.8), 0.8), 0.42), r = sp.frame ? 7 : 5, led = ledMat('keyboard', 'strip', { gain: 1.35 });

  const { press, pt, hits, u } = pressData(sp, W, own), mask = glowMask(sp, Z); own.push(mask);
  const gap = sp.low ? 3.2 : 6.2, { caps, keyA } = capMesh(sp, Z, { u, gap, own }); tilt.add(caps);

  // สวิตช์และก้านสวิตช์ ก้านขยับตามปุ่ม
  const swm = (g, color, glow, kind, rough = 0.35) => { const m = keyed(new THREE.MeshStandardMaterial({ color: isLight(color) ? shade(color, 0.6) : color, roughness: rough, metalness: 0 }), { u, shine: { value: new THREE.Vector2(glow, 0) } }, kind); own.push(m); const o = new THREE.Mesh(g, m); tilt.add(o); return o; };
  const stack = (parts) => { let v = 0, t = 0; for (const [g] of parts) { v += g.attributes.position.count; t += g.index.count; } const P = new Float32Array(v * 3), N = new Float32Array(v * 3), K = new Float32Array(v), I = new Uint32Array(t); let a0 = 0, b0 = 0; for (const [g, x, y, z, key] of parts) { const p = g.attributes.position, q = g.attributes.normal; for (let i = 0; i < p.count; i++) { P.set([p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z], (a0 + i) * 3); N.set([q.getX(i), q.getY(i), q.getZ(i)], (a0 + i) * 3); K[a0 + i] = key; } for (let i = 0; i < g.index.count; i++) I[b0++] = g.index.getX(i) + a0; a0 += p.count; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('aKey', new THREE.BufferAttribute(K, 1)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); return g; };
  const hh = sp.low ? 2.6 : 5.4, foot = cbox(15.4, 1, 15.4, 0.3), hous = cbox(13.6, hh, 13.6, 1.8), sx = cbox(4, 3.4, 1.25, 0.2), sz = cbox(1.25, 3.4, 4, 0.2), base = cbox(7, 1.8, 5.6, 0.5), stab = cbox(6.4, hh * 0.8, 13, 0.8), A1 = [], A2 = [], A3 = [];
  sp.keys.forEach((k, i) => { const [x, z] = k.p; A1.push([hous, x, hh / 2 + 0.5, z, 127]); A3.push([foot, x, 0.5, z, 127]); A2.push([base, x, hh + 1, z, i], [sx, x, hh + 2.6, z, i], [sz, x, hh + 2.6, z, i]); const s = Math.max(k.w, k.h) >= 6 ? 50 : Math.max(k.w, k.h) >= 2 ? 11.9 : 0; if (s) for (const q of [-s, s]) { const dx = k.h > k.w ? 0 : q, dz = k.h > k.w ? q : 0; A3.push([stab, x + dx, hh * 0.4, z + dz, 127]); A2.push([sx, x + dx, hh + 1, z + dz, i], [sz, x + dx, hh + 1, z + dz, i]); } });
  swm(stack(A1), sp.sw.top, sp.led ? (isLight(sp.sw.top) ? 0.5 : 0.08) : 0, 'sw'); swm(stack(A3), sp.sw.bottom, 0, 'sw'); swm(stack(A2), sp.sw.stem, sp.led ? 0.12 : 0, 'sw', 0.3);
  // แผ่นเพลตใต้สวิตช์ มีแสงฟุ้งลอดออกมา
  const pm = new THREE.MeshStandardMaterial({ color: sp.frame ? sp.plate.hex : sp.body, roughness: 0.45, metalness: sp.plate.id === 'alu' || sp.plate.id === 'brass' || !sp.frame ? 0.7 : 0 }), dg = new THREE.PlaneGeometry(W + 2, H + 2); dg.rotateX(-Math.PI / 2); dg.setAttribute('aKey', new THREE.BufferAttribute(new Float32Array(4).fill(127), 1)); keyed(pm, { u: { ...u, uLeg: { value: mask } }, shine: { value: new THREE.Vector2(W, H) } }, 'deck'); own.push(pm); const deck = new THREE.Mesh(dg, pm); deck.position.y = 0.12; tilt.add(deck);

  // เคสด้านบน
  const B = new Builder(), rimT = sp.frame ? (sp.low ? 3.2 : 8.6) : 0, shape = rrect(Z.w, Z.d, r, 0, -cz), hole = sp.L.holes.map((h, i) => (i === 0 && sp.inRow ? [h[0], [15, 0], [15, 1], h[3]] : h));
  if (sp.frame) { for (const h of hole) shape.holes.push(holePath(grow(h, 0.045).map(([x, y]) => [x * U - W / 2, H / 2 - y * U]).reverse(), 1.4)); B.add(extr(shape, rimT + 3, 1.1, 8), body, { p: [0, -3, 0], r: UP }); }
  else B.add(extr(shape, 3, 0.9, 8), body, { p: [0, -3, 0], r: UP });
  B.add(plane(Z.w - 6, Z.d - 6), dark(), { p: [0, -1.4, cz], r: UP });
  const knob = (x, z, y, s = 1) => { B.at([x, y, z], UP, (b) => { b.add(disc(9.6 * s, 0.8, 0.3, 48), dark()); b.add(revolve([[0, 1], [8.6 * s, 1], [8.8 * s, 1.4], [8.8 * s, 11.4], [8.2 * s, 12.4], [7.4 * s, 12.4], [7.2 * s, 12], [0, 12]], 56), metal(lite ? '#b9bdc5' : shade(sp.accent, 0.9), 0.3)); for (let i = 0; i < 40; i++) { const q = i / 40 * Math.PI * 2; b.add(cbox(0.5, 0.7, 8.4, 0.15), metal('#2a2c31', 0.4), { p: [Math.cos(q) * 8.85 * s, Math.sin(q) * 8.85 * s, 6.4], r: [0, 0, q] }); } if (sp.led) b.add(revolve([[9 * s, 0.8], [10.4 * s, 0.8], [10.4 * s, 1.3], [9 * s, 1.3], [9 * s, 0.8]], 48), led, { led: 'uv' }); }); };
  const zl = -H / 2 - (sp.frame ? 16 : 13), num = sp.layout === 'full', ty = rimT; if (sp.inRow) knob((15.25 + 0.5) * U - W / 2, 0.5 * U - H / 2, ty); else if (sp.knob) knob(num ? 21.7 * U - W / 2 : W / 2 - 14, num ? 0.5 * U - H / 2 : zl, num ? (sp.frame ? ty : 0) : ty, 0.95);
  if (sp.k.screen) { const x = num ? 19.7 * U - W / 2 : W / 2 - (sp.knob && !sp.inRow ? 52 : 30), z = num ? 0.5 * U - H / 2 : zl; B.add(cbox(44, 2.4, 17, 0.8), plastic('#08090b', 0.14), { p: [x, ty + 1, z] }); const t = label(sp.k.brand.toUpperCase(), '#fff', { size: 72 }), w = Math.min(34, 6.4 * t.ratio); B.add(plane(w, w / t.ratio), ledMat('keyboard', 'strip', { map: t.map, gain: 1.5 }), { p: [x, ty + 2.3, z], r: UP, led: 'uv' }); }
  if (sp.ledge || (num && !sp.k.screen)) { const t = label(sp.k.brand.toUpperCase(), ink(sp.body), { size: 72 }), x = sp.ledge ? -W / 2 + 4 + 3 * t.ratio : 19.6 * U - W / 2; B.add(plane(5.6 * t.ratio, 5.6), t.mat, { p: [x, ty + 0.12, sp.ledge ? zl : 0.5 * U - H / 2], r: UP }); }
  if (sp.ledge) for (let i = 0; i < 3; i++) B.add(cbox(13, 1.6, 6, 0.7), plastic(lite ? '#8f949d' : '#2b2d32', 0.5), { p: [i * 15 - 15, ty + 0.6, zl] });
  const pg = B.build(); tilt.add(pg);
  const lamp = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#111' })); lamp.position.set(W / 2 - 4, rimT + 0.15, sp.frame ? H / 2 + 5 : H / 2 + 2); own.push(lamp.material); tilt.add(lamp);

  // ตัวถังด้านล่าง: ขอบบนเอียงตามมุมพิมพ์ ขอบล่างแนบโต๊ะ
  const E = new Builder(), at = (p, y) => [p[0], lift + y * cs - (p[1] + cz) * sn, y * sn + (p[1] + cz) * cs], R0 = ring(Z.w / 2 - 0.9, Z.d / 2 - 0.9, r - 0.6), mid = sp.frame ? 2.6 : 1.8;
  const R1 = R0.map((p) => at(p, -2.6)), R2 = R0.map((p) => at(p, -2.6 - mid)), inn = sp.frame ? 7 : 5, R3 = ring(Z.w / 2 - 1.4, Z.d / 2 - 1.4, r).map((p) => at(p, -2.6 - mid)), R4 = ring(Z.w / 2 - inn, Z.d / 2 - inn, r).map(([x, z]) => [x, 2.2, z + cz * cs]);
  E.add(skirt(R1, R2), sp.line ? led : sp.frame ? acc : dark(), { led: (v) => v.x / Z.w + v.z / Z.d * 0.4 + 0.5 }); E.add(skirt(R3, R4), sp.mat === 'acr' && sp.led ? ledMat('keyboard', 'strip', { gain: 0.55 }) : body, { led: (v) => v.x / Z.w + 0.5 });
  for (const sx1 of [-1, 1]) for (const z1 of [-1, 1]) E.add(cbox(26, 3, 8, 1), rubber(), { p: [sx1 * (Z.w / 2 - 32), 1.5, cz + z1 * (Z.d / 2 - 16)] });
  // ด้านหลัง: ช่องเสียบและป้ายยี่ห้อ
  const back = -Z.d / 2 * cs + cz + 2.4, by = lift + sn * Z.d / 2 - 12, lb = label(sp.k.brand.toUpperCase(), ink(sp.body), { size: 80 }); E.add(plane(6 * lb.ratio, 6), lb.mat, { p: [Z.w * 0.22, by, back - 2.8], r: [0, Math.PI, 0] }); E.add(cbox(13, 6, 5, 2), dark(), { p: [-Z.w * 0.28, by, back] });
  if (sp.wire !== 'none') { const c = plastic(sp.wireHex, 0.55), V = (x, y, z) => new THREE.Vector3(x, y, z), x0 = -Z.w * 0.28; E.add(cbox(11, 6, 18, 2), metal('#3a3d43', 0.35), { p: [x0, by, back - 9] }); E.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(x0, by, back - 16), V(x0, by - 2, back - 27), V(x0 + 7, 9, back - 36), V(x0 + 22, 8.6, back - 38)]), 24, 2.1, 9), c); shadowTo.wire = [x0 + 22, 8.6, back - 38]; }
  // ที่รองข้อมือ
  if (sp.rest !== 'none') { const m = sp.rest === 'wood' ? deskWood('walnut') : sp.rest === 'soft' ? plastic('#1b1c20', 0.75) : paint(calm(sp.accent, 0.6), 0.12), zc = cz + Z.d / 2 + 44, h1 = sp.low ? 9 : 17; E.add(cbox(Z.w, h1, 72, sp.rest === 'soft' ? 6 : 3.4), m, { p: [0, h1 / 2 + 1, zc] }); if (sp.rest === 'soft') E.add(cbox(Z.w - 6, 2.4, 66, 1), rubber(), { p: [0, 1.4, zc] }); shadowTo(E, Z.w * 0.98, 84, [0, 0.45, zc]); }
  shadowTo(E, Z.w * 0.98, Z.d * 1.02, [0, 0.4, cz]); if (sp.line || (sp.mat === 'acr' && sp.led)) E.add(plane(Z.w * 1.5, Z.d * 2.2), ledMat('keyboard', 'haze', { map: blob(1), gain: 0.09, clip: 'desk' }), { p: [0, 0.6, cz], r: UP, led: 0.5 });
  root.add(E.build());
  return { group: root, own, rig: new Rig(sp, { press, pt, hits, u, caps, lamp, keyA }) };
}

/* สายหลังโต๊ะ: ขดสปริงแล้วลากไปตกขอบโต๊ะ */
export function buildWire(sp, [x, y, z], edge, drop) {
  const V = (...p) => new THREE.Vector3(...p), c = plastic(sp.wireHex, 0.55), B = new Builder(), P = [V(x, y, z)]; let ex = x;
  if (sp.wire === 'coil') { const turns = 17, len = 92, R = 6.4, x0 = x + 26; B.add(disc(4.4, 24, 1, 24), metal('#b9bdc5', 0.25), { p: [x0 - 24, y, z], r: [0, Math.PI / 2, 0] }); B.add(disc(5, 6, 1, 24), metal('#3a3d43', 0.35), { p: [x0 - 15, y, z], r: [0, Math.PI / 2, 0] }); P.push(V(x0 - 2, y, z)); for (let i = 0; i <= turns * 14; i++) { const t = i / 14 * Math.PI * 2, k = Math.min(1, i / 8, (turns * 14 - i) / 8); P.push(V(x0 + 4 + len * i / (turns * 14), y - 0.6 + Math.cos(t) * R * k, z + Math.sin(t) * R * k)); } ex = x0 + len + 8; P.push(V(ex + 4, y - 3, z)); }
  const n = P.length, dz = z - edge, bx = ex + 34; P.push(V(ex + 22, y - 5, z - dz * 0.12), V(bx, 2.6, z - dz * 0.4), V(bx - 8, 2.4, z - dz * 0.75), V(bx - 6, 2.4, edge + 8), V(bx - 6, 1, edge - 5), V(bx - 6, -drop, edge - 9));
  B.add(new THREE.TubeGeometry(new Wire(P), n > 9 ? 620 : 70, 2.1, n > 9 ? 7 : 9), c); return B.build('kbwire');
}

/* ---------- การขยับปุ่ม ---------- */
export class Rig {
  constructor(sp, o) { Object.assign(this, o); this.sp = sp; this.map = new Map(sp.keys.map((k, i) => [k.code, i])); this.travel = sp.travel || (sp.low ? 2.6 : 3.7); const n = sp.keys.length; this.x = new Float32Array(n); this.v = new Float32Array(n); this.down = new Uint8Array(n); this.live = false; this.h = 0; this.lift = 0; this.liftTo = 0; }
  /* คืนข้อมูลปุ่มที่มีบนผังนี้ ถ้าไม่มีให้หาปุ่มที่ใกล้เคียง */
  find(code) { const i = this.map.get(code) ?? this.map.get({ NumpadEnter: 'Enter', NumpadAdd: 'Equal', NumpadSubtract: 'Minus', NumpadDecimal: 'Period', NumpadDivide: 'Slash', NumpadMultiply: 'Digit8', MetaRight: 'MetaLeft', IntlBackslash: 'Backslash', IntlRo: 'Slash' }[code] || (/^Numpad\d$/.test(code) ? `Digit${code[6]}` : /^F\d$/.test(code) ? `Digit${code[1]}` : '')); return i === undefined ? -1 : i; }
  set(i, v) { if (i < 0 || this.down[i] === +v) return false; this.down[i] = +v; this.live = true; if (v) { const k = this.sp.keys[i]; this.hits[this.h].set(k.p[0], k.p[1], 0, 1); this.h = (this.h + 1) % HITS; } return true; }
  up() { this.down.fill(0); this.live = true; }
  tick(dt) {
    for (const h of this.hits) if (h.z < 9) h.z += dt; if (Math.abs(this.liftTo - this.lift) > 0.01) { this.lift += (this.liftTo - this.lift) * (1 - Math.exp(-dt * 7)); this.u.uLift.value = this.lift < 0.05 ? 0 : this.lift; this.caps.visible = this.lift < LIFT - 0.4; }
    if (!this.live) return; let on = false; const st = Math.max(1, Math.ceil(dt / 0.004)), d = dt / st;
    for (let i = 0; i < this.x.length; i++) { const to = this.down[i] ? this.travel : 0; let { x, v } = { x: this.x[i], v: this.v[i] }; if (x === to && v === 0) continue; const k = this.down[i] ? 26000 : 9000, c = this.down[i] ? 300 : 132; for (let j = 0; j < st; j++) { v += ((to - x) * k - v * c) * d; x += v * d; if (x > this.travel) { x = this.travel; v *= -0.12; } } if (Math.abs(x - to) < 0.004 && Math.abs(v) < 0.5) { x = to; v = 0; } else on = true; this.x[i] = x; this.v[i] = v; this.press[i * 4] = x; }
    this.pt.needsUpdate = true; this.live = on;
  }
  /* ดัชนีปุ่มจากจุดที่คลิกโดนคีย์แคป */
  keyAt(face) { return this.sp.keys[this.keyA[face.a]]; }
}
