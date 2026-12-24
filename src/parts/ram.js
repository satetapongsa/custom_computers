import { Builder, cbox, extr, poly, plane } from '../core/builder.js';
import { paint, brush, plastic, gold, label, ink, chrome, isLight, pcbMat } from '../core/materials.js';
import { ledMat } from '../core/led.js';

/* แรมหนึ่งแถว: ยาวตามแกน y หนาตาม x สูงตาม z (ฐานเสียบอยู่ที่ z=0) */
export function buildRam(ram, positions) {
  const B = new Builder(), L = 133, h = ram.h, body = isLight(ram.body) && ram.top === 'crystal' ? brush(ram.body, 0.22) : paint(ram.body, 0.38), ac = brush(ram.accent, 0.4), led = ledMat('ram'), rgb = ram.rgb;
  const ledH = !rgb ? 0 : { bar: 9, wave: 11, crystal: 12, slash: 8, fin: 9, dom: 6 }[ram.top] || 8;
  const top = h - ledH;
  // เส้นขอบบนของฮีตสเปรดเดอร์ตามสไตล์ (u ตามความยาว, สูง)
  const P = {
    bar: [[-0.5, 0.9], [-0.36, 1], [-0.12, 1], [-0.08, 0.92], [0.08, 0.92], [0.12, 1], [0.36, 1], [0.5, 0.9]],
    wave: [[-0.5, 1], [-0.3, 0.86], [-0.12, 1], [0.12, 0.84], [0.3, 1], [0.5, 0.88]],
    crystal: [[-0.5, 0.95], [-0.3, 1], [0, 0.88], [0.3, 1], [0.5, 0.95]],
    slash: [[-0.5, 1], [-0.16, 1], [-0.08, 0.84], [0.42, 0.84], [0.5, 0.96]],
    fin: [[-0.5, 0.92], [-0.4, 1], [0.4, 1], [0.5, 0.92]], dom: [[-0.5, 1], [0.5, 1]], low: [[-0.5, 0.94], [-0.42, 1], [0.42, 1], [0.5, 0.94]],
  }[ram.top];
  const shape = poly([[-L / 2, 5], ...P.map(([u, k]) => [u * L, top * k]), [L / 2, 5]]);
  for (const x of positions) B.at([x, 0, 0], [Math.PI / 2, Math.PI / 2, 0], (b) => {
    // ภายในนี้: x = ความยาว, y = ความสูง, z = ความหนา
    b.add(cbox(L, h * 0.72, 1.2, 0.1), pcbMat('#0c0d0f', 133, 30), { p: [0, h * 0.36, 0] });
    b.add(cbox(L - 6, 3, 1.35, 0.1), gold(), { p: [0, 1.5, 0] });
    for (const s of [1, -1]) {
      b.at([0, 0, 0], [0, s > 0 ? 0 : Math.PI, 0], (k) => {
        k.add(extr(shape, 2.4, 0.6), body, { p: [0, 0, 0.7] });
        if (ram.top === 'bar' || ram.top === 'fin') k.add(extr(poly([[-L * 0.42, 9], [L * 0.1, 9], [L * 0.2, top * 0.82], [-L * 0.36, top * 0.82]]), 0.7, 0.3), ac, { p: [0, 0, 3] });
        if (ram.top === 'slash') for (let i = 0; i < 5; i++) k.add(extr(poly([[0, 8], [7, 8], [17, top * 0.78], [10, top * 0.78]]), 0.7, 0.3), ac, { p: [-52 + i * 13, 0, 3] });
        if (ram.top === 'wave') { k.add(extr(poly([[-L * 0.45, 10], [L * 0.2, 10], [L * 0.3, 16], [-L * 0.4, 16]]), 0.7, 0.3), ac, { p: [0, 0, 3] }); k.add(extr(poly([[L * 0.24, 9], [L * 0.45, 9], [L * 0.45, top * 0.74], [L * 0.36, top * 0.74]]), 0.7, 0.3), ac, { p: [0, 0, 3] }); }
        if (ram.top === 'dom') for (let i = 0; i < 3; i++) k.add(cbox(L * 0.94, 1.2, 0.8, 0.2), ac, { p: [0, 12 + i * 11, 3.2] });
        if (ram.top === 'low') k.add(cbox(L * 0.8, 6, 0.7, 0.2), ac, { p: [-4, h * 0.42, 3.1] });
        const lb = label(ram.brand.toUpperCase(), ram.top === 'crystal' ? '#5a4a22' : ink(ram.body), { size: 64 }), w = Math.min(46, 9 * lb.ratio);
        k.add(plane(w, w / lb.ratio), lb.mat, { p: [-10, top * 0.55, 3.9] });
        const d = label(ram.ddr, ink(ram.body), { size: 48, weight: 600 }); k.add(plane(5 * d.ratio, 5), d.mat, { p: [L * 0.37, top * 0.42, 3.9] });
      });
    }
    if (!rgb) { b.add(cbox(L * 0.84, 1.6, 6.4, 0.5), body, { p: [0, h - 1, 0] }); return; }
    if (ram.top === 'crystal') {
      for (let i = 0; i < 17; i++) { const u = (i + 0.5) / 17 - 0.5; b.add(extr(poly([[-L / 34, 0], [L / 34, 0], [0, 5.5 + (i % 2) * 3]]), 6.6, 1.6), led, { p: [u * L, h - ledH + 3.6, -3.3], led: u + 0.5 }); }
      b.add(cbox(L * 0.98, 6, 5.4, 0.8), led, { p: [0, h - ledH + 1, 0], led: 'x' });
    } else if (ram.top === 'dom') {
      b.add(cbox(L, 6.4, 8, 1.2), body, { p: [0, h - 4, 0] });
      for (let i = 0; i < 11; i++) b.add(cbox(5, 1, 3.6, 0.3), led, { p: [(i - 5) * 10.5, h - 0.7, 0], led: i / 11 });
      b.add(cbox(20, 1.2, 8.4, 0.3), chrome(), { p: [0, h - 1.4, 0] });
    } else {
      const lp = poly([[-L / 2, top * 0.86], ...P.map(([u, k]) => [u * L, top * k * 0.98]).reverse().reverse(), [L / 2, top * 0.86]]);
      void lp;
      b.add(extr(poly([[-L / 2 + 1, top * 0.8], [-L / 2 + 1, h - 3], [-L / 2 + 5, h], [L / 2 - 5, h], [L / 2 - 1, h - 3], [L / 2 - 1, top * 0.8]]), 5, 1.2), led, { p: [0, 0, -2.5], led: 'x' });
      if (ram.top === 'bar') { b.add(cbox(24, 6, 6.6, 0.8), body, { p: [0, h - 3.4, 0] }); const lb = label(ram.brand.toUpperCase(), ink(ram.body), { size: 48 }); const w = Math.min(20, 4 * lb.ratio); b.add(plane(w, w / lb.ratio), lb.mat, { p: [0, h - 0.2, 0], r: [-Math.PI / 2, 0, 0] }); }
      if (ram.top === 'fin') for (let i = 0; i < 9; i++) b.add(cbox(3, 5.5, 7, 0.6), body, { p: [(i - 4) * 14, h - 3, 0] });
    }
  });
  void plastic;
  return { group: B.build('ram') };
}
