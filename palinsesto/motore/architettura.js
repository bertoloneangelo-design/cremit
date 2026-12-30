// Elementi architettonici modulari. Ogni funzione costruisce un pezzo e ne registra superfici calpestabili e collisioni.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/three/BufferGeometryUtils.js';
import { mat, caso, tela, texAlone, texRaggio, texVetrata } from './materiali.js';
import { piani, ostacoli, solido, fisso } from './fisica.js';

export const PASSO = 6, META = 5, SCAFFALE = 5.4, IMPOSTA = 10.6, QUOTA = 5.6;
const RAGGIO = META * 1.55, V2 = THREE.Vector2, V3 = THREE.Vector3;
export const scatola = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
export const cilindro = (a, b, h, x = 0, y = 0, z = 0, n = 14) => new THREE.CylinderGeometry(a, b, h, n).translate(x, y, z);
export const mesh = (g, m, x = 0, y = 0, z = 0, ry = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = !m.isMeshBasicMaterial; return o; };
const M = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0) => new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0)), new V3(sx, sy, sz));
const somma = (g, m, pos, ombra = true) => { const o = new THREE.InstancedMesh(g, m, pos.length); pos.forEach((p, i) => o.setMatrixAt(i, p)); o.computeBoundingSphere(); o.castShadow = ombra && !m.isMeshBasicMaterial; o.receiveShadow = !m.isMeshBasicMaterial; return o; };
const arco = (x, w, r) => Math.sqrt(Math.max(0, r * r - (Math.abs(x) + r - w) ** 2));
const ogiva = (w, base, spalla, k = 1.7, n = 20) => { const p = [new V2(-w, base), new V2(w, base)]; for (let i = 0; i <= n; i++) { const x = w - 2 * w * i / n; p.push(new V2(x, spalla + arco(x, w, w * k))); } return p; };
const scalaUv = (g, k, kv = k) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * k, uv.getY(i) * kv); return g; };
const lastra = (forma, d) => scalaUv(new THREE.ExtrudeGeometry(forma, { depth: d, bevelEnabled: false, curveSegments: 6 }), 1 / 3);
// Le assi lunghe ripetono la venatura ogni metro e mezzo
const asse = (w, h, d, x, y, z) => { const g = scatola(w, h, d, x, y, z), uv = g.attributes.uv, p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < uv.count; i++) { const l = d >= w ? p.getZ(i) : p.getX(i); uv.setXY(i, (Math.abs(n.getY(i)) > .5 || Math.abs(d >= w ? n.getX(i) : n.getZ(i)) > .5 ? l : (d >= w ? p.getX(i) : p.getZ(i))) / 1.5, (p.getY(i) + (Math.abs(n.getY(i)) > .5 ? (d >= w ? p.getX(i) : p.getZ(i)) : 0)) / 1.5); } return g; };

