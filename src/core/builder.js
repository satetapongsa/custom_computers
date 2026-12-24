import * as THREE from 'three';

/* รวมเรขาคณิตหลายร้อยชิ้นเป็นเมชเดียวต่อหนึ่งวัสดุ เพื่อให้จำนวนครั้งที่สั่งวาดต่ำ */
const m4 = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), n3 = new THREE.Matrix3(), v = new THREE.Vector3(), n = new THREE.Vector3();

export class Builder {
  constructor() { this.bins = new Map(); this.stack = []; }

  add(geo, mat, o = {}) {
    const { p = [0, 0, 0], r = [0, 0, 0], s = 1, led = 0 } = o;
    const sc = Array.isArray(s) ? s : [s, s, s];
    const m = new THREE.Matrix4().compose(p3.fromArray(p), q.setFromEuler(e.set(r[0], r[1], r[2])), s3.fromArray(sc));
    for (let i = this.stack.length - 1; i >= 0; i--) m.premultiply(this.stack[i]);
    if (!this.bins.has(mat)) this.bins.set(mat, []);
    this.bins.get(mat).push({ geo, m, led });
    return this;
  }

  at(p, r, fn, s = 1) {
    this.stack.push(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(r || [0, 0, 0]))), new THREE.Vector3(s, s, s)));
    fn(this);
    this.stack.pop();
    return this;
  }

  /* คืนรายการ {geo, mat} */
  parts() {
    const out = [];
    for (const [mat, items] of this.bins) out.push({ mat, geo: merge(items, mat.userData) });
    return out;
  }

  build(name = '') {
    const g = new THREE.Group();
    g.name = name;
    for (const { geo, mat } of this.parts()) {
      const mesh = new THREE.Mesh(geo, mat);
      if (mat.userData.order) mesh.renderOrder = mat.userData.order;
      mesh.matrixAutoUpdate = false;
      g.add(mesh);
    }
    return g;
  }
}

