import * as THREE from 'three';
import { drawDesk, clock } from './wall.js';

/* ภาพเดสก์ท็อปบนจอสามมิติ ใช้แผ่นเดียวร่วมกันทุกจอ และวาดใหม่เมื่อเวลาหรือพื้นหลังเปลี่ยน */
export class WinScreen {
  constructor(prefs) { this.prefs = prefs; const c = document.createElement('canvas'); c.width = c.height = 2; const x = c.getContext('2d'); x.fillStyle = '#05070c'; x.fillRect(0, 0, 2, 2); this.mat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) }); this.key = ''; this.run = 0; }
  async fit(asp = this.asp) {
    this.asp = asp; const p = this.prefs(), key = [asp, p.wall, p.dark, clock()[0], JSON.stringify(p.items)].join(); if (key === this.key) return; this.key = key; const n = ++this.run, cv = document.createElement('canvas'), H = Math.round(Math.min(1200, 2560 / asp)); cv.width = Math.round(H * asp); cv.height = H; await drawDesk(cv.getContext('2d'), cv.width, H, p); if (n !== this.run) return;
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; const old = this.mat.map; this.mat.map = t; old.dispose();
  }
}
