import { slug } from './util.js';
/* สไตล์บอร์ด: hs สีฮีตซิงก์, ac สีเน้น, pcb สีแผ่น, led จุดที่มีไฟ, text ตัวหนังสือบนฝาครอบ */
export const BOARD_STYLES = {
  rog: { hs: '#1b1c1f', ac: '#6f737b', pcb: '#0b0c0e', led: ['io', 'chip'], text: 'ROG', cut: 'slash' },
  strix: { hs: '#202226', ac: '#575b63', pcb: '#0c0d0f', led: ['io'], text: 'STRIX', cut: 'slash' },
  strixW: { hs: '#dfe2e6', ac: '#a9adb5', pcb: '#e3e5e8', led: ['io'], text: 'STRIX', cut: 'slash' },
  tuf: { hs: '#2a2c2f', ac: '#5d6066', pcb: '#101113', led: ['edge'], text: 'TUF', cut: 'block' },
  prime: { hs: '#d5d8dc', ac: '#8d929a', pcb: '#111214', led: [], text: 'PRIME', cut: 'round' },
  proart: { hs: '#17181a', ac: '#a98f5f', pcb: '#0c0c0d', led: [], text: 'ProArt', cut: 'block' },
  meg: { hs: '#17181b', ac: '#a58b56', pcb: '#0a0a0c', led: ['io', 'chip'], text: 'MEG', cut: 'slash' },
  mpg: { hs: '#1b1d20', ac: '#4f535b', pcb: '#0b0c0e', led: ['io', 'chip'], text: 'MPG', cut: 'slash' },
  mpgW: { hs: '#dcdfe3', ac: '#9da2aa', pcb: '#1b1d20', led: ['io', 'chip'], text: 'EDGE', cut: 'slash' },
  mag: { hs: '#24262a', ac: '#4d6a55', pcb: '#0e0f11', led: ['edge'], text: 'MAG', cut: 'block' },
  aorusM: { hs: '#1d1e21', ac: '#9a9da3', pcb: '#0b0b0d', led: ['io', 'chip'], text: 'AORUS', cut: 'slash' },
  aorus: { hs: '#26282c', ac: '#63666d', pcb: '#0d0e10', led: ['io'], text: 'AORUS', cut: 'slash' },
  aorusW: { hs: '#e6e8eb', ac: '#b3b7be', pcb: '#eceef0', led: ['io'], text: 'AORUS', cut: 'round' },
  giga: { hs: '#3a3d42', ac: '#6a6e75', pcb: '#111215', led: [], text: 'GIGABYTE', cut: 'block' },
  taichi: { hs: '#1c1c1e', ac: '#b48a5a', pcb: '#0b0b0c', led: ['io', 'chip'], text: 'TAICHI', cut: 'gear' },
  nova: { hs: '#1d1f24', ac: '#6a5b8c', pcb: '#0b0c0f', led: ['io', 'chip'], text: 'NOVA', cut: 'slash' },
  steel: { hs: '#cfd3d8', ac: '#8f959d', pcb: '#1a1c1f', led: ['io', 'chip'], text: 'STEEL', cut: 'block' },
  riptide: { hs: '#23262a', ac: '#2f6f86', pcb: '#0d0e10', led: ['chip'], text: 'RIPTIDE', cut: 'block' },
  nzxt: { hs: '#ececee', ac: '#d4d5d8', pcb: '#141518', led: [], text: 'NZXT', cut: 'cover' },
  bio: { hs: '#26282b', ac: '#5a2f8c', pcb: '#0d0e10', led: ['chip'], text: 'VALKYRIE', cut: 'slash' },
  cvn: { hs: '#e2e4e7', ac: '#7fb0d6', pcb: '#e6e8ea', led: [], text: 'CVN', cut: 'block' },
};
const SOCK = { X870E: 'AM5', X870: 'AM5', X670E: 'AM5', B850: 'AM5', B850M: 'AM5', B840: 'AM5', B650E: 'AM5', B650: 'AM5', B650M: 'AM5', A620M: 'AM5', X570: 'AM4', X570S: 'AM4', B550: 'AM4', B550M: 'AM4', B450: 'AM4', B450M: 'AM4', Z890: 'LGA1851', B860: 'LGA1851', B860M: 'LGA1851', Z790: 'LGA1700', B760: 'LGA1700', B760M: 'LGA1700', Z690: 'LGA1700', B660M: 'LGA1700', Z590: 'LGA1200', Z490: 'LGA1200', B560M: 'LGA1200' };
// [แบรนด์, รุ่น, ชิปเซ็ต, ขนาด, สไตล์, แรม (ถ้าไม่ใช่ค่าปกติ)]
const RAW = [
  ['ASUS', 'ROG Crosshair X870E Extreme', 'X870E', 'E-ATX', 'rog'], ['ASUS', 'ROG Crosshair X870E Hero', 'X870E', 'ATX', 'rog'], ['ASUS', 'ROG Strix X870E-E Gaming WiFi', 'X870E', 'ATX', 'strix'],
  ['ASUS', 'ROG Strix X870-A Gaming WiFi', 'X870', 'ATX', 'strixW'], ['ASUS', 'ROG Strix X870-F Gaming WiFi', 'X870', 'ATX', 'strix'], ['ASUS', 'ROG Strix X870-I Gaming WiFi', 'X870', 'ITX', 'strix'], ['ASUS', 'ROG Strix B850-F Gaming WiFi', 'B850', 'ATX', 'strix'], ['ASUS', 'ROG Strix B850-A Gaming WiFi', 'B850', 'ATX', 'strixW'], ['ASUS', 'ROG Strix B850-I Gaming WiFi', 'B850', 'ITX', 'strix'],
  ['ASUS', 'TUF Gaming X870-Plus WiFi', 'X870', 'ATX', 'tuf'], ['ASUS', 'TUF Gaming B850-Plus WiFi', 'B850', 'ATX', 'tuf'], ['ASUS', 'TUF Gaming B850M-Plus WiFi', 'B850M', 'mATX', 'tuf'], ['ASUS', 'TUF Gaming B650-Plus WiFi', 'B650', 'ATX', 'tuf'], ['ASUS', 'Prime X870-P WiFi', 'X870', 'ATX', 'prime'], ['ASUS', 'Prime B650M-A II', 'B650M', 'mATX', 'prime'], ['ASUS', 'ProArt X870E-Creator WiFi', 'X870E', 'ATX', 'proart'],
  ['ASUS', 'ROG Crosshair X670E Hero', 'X670E', 'ATX', 'rog'], ['ASUS', 'ROG Strix B650E-F Gaming WiFi', 'B650E', 'ATX', 'strix'],
  ['MSI', 'MEG X870E Godlike', 'X870E', 'E-ATX', 'meg'], ['MSI', 'MPG X870E Carbon WiFi', 'X870E', 'ATX', 'mpg'], ['MSI', 'MPG X870E Edge Ti WiFi', 'X870E', 'ATX', 'mpgW'], ['MSI', 'MAG X870E Tomahawk WiFi', 'X870E', 'ATX', 'mag'], ['MSI', 'MAG X870 Tomahawk WiFi', 'X870', 'ATX', 'mag'], ['MSI', 'MPG B850 Edge Ti WiFi', 'B850', 'ATX', 'mpgW'], ['MSI', 'MAG B850 Tomahawk Max WiFi', 'B850', 'ATX', 'mag'], ['MSI', 'MAG B850M Mortar WiFi', 'B850M', 'mATX', 'mag'], ['MSI', 'MPG B850I Edge Ti WiFi', 'B850', 'ITX', 'mpgW'], ['MSI', 'MAG B650 Tomahawk WiFi', 'B650', 'ATX', 'mag'], ['MSI', 'B650M Gaming Plus WiFi', 'B650M', 'mATX', 'mag'],
  ['GIGABYTE', 'X870E AORUS Xtreme AI Top', 'X870E', 'E-ATX', 'aorusM'], ['GIGABYTE', 'X870E AORUS Master', 'X870E', 'ATX', 'aorusM'], ['GIGABYTE', 'X870E AORUS Pro ICE', 'X870E', 'ATX', 'aorusW'], ['GIGABYTE', 'X870 AORUS Elite WiFi7', 'X870', 'ATX', 'aorus'], ['GIGABYTE', 'X870 AORUS Elite WiFi7 ICE', 'X870', 'ATX', 'aorusW'], ['GIGABYTE', 'X870I AORUS Pro ICE', 'X870', 'ITX', 'aorusW'], ['GIGABYTE', 'B850 AORUS Elite WiFi7', 'B850', 'ATX', 'aorus'], ['GIGABYTE', 'B850M AORUS Elite WiFi6E ICE', 'B850M', 'mATX', 'aorusW'], ['GIGABYTE', 'B650 Eagle AX', 'B650', 'ATX', 'giga'], ['GIGABYTE', 'B650M Gaming X AX', 'B650M', 'mATX', 'giga'], ['GIGABYTE', 'A620M Gaming X', 'A620M', 'mATX', 'giga'],
  ['ASRock', 'X870E Taichi', 'X870E', 'E-ATX', 'taichi'], ['ASRock', 'X870E Nova WiFi', 'X870E', 'ATX', 'nova'], ['ASRock', 'X870 Steel Legend WiFi', 'X870', 'ATX', 'steel'], ['ASRock', 'X870 Riptide WiFi', 'X870', 'ATX', 'riptide'], ['ASRock', 'B850 Steel Legend WiFi', 'B850', 'ATX', 'steel'], ['ASRock', 'B850M Steel Legend WiFi', 'B850M', 'mATX', 'steel'], ['ASRock', 'B850I Lightning WiFi', 'B850', 'ITX', 'riptide'], ['ASRock', 'B650M Pro RS WiFi', 'B650M', 'mATX', 'steel'],
  ['NZXT', 'N9 X870E', 'X870E', 'ATX', 'nzxt'], ['NZXT', 'N7 B850', 'B850', 'ATX', 'nzxt'], ['Biostar', 'X870E Valkyrie', 'X870E', 'ATX', 'bio'], ['Colorful', 'CVN B850M Gaming Frozen', 'B850M', 'mATX', 'cvn'],
  // LGA1851
  ['ASUS', 'ROG Maximus Z890 Extreme', 'Z890', 'E-ATX', 'rog'], ['ASUS', 'ROG Maximus Z890 Hero', 'Z890', 'ATX', 'rog'], ['ASUS', 'ROG Strix Z890-E Gaming WiFi', 'Z890', 'ATX', 'strix'], ['ASUS', 'ROG Strix Z890-A Gaming WiFi', 'Z890', 'ATX', 'strixW'], ['ASUS', 'ROG Strix Z890-I Gaming WiFi', 'Z890', 'ITX', 'strix'], ['ASUS', 'TUF Gaming Z890-Plus WiFi', 'Z890', 'ATX', 'tuf'], ['ASUS', 'Prime Z890-P WiFi', 'Z890', 'ATX', 'prime'], ['ASUS', 'ProArt Z890-Creator WiFi', 'Z890', 'ATX', 'proart'], ['ASUS', 'ROG Strix B860-F Gaming WiFi', 'B860', 'ATX', 'strix'], ['ASUS', 'TUF Gaming B860M-Plus WiFi', 'B860M', 'mATX', 'tuf'],
  ['MSI', 'MEG Z890 Godlike', 'Z890', 'E-ATX', 'meg'], ['MSI', 'MEG Z890 Ace', 'Z890', 'ATX', 'meg'], ['MSI', 'MPG Z890 Carbon WiFi', 'Z890', 'ATX', 'mpg'], ['MSI', 'MPG Z890 Edge Ti WiFi', 'Z890', 'ATX', 'mpgW'], ['MSI', 'MAG Z890 Tomahawk WiFi', 'Z890', 'ATX', 'mag'], ['MSI', 'MAG B860M Mortar WiFi', 'B860M', 'mATX', 'mag'],
  ['GIGABYTE', 'Z890 AORUS Master', 'Z890', 'ATX', 'aorusM'], ['GIGABYTE', 'Z890 AORUS Elite WiFi7', 'Z890', 'ATX', 'aorus'], ['GIGABYTE', 'Z890 AORUS Elite WiFi7 ICE', 'Z890', 'ATX', 'aorusW'], ['GIGABYTE', 'B860M AORUS Elite WiFi6E ICE', 'B860M', 'mATX', 'aorusW'],
  ['ASRock', 'Z890 Taichi', 'Z890', 'E-ATX', 'taichi'], ['ASRock', 'Z890 Nova WiFi', 'Z890', 'ATX', 'nova'], ['ASRock', 'Z890 Steel Legend WiFi', 'Z890', 'ATX', 'steel'], ['NZXT', 'N9 Z890', 'Z890', 'ATX', 'nzxt'],
  // LGA1700
  ['ASUS', 'ROG Maximus Z790 Dark Hero', 'Z790', 'ATX', 'rog'], ['ASUS', 'ROG Strix Z790-A Gaming WiFi II', 'Z790', 'ATX', 'strixW'], ['ASUS', 'ROG Strix Z790-E Gaming WiFi II', 'Z790', 'ATX', 'strix'], ['ASUS', 'TUF Gaming Z790-Plus WiFi', 'Z790', 'ATX', 'tuf'], ['ASUS', 'TUF Gaming B760M-Plus WiFi II', 'B760M', 'mATX', 'tuf'], ['ASUS', 'ROG Strix B760-I Gaming WiFi', 'B760', 'ITX', 'strix'],
  ['MSI', 'MPG Z790 Carbon Max WiFi II', 'Z790', 'ATX', 'mpg'], ['MSI', 'MPG Z790 Edge Ti Max WiFi', 'Z790', 'ATX', 'mpgW'], ['MSI', 'MAG Z790 Tomahawk Max WiFi', 'Z790', 'ATX', 'mag'], ['MSI', 'MAG B760M Mortar WiFi II', 'B760M', 'mATX', 'mag'], ['MSI', 'PRO B660M-A DDR4', 'B660M', 'mATX', 'mag', 'DDR4'],
  ['GIGABYTE', 'Z790 AORUS Master X', 'Z790', 'E-ATX', 'aorusM'], ['GIGABYTE', 'Z790 AORUS Elite X AX ICE', 'Z790', 'ATX', 'aorusW'], ['GIGABYTE', 'B760M AORUS Elite AX', 'B760M', 'mATX', 'aorus'], ['ASRock', 'Z790 Taichi', 'Z790', 'E-ATX', 'taichi'], ['ASRock', 'Z790 Nova WiFi', 'Z790', 'ATX', 'nova'], ['ASRock', 'B760M Steel Legend WiFi', 'B760M', 'mATX', 'steel'], ['NZXT', 'N7 Z790', 'Z790', 'ATX', 'nzxt'], ['ASUS', 'ROG Maximus Z690 Hero', 'Z690', 'ATX', 'rog'],
  // AM4
  ['ASUS', 'ROG Crosshair VIII Dark Hero', 'X570', 'ATX', 'rog'], ['ASUS', 'ROG Strix B550-F Gaming WiFi II', 'B550', 'ATX', 'strix'], ['ASUS', 'ROG Strix B550-A Gaming', 'B550', 'ATX', 'strixW'], ['ASUS', 'TUF Gaming B550M-Plus WiFi II', 'B550M', 'mATX', 'tuf'], ['MSI', 'MPG B550 Gaming Edge WiFi', 'B550', 'ATX', 'mpg'], ['MSI', 'MAG B550 Tomahawk', 'B550', 'ATX', 'mag'], ['MSI', 'B450 Tomahawk Max II', 'B450', 'ATX', 'mag'], ['GIGABYTE', 'X570S AORUS Master', 'X570S', 'ATX', 'aorusM'], ['GIGABYTE', 'B550 AORUS Elite AX V2', 'B550', 'ATX', 'aorus'], ['ASRock', 'X570 Taichi', 'X570', 'ATX', 'taichi'], ['ASRock', 'B550M Steel Legend', 'B550M', 'mATX', 'steel'],
  // LGA1200
  ['ASUS', 'ROG Maximus XIII Hero', 'Z590', 'ATX', 'rog'], ['ASUS', 'TUF Gaming B560M-Plus WiFi', 'B560M', 'mATX', 'tuf'], ['MSI', 'MPG Z590 Gaming Carbon WiFi', 'Z590', 'ATX', 'mpg'], ['MSI', 'MAG Z490 Tomahawk', 'Z490', 'ATX', 'mag'], ['GIGABYTE', 'Z590 AORUS Elite AX', 'Z590', 'ATX', 'aorus'], ['ASRock', 'Z490 Taichi', 'Z490', 'ATX', 'taichi'],
];
export const BOARDS = RAW.map(([brand, name, chipset, form, style, mem]) => {
  const socket = SOCK[chipset];
  const ddr = mem || (socket === 'AM4' || socket === 'LGA1200' ? 'DDR4' : 'DDR5');
  return { id: slug(`${brand} ${name}`), brand, name, chipset, form, style, socket, ddr, spec: `${socket} · ${form} · ${ddr}` };
});
export const BOARD_SIZE = { ATX: [244, 305], 'E-ATX': [277, 305], mATX: [244, 244], ITX: [170, 170] };