// Libro con dorso arrotondato; da lontano si usa una semplice scatola
export const gLibro = (() => { const g = new THREE.BoxGeometry(1, 1, 1, 1, 1, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) < -.4) p.setX(i, -.5 + .16 * (2 * p.getZ(i)) ** 2); g.computeVertexNormals(); return g; })();
const gLibroLontano = new THREE.BoxGeometry(1, 1, 1);
const TINTE = ['#7d4a3c', '#6f4634', '#4a5a7a', '#3e4a62', '#4f6650', '#465a48', '#765a40', '#8f7550', '#604650', '#504e5c', '#9a8c6c'].map(c => new THREE.Color(c));
export const gruppiLibri = [];   // { vicino, lontano, z }: il motore sceglie quale mostrare
function librerie(scena, lato, tratti, x, ripiani = 8) {
  const assi = [];
  for (const [a, b] of tratti) {
    const l = b - a, c = (a + b) / 2; assi.push(asse(.1, SCAFFALE, l, lato * (x + .42), SCAFFALE / 2, c));
    for (let k = 0; k <= ripiani; k++) assi.push(asse(.5, .06, l, lato * (x + .2), .22 + k * .62, c));
    assi.push(asse(.62, .24, l, lato * (x + .14), .12, c)); for (const z of [a, b]) assi.push(asse(.55, SCAFFALE, .1, lato * (x + .2), SCAFFALE / 2, z));
  }
  scena.add(mesh(mergeGeometries(assi), mat.legnoScuro));
  const pos = [], col = [];
  for (const [a, b] of tratti) for (let c0 = a; c0 < b - .1; c0 += PASSO) for (let k = 0; k < ripiani; k++) {
    let z = .5, t = TINTE[caso(0, TINTE.length) | 0]; const fine = Math.min(PASSO, b - c0) - .5;
    while (z < fine) { const w = caso(.065, .15), h = caso(.36, .53), d = caso(.26, .34); if (caso() < .35) t = TINTE[caso(0, TINTE.length) | 0];
      if (caso() > .05) { pos.push([c0 + z, M(lato * (x + .33 - d / 2), .25 + k * .62 + h / 2, c0 + z + w / 2, lato > 0 ? 0 : Math.PI, d, h, w * .94, caso() < .07 ? .14 : 0)]); col.push(t.clone().multiplyScalar(caso(.55, 1.1))); } z += w; }
  }
  // Blocchi di 12 metri: fuori dall'inquadratura non vengono disegnati
  const blocchi = new Map(); pos.forEach(([z, m], i) => { const k = Math.floor(z / 12); (blocchi.get(k) ?? blocchi.set(k, []).get(k)).push([m, col[i]]); });
  for (const [k, l] of blocchi) { const g = [gLibro, gLibroLontano].map(q => { const o = somma(q, mat.libri, l.map(e => e[0]), false); l.forEach((e, i) => o.setColorAt(i, e[1])); scena.add(o); return o; }); g[1].visible = false; gruppiLibri.push({ vicino: g[0], lontano: g[1], z: k * 12 + 6 }); }
}

