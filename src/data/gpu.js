import { slug } from './util.js';
// [ชิป, ซีรีส์, วัตต์, แรม, ระดับขนาดการ์ด 0-3]
const N = [
  ['RTX 5090', 'RTX 50', 575, '32GB GDDR7', 3], ['RTX 5080', 'RTX 50', 360, '16GB GDDR7', 3],
  ['RTX 5070 Ti', 'RTX 50', 300, '16GB GDDR7', 2], ['RTX 5070', 'RTX 50', 220, '12GB GDDR7', 2],
  ['RTX 5060 Ti', 'RTX 50', 180, '8/16GB GDDR7', 1], ['RTX 5060', 'RTX 50', 145, '8GB GDDR7', 1], ['RTX 5050', 'RTX 50', 130, '8GB GDDR6', 0],
  ['RTX 4090', 'RTX 40', 450, '24GB GDDR6X', 3], ['RTX 4080 Super', 'RTX 40', 320, '16GB GDDR6X', 3], ['RTX 4080', 'RTX 40', 320, '16GB GDDR6X', 3],
  ['RTX 4070 Ti Super', 'RTX 40', 285, '16GB GDDR6X', 2], ['RTX 4070 Ti', 'RTX 40', 285, '12GB GDDR6X', 2], ['RTX 4070 Super', 'RTX 40', 220, '12GB GDDR6X', 2],
  ['RTX 4070', 'RTX 40', 200, '12GB GDDR6X', 2], ['RTX 4060 Ti', 'RTX 40', 165, '8/16GB GDDR6', 1], ['RTX 4060', 'RTX 40', 115, '8GB GDDR6', 0],
  ['RTX 3090 Ti', 'RTX 30', 450, '24GB GDDR6X', 3], ['RTX 3090', 'RTX 30', 350, '24GB GDDR6X', 3], ['RTX 3080 Ti', 'RTX 30', 350, '12GB GDDR6X', 2],
  ['RTX 3080', 'RTX 30', 320, '10GB GDDR6X', 2], ['RTX 3070 Ti', 'RTX 30', 290, '8GB GDDR6X', 2], ['RTX 3070', 'RTX 30', 220, '8GB GDDR6', 2],
  ['RTX 3060 Ti', 'RTX 30', 200, '8GB GDDR6', 1], ['RTX 3060', 'RTX 30', 170, '12GB GDDR6', 1], ['RTX 3050', 'RTX 30', 130, '8GB GDDR6', 0],
  ['RTX 2080 Ti', 'RTX 20', 260, '11GB GDDR6', 2], ['RTX 2080 Super', 'RTX 20', 250, '8GB GDDR6', 2], ['RTX 2080', 'RTX 20', 225, '8GB GDDR6', 2],
  ['RTX 2070 Super', 'RTX 20', 215, '8GB GDDR6', 1], ['RTX 2070', 'RTX 20', 185, '8GB GDDR6', 1], ['RTX 2060 Super', 'RTX 20', 175, '8GB GDDR6', 1], ['RTX 2060', 'RTX 20', 160, '6GB GDDR6', 1],
  ['GTX 1660 Ti', 'GTX', 120, '6GB GDDR6', 0], ['GTX 1660 Super', 'GTX', 125, '6GB GDDR6', 0], ['GTX 1650', 'GTX', 75, '4GB GDDR5', 0],
  ['GTX 1080 Ti', 'GTX', 250, '11GB GDDR5X', 2], ['GTX 1080', 'GTX', 180, '8GB GDDR5X', 1], ['GTX 1070', 'GTX', 150, '8GB GDDR5', 1], ['GTX 1060', 'GTX', 120, '6GB GDDR5', 0],
];
const A = [
  ['RX 9070 XT', 'RX 9000', 304, '16GB GDDR6', 2], ['RX 9070', 'RX 9000', 220, '16GB GDDR6', 2], ['RX 9070 GRE', 'RX 9000', 220, '12GB GDDR6', 2], ['RX 9060 XT', 'RX 9000', 160, '8/16GB GDDR6', 1],
  ['RX 7900 XTX', 'RX 7000', 355, '24GB GDDR6', 3], ['RX 7900 XT', 'RX 7000', 315, '20GB GDDR6', 3], ['RX 7900 GRE', 'RX 7000', 260, '16GB GDDR6', 2],
  ['RX 7800 XT', 'RX 7000', 263, '16GB GDDR6', 2], ['RX 7700 XT', 'RX 7000', 245, '12GB GDDR6', 2], ['RX 7600 XT', 'RX 7000', 190, '16GB GDDR6', 1], ['RX 7600', 'RX 7000', 165, '8GB GDDR6', 0],
  ['RX 6950 XT', 'RX 6000', 335, '16GB GDDR6', 3], ['RX 6900 XT', 'RX 6000', 300, '16GB GDDR6', 3], ['RX 6800 XT', 'RX 6000', 300, '16GB GDDR6', 2], ['RX 6800', 'RX 6000', 250, '16GB GDDR6', 2],
  ['RX 6750 XT', 'RX 6000', 250, '12GB GDDR6', 2], ['RX 6700 XT', 'RX 6000', 230, '12GB GDDR6', 1], ['RX 6650 XT', 'RX 6000', 180, '8GB GDDR6', 1], ['RX 6600 XT', 'RX 6000', 160, '8GB GDDR6', 0], ['RX 6600', 'RX 6000', 132, '8GB GDDR6', 0],
  ['RX 5700 XT', 'RX 5000', 225, '8GB GDDR6', 1], ['RX 580', 'RX 500', 185, '8GB GDDR5', 0],
];
const I = [
  ['Arc B580', 'Arc', 190, '12GB GDDR6', 1], ['Arc B570', 'Arc', 150, '10GB GDDR6', 1], ['Arc A770', 'Arc', 225, '16GB GDDR6', 1], ['Arc A750', 'Arc', 225, '8GB GDDR6', 1], ['Arc A380', 'Arc', 75, '6GB GDDR6', 0],
];
const mk = (vendor, prefix) => ([chip, series, watt, vram, size]) => ({
  id: slug(chip), name: `${prefix}${chip}`, chip, vendor, brand: vendor, series, watt, vram, size, spec: `${vram} · ${watt}W`,
});
export const GPU_CHIPS = [...N.map(mk('NVIDIA', 'GeForce ')), ...A.map(mk('AMD', 'Radeon ')), ...I.map(mk('Intel', ''))];

