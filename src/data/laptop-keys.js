/* ผังปุ่มโน้ตบุ๊ก หน่วยเป็นความกว้างปุ่มหนึ่งตัว แถวฟังก์ชันของเครื่องทั่วไปเตี้ยกว่าแถวอื่น */
const L = (s) => [...s].map((c) => [`Key${c}`]), R = (s) => s.split(' ').map((k) => [k]), F = Array.from({ length: 12 }, (_, i) => [`F${i + 1}`]);
const num = [['Backquote'], ...[...'1234567890'].map((c) => [`Digit${c}`]), ['Minus'], ['Equal']], UPDN = 'updn';
const std = [[['Escape'], ...F, ['PrintScreen'], ['Delete']], [...num, ['Backspace', 2]], [['Tab', 1.5], ...L('QWERTYUIOP'), ['BracketLeft'], ['BracketRight'], ['Backslash', 1.5]], [['CapsLock', 1.75], ...L('ASDFGHJKL'), ['Semicolon'], ['Quote'], ['Enter', 2.25]], [['ShiftLeft', 2.25], ...L('ZXCVBNM'), ['Comma'], ['Period'], ['Slash'], ['ShiftRight', 2.75]], [['ControlLeft', 1.25], ['Fn'], ['MetaLeft'], ['AltLeft'], ['Space', 5.75], ['AltRight'], ['ControlRight'], ['ArrowLeft'], UPDN, ['ArrowRight']]];
const mac = [[['Escape', 1.5], ...F, ['Power']], [...num, ['Backspace', 1.5]], [['Tab', 1.5], ...L('QWERTYUIOP'), ['BracketLeft'], ['BracketRight'], ['Backslash']], [['CapsLock', 1.75], ...L('ASDFGHJKL'), ['Semicolon'], ['Quote'], ['Enter', 1.75]], [['ShiftLeft', 2.25], ...L('ZXCVBNM'), ['Comma'], ['Period'], ['Slash'], ['ShiftRight', 2.25]], [['Fn'], ['ControlLeft'], ['AltLeft'], ['MetaLeft', 1.25], ['Space', 5], ['MetaRight', 1.25], ['AltRight'], ['ArrowLeft'], UPDN, ['ArrowRight']]];
const pad = [R('Home End PageUp PageDown'), R('NumLock NumpadDivide NumpadMultiply NumpadSubtract'), [...R('Numpad7 Numpad8 Numpad9'), ['NumpadAdd', 1, 2]], R('Numpad4 Numpad5 Numpad6'), [...R('Numpad1 Numpad2 Numpad3'), ['NumpadEnter', 1, 2]], [['Numpad0', 2], ['NumpadDecimal']]];
const K = 0.86, GAP = 0.22;
export const LAP_LAYS = { std: { w: 15, f: 0.66 }, num: { w: 15 + GAP + 4 * K, f: 0.66 }, mac: { w: 14.5, f: 1 } };
/* ชื่อบนปุ่มที่ต่างจากคีย์บอร์ดแยก */
export const MAC_NAMES = { Escape: 'esc', Backspace: 'delete', Tab: 'tab', CapsLock: 'caps', Enter: 'return', ShiftLeft: 'shift', ShiftRight: 'shift', Fn: 'fn', ControlLeft: 'ctrl', AltLeft: 'opt', AltRight: 'opt', MetaLeft: 'cmd', MetaRight: 'cmd', Power: '' };
export function lapKeys(id) {
  const o = LAP_LAYS[id], out = [], row = (items, x, i, k) => { const y = i ? o.f + i - 1 : 0, h = i ? 1 : o.f; for (const q of items) { if (q === UPDN) { out.push({ code: 'ArrowUp', x, y, w: k, h: 0.5, row: i }, { code: 'ArrowDown', x, y: y + 0.5, w: k, h: 0.5, row: i }); x += k; continue; } const [code, w = 1, n = 1] = q; out.push({ code, x, y, w: w * k, h: h + n - 1, row: i }); x += w * k; } };
  (id === 'mac' ? mac : std).forEach((r, i) => row(r, 0, i, 1)); if (id === 'num') pad.forEach((r, i) => row(r, 15 + GAP, i, K)); return out;
}
export const lapKbH = (id) => LAP_LAYS[id].f + 5;
