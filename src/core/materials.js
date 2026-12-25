import * as THREE from 'three';
import { grainNormal, brushed, perf, textTexture, pcbTexture, woodTexture, finTexture, boxShadow, carbonTexture } from './textures.js';
import { clips } from './led.js';

const cache = new Map();
const memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
const std = (o, ud = {}) => { const m = new THREE.MeshStandardMaterial(o); Object.assign(m.userData, ud); return m; };
const lum = (c) => { const k = new THREE.Color(c); return k.r * 0.3 + k.g * 0.59 + k.b * 0.11; };
export const isLight = (c) => lum(c) > 0.35;
export const ink = (c) => (isLight(c) ? '#2a2c31' : '#d9dce2');
export const shade = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();

/* ผิวที่หงายรับไฟเพดานเต็มๆ ต้องลดสีอ่อนลงอีก ไม่ให้ขาวจนกลืนรายละเอียด */
export const calm = (c, k = 0.58) => (isLight(c) ? shade(c, k) : c);
/* สีขาวจริงสะท้อนแสงราว 80% ไม่ใช่ 100% */
const real = (c) => { const k = new THREE.Color(c); return isLight(c) ? k.multiplyScalar(0.74) : k; };
/* เหล็กพ่นสีฝุ่น / พลาสติกด้าน / โลหะ */
export const paint = (color, rough = 0.52) => memo(`paint${color}${rough}`, () => std({ color: real(color), roughness: rough, metalness: isLight(color) ? 0.05 : 0.35, normalMap: grainNormal(), normalScale: new THREE.Vector2(0.22, 0.22) }, { box: 0.035 }));
export const plastic = (color, rough = 0.48) => memo(`pl${color}${rough}`, () => std({ color: real(color), roughness: rough, metalness: 0, normalMap: grainNormal(), normalScale: new THREE.Vector2(0.1, 0.1) }, { box: 0.05 }));
export const metal = (color, rough = 0.32) => memo(`me${color}${rough}`, () => std({ color, roughness: rough, metalness: 0.92 }));
export const brush = (color, rough = 0.5) => memo(`br${color}${rough}`, () => std({ color, roughness: rough, metalness: 0.9, roughnessMap: brushed(), bumpMap: brushed(), bumpScale: 0.25 }, { box: 0.012 }));
export const gloss = (color) => memo(`gl${color}`, () => std({ color, roughness: 0.12, metalness: 0.1 }));
export const rubber = () => memo('rub', () => std({ color: '#0c0c0d', roughness: 0.92, metalness: 0 }));
export const gold = () => metal('#d6a84e', 0.28);
export const copper = () => metal('#c37a4c', 0.3);
export const chrome = () => metal('#d9dce1', 0.12);
export const dark = () => memo('dark', () => std({ color: '#050506', roughness: 0.9, metalness: 0 }));
export const wood = (k) => memo('wd' + k, () => std({ map: woodTexture(k), roughness: 0.55, metalness: 0 }, { box: 0.004 }));
export const finMat = () => memo('finm', () => { const t = finTexture(); return std({ map: t, roughness: 0.55, metalness: 0.5 }, { box: 0.09 }); });
export const pcbMat = (color, W, H) => memo(`pcb${color}${W}${H}`, () => std({ map: pcbTexture(color, W, H), roughness: 0.42, metalness: 0.08 }));
export const glow = (color, k = 1.6) => memo(`glow${color}${k}`, () => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) }); return m; });

/* ตะแกรงเจาะรู โปร่งจริงด้วยแอลฟา ไม่ต้องสร้างรูเป็นเรขาคณิต */
export const mesh = (color, pitch = 5, kind = 'hex') => memo(`mesh${color}${pitch}${kind}`, () => {
  const t = perf(kind).clone(); t.repeat.set(1 / pitch, 1 / pitch / perf(kind).userData.ratio); t.needsUpdate = true;
  return std({ color, alphaMap: t, transparent: true, roughness: 0.55, metalness: 0.4, side: THREE.DoubleSide, depthWrite: false }, { box: 1, order: 1 });
});
/* กระจก: เงาสะท้อนเต็มความแรงแม้ตัวกระจกใส โดยไม่ต้องเรนเดอร์ฉากซ้ำ */
export const glass = (tint = 0.16, color = '#05070a') => memo(`glass${tint}${color}`, () => {
  const m = std({ color, roughness: 0.04, metalness: 0, transparent: true, opacity: tint, envMapIntensity: 0.75, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }, { order: 6 });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = totalSpecular + totalDiffuse*diffuseColor.a; gl_FragColor = vec4(outgoingLight, diffuseColor.a);'); };
  m.customProgramCacheKey = () => 'pcglass';
  return m;
});
export const acrylic = (color = '#cfd8e2', o = 0.22) => memo(`acr${color}${o}`, () => {
  const m = std({ color, roughness: 0.08, metalness: 0, transparent: true, opacity: o, depthWrite: false, side: THREE.FrontSide }, { order: 4 });
  return m;
});
export const fluid = (color) => memo('fl' + color, () => std({ color, roughness: 0.15, metalness: 0, emissive: color, emissiveIntensity: 0.55 }));

/* ป้ายตัวหนังสือ คืน {geo ratio, mat} ให้ผู้เรียกกำหนดความกว้าง */
export function label(text, color = '#e6e8ec', o = {}) {
  const t = textTexture(text, { color: '#fff', ...o });
  const mat = memo(`lb${t.uuid}${color}${o.metal || ''}`, () => std({ map: t, color, transparent: true, roughness: o.metal ? 0.25 : 0.6, metalness: o.metal ? 0.9 : 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, { order: 2 }));
  return { mat, ratio: t.userData.ratio, map: t };
}
/* วัสดุหน้าจอจากเท็กซ์เจอร์ */
export const screenMat = (t, k = 1.15) => memo('scr' + t.uuid + k, () => new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(k, k, k) }));

export const carbon = () => memo('carbon', () => std({ map: carbonTexture(), roughness: 0.38, metalness: 0.25 }, { box: 0.02 }));
/* เงานุ่มที่ถูกตัดตามกรอบโต๊ะ */
export const clipShadow = (kind, opacity) => { const m = new THREE.MeshBasicMaterial({ map: boxShadow(), transparent: true, depthWrite: false, opacity, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }); m.userData.order = 1; m.onBeforeCompile = (s) => { s.uniforms.uClip = clips[kind]; s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec2 vW; void main() {').replace('#include <project_vertex>', '#include <project_vertex>\n vW=(modelMatrix*vec4(transformed,1.)).xz;'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec2 vW; uniform vec4 uClip; void main() { if(vW.x<uClip.x||vW.x>uClip.z||vW.y<uClip.y||vW.y>uClip.w) discard;'); }; m.customProgramCacheKey = () => 'clipsh'; return m; };
/* อะลูมิเนียมชุบสี: ออกโลหะแต่ไม่มืดในห้องแสงน้อย */
export const alu = (color, rough = 0.4) => memo(`alu${color}${rough}`, () => std({ color: isLight(color) ? shade(color, 0.7) : shade(color, 1.85), roughness: rough, metalness: isLight(color) ? 0.55 : 0.4, envMapIntensity: 1.25, normalMap: grainNormal(), normalScale: new THREE.Vector2(0.08, 0.08) }, { box: 0.06 }));
