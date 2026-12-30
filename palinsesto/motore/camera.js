// Camera in terza persona su braccio elastico, con smorzamento e collisioni. Campo visivo orizzontale di 80 gradi.
import * as THREE from 'three';
import { solidi } from './fisica.js';

const raggio = new THREE.Ray(), colpo = new THREE.Vector3(), gonfio = new THREE.Box3();
function libero(da, verso, max) {   // quanto si può andare da un punto prima di toccare un solido
  raggio.set(da, verso); let d = max;
  for (const s of solidi) { if (s.se && !s.se()) continue; gonfio.copy(s).expandByScalar(.14); if (!gonfio.containsPoint(da) && raggio.intersectBox(gonfio, colpo)) d = Math.min(d, colpo.distanceTo(da)); }
  return d;
}
export class Braccio {
  constructor(camera) { Object.assign(this, { camera, y: 0, p: -.08, lungo: 3.2, spalla: .45, alta: 1.6, d: 3.2, scena: null, t: 0 }); this.perno = new THREE.Vector3(); this.v = new THREE.Vector3(); this.pronto = false; }
  misura(w, h) { const a = w / h, v = 2 * Math.atan(Math.tan(40 * Math.PI / 180) / a) * 180 / Math.PI; this.camera.aspect = a; this.camera.fov = Math.min(74, v); this.camera.updateProjectionMatrix(); }
  // Inquadratura narrativa: un punto da guardare e un punto da cui guardarlo; null per tornare al gioco
  narra(da, a) { this.scena = da ? { da: new THREE.Vector3(...da), a: new THREE.Vector3(...a) } : null; }
  segui(dt, c, fermo) {
    const bersaglio = new THREE.Vector3(c.x, c.y + this.alta, c.z);
    if (!this.pronto || this.perno.distanceTo(bersaglio) > 6) { this.perno.copy(bersaglio); this.v.set(0, 0, 0); this.d = this.lungo; this.pronto = true; }
    // Molla a smorzamento critico
    const w = 13, passi = Math.max(1, Math.ceil(dt / .016)), h = dt / passi;
    for (let i = 0; i < passi; i++) { const f = bersaglio.clone().sub(this.perno).multiplyScalar(w * w).addScaledVector(this.v, -2 * w); this.v.addScaledVector(f, h); this.perno.addScaledVector(this.v, h); }
    const cp = Math.cos(this.p), verso = new THREE.Vector3(-Math.sin(this.y) * cp, Math.sin(this.p), -Math.cos(this.y) * cp), destra = new THREE.Vector3(Math.cos(this.y), 0, -Math.sin(this.y));
    const mira = this.perno.clone().addScaledVector(destra, Math.max(0, libero(this.perno, destra, this.spalla + .1) - .1));
    const max = Math.max(.35, libero(mira, verso.clone().negate(), this.lungo) - .04);
    this.d = max < this.d ? max : this.d + (max - this.d) * (1 - Math.exp(-dt * 3.5));   // si accorcia subito, si riallunga piano
    const pos = mira.clone().addScaledVector(verso, -this.d), guarda = mira.clone().add(verso);
    if (this.p > 0) pos.y = Math.max(pos.y, c.y + .3);
    this.t = THREE.MathUtils.clamp(this.t + (this.scena ? 1 : -1) * (fermo ? 1 : dt / 1.1), 0, 1);
    if (this.scena) this.ultima = this.scena;
    if (this.t > 0 && this.ultima) { const k = this.t * this.t * (3 - 2 * this.t); pos.lerp(this.ultima.da, k); guarda.lerp(this.ultima.a, k); }
    this.camera.position.copy(pos); this.camera.lookAt(guarda);
    return { fuoco: this.t, distanza: this.ultima ? pos.distanceTo(this.ultima.a) : 4 };
  }
}
