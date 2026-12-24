import * as THREE from 'three';

const STRIP = 0.44;
/* หน้ากระดาษบนจอคอม: ข้อความชิดล่าง จะได้เห็นบรรทัดที่กำลังพิมพ์แม้เห็นจอแค่ครึ่งล่าง */
export class TypeScreen {
  constructor() { this.mat = new THREE.MeshBasicMaterial({ color: '#fff' }); this.text = ''; this.at = 0; this.on = true; this.accent = '#35c9ff'; this.asp = 0; }
  /* เท็กซ์เจอร์คลุมแค่แถบล่างของจอ และถอดรหัสสีในเชดเดอร์ ส่งขึ้นการ์ดจอจึงเร็วพอสำหรับทุกครั้งที่กดปุ่ม */
  fit(asp) {
    if (asp === this.asp) return; this.asp = asp; this.map?.dispose(); const cv = this.cv = document.createElement('canvas'); cv.width = Math.round(Math.min(2048, 900 * asp) / 4) * 4; cv.height = Math.round(900 * STRIP); this.c = cv.getContext('2d', { willReadFrequently: true, alpha: false });
    const t = this.map = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.flipY = false; t.repeat.set(1, -1 / STRIP); t.offset.set(0, 1); this.mat.map = t;
    this.mat.onBeforeCompile = (q) => { q.fragmentShader = q.fragmentShader.replace('#include <map_fragment>', 'vec4 tx=texture2D(map,vMapUv); diffuseColor.rgb*=pow(tx.rgb,vec3(2.2));'); }; this.mat.customProgramCacheKey = () => 'type'; this.mat.needsUpdate = true; this.draw();
  }
  /* ตัดบรรทัดตามความกว้างจริง โดยไม่แยกสระกับวรรณยุกต์ออกจากพยัญชนะ */
  wrap(t, w) { const c = this.c, out = [], seg = this.seg ||= typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('th', { granularity: 'word' }) : null; for (const p of t.split('\n')) { let l = ''; for (const q of seg ? [...seg.segment(p)].map((x) => x.segment) : p.split(/(?<= )/)) { if (l && c.measureText(l + q).width > w) { out.push(l); l = ''; } l += q; while (c.measureText(l).width > w && l.length > 1) { let n = l.length - 1; while (n > 1 && c.measureText(l.slice(0, n)).width > w) n--; out.push(l.slice(0, n)); l = l.slice(n); } } out.push(l); } return out; }
  draw(text = this.text, at = text.length) {
    this.text = text; this.at = at; const { c, cv } = this; if (!c) return; const W = cv.width, H = cv.height, pad = 74, S = 66, lh = 100, g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b0d12'); g.addColorStop(1, '#141821'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.font = `500 ${S}px "IBM Plex Sans Thai", "IBM Plex Sans Thai Looped", sans-serif`; c.textBaseline = 'alphabetic'; const y0 = H - 104, cut = text.slice(-1600), skip = text.length - cut.length, L = this.wrap(cut, W - pad * 2), max = 3, view = L.slice(-max);
    if (!text) { c.fillStyle = '#6b7280'; c.fillText('พิมพ์ได้เลย ข้อความจะขึ้นตรงนี้', pad + 14, y0); } view.forEach((l, i) => { c.globalAlpha = Math.min(1, 0.5 + (i + max - view.length) * 0.25); c.fillStyle = '#e9ecf2'; c.fillText(l, pad, y0 - (view.length - 1 - i) * lh); }); c.globalAlpha = 1;
    // เคอร์เซอร์: หาว่าอยู่บรรทัดไหนจากจำนวนตัวอักษรที่ผ่านมา
    if (this.on) { let left = Math.max(0, at - skip), i = 0, src = 0; for (; i < L.length - 1; i++) { const nl = cut[src + L[i].length] === '\n' ? 1 : 0; if (left < L[i].length + nl || (nl && left === L[i].length)) break; left -= L[i].length + nl; src += L[i].length + nl; } const row = i - (L.length - view.length); if (row >= 0) { c.fillStyle = this.accent; c.fillRect(pad + c.measureText(L[i].slice(0, left)).width + 3, y0 - (view.length - 1 - row) * lh - S * 0.86, 5, S * 1.12); } }
    c.fillStyle = '#1b202b'; c.fillRect(0, H - 44, W, 44); c.fillStyle = '#8b93a3'; c.font = '500 25px "IBM Plex Sans Thai", sans-serif'; c.fillText(`${[...text].length} ตัวอักษร`, pad, H - 14); this.map.needsUpdate = true;
  }
}