// Navata: campate con librerie, pilastri a fascio, pareti con vetrate, volta costolonata, raggi e applique
export function navata(scena, luce, { campate, aperture = [] }) {
  const z1 = PASSO / 2, z0 = z1 - campate * PASSO, centri = Array.from({ length: campate }, (_, i) => -i * PASSO), pil = Array.from({ length: campate + 1 }, (_, i) => z1 - i * PASSO);
  for (const s of [-1, 1]) {
    const buchi = aperture.filter(a => a.lato === s).map(a => a.z).sort((a, b) => a - b), tratti = []; let a = z0;
    for (const b of buchi) { if (b - 3 > a) tratti.push([a, b - 3]); a = b + 3; } if (a < z1) tratti.push([a, z1]);
    librerie(scena, s, tratti, META); for (const [p, q] of tratti) solido(s > 0 ? META - .1 : -META - .6, s > 0 ? META + .6 : -META + .1, 0, SCAFFALE, p, q);
    scena.add(mesh(mergeGeometries([asse(.95, .22, campate * PASSO, s * (META + .05), SCAFFALE + .05, (z0 + z1) / 2), asse(.72, .12, campate * PASSO, s * (META + .12), SCAFFALE - .16, (z0 + z1) / 2)]), mat.legnoScuro));
    solido(s > 0 ? META : -META - 1, s > 0 ? META + 1 : -META, SCAFFALE, 18, z0, z1);
    for (const z of buchi) {   // varco ad arco sotto la parete alta
      const f = new THREE.Shape([[-3, 0], [3, 0], [3, SCAFFALE], [-3, SCAFFALE]].map(p => new V2(...p))); f.holes.push(new THREE.Path(ogiva(1.05, 0, 2.7)));
      scena.add(mesh(lastra(f, .75), mat.pietra, s * (META - .15), 0, z, s * Math.PI / 2));
      for (const d of [-1, 1]) solido(s > 0 ? META - .2 : -META - .7, s > 0 ? META + .7 : -META + .2, 0, SCAFFALE, z + (d < 0 ? -3 : 1.05), z + (d < 0 ? -1.05 : 3)); solido(s > 0 ? META - .2 : -META - .7, s > 0 ? META + .7 : -META + .2, 4.2, SCAFFALE, z - 1.05, z + 1.05);
    }
  }
  { const p = []; for (const [x, z, r] of [[0, 0, .3], [-.3, .22, .12], [-.3, -.22, .12], [-.42, 0, .13]]) p.push(scalaUv(cilindro(r, r, IMPOSTA, x, IMPOSTA / 2, z), Math.max(.5, r * 2.2), 3.6));
    for (const [y, r, h] of [[.12, .66, .24], [.34, .58, .2], [.52, .5, .14], [IMPOSTA - .62, .46, .12], [IMPOSTA - .42, .52, .26], [IMPOSTA - .14, .64, .24]]) p.push(cilindro(r, r * .95, h, -.08, y, 0, 8));
    scena.add(somma(mergeGeometries(p), mat.pietra, pil.flatMap(z => [-1, 1].map(s => M(s * META, 0, z, s > 0 ? 0 : Math.PI))))); }
  { const muro = new THREE.Shape([[-3, SCAFFALE], [3, SCAFFALE], [3, 13], [-3, 13]].map(p => new V2(...p))); muro.holes.push(new THREE.Path(ogiva(1.35, 6.15, 9)));
    const pos = centri.flatMap(z => [-1, 1].map(s => M(s * (META + .1), 0, z, -s * Math.PI / 2)));
    scena.add(somma(lastra(muro, .7).translate(0, 0, -.7), mat.pietra, pos));
    const vetro = new THREE.ShapeGeometry(new THREE.Shape(ogiva(1.35, 6.15, 9))), q = vetro.attributes.position, uv = vetro.attributes.uv; for (let i = 0; i < q.count; i++) uv.setXY(i, q.getX(i) / 2.7 + .5, (q.getY(i) - 6.15) / 4.9);
    scena.add(somma(vetro.translate(0, 0, -.42), mat.vetro, pos));
    const stipite = pp => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pp.map(v => new V3(v.x, v.y, .02)), true, 'catmullrom', .05), 70, .09, 6, true); scena.add(somma(stipite(ogiva(1.4, 6.1, 9)), mat.pietra, pos, false)); }
  { const N = 28, v = [], uv = [], id = []; for (let j = 0; j <= campate; j++) for (let i = 0; i <= N; i++) { const x = -META - .1 + (2 * META + .2) * i / N; v.push(x, IMPOSTA + arco(x, META + .1, RAGGIO), z1 - j * PASSO); uv.push(i / 5, j * 2); if (j && i) { const a = j * (N + 1) + i; id.push(a, a - 1, a - N - 1, a - 1, a - N - 2, a - N - 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals(); const o = mesh(g, mat.volta); scena.add(o);
    const nervo = (dz, r) => { const p = []; for (let i = 0; i <= 28; i++) { const x = -META + 2 * META * i / 28; p.push(new V3(x, IMPOSTA + arco(x, META, RAGGIO) - .08, dz * x / (2 * META))); } return scalaUv(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 32, r, 7), 6, .6); };
    const chiave = new THREE.TorusGeometry(.3, .12, 6, 16).rotateX(Math.PI / 2).translate(0, IMPOSTA + arco(0, META, RAGGIO) - .15, 0);
    scena.add(somma(nervo(0, .26), mat.pietra, pil.map(z => M(0, 0, z)), false), somma(mergeGeometries([nervo(PASSO, .12), nervo(-PASSO, .12), chiave]), mat.pietra, centri.map(z => M(0, 0, z)), false)); }
  { const sf = [], al = []; for (const z of pil) for (const s of [-1, 1]) { const x = s * (META - .7); luce.applique.push(new V3(x, 3.1, z)); sf.push(M(x, 3.1, z, s > 0 ? 0 : Math.PI)); al.push(M(s * (META - .56), 3.2, z, -s * Math.PI / 2)); }
    scena.add(somma(new THREE.SphereGeometry(.085, 14, 10), mat.luce, sf), somma(mergeGeometries([cilindro(.1, .05, .1, 0, -.12, 0), scatola(.3, .025, .025, .15, -.16, 0), new THREE.TorusGeometry(.1, .012, 6, 16).rotateX(Math.PI / 2).translate(0, -.05, 0), cilindro(.07, .07, .03, .28, -.16, 0).rotateZ(0)]), mat.ottone, sf, false));
    mat.alone ??= new THREE.MeshBasicMaterial({ map: texAlone, color: 0xff9238, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); scena.add(somma(new THREE.PlaneGeometry(2.2, 4.8), mat.alone, al)); }
  { const g = new THREE.BufferGeometry(), y = 10.7, x = y * .78 - 4.75; g.setAttribute('position', new THREE.Float32BufferAttribute([-META, y, -1.2, -META, y, 1.2, x, 0, 1.2 - 2.14, x, 0, -1.2 - 2.14], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    mat.raggio ??= new THREE.MeshBasicMaterial({ map: texRaggio, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); scena.add(somma(g, mat.raggio, centri.flatMap(z => [-.7, 0, .7].map(d => M(0, 0, z + d))))); }
  const suolo = mesh(new THREE.PlaneGeometry(2 * META + 1.6, campate * PASSO).rotateX(-Math.PI / 2), mat.pavimento, 0, 0, (z0 + z1) / 2); suolo.castShadow = false; scena.add(suolo);
  piani.push({ r: [-3.95, 3.95, z0 + .8, z1 - .8], y: 0 }); return { z0, z1 };
}
// Parete di testata, con rosone luminoso
export function testata(scena, z, verso, rosone) {
  const p = [new V2(-META - .2, 0), new V2(META + .2, 0)]; for (let i = 0; i <= 30; i++) { const x = META + .2 - (2 * META + .4) * i / 30; p.push(new V2(x, IMPOSTA + arco(x, META + .2, RAGGIO))); }
  const f = new THREE.Shape(p); if (rosone) f.holes.push(new THREE.Path().absarc(0, 9.6, 2.7, 0, Math.PI * 2));
  scena.add(mesh(lastra(f, .8), mat.pietra, 0, 0, z - (verso > 0 ? .8 : 0))); solido(-6, 6, 0, 18, z - .8, z + .8);
  mat.rosone ??= new THREE.MeshBasicMaterial({ map: tela(1024, 1024, (g, w) => {
    const c = w / 2, T = ['#c9452c', '#e8a33c', '#3556a8', '#f4e2b0', '#7a3a6c', '#3f55dc']; g.fillStyle = '#120d0b'; g.fillRect(0, 0, w, w); g.translate(c, c);
    for (const [r0, r1, n, o] of [[330, 500, 24, 0], [190, 318, 12, 1], [80, 178, 12, 3]]) for (let i = 0; i < n; i++) { const a = i / n * 6.283 + .018, b = (i + 1) / n * 6.283 - .018; g.fillStyle = T[(i * 5 + o) % 6]; g.beginPath(); g.arc(0, 0, r1, a, b); g.arc(0, 0, r0, b, a, true); g.fill(); g.fillStyle = T[(i * 5 + o + 3) % 6]; const m = (a + b) / 2, r = (r0 + r1) / 2; g.beginPath(); g.arc(Math.cos(m) * r, Math.sin(m) * r, Math.min((r1 - r0) * .28, r * 3.1 / n * .75), 0, 7); g.fill(); }
    g.fillStyle = '#f4e2b0'; g.beginPath(); g.arc(0, 0, 66, 0, 7); g.fill(); g.fillStyle = '#3f55dc'; g.beginPath(); g.arc(0, 0, 34, 0, 7); g.fill(); }) });
  if (rosone) { const r = mesh(new THREE.CircleGeometry(2.72, 48), mat.rosone, 0, 9.6, z + verso * -.35, verso > 0 ? 0 : Math.PI); r.rotation.y = 0; r.material.side = THREE.DoubleSide; scena.add(r, mesh(scalaUv(new THREE.TorusGeometry(2.78, .2, 8, 60), 12, 1), mat.pietra, 0, 9.6, z)); }
}
const balaustra = (scena, x0, x1, z0, z1, y) => {   // lungo z se x0 = x1, altrimenti lungo x
  const lungoZ = x0 === x1, l = lungoZ ? z1 - z0 : x1 - x0, n = Math.round(l / .3), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  scena.add(mesh(mergeGeometries([y + .98, y + .06].map((h, i) => lungoZ ? asse(.12 - i * .02, .08, l, cx, h, cz) : asse(l, .08, .12 - i * .02, cx, h, cz))), mat.legno));
  scena.add(somma(mergeGeometries([cilindro(.022, .022, .86, 0, .5, 0, 8), new THREE.SphereGeometry(.045, 8, 6).translate(0, .5, 0)]), mat.ottone, Array.from({ length: n + 1 }, (_, i) => M(lungoZ ? x0 : x0 + l * i / n, y, lungoZ ? z0 + l * i / n : z0)), true));
};
// Galleria sopraelevata lungo un lato
export function galleria(scena, lato, z0, z1, varchi = []) {
  const s = lato, l = z1 - z0, c = (z0 + z1) / 2, xi = 2.95; scena.add(mesh(mergeGeometries([asse(1.65, .16, l, s * 3.78, QUOTA - .08, c), asse(.1, .26, l, s * xi, QUOTA - .16, c)]), mat.legno));
  const m = []; for (let z = Math.ceil((z0 - 3) / PASSO) * PASSO + 3; z <= z1; z += PASSO) m.push(M(0, 0, z, s > 0 ? 0 : Math.PI)); const sg = new THREE.Shape([[4.5, 4.2], [4.5, QUOTA - .2], [3, QUOTA - .2], [3.15, QUOTA - .42], [4.1, 4.9]].map(p => new V2(...p))); scena.add(somma(lastra(sg, .22).translate(0, 0, -.11), mat.pietra, m));
  let a = z0; for (const [p, q] of [...varchi, [z1, z1]]) { if (p > a + .1) balaustra(scena, s * xi, s * xi, a, p, QUOTA); a = q; }
  piani.push({ r: s > 0 ? [3.2, 4.2, z0 + .1, z1 - .1] : [-4.2, -3.2, z0 + .1, z1 - .1], y: QUOTA }); solido(s > 0 ? 2.9 : -4.6, s > 0 ? 4.6 : -2.9, QUOTA - .2, QUOTA, z0, z1);
}
export function passerella(scena, z0, z1) {
  scena.add(mesh(mergeGeometries([asse(5.9, .16, z1 - z0, 0, QUOTA - .08, (z0 + z1) / 2), asse(5.9, .3, .14, 0, QUOTA - .24, z0 + .1), asse(5.9, .3, .14, 0, QUOTA - .24, z1 - .1)]), mat.legno));
  for (const z of [z0 + .06, z1 - .06]) balaustra(scena, -2.95, 2.95, z, z, QUOTA); piani.push({ r: [-3.4, 3.4, z0 + .3, z1 - .3], y: QUOTA }); solido(-2.95, 2.95, QUOTA - .35, QUOTA, z0, z1);
}
// Scala diritta: sale da z = za (terra) a z = zb (galleria)
export function scala(scena, lato, za, zb) {
  const n = 30, l = zb - za, g = [], x = lato * 3.72; for (let i = 0; i < n; i++) { g.push(asse(1.25, .05, Math.abs(l) / n + .05, x, QUOTA * (i + 1) / n - .025, za + l * (i + .5) / n)); g.push(asse(1.2, QUOTA / n, .03, x, QUOTA * (i + .5) / n, za + l * i / n)); }
  const lun = Math.hypot(l, QUOTA), inc = Math.atan2(QUOTA, Math.abs(l)) * -Math.sign(l); for (const d of [-.64, .64]) { const b = asse(.07, .34, lun, 0, 0, 0).rotateX(inc).translate(x + d, QUOTA / 2 - .08, (za + zb) / 2); g.push(b); }
  scena.add(mesh(mergeGeometries(g), mat.legno)); const xi = lato * 3.08;
  scena.add(mesh(asse(.09, .08, lun, 0, 0, 0).rotateX(inc).translate(xi, QUOTA / 2 + .98, (za + zb) / 2), mat.legno)); scena.add(somma(cilindro(.02, .02, .98, 0, .49, 0, 8), mat.ottone, Array.from({ length: 16 }, (_, i) => M(xi, QUOTA * i / 15, za + l * i / 15))));
  const f = (_, z) => THREE.MathUtils.clamp((z - za) / l, 0, 1) * QUOTA; piani.push({ r: [lato > 0 ? 3.3 : -4.15, lato > 0 ? 4.15 : -3.3, Math.min(za, zb), Math.max(za, zb) + .15], y: f });
}
// Corridoio laterale coperto, dietro le librerie
export function corridoio(scena, luce, z0, z1, varchi = []) {
  const l = z1 - z0, c = (z0 + z1) / 2, xa = 5.5, xb = 8.6, cx = (xa + xb) / 2, w = (xb - xa) / 2;
  const pav = mesh(new THREE.PlaneGeometry(xb - xa + .6, l).rotateX(-Math.PI / 2), mat.pavimento, cx, .001, c); pav.castShadow = false; scena.add(pav);
  const N = 14, m = Math.round(l / 3), v = [], uv = [], id = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= N; i++) { const x = -w + 2 * w * i / N; v.push(cx + x, 3.1 + arco(x, w, w * 1.25), z0 + l * j / m); uv.push(i / 5, j); if (i && j) { const a = j * (N + 1) + i; id.push(a, a - N - 1, a - 1, a - 1, a - N - 1, a - N - 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals(); scena.add(mesh(g, mat.volta));
  const parete = (x, bordo) => { const f = scalaUv(scatola(.3, 3.3, l), l / 3, 1.1); return f.translate(x + bordo, 1.65, c); };
  librerie(scena, 1, [[z0 + .3, z1 - .3]], xb - .45, 4); scena.add(mesh(parete(xb, .35), mat.pietra)); for (const z of [z0, z1]) scena.add(mesh(scalaUv(scatola(xb - xa + .8, 5, .3), 1.2), mat.pietra, cx, 2.5, z));
  const nerv = []; for (let z = z0 + 3; z < z1; z += 3) { const p = []; for (let i = 0; i <= 14; i++) { const x = -w + 2 * w * i / 14; p.push(new V3(x, 3.1 + arco(x, w, w * 1.25) - .05, 0)); } nerv.push(scalaUv(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 20, .1, 6), 4, .5).translate(cx, 0, z)); } scena.add(mesh(mergeGeometries(nerv), mat.pietra));
  for (let z = z0 + 6; z < z1 - 2; z += 9) lampada(scena, luce, xa + .28, z);
  let da = z0; for (const v of [...varchi].sort((a, b) => a - b).concat(z1 + 3)) { const a = v - 3; if (a > da) scena.add(mesh(scalaUv(scatola(.06, 3.4, a - da), (a - da) / 3, 1.1), mat.pietra, 5.5, 1.7, (a + da) / 2)); da = v + 3; }
  piani.push({ r: [xa + .35, xb - .75, z0 + .4, z1 - .4], y: 0 }); solido(xb - .5, xb + .5, 0, 5, z0, z1); solido(xa, xb, 4.6, 5.4, z0, z1); solido(xa, xb, 0, 5, z0 - .3, z0 + .15); solido(xa, xb, 0, 5, z1 - .15, z1 + .3);
}
export const passaggio = (z, lato = 1, se) => piani.push({ r: lato > 0 ? [3.9, 6.1, z - .72, z + .72] : [-6.1, -3.9, z - .72, z + .72], y: 0, se });
// Lampada da lettura a stelo
export function lampada(scena, luce, x, z, y = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); const par = new THREE.LatheGeometry([[.07, .2], [.13, .17], [.2, .06], [.215, 0]].map(p => new V2(...p)), 22);
  g.add(mesh(mergeGeometries([cilindro(.17, .2, .05, 0, .025, 0, 18), cilindro(.018, .024, 1.5, 0, .8, 0, 8), cilindro(.03, .03, .05, 0, .5, 0), cilindro(.075, .07, .03, 0, 1.72, 0)]), mat.ottone), mesh(par, mat.paralume, 0, 1.5, 0), mesh(new THREE.SphereGeometry(.045, 10, 8), mat.luce, 0, 1.54, 0)); g.children[1].castShadow = false;
  scena.add(g); luce.fonti.push({ p: new V3(x, y + 1.42, z), c: 0xffc27a, k: 8 }); ostacoli.push([x - .08, x + .08, z - .08, z + .08, y, y + 1.8]); return g;
}
export function leggio(scena, x, z, ry, y = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; const p = mesh(new THREE.PlaneGeometry(.44, .54), mat.carta, 0, 1.075, .01); p.rotation.x = -Math.PI / 2 + .5; p.castShadow = false;
  g.add(mesh(mergeGeometries([scatola(.62, .05, .5).rotateX(.5).translate(0, 1.02, 0), scatola(.62, .06, .05, 0, .93, .26), scatola(.09, .9, .09, 0, .5, 0), scatola(.46, .07, .46, 0, .035, 0)]), mat.legno), mesh(mergeGeometries([cilindro(.07, .07, .04, 0, .3, 0), cilindro(.07, .07, .04, 0, .72, 0)]), mat.ottone), p); scena.add(g); ostacoli.push([x - .28, x + .28, z - .28, z + .28, y, y + 1.2]); if (!y) fisso(x, .55, z, .5, 1.1, .5); return g;
}
export function tavolo(scena, luce, x, z, w = 2.2, d = 1) {
  const g = [asse(w, .08, d, 0, .8, 0), asse(w - .2, .12, d - .16, 0, .7, 0)]; for (const a of [-1, 1]) for (const b of [-1, 1]) g.push(scatola(.1, .76, .1, a * (w / 2 - .12), .38, b * (d / 2 - .12))); g.push(asse(w - .3, .06, .08, 0, .18, 0));
  scena.add(mesh(mergeGeometries(g), mat.legno, x, 0, z)); const f = mesh(new THREE.PlaneGeometry(.32, .43).rotateX(-Math.PI / 2), mat.carta, x - .1, .846, z + .1, .15); f.castShadow = false;
  const fi = mesh(new THREE.SphereGeometry(.022, 10, 10).scale(1, 2.6, 1), mat.luce, x + .6, 1.1, z - .1); scena.add(f, fi, mesh(cilindro(.034, .036, .2), mat.carta, x + .6, .96, z - .1), mesh(mergeGeometries([cilindro(.1, .11, .02), cilindro(.045, .045, .04, 0, .02, 0)]), mat.ottone, x + .6, .855, z - .1));
  luce.fonti.push({ p: new V3(x + .6, 1.3, z - .1), c: 0xff9a3c, k: 7 }); ostacoli.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2, 0, 1]); fisso(x, .42, z, w, .84, d);
}
// Anta che scorre lungo la libreria, davanti a un varco: passaggio segreto o porta
export function anta(scena, z, { lato = 1, segreta = true } = {}) {
  const o = { aperta: false, g: new THREE.Group(), z }, w = 2.5, x = lato * 4.62; o.g.position.set(x, 0, z);
  if (segreta) { const p = [asse(.07, 4.1, w, lato * .2, 2.05, 0)]; for (let k = 0; k < 7; k++) p.push(asse(.38, .05, w, 0, .1 + k * .65, 0)); for (const d of [-w / 2, w / 2]) p.push(asse(.38, 4.1, .07, 0, 2.05, d)); o.g.add(mesh(mergeGeometries(p), mat.legnoScuro));
    const pos = [], col = []; for (let k = 0; k < 6; k++) { let q = -w / 2 + .06, t = TINTE[caso(0, 11) | 0]; while (q < w / 2 - .16) { const b = caso(.065, .14), h = caso(.38, .54); if (caso() < .3) t = TINTE[caso(0, 11) | 0]; pos.push(M(0, .13 + k * .65 + h / 2, q + b / 2, lato > 0 ? 0 : Math.PI, .3, h, b * .94)); col.push(t.clone().multiplyScalar(caso(.55, 1.1))); q += b; } } const l = somma(gLibro, mat.libri, pos, false); col.forEach((c, i) => l.setColorAt(i, c)); o.g.add(l);
    const s = mesh(gLibro, new THREE.MeshStandardMaterial({ color: 0xb98a34, roughness: .4, metalness: .3, emissive: 0x4a2e08, emissiveIntensity: .8 }), -lato * .06, 1.68, .35, lato > 0 ? 0 : Math.PI); s.scale.set(.3, .5, .12); s.rotation.z = lato * .16; o.g.add(s);
  } else { const p = []; for (let i = 0; i < 6; i++) p.push(asse(.1, 4.1, w / 6 - .01, 0, 2.05, -w / 2 + w / 12 + i * w / 6)); o.g.add(mesh(mergeGeometries(p), mat.legno), mesh(mergeGeometries([.6, 2.1, 3.5].map(y => scatola(.13, .12, w, 0, y, 0)).concat(new THREE.TorusGeometry(.12, .02, 8, 20).rotateY(Math.PI / 2).translate(-lato * .09, 1.2, .9))), mat.ottone)); }
  scena.add(o.g); const b = solido(Math.min(x - .22, x + .22), Math.max(x - .22, x + .22), 0, 4.1, z - w / 2, z + w / 2, () => !o.aperta); o.apri = subito => { o.aperta = true; if (subito) o.g.position.z = z - 2.9; }; o.aggiorna = dt => { if (o.aperta) o.g.position.z += (z - 2.9 - o.g.position.z) * (1 - Math.exp(-dt * 1.7)); }; return o;
}
// Ingranaggio d'ottone che apre una porta
export function ingranaggio(scena, x, y, z) {
  const s = new THREE.Shape(), n = 14; for (let i = 0; i < n * 4; i++) { const a = i / (n * 4) * 6.283, r = i % 4 < 2 ? .34 : .28; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(r, 0); } for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; s.holes.push(new THREE.Path().absarc(Math.cos(a) * .165, Math.sin(a) * .165, .062, 0, 6.283)); }
  const g = new THREE.Group(); g.position.set(x, y, z); g.add(mesh(new THREE.ExtrudeGeometry(s, { depth: .05, bevelSize: .008, bevelThickness: .008, bevelSegments: 1 }), mat.ottone), mesh(cilindro(.05, .05, .14).rotateX(Math.PI / 2), mat.ottone)); scena.add(g); return g;
}
