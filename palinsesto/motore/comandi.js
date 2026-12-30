// Tastiera, mouse e tocco. Restituisce la direzione voluta; non sa nulla del gioco.
export function creaComandi(tela, leva, braccio) {
  const tasti = new Set(), l = { x: 0, y: 0 }, D = { w: [0, 1], arrowup: [0, 1], s: [0, -1], arrowdown: [0, -1], a: [-1, 0], arrowleft: [-1, 0], d: [1, 0], arrowright: [1, 0], q: 0, e: 0, shift: 0 };
  const o = { attivo: false, corre: false, ferma() { tasti.clear(); l.x = l.y = 0; }, leggi(dt) { let x = l.x, y = l.y; for (const t of tasti) if (D[t]) { x += D[t][0]; y += D[t][1]; } braccio.y += ((tasti.has('q') ? 1 : 0) - (tasti.has('e') ? 1 : 0)) * dt * 1.6; const c = Math.cos(braccio.y), s = Math.sin(braccio.y), m = Math.max(1, Math.hypot(x, y)); return { dx: (x * c - y * s) / m, dz: (-x * s - y * c) / m, corri: o.corre || tasti.has('shift') }; } };
  addEventListener('keydown', e => { const t = e.key.toLowerCase(); if (!o.attivo || !(t in D) || e.ctrlKey || e.metaKey || e.altKey) return; tasti.add(t); e.preventDefault(); });
  addEventListener('keyup', e => tasti.delete(e.key.toLowerCase())); addEventListener('blur', () => tasti.clear());
  let p = null; tela.addEventListener('pointerdown', e => { if (o.attivo && !p) { p = { id: e.pointerId, x: e.clientX, y: e.clientY }; tela.setPointerCapture(e.pointerId); } });
  tela.addEventListener('pointermove', e => { if (p?.id !== e.pointerId) return; const f = 2.8 / Math.min(innerWidth, 1100); braccio.y -= (e.clientX - p.x) * f; braccio.p = Math.max(-.95, Math.min(.75, braccio.p - (e.clientY - p.y) * f)); p.x = e.clientX; p.y = e.clientY; });
  for (const n of ['pointerup', 'pointercancel']) tela.addEventListener(n, e => { if (p?.id === e.pointerId) p = null; });
  const pomo = leva.firstElementChild, mv = e => { const r = leva.getBoundingClientRect(); let x = (e.clientX - r.left - 60) / 46, y = (e.clientY - r.top - 60) / 46; const m = Math.max(1, Math.hypot(x, y)); l.x = x / m; l.y = -y / m; pomo.style.transform = `translate(${l.x * 36}px,${-l.y * 36}px)`; };
  leva.addEventListener('pointerdown', e => { leva.setPointerCapture(e.pointerId); mv(e); }); leva.addEventListener('pointermove', e => { if (leva.hasPointerCapture(e.pointerId)) mv(e); }); leva.addEventListener('lostpointercapture', () => { l.x = l.y = 0; pomo.style.transform = ''; });
  return o;
}
