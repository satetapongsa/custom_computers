/* ใช้เฉพาะตอนพัฒนา: ถ่ายหลายแบบลงแผ่นเดียวเพื่อตรวจด้วยตา */
export async function sheet(items, cat, { cols = 4, w = 480, h = 300, dir = null } = {}) {
  const { engine: E, setup, pc, set, sync } = window.__pc, rows = Math.ceil(items.length / cols), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = cols * w; c.height = rows * h; c.id = 'sheet'; c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;object-fit:contain;background:#000;z-index:99'; document.querySelector('#sheet')?.remove(); const off = E.off; E.setOffset(0, 0);
  for (const [i, it] of items.entries()) { set((d) => { it(d); }, 'x', true); await sync(); while (document.querySelector('#fade.on')) await new Promise((r) => setTimeout(r, 40)); E.turn = null; pc.root.rotation.y = 0;
    const f = setup.focus(cat); let t, p; if (f) { const v = (f.dir || { x: -0.2, y: 0.17, z: 1 }); t = f.target.clone(); p = t.clone(); const q = dir || [v.x, v.y, v.z], l = Math.hypot(...q), k = E.fit(f.size) + (cat === 'all' ? 3 : 0); p.x += q[0] / l * k; p.y += q[1] / l * k; p.z += q[2] / l * k; E.fly = null; E.controls.target.copy(t); E.camera.position.copy(p); E.controls.update(0); }
    pc.tick(0.016, window.__pc.S); setup.tick(); E.composer.render(0.016); const s = E.renderer.domElement, k = Math.min(s.width / w, s.height / h); x.drawImage(s, (s.width - w * k) / 2, (s.height - h * k) / 2, w * k, h * k, (i % cols) * w, Math.floor(i / cols) * h, w, h); }
  E.setOffset(...off); document.body.append(c); return items.length;
}
