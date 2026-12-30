// Superfici calpestabili, ostacoli, collisioni della camera e corpi rigidi.
import * as THREE from 'three';
import * as CANNON from '../vendor/cannon/cannon-es.js';
import { mat, caso } from './materiali.js';

// Un piano è { r: [x0, x1, z0, z1], y: numero o funzione(x, z), se?: () => attivo }
export const piani = [], ostacoli = [], solidi = [];
export const solido = (x0, x1, y0, y1, z0, z1, se) => { const b = new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1)); b.se = se; solidi.push(b); return b; };
const GRADINO = .5, TESTA = 1.75;
// Quota del suolo sotto (x, z) per chi si trova ad altezza y; null se non si può passare
export function quota(x, z, y) {
  let q = null;
  for (const p of piani) {
    const [a, b, c, d] = p.r; if (x < a || x > b || z < c || z > d || (p.se && !p.se())) continue;
    const h = typeof p.y === 'function' ? p.y(x, z) : p.y;
    if (h <= y + GRADINO) { if (h > y - .7 && (q === null || h > q)) q = h; } else if (h < y + TESTA) return null;   // manca lo spazio per la testa
  }
  if (q !== null) for (const [a, b, c, d, y0 = 0, y1 = 2.2] of ostacoli) if (x > a - .25 && x < b + .25 && z > c - .25 && z < d + .25 && q < y1 && q + 1.6 > y0) return null;
  return q;
}
// Movimento con peso: accelerazione e frenata limitate, scorrimento lungo gli ostacoli, gradini morbidi
export class Corpo {
  constructor(x, z, y = 0) { Object.assign(this, { x, y, z, vx: 0, vz: 0, suolo: y, passo: 4.2 / 1.4 }); }
  sposta(x, z, y = 0) { Object.assign(this, { x, z, y, suolo: y, vx: 0, vz: 0 }); }
  muovi(dt, dx, dz, corri) {
    const m = Math.hypot(dx, dz), V = (corri ? 5.4 : 3.1) * Math.min(1, m), tx = m ? dx / m * V : 0, tz = m ? dz / m * V : 0;
    const ax = tx - this.vx, az = tz - this.vz, d = Math.hypot(ax, az), max = (m ? 9 : 13) * dt, k = d > max ? max / d : 1;
    this.vx += ax * k; this.vz += az * k;
    const nx = this.x + this.vx * dt, nz = this.z + this.vz * dt;
    let q = quota(nx, this.z, this.suolo); if (q !== null) { this.x = nx; this.suolo = q; } else this.vx = 0;
    q = quota(this.x, nz, this.suolo); if (q !== null) { this.z = nz; this.suolo = q; } else this.vz = 0;
    this.y += (this.suolo - this.y) * (1 - Math.exp(-dt * 14));
  }
}

// Libri sciolti: corpi rigidi che Elia urta e che l'antagonista scaraventa
export const mondo = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82, 0) }); mondo.allowSleep = true; mondo.broadphase = new CANNON.SAPBroadphase(mondo);
mondo.defaultContactMaterial.friction = .5; mondo.defaultContactMaterial.restitution = .05;
{ const t = new CANNON.Body({ mass: 0, shape: new CANNON.Plane() }); t.quaternion.setFromEuler(-Math.PI / 2, 0, 0); mondo.addBody(t); }
for (const s of [-1, 1]) { const m = new CANNON.Body({ mass: 0, shape: new CANNON.Plane(), position: new CANNON.Vec3(s * 4.4, 0, 0) }); m.quaternion.setFromEuler(0, -s * Math.PI / 2, 0); mondo.addBody(m); }   // le librerie
export const fisso = (x, y, z, w, h, d) => mondo.addBody(new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2)), position: new CANNON.Vec3(x, y, z) }));
const corpoElia = new CANNON.Body({ type: CANNON.Body.KINEMATIC, mass: 0, shape: new CANNON.Sphere(.3) }); mondo.addBody(corpoElia);
const libri = []; let maglia;
export function creaLibri(scena, pile, geo) {
  const tinte = [0x7a4034, 0x46597c, 0x4d6a4f, 0x74573c, 0x5b3f48];
  for (const [x, z, n] of pile) for (let i = 0; i < n; i++) {
    const w = caso(.24, .32), h = caso(.05, .09), d = caso(.34, .44), b = new CANNON.Body({ mass: 1.2, shape: new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2)), position: new CANNON.Vec3(x + caso(-.03, .03), .05 + i * .1, z + caso(-.03, .03)), sleepSpeedLimit: .25, sleepTimeLimit: .4, linearDamping: .15, angularDamping: .3 });
    b.quaternion.setFromEuler(0, caso(-.5, .5), 0); mondo.addBody(b); libri.push({ b, s: new THREE.Vector3(w, h, d), t: new THREE.Color(tinte[i % 5]) });
  }
  maglia = new THREE.InstancedMesh(geo, mat.libri, libri.length); maglia.frustumCulled = false; maglia.castShadow = maglia.receiveShadow = true;
  libri.forEach((l, i) => maglia.setColorAt(i, l.t)); scena.add(maglia);
}
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3();
export function passoFisico(dt, x, y, z, vx, vz) {
  corpoElia.position.set(x, y + .3, z); corpoElia.velocity.set(vx, 0, vz);
  if (Math.hypot(vx, vz) > .2) for (const l of libri) if (l.b.sleepState && Math.hypot(l.b.position.x - x, l.b.position.z - z) < 1.2) l.b.wakeUp();
  mondo.step(1 / 60, dt, 3);
  libri.forEach((l, i) => maglia.setMatrixAt(i, m4.compose(v3.copy(l.b.position), q4.copy(l.b.quaternion), l.s))); maglia.instanceMatrix.needsUpdate = true;
}
export function urto(x, z, forza = 4, r = 14) { for (const l of libri) { const dx = l.b.position.x - x, dz = l.b.position.z - z, d = Math.hypot(dx, dz) + .3; if (d < r) { l.b.wakeUp(); const f = forza * (1 - d / r); l.b.velocity.set(dx / d * f, f * .9 + Math.random(), dz / d * f); l.b.angularVelocity.set(Math.random() * 6 - 3, Math.random() * 4, Math.random() * 6 - 3); } } }
export const libriMossi = () => libri.map(l => [l.b.position.x, l.b.position.y, l.b.position.z]);
