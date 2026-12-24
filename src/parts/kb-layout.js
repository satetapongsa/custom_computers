import { KEYBOARDS, KEYCAPS, SWITCHES, PLATES, LAYOUTS, layoutKeys, isAccent, isMod, byId } from '../data/index.js';

/* รวมค่าของรุ่นกับค่าที่ผู้ใช้แต่งเอง ใช้ร่วมกันทั้งโมเดล เสียง และเมนู */
export const U = 19.05;
export function kbSpec(s) {
  const q = s.kb, k = byId(KEYBOARDS, q.id), caps = byId(KEYCAPS, q.caps || k.caps), sw = byId(SWITCHES, q.sw || k.sw), layout = q.layout || k.layout, low = k.low;
  const c = { base: q.a || caps.base, mod: q.m || caps.mod, acc: q.c || caps.acc, leg: q.leg || caps.leg, legm: q.leg || caps.legm, lega: q.leg || caps.lega };
  const L = LAYOUTS[layout], knob = k.knob, inRow = knob && !!L.knobAt, ledge = (k.screen || (knob && !inRow)) && layout !== 'full';
  return { k, capset: caps, c, sw, layout, L, low, knob, inRow, ledge, frame: k.style === 'frame', mat: k.mat, body: q.body || k.body, accent: q.accent || k.accent, plate: byId(PLATES.map(([id, name, hex]) => ({ id, name, hex })), q.plate || (k.mat === 'alu' ? 'alu' : 'fr4')), profile: low ? 'low' : q.profile || (caps.profile === 'low' ? 'cherry' : caps.profile), shine: k.led ? q.shine || caps.shine : '', led: k.led, line: k.line && k.led, wire: q.wire || k.wire, wireHex: q.wireHex || (q.caps || q.c ? c.acc : k.accent), legend: q.legend, rest: q.rest, paint: q.paint, keys: layoutKeys(layout, knob) };
}
export const capColor = (sp, code) => (sp.paint[code] || (isAccent(code) ? sp.c.acc : isMod(code) ? sp.c.mod : sp.c.base));
export const legColor = (sp, code) => (isAccent(code) ? sp.c.lega : isMod(code) ? sp.c.legm : sp.c.leg);
/* ขนาดภายนอกเป็นมิลลิเมตร ไม่รวมที่รองข้อมือ */
export function kbSize(sp) {
  const mx = sp.frame ? 9 : 4, mf = sp.frame ? 9 : 4, mb = (sp.frame ? 9 : 4) + (sp.ledge ? 20 : 0), W = sp.L.w * U, H = sp.L.h * U;
  return { W, H, mx, mf, mb, w: W + mx * 2, d: H + mf + mb, a: sp.low ? 0.055 : 0.1, front: sp.low ? 9 : 14 };
}