/* รูปลักษณ์การ์ดจอ
   body/accent: สีตัวการ์ดและสีเน้น  shape: ทรงฝาครอบ  face: ลายบนหน้าการ์ด
   led: ตำแหน่งไฟ (ring รอบพัดลม, edge แถบขอบบน, slash แถบเฉียงหน้า, crystal ฝาใส, bar แถบหน้า, logo เฉพาะโลโก้)
   v: ค่ายชิป  s: ซีรีส์ที่มีขาย  min: ระดับขนาดต่ำสุด */
const RTX = ['RTX 50', 'RTX 40', 'RTX 30'];
const M = (brand, model, o) => ({ id: slug(`${brand} ${model}`), brand, name: model, fans: 3, body: '#17181b', accent: '#3b3e45', shape: 'angular', face: 'plain', led: ['logo'], v: ['NVIDIA'], ...o });
export const GPU_CARDS = [
  // ASUS
  M('ASUS', 'ROG Astral OC', { s: ['RTX 50'], min: 2, fans: 4, len: 357, thick: 76, shape: 'angular', face: 'slash', accent: '#8b8f98', led: ['edge', 'slash', 'logo'], label: 'REPUBLIC OF GAMERS' }),
  M('ASUS', 'ROG Astral White OC', { s: ['RTX 50'], min: 2, fans: 4, len: 357, thick: 76, body: '#e9ebee', accent: '#c4c8cf', face: 'slash', led: ['edge', 'slash', 'logo'], label: 'REPUBLIC OF GAMERS' }),
  M('ASUS', 'ROG Strix OC', { v: ['NVIDIA', 'AMD'], s: ['RTX 50', 'RTX 40', 'RTX 30', 'RTX 20', 'GTX', 'RX 6000', 'RX 5000', 'RX 500'], len: 348, thick: 70, face: 'slash', accent: '#767b86', led: ['edge', 'slash', 'logo'], label: 'REPUBLIC OF GAMERS' }),
  M('ASUS', 'ROG Strix White OC', { s: ['RTX 40', 'RTX 30'], min: 1, len: 348, thick: 70, body: '#eceef0', accent: '#c9ccd3', face: 'slash', led: ['edge', 'slash', 'logo'], label: 'REPUBLIC OF GAMERS' }),
  M('ASUS', 'TUF Gaming OC', { v: ['NVIDIA', 'AMD'], s: ['RTX 50', 'RTX 40', 'RTX 30', 'GTX', 'RX 9000', 'RX 7000', 'RX 6000'], len: 329, thick: 65, shape: 'block', face: 'rugged', accent: '#50545c', led: ['logo', 'corner'], label: 'TUF GAMING' }),
  M('ASUS', 'Prime OC', { v: ['NVIDIA', 'AMD'], s: ['RTX 50', 'RX 9000'], len: 304, thick: 50, shape: 'round', face: 'lines', body: '#1b1d20', accent: '#8f959e', led: [], label: 'PRIME' }),
  M('ASUS', 'ProArt OC', { s: ['RTX 50', 'RTX 40'], len: 300, thick: 50, shape: 'block', face: 'lines', accent: '#b39a6b', led: [], label: 'ProArt' }),
  M('ASUS', 'Dual OC', { v: ['NVIDIA', 'AMD'], s: ['RTX 50', 'RTX 40', 'RTX 30', 'RTX 20', 'RX 7000', 'RX 6000'], max: 2, fans: 2, len: 227, thick: 50, shape: 'round', face: 'lines', led: [], label: 'DUAL' }),
  // MSI
  M('MSI', 'Suprim SOC', { s: RTX, min: 1, len: 359, thick: 76, shape: 'angular', face: 'brushed', accent: '#9a9ea6', body: '#2a2c30', led: ['slash', 'edge', 'logo'], label: 'SUPRIM' }),
  M('MSI', 'Vanguard SOC', { s: ['RTX 50'], min: 1, len: 357, thick: 66, face: 'claw', accent: '#b8bcc4', led: ['ring', 'slash', 'logo'], label: 'VANGUARD' }),
  M('MSI', 'Gaming Trio OC', { v: ['NVIDIA', 'AMD'], s: ['RTX 50', 'RTX 40', 'RTX 30', 'RTX 20', 'GTX', 'RX 6000'], len: 338, thick: 62, face: 'claw', accent: '#4a4e57', led: ['slash', 'edge', 'logo'], label: 'GEFORCE RTX' }),
  M('MSI', 'Gaming Trio OC White', { s: ['RTX 50', 'RTX 40'], min: 1, len: 338, thick: 62, face: 'claw', body: '#eceef1', accent: '#bfc3cb', led: ['slash', 'edge', 'logo'], label: 'GEFORCE RTX' }),
  M('MSI', 'Ventus 3X OC', { s: ['RTX 50', 'RTX 40', 'RTX 30'], len: 308, thick: 50, face: 'lines', accent: '#6d727b', led: [], label: 'VENTUS' }),
  M('MSI', 'Ventus 2X OC', { s: ['RTX 50', 'RTX 40', 'RTX 30', 'RTX 20', 'GTX'], max: 1, fans: 2, len: 227, thick: 42, face: 'lines', accent: '#6d727b', led: [], label: 'VENTUS' }),
  // Gigabyte
  M('GIGABYTE', 'AORUS Master', { v: ['NVIDIA', 'AMD'], s: ['RTX 50', 'RTX 40', 'RTX 30', 'RX 6000'], min: 1, len: 360, thick: 75, shape: 'curvy', face: 'wing', accent: '#85898f', led: ['ring', 'edge', 'logo'], label: 'AORUS' }),
  M('GIGABYTE', 'AORUS Master ICE', { s: ['RTX 50', 'RTX 40'], min: 2, len: 360, thick: 75, shape: 'curvy', face: 'wing', body: '#eef0f2', accent: '#c8ccd2', led: ['ring', 'edge', 'logo'], label: 'AORUS' }),
  M('GIGABYTE', 'AORUS Elite', { v: ['NVIDIA', 'AMD'], s: ['RTX 50', 'RTX 40', 'RTX 30', 'RX 9000', 'RX 7000', 'RX 6000'], len: 320, thick: 60, shape: 'curvy', face: 'wing', led: ['ring', 'logo'], label: 'AORUS' }),
  M('GIGABYTE', 'Gaming OC', { v: ['NVIDIA', 'AMD'], s: ['RTX 50', 'RTX 40', 'RTX 30', 'RTX 20', 'GTX', 'RX 9000', 'RX 7000', 'RX 6000', 'RX 5000', 'RX 500'], len: 320, thick: 58, face: 'lines', accent: '#4d5159', led: ['ring', 'logo'], label: 'GIGABYTE' }),
  M('GIGABYTE', 'Aero OC', { s: ['RTX 50', 'RTX 40'], len: 310, thick: 56, body: '#e6e8ec', accent: '#a9afb9', shape: 'round', face: 'lines', led: ['edge'], label: 'AERO' }),
  M('GIGABYTE', 'WindForce OC', { v: ['NVIDIA'], s: ['RTX 50', 'RTX 40', 'RTX 30', 'RTX 20', 'GTX'], len: 282, thick: 50, face: 'lines', led: [], label: 'WINDFORCE' }),
  // NVIDIA / AMD / Intel รุ่นต้นแบบ
  M('NVIDIA', 'Founders Edition', { s: ['RTX 50'], only: ['RTX 5090', 'RTX 5080', 'RTX 5070'], fans: 2, len: 304, thick: 40, style: 'fe50', body: '#1d1e20', accent: '#6b6d70', led: ['x'], label: 'GEFORCE RTX' }),
  M('NVIDIA', 'Founders Edition (Gen 30-40)', { only: ['RTX 4090', 'RTX 4080 Super', 'RTX 4080', 'RTX 4070 Super', 'RTX 4070', 'RTX 4060 Ti', 'RTX 3090 Ti', 'RTX 3090', 'RTX 3080 Ti', 'RTX 3080', 'RTX 3070 Ti', 'RTX 3070', 'RTX 3060 Ti'], fans: 2, len: 304, thick: 61, style: 'fe40', body: '#1c1d1f', accent: '#85878a', led: ['x'], label: 'GEFORCE RTX' }),
  M('NVIDIA', 'Founders Edition (Gen 20)', { s: ['RTX 20'], fans: 2, len: 267, thick: 36, style: 'fe20', shape: 'block', body: '#b9bcc0', accent: '#202124', led: [], label: 'GEFORCE RTX' }),
  M('AMD', 'Reference', { v: ['AMD'], only: ['RX 7900 XTX', 'RX 7900 XT', 'RX 7800 XT', 'RX 6950 XT', 'RX 6900 XT', 'RX 6800 XT', 'RX 6800'], len: 287, thick: 51, shape: 'block', face: 'red', body: '#222327', accent: '#c1121f', led: ['logo'], label: 'RADEON' }),
  M('Intel', 'Limited Edition', { v: ['Intel'], only: ['Arc B580', 'Arc A770', 'Arc A750'], fans: 2, len: 272, thick: 42, shape: 'round', face: 'plain', body: '#17181a', accent: '#303338', led: ['logo'], label: 'intel ARC' }),
  // ZOTAC PNY Palit Gainward Galax Inno3D Colorful EVGA
  M('ZOTAC', 'AMP Extreme INFINITY', { s: ['RTX 50', 'RTX 40', 'RTX 30'], min: 1, len: 332, thick: 68, shape: 'curvy', face: 'flow', accent: '#74787f', led: ['edge', 'ring', 'logo'], label: 'ZOTAC GAMING' }),
  M('ZOTAC', 'Trinity OC White', { s: ['RTX 50', 'RTX 40', 'RTX 30'], min: 1, len: 306, thick: 58, shape: 'curvy', face: 'flow', body: '#eef0f2', accent: '#c5c9d0', led: ['logo'], label: 'ZOTAC GAMING' }),
  M('ZOTAC', 'Twin Edge OC', { s: ['RTX 50', 'RTX 40', 'RTX 30', 'RTX 20', 'GTX'], max: 2, fans: 2, len: 225, thick: 41, shape: 'curvy', face: 'flow', led: [], label: 'ZOTAC GAMING' }),
  M('PNY', 'XLR8 EPIC-X RGB', { s: ['RTX 50', 'RTX 40', 'RTX 30'], len: 329, thick: 62, face: 'slash', accent: '#5b2a2e', led: ['bar', 'logo'], label: 'XLR8' }),
  M('Palit', 'GameRock OC', { s: ['RTX 50', 'RTX 40', 'RTX 30'], min: 1, len: 332, thick: 70, shape: 'round', face: 'crystal', body: '#14151a', accent: '#9fb4d8', led: ['crystal', 'logo'], label: 'GameRock' }),
  M('Palit', 'JetStream OC', { s: ['RTX 40', 'RTX 30', 'RTX 20'], len: 329, thick: 62, shape: 'round', face: 'lines', accent: '#6d7178', led: ['bar'], label: 'JetStream' }),
  M('Gainward', 'Phantom GS', { s: ['RTX 50', 'RTX 40', 'RTX 30'], min: 1, len: 329, thick: 68, shape: 'block', face: 'rugged', accent: '#7c8087', led: ['bar', 'logo'], label: 'PHANTOM' }),
  M('GALAX', 'HOF OC Lab', { s: ['RTX 50', 'RTX 40', 'RTX 30', 'RTX 20', 'GTX'], min: 2, len: 352, thick: 74, body: '#f1f2f4', accent: '#d8b86a', face: 'wing', led: ['ring', 'edge', 'logo'], label: 'HALL OF FAME' }),
  M('GALAX', 'SG 1-Click OC', { s: ['RTX 50', 'RTX 40', 'RTX 30'], len: 322, thick: 58, face: 'lines', led: ['ring', 'logo'], label: 'GALAX' }),
  M('GALAX', 'EX Gamer Pink', { s: ['RTX 50', 'RTX 40', 'RTX 30'], max: 2, len: 305, thick: 54, body: '#f3b8cc', accent: '#ffffff', shape: 'round', face: 'lines', led: ['ring', 'logo'], label: 'GALAX' }),
  M('INNO3D', 'iCHILL X3', { s: ['RTX 50', 'RTX 40', 'RTX 30', 'RTX 20'], min: 1, len: 334, thick: 64, face: 'slash', accent: '#8a8d92', led: ['edge', 'bar', 'logo'], label: 'iCHILL' }),
  M('Colorful', 'iGame Vulcan OC', { s: ['RTX 50', 'RTX 40', 'RTX 30'], min: 1, len: 337, thick: 74, face: 'claw', accent: '#969aa2', led: ['edge', 'slash', 'logo'], label: 'iGame', lcd: true }),
  M('Colorful', 'iGame Ultra W OC', { s: ['RTX 50', 'RTX 40', 'RTX 30'], len: 310, thick: 52, body: '#edeff2', accent: '#7fc6e8', shape: 'round', face: 'flow', led: ['bar'], label: 'iGame' }),
  M('EVGA', 'FTW3 Ultra', { s: ['RTX 30', 'RTX 20', 'GTX'], min: 1, len: 300, thick: 56, shape: 'round', face: 'mesh', accent: '#a11f2a', led: ['edge', 'logo'], label: 'EVGA' }),
  M('EVGA', 'XC3 Ultra', { s: ['RTX 30', 'RTX 20'], len: 285, thick: 44, shape: 'round', face: 'mesh', led: ['logo'], label: 'EVGA' }),
  // AMD board partners
  M('Sapphire', 'Nitro+', { v: ['AMD'], len: 320, thick: 66, shape: 'round', face: 'mesh', body: '#2b2d31', accent: '#8d9198', led: ['edge', 'logo'], label: 'SAPPHIRE' }),
  M('Sapphire', 'Pulse', { v: ['AMD'], len: 280, thick: 52, shape: 'round', face: 'lines', accent: '#a51e27', led: [], label: 'SAPPHIRE', twoFanMax: 1 }),
  M('Sapphire', 'Pure White', { v: ['AMD'], s: ['RX 9000', 'RX 7000'], len: 320, thick: 60, body: '#f0f1f3', accent: '#cfd3d9', shape: 'round', face: 'lines', led: ['edge'], label: 'SAPPHIRE' }),
  M('PowerColor', 'Red Devil', { v: ['AMD'], len: 338, thick: 70, face: 'claw', accent: '#b3131e', led: ['bar', 'edge', 'logo'], label: 'RED DEVIL' }),
  M('PowerColor', 'Hellhound', { v: ['AMD'], s: ['RX 9000', 'RX 7000', 'RX 6000'], len: 320, thick: 56, face: 'claw', led: ['ring'], label: 'HELLHOUND' }),
  M('PowerColor', 'Hellhound Spectral White', { v: ['AMD'], s: ['RX 9000', 'RX 7000', 'RX 6000'], len: 320, thick: 56, body: '#eff1f3', accent: '#c9cdd4', face: 'claw', led: ['ring'], label: 'HELLHOUND' }),
  M('XFX', 'Mercury / MERC', { v: ['AMD'], s: ['RX 9000', 'RX 7000', 'RX 6000'], min: 1, len: 350, thick: 66, shape: 'block', face: 'lines', accent: '#7f8389', led: ['edge', 'logo'], label: 'XFX RADEON' }),
  M('XFX', 'Speedster SWFT', { v: ['AMD'], s: ['RX 9000', 'RX 7000', 'RX 6000'], len: 290, thick: 50, shape: 'block', face: 'lines', led: [], label: 'XFX' }),
  M('ASRock', 'Taichi OC', { v: ['AMD', 'Intel'], s: ['RX 9000', 'RX 7000', 'RX 6000'], min: 2, len: 335, thick: 64, face: 'gear', accent: '#b98a5e', led: ['ring', 'edge', 'logo'], label: 'TAICHI' }),
  M('ASRock', 'Phantom Gaming OC', { v: ['AMD'], s: ['RX 9000', 'RX 7000', 'RX 6000', 'RX 5000'], len: 305, thick: 56, face: 'slash', accent: '#8a1f28', led: ['ring', 'logo'], label: 'PHANTOM GAMING' }),
  M('ASRock', 'Steel Legend OC', { v: ['AMD', 'Intel'], s: ['RX 9000', 'RX 7000', 'Arc'], len: 298, thick: 52, body: '#e4e6e9', accent: '#9aa0a8', face: 'rugged', led: ['ring'], label: 'STEEL LEGEND' }),
  M('ASRock', 'Challenger OC', { v: ['AMD', 'Intel'], s: ['RX 9000', 'RX 7000', 'RX 6000', 'RX 5000', 'Arc'], max: 2, fans: 2, len: 266, thick: 48, face: 'lines', led: ['logo'], label: 'CHALLENGER' }),
  M('Yeston', 'Sakura Sugar', { v: ['AMD', 'NVIDIA'], s: ['RTX 50', 'RTX 40', 'RX 9000', 'RX 7000', 'RX 6000'], max: 2, len: 300, thick: 56, body: '#f7c9d9', accent: '#8fd3e8', shape: 'round', face: 'flow', led: ['ring', 'edge'], label: 'YESTON' }),
  M('Sparkle', 'Titan OC', { v: ['Intel'], len: 305, thick: 45, body: '#12203a', accent: '#2f7fd6', face: 'lines', led: ['bar'], label: 'TITAN' }),
];
const SERIES_OF = new Map(GPU_CHIPS.map((c) => [c.chip, c.series]));
export function cardFits(card, chip) {
  if (card.only) return card.only.includes(chip.chip);
  if (!card.v.includes(chip.vendor)) return false;
  if (card.s && !card.s.includes(SERIES_OF.get(chip.chip))) return false;
  if (card.min !== undefined && chip.size < card.min) return false;
  if (card.max !== undefined && chip.size > card.max) return false;
  return true;
}
export const cardsFor = (chip) => GPU_CARDS.filter((c) => cardFits(c, chip));
export const GPU_COMBOS = GPU_CHIPS.reduce((n, c) => n + cardsFor(c).length, 0);