function merge(items, ud) {
  let nv = 0, ni = 0;
  for (const { geo } of items) { nv += geo.attributes.position.count; ni += geo.index ? geo.index.count : geo.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2);
  const led = ud.led ? new Float32Array(nv) : null;
  const idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  let vo = 0, io = 0;
  for (const { geo, m, led: L } of items) {
    const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, c = P.count;
    n3.getNormalMatrix(m);
    const flip = m.determinant() < 0;
    let lo = 0, span = 1, axis = -1;
    if (led && typeof L === 'string' && L !== 'uv') {
      axis = 'xyz'.indexOf(L);
      geo.computeBoundingBox();
      lo = geo.boundingBox.min.getComponent(axis);
      span = Math.max(1e-4, geo.boundingBox.max.getComponent(axis) - lo);
    }
    for (let i = 0; i < c; i++) {
      const k = vo + i;
      v.fromBufferAttribute(P, i);
      if (led) led[k] = axis >= 0 ? (v.getComponent(axis) - lo) / span : L === 'uv' ? U.getX(i) : typeof L === 'function' ? L(v) : L;
      v.applyMatrix4(m).toArray(pos, k * 3);
      n.fromBufferAttribute(N, i).applyMatrix3(n3).normalize().toArray(nor, k * 3);
      if (ud.box) {
        const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
        const K = ud.box;
        if (az >= ax && az >= ay) { uv[k * 2] = v.x * K; uv[k * 2 + 1] = v.y * K; }
        else if (ay >= ax) { uv[k * 2] = v.x * K; uv[k * 2 + 1] = v.z * K; }
        else { uv[k * 2] = v.z * K; uv[k * 2 + 1] = v.y * K; }
      } else if (U) { uv[k * 2] = U.getX(i); uv[k * 2 + 1] = U.getY(i); }
    }
    const I = geo.index, cnt = I ? I.count : c;
    for (let i = 0; i < cnt; i += 3) {
      const a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, d = I ? I.getX(i + 2) : i + 2;
      idx[io++] = vo + a; idx[io++] = vo + (flip ? d : b); idx[io++] = vo + (flip ? b : d);
    }
    vo += c;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (led) g.setAttribute('aLed', new THREE.BufferAttribute(led, 1));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeBoundingSphere();
  return g;
}

/* ---------- รูปทรงพื้นฐาน (หน่วยมิลลิเมตร) ---------- */

/* กล่องลบมุม: เงาไฮไลต์วิ่งตามขอบเหมือนของจริง ใช้แค่ 44 สามเหลี่ยม */
export function cbox(w, h, d, b = 1) {
  b = Math.min(b, w / 2.01, h / 2.01, d / 2.01);
  const x = w / 2, y = h / 2, z = d / 2, pos = [], nor = [], idx = [];
  const id = (sx, sy, sz, ax) => {
    const c = [sx * (ax === 0 ? x : x - b), sy * (ax === 1 ? y : y - b), sz * (ax === 2 ? z : z - b)];
    pos.push(...c); nor.push(ax === 0 ? sx : 0, ax === 1 ? sy : 0, ax === 2 ? sz : 0);
    return pos.length / 3 - 1;
  };
  const V = {};
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) for (const a of [0, 1, 2]) V[`${sx},${sy},${sz},${a}`] = id(sx, sy, sz, a);
  const g = (sx, sy, sz, a) => V[`${sx},${sy},${sz},${a}`];
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), O = new THREE.Vector3();
  const tri = (i, j, k) => {
    A.fromArray(pos, i * 3); B.fromArray(pos, j * 3); C.fromArray(pos, k * 3);
    O.copy(A).add(B).add(C);
    const nn = B.clone().sub(A).cross(C.clone().sub(A));
    if (nn.dot(O) >= 0) idx.push(i, j, k); else idx.push(i, k, j);
  };
  const quad = (a, b2, c, d2) => { tri(a, b2, c); tri(a, c, d2); };
  for (const s of [-1, 1]) {
    quad(g(s, -1, -1, 0), g(s, 1, -1, 0), g(s, 1, 1, 0), g(s, -1, 1, 0));
    quad(g(-1, s, -1, 1), g(1, s, -1, 1), g(1, s, 1, 1), g(-1, s, 1, 1));
    quad(g(-1, -1, s, 2), g(1, -1, s, 2), g(1, 1, s, 2), g(-1, 1, s, 2));
    for (const t of [-1, 1]) {
      quad(g(s, t, -1, 0), g(s, t, 1, 0), g(s, t, 1, 1), g(s, t, -1, 1));
      quad(g(s, -1, t, 0), g(s, 1, t, 0), g(s, 1, t, 2), g(s, -1, t, 2));
      quad(g(-1, s, t, 1), g(1, s, t, 1), g(1, s, t, 2), g(-1, s, t, 2));
      for (const u of [-1, 1]) tri(g(s, t, u, 0), g(s, t, u, 1), g(s, t, u, 2));
    }
  }
  return mk(pos, nor, idx);
}
function mk(pos, nor, idx, uv) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv || new Array(pos.length / 3 * 2).fill(0), 2));
  g.setIndex(idx);
  return g;
}
const UB = new THREE.BoxGeometry(1, 1, 1);
export const unitBox = UB;

/* ผิวหมุนรอบแกน z จากโปรไฟล์ [[r,z],...] ขอบคมทุกช่วง */
export function revolve(profile, seg = 32, a0 = 0, a1 = Math.PI * 2) {
  const pos = [], nor = [], uv = [], idx = [];
  for (let i = 0; i < profile.length - 1; i++) {
    const [r0, z0] = profile[i], [r1, z1] = profile[i + 1];
    let nr = -(z1 - z0), nz = r1 - r0; const l = Math.hypot(nr, nz) || 1; nr /= -l; nz /= -l;
    const base = pos.length / 3;
    for (let j = 0; j <= seg; j++) {
      const a = a0 + (a1 - a0) * j / seg, c = Math.cos(a), s = Math.sin(a);
      pos.push(r0 * c, r0 * s, z0, r1 * c, r1 * s, z1);
      nor.push(nr * c, nr * s, nz, nr * c, nr * s, nz);
      uv.push(j / seg, i / (profile.length - 1), j / seg, (i + 1) / (profile.length - 1));
      if (j < seg) { const k = base + j * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    }
  }
  return mk(pos, nor, idx, uv);
}
/* ทรงกระบอกลบมุม แกน z จาก z=0 ถึง h (โปรไฟล์วิ่งจากล่างขึ้นบน ผิวหันออก) */
export const disc = (r, h, b = 1, seg = 32) => revolve([[0, 0], [r, 0], [r, h - b], [r - b, h], [0, h]], seg);
export const pipe = (r0, r1, z0, z1, seg = 40) => revolve([[r0, z0], [r1, z0], [r1, z1], [r0, z1], [r0, z0]], seg);

export function poly(pts, holes = []) {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) s.holes.push(h);
  return s;
}
export function rrect(w, h, r = 4, cx = 0, cy = 0, P = THREE.Shape) {
  const s = new P(), x = cx - w / 2, y = cy - h / 2;
  r = Math.min(r, w / 2, h / 2);
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
export const rrHole = (w, h, r, cx, cy) => rrect(w, h, r, cx, cy, THREE.Path);
export const circHole = (r, cx = 0, cy = 0) => { const h = new THREE.Path(); h.absarc(cx, cy, r, 0, Math.PI * 2, true); return h; };
/* แผ่นอัดรูป: z จาก 0 ถึง depth รวมขอบลบมุมแล้ว */
export function extr(shape, depth, bevel = 0.8, curve = 10) {
  const b = Math.min(bevel, depth / 2.01);
  const g = new THREE.ExtrudeGeometry(shape, { depth: depth - b * 2, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: curve });
  g.translate(0, 0, b);
  probe.fn?.(shape, g);
  return g;
}
/* จุดเสียบตัวตรวจรูปทรง ใช้เฉพาะตอนพัฒนา */
export const probe = { fn: null };
export const plane = (w, h) => new THREE.PlaneGeometry(w, h);
export function tube(pts, r = 3, seg = 24, rad = 8, tension = 0.5) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', tension);
  return new THREE.TubeGeometry(c, seg, r, rad, false);
}
/* ท่อแข็งดัดมุม */
export function rigid(pts, r, bend = 18, rad = 14) {
  const P = pts.map((p) => new THREE.Vector3(...p)), path = new THREE.CurvePath();
  let cur = P[0].clone();
  for (let i = 1; i < P.length - 1; i++) {
    const a = P[i].clone().sub(P[i - 1]), b = P[i + 1].clone().sub(P[i]);
    const k = Math.min(bend, a.length() / 2.05, b.length() / 2.05);
    const s = P[i].clone().addScaledVector(a.normalize(), -k), t = P[i].clone().addScaledVector(b.normalize(), k);
    if (s.distanceTo(cur) > 0.01) path.add(new THREE.LineCurve3(cur.clone(), s));
    path.add(new THREE.QuadraticBezierCurve3(s, P[i].clone(), t));
    cur = t;
  }
  path.add(new THREE.LineCurve3(cur, P.at(-1).clone()));
  return new THREE.TubeGeometry(path, P.length * 14, r, rad, false);
}

/* ใบพัด: แต่ละใบบิดมุมตามแนวรัศมีและมีความหนา */
export function bladesGeo({ hub = 21, tip = 55, count = 9, depth = 18, sweep = 0.55, fill = 0.82, dir = 1, th = 0.9 }) {
  const R = 7, C = 5, pos = [], uv = [], idx = [];
  for (let b = 0; b < count; b++) {
    const a0 = (b / count) * Math.PI * 2;
    for (const side of [1, -1]) {
      const base = pos.length / 3;
      for (let i = 0; i <= R; i++) {
        const s = i / R, r = hub + (tip - hub) * s, half = (Math.PI / count) * fill * (0.78 + 0.32 * s - 0.18 * s * s * s);
        const mid = a0 + dir * sweep * Math.pow(s, 1.4);
        for (let j = 0; j <= C; j++) {
          const c = (j / C) * 2 - 1, a = mid + c * half * dir, D = depth * (0.5 - 0.2 * s);
          const z = c * D * 0.95 + (1 - c * c) * depth * 0.1 + side * th * (1 - 0.6 * Math.abs(c));
          pos.push(Math.cos(a) * r, Math.sin(a) * r, z);
          uv.push(s, j / C);
          if (i < R && j < C) {
            const k = base + i * (C + 1) + j, up = side * dir > 0;
            const A = k, B = k + C + 1, E1 = k + 1, F1 = k + C + 2;
            if (up) idx.push(A, B, E1, E1, B, F1); else idx.push(A, E1, B, E1, F1, B);
          }
        }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
export function rng(seed = 7) { let a = seed; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function dispose(obj) { obj.traverse((o) => { if (o.geometry && !o.userData.shared) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); obj.removeFromParent(); }
