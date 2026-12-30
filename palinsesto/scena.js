// Ambiente 3D ricostruito in codice a partire dalle immagini del video di riferimento.
// Qui stanno architettura, luce e movimento. Le regole del gioco sono in gioco.js, i testi in dati.js.
import * as THREE from 'three';
import { mergeGeometries } from './vendor/three/BufferGeometryUtils.js';
import { EffectComposer } from './vendor/three/postprocessing/EffectComposer.js';
import { RenderPass } from './vendor/three/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './vendor/three/postprocessing/UnrealBloomPass.js';
import { OutputPass } from './vendor/three/postprocessing/OutputPass.js';

const $ = id => document.getElementById(id);
const calmo = matchMedia('(prefers-reduced-motion: reduce)');

// Misure in metri. La navata corre lungo -z.
const CAMPATE = 46, PASSO = 6, META = 5, LUNGO = CAMPATE * PASSO;
const SCAFFALE = 5.4, IMPOSTA = 10.6, RAGGIO = META * 1.55;
const zCampata = i => -i * PASSO + PASSO;

// Generatore con seme: la biblioteca è uguale a ogni visita.
let seme = 7;
const caso = (a = 0, b = 1) => {
  seme = (seme * 1664525 + 1013904223) >>> 0;
  return a + (b - a) * seme / 4294967296;
};
const scegli = l => l[Math.floor(caso(0, l.length))];

// ---------- Texture disegnate ----------
export function tela(w, h, disegna, ripeti) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  disegna(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (ripeti) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function righe(g, x, y, w, h, passo, colore, spesso) {
  g.strokeStyle = colore; g.lineWidth = spesso;
  for (let r = y; r < y + h; r += passo) {
    let p = x + caso(0, 6);
    while (p < x + w - 8) {
      const l = Math.min(caso(8, 34), x + w - p);
      g.beginPath(); g.moveTo(p, r + caso(-1.5, 1.5));
      g.quadraticCurveTo(p + l / 2, r + caso(-4, 4), p + l, r + caso(-1.5, 1.5)); g.stroke();
      p += l + caso(5, 10);
    }
  }
}
const texVetrata = tela(512, 1024, (g, w, h) => {
  g.fillStyle = '#f7edd2'; g.fillRect(0, 0, w, h);
  righe(g, 50, 60, w - 100, h - 110, 21, '#776a58', 5);
  for (const x of [w * .3, w * .7]) {
    g.fillStyle = '#ef9a2d'; g.fillRect(x - 46, 300, 92, 92);
    g.fillStyle = '#f7edd2'; g.beginPath(); g.arc(x, 346, 38, 0, 7); g.fill();
    g.fillStyle = '#d8401f'; g.beginPath(); g.arc(x, 346, 32, 0, 7); g.fill();
    g.fillStyle = '#3b4fd0'; g.beginPath(); g.arc(x, 346, 21, 0, 7); g.fill();
  }
  g.fillStyle = '#241c1a';
  g.fillRect(w / 2 - 5, 0, 10, h);
  for (let y = 150; y < h; y += 170) g.fillRect(0, y, w, 8);
});
// La stessa vetrata, con il bordo colorato, per la luce proiettata a terra
const texProiezione = tela(512, 1024, (g, w, h) => {
  g.drawImage(texVetrata.image, 0, 0);
  for (let y = 0, i = 0; y < h; y += 42, i++) { g.fillStyle = i % 2 ? '#d8351c' : '#3346d8'; g.fillRect(0, y, 34, 42); g.fillRect(w - 34, y, 34, 42); }
  for (let x = 0, i = 0; x < w; x += 42, i++) { g.fillStyle = i % 2 ? '#3346d8' : '#d8351c'; g.fillRect(x, h - 38, 42, 38); }
});
export const texPagina = tela(256, 340, (g, w, h) => {
  g.fillStyle = '#fbf3df'; g.fillRect(0, 0, w, h);
  righe(g, 26, 40, w - 52, h - 80, 14, '#7a6c58', 2.4);
  g.fillStyle = '#d2562b'; g.fillRect(w - 66, 26, 34, 34);
});
const texLegno = tela(512, 512, (g, w, h) => {
  g.fillStyle = '#86582f'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 420; i++) {
    g.strokeStyle = `rgba(${caso() < .5 ? '45,18,5' : '205,125,60'},${caso(.05, .22)})`;
    g.lineWidth = caso(.6, 3);
    const y = caso(0, h); g.beginPath(); g.moveTo(0, y);
    g.bezierCurveTo(w * .3, y + caso(-9, 9), w * .6, y + caso(-9, 9), w, y); g.stroke();
  }
}, true);
const texPietra = tela(512, 512, (g, w, h) => {
  g.fillStyle = '#b9b2ab'; g.fillRect(0, 0, w, h);
  for (let r = 0; r < 4; r++) for (let c = -1; c < 3; c++) {
    const v = Math.floor(caso(165, 195));
    g.fillStyle = `rgb(${v + 5},${v},${v - 6})`;
    g.fillRect(c * 256 + (r % 2) * 128 + 2, r * 128 + 2, 252, 124);
  }
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${caso() < .5 ? '60,55,60' : '235,228,218'},.09)`; g.fillRect(caso(0, w), caso(0, h), caso(1, 7), caso(1, 5)); }
}, true);
const texPavimento = tela(512, 512, (g, w) => {
  const m = w / 2;
  for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) {
    g.fillStyle = (x + y) % 2 ? '#8a7f76' : '#2c282c'; g.fillRect(x * m, y * m, m, m);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,240,220,${caso(.01, .045)})`; g.fillRect(x * m + caso(0, m - 50), y * m + caso(0, m - 8), caso(10, 50), caso(1, 7)); }
    g.strokeStyle = '#121015'; g.lineWidth = 3; g.strokeRect(x * m, y * m, m, m);
  }
}, true);
export const texAlone = tela(128, 128, (g, w) => {
  const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.38)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, w, w);
});
const texRaggio = tela(256, 256, (g, w, h) => {
  const im = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = y / h;
    const a = Math.sin(Math.PI * u) ** 1.5 * (1 - v) ** 1.3 * Math.min(1, v * 8) * (.8 + .2 * Math.sin(u * 38));
    im.data.set([255, 255, 255, a * 255], (y * w + x) * 4);
  }
  g.putImageData(im, 0, 0);
});
// ---------- Scena e renderer ----------
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: $('scena'), antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  $('stato').textContent = 'Questo browser non riesce ad avviare la grafica 3D (WebGL). Prova con un browser aggiornato o con un altro dispositivo.';
  throw e;
}
renderer.toneMapping = THREE.ACESFilmicToneMapping;
export const scena = new THREE.Scene();
scena.background = new THREE.Color();
scena.fog = new THREE.FogExp2(0, .015);
export const camera = new THREE.PerspectiveCamera(62, 1, .1, 320);
camera.rotation.order = 'YXZ';

export const mat = {
  pietra: new THREE.MeshLambertMaterial({ map: texPietra, side: THREE.DoubleSide }),
  volta: new THREE.MeshLambertMaterial({ map: texPietra, side: THREE.DoubleSide, color: 0xa9a6ad }),
  legno: new THREE.MeshStandardMaterial({ map: texLegno, roughness: .42 }),
  legnoScuro: new THREE.MeshLambertMaterial({ map: texLegno, color: 0x7d5238 }),
  libri: new THREE.MeshLambertMaterial(),
  vetro: new THREE.MeshBasicMaterial({ map: texVetrata }),
  luce: new THREE.MeshBasicMaterial({ color: 0xffd08a }),
};
mat.luce.color.multiplyScalar(2.2);

export const somma = (tipo, mt, posizioni) => {
  const m = new THREE.InstancedMesh(tipo, mt, posizioni.length);
  posizioni.forEach((p, i) => m.setMatrixAt(i, p));
  m.frustumCulled = false;
  return m;
};
export const M = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
export const scatola = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
export const cilindro = (r1, r2, h, x = 0, y = 0, z = 0, n = 12) => new THREE.CylinderGeometry(r1, r2, h, n).translate(x, y, z);

const edificio = new THREE.Group();   // viene anche specchiato sotto il pavimento
scena.add(edificio);
const centro = -LUNGO / 2 + PASSO * 1.5;

// Profilo dell'arco a sesto acuto
const arco = (x, w, r) => Math.sqrt(Math.max(0, r * r - (Math.abs(x) + r - w) ** 2));

let fregi;

// Scaffali
for (const s of [-1, 1]) {
  const assi = [scatola(.1, SCAFFALE, LUNGO, s * (META + .42), SCAFFALE / 2, centro)];
  for (let k = 0; k <= 8; k++) assi.push(scatola(.5, .06, LUNGO, s * (META + .2), .22 + k * .62, centro));
  assi.push(scatola(.9, .22, LUNGO, s * (META + .05), SCAFFALE + .05, centro), scatola(.7, .12, LUNGO, s * (META + .12), SCAFFALE - .16, centro));
  assi.push(scatola(.62, .24, LUNGO, s * (META + .14), .12, centro));
  edificio.add(new THREE.Mesh(mergeGeometries(assi), mat.legnoScuro));
}
{
  const tinte = ['#7a4034', '#8a5540', '#46597c', '#37455f', '#4d6a4f', '#40543f', '#74573c', '#8f7347', '#5b3f48', '#4b4a5a', '#9c8d70'].map(c => new THREE.Color(c));
  const pos = [], col = [];
  for (let i = 0; i < CAMPATE; i++) for (const s of [-1, 1]) for (let k = 0; k < 8; k++) {
    let z = -PASSO / 2 + .5, tinta = scegli(tinte);
    while (z < PASSO / 2 - .5) {
      const w = caso(.065, .15), h = caso(.36, .54), d = caso(.26, .34);
      if (caso() < .35) tinta = scegli(tinte);
      if (caso() > .05) {
        pos.push(M(s * (META + .33 - d / 2), .26 + k * .62 + h / 2, zCampata(i) + z + w / 2, 0, d, h, w * .93, caso() < .07 ? .14 : 0));
        col.push(tinta.clone().multiplyScalar(caso(.6, 1.15)));
      }
      z += w;
    }
  }
  const libri = somma(new THREE.BoxGeometry(1, 1, 1), mat.libri, pos);
  col.forEach((c, i) => libri.setColorAt(i, c));
  edificio.add(libri);
  // Fregi dorati sui dorsi
  const oro = pos.filter((_, i) => i % 3 === 0).map(m => m.clone().multiply(M(0, .28, 0, 0, 1.03, .05, 1.02)));
  fregi = somma(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xc99a45 }), oro);
  edificio.add(fregi);
}
// Pilastri a fascio
{
  const parti = [];
  for (const [x, z, r] of [[0, 0, .3], [-.3, .22, .12], [-.3, -.22, .12], [-.42, 0, .13]]) parti.push(cilindro(r, r, IMPOSTA, x, IMPOSTA / 2, z));
  for (const [y, r] of [[.25, .62], [.62, .52], [IMPOSTA - .5, .52], [IMPOSTA - .15, .64]]) parti.push(cilindro(r, r * .95, .26, -.08, y, 0, 8));
  const pos = [];
  for (let i = 0; i <= CAMPATE; i++) for (const s of [-1, 1]) pos.push(M(s * META, 0, zCampata(i) + PASSO / 2, s > 0 ? 0 : Math.PI));
  edificio.add(somma(mergeGeometries(parti), mat.pietra, pos));
}
// Pareti alte con finestre ad arco
const FIN = { w: 1.35, base: 6.15, spalla: 9.0 };
function sagomaFinestra(w, dy = 0) {
  const p = [], r = w * 1.7;
  p.push(new THREE.Vector2(-w, FIN.base + dy), new THREE.Vector2(w, FIN.base + dy));
  for (let k = 0; k <= 20; k++) { const x = w - 2 * w * k / 20; p.push(new THREE.Vector2(x, FIN.spalla + arco(x, w, r))); }
  return p;
}
{
  const muro = new THREE.Shape([[-3, SCAFFALE], [3, SCAFFALE], [3, 13], [-3, 13]].map(p => new THREE.Vector2(...p)));
  muro.holes.push(new THREE.Path(sagomaFinestra(FIN.w)));
  const gMuro = new THREE.ExtrudeGeometry(muro, { depth: .7, bevelEnabled: false });
  { const uv = gMuro.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3, uv.getY(i) / 3); }
  const lastra = (w, dy) => {
    const g = new THREE.ShapeGeometry(new THREE.Shape(sagomaFinestra(w, dy)));
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * FIN.w) + .5, (p.getY(i) - FIN.base) / 4.9);
    return g;
  };
  const pos = [];
  for (let i = 0; i < CAMPATE; i++) for (const s of [-1, 1]) pos.push(M(s * (META + .1), 0, zCampata(i), -s * Math.PI / 2));
  // La geometria guarda verso +z locale: lo spessore va arretrato oltre la parete.
  edificio.add(somma(gMuro.translate(0, 0, -.7), mat.pietra, pos));
  edificio.add(somma(lastra(FIN.w - .13, .13).translate(0, 0, -.42), mat.vetro, pos));
  // Bordo a tessere rosse e blu
  const bordo = [];
  const pt = sagomaFinestra(FIN.w - .07, .07);
  const chiuso = [...pt, pt[0]];
  const rosso = new THREE.Color('#e0432b'), blu = new THREE.Color('#3f55dc');
  let n = 0;
  for (let i = 1; i < chiuso.length; i++) {
    const a = chiuso[i - 1], b = chiuso[i], l = a.distanceTo(b), k = Math.max(1, Math.round(l / .2));
    for (let j = 0; j < k; j++) {
      const c = a.clone().lerp(b, (j + .5) / k), g = new THREE.PlaneGeometry(l / k, .15).rotateZ(Math.atan2(b.y - a.y, b.x - a.x)).translate(c.x, c.y, -.4);
      const t = n++ % 2 ? rosso : blu, v = new Float32Array(12);
      for (let q = 0; q < 4; q++) t.toArray(v, q * 3);
      g.setAttribute('color', new THREE.BufferAttribute(v, 3));
      bordo.push(g);
    }
  }
  mat.bordo = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  edificio.add(somma(mergeGeometries(bordo), mat.bordo, pos));
}
// Volta: superficie, archi trasversali e costoloni diagonali
{
  const N = 28, v = [], uv = [], id = [];
  for (let j = 0; j <= CAMPATE; j++) for (let i = 0; i <= N; i++) {
    const x = -META - .1 + (2 * META + .2) * i / N;
    v.push(x, IMPOSTA + arco(x, META + .1, RAGGIO), PASSO * 1.5 - j * PASSO); uv.push(i / 5, j * 2);
    if (j && i) { const a = j * (N + 1) + i; id.push(a, a - 1, a - N - 1, a - 1, a - N - 2, a - N - 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(id); g.computeVertexNormals();
  edificio.add(new THREE.Mesh(g, mat.volta));
  const nervo = (dz, r) => {
    const p = [];
    for (let i = 0; i <= 36; i++) { const x = -META + 2 * META * i / 36; p.push(new THREE.Vector3(x, IMPOSTA + arco(x, META, RAGGIO) - .08, dz * x / (2 * META))); }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 40, r, 6);
  };
  const tr = [], di = [];
  for (let i = 0; i <= CAMPATE; i++) { tr.push(M(0, 0, zCampata(i) + PASSO / 2)); if (i < CAMPATE) di.push(M(0, 0, zCampata(i))); }
  edificio.add(somma(nervo(0, .26), mat.pietra, tr), somma(mergeGeometries([nervo(PASSO, .12), nervo(-PASSO, .12)]), mat.pietra, di));
}
// Tramezzi in pietra: dividono la navata in sale. Il varco è largo 2 * VARCO.
export const SOGLIE = [-31, -111, -189];
export const VARCO = 2.1;
export const sagomaVarco = () => {
  const p = [new THREE.Vector2(-VARCO, 0), new THREE.Vector2(VARCO, 0)];
  for (let i = 0; i <= 24; i++) { const x = VARCO - 2 * VARCO * i / 24; p.push(new THREE.Vector2(x, 3.9 + arco(x, VARCO, VARCO * 1.7))); }
  return p;
};
{
  const p = [new THREE.Vector2(-META - .2, 0), new THREE.Vector2(META + .2, 0)];
  for (let i = 0; i <= 30; i++) { const x = META + .2 - (2 * META + .4) * i / 30; p.push(new THREE.Vector2(x, IMPOSTA + arco(x, META + .2, RAGGIO))); }
  const f = new THREE.Shape(p); f.holes.push(new THREE.Path(sagomaVarco()));
  const g = new THREE.ExtrudeGeometry(f, { depth: .8, bevelEnabled: false }).translate(0, 0, -.4), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3, uv.getY(i) / 3);
  const bordo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sagomaVarco().slice(1).concat(new THREE.Vector2(-VARCO, 0)).map(v => new THREE.Vector3(v.x, v.y, 0))), 60, .16, 8);
  const dove = SOGLIE.map(z => M(0, 0, z));
  edificio.add(somma(g, mat.pietra, dove), somma(bordo.clone().translate(0, 0, .42), mat.pietra, dove), somma(bordo.translate(0, 0, -.42), mat.pietra, dove));
}
// Luci sui pilastri, con alone sulla pietra
export const applique = [];
{
  const sf = [], ot = [], al = [];
  for (let i = 0; i <= CAMPATE; i++) for (const s of [-1, 1]) {
    const z = zCampata(i) + PASSO / 2, x = s * (META - .68);
    applique.push(new THREE.Vector3(x, 3.1, z));
    sf.push(M(x, 3.1, z)); ot.push(M(x, 2.92, z)); al.push(M(s * (META - .56), 3.2, z, -s * Math.PI / 2));
  }
  edificio.add(somma(new THREE.SphereGeometry(.1, 12, 8), mat.luce, sf));
  edificio.add(somma(mergeGeometries([cilindro(.09, .04, .12), scatola(.3, .03, .03)]), new THREE.MeshStandardMaterial({ color: 0xa8752c, roughness: .4 }), ot));
  mat.alone = new THREE.MeshBasicMaterial({ map: texAlone, color: 0xff9a3c, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false });
  scena.add(somma(new THREE.PlaneGeometry(2.3, 5), mat.alone, al));
}
// Fondo luminoso
const fondo = new THREE.Mesh(new THREE.PlaneGeometry(30, 34), new THREE.MeshBasicMaterial({ map: texAlone, transparent: true, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }));
fondo.position.y = 7; scena.add(fondo);
const velo = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), new THREE.MeshBasicMaterial({ map: texAlone, transparent: true, opacity: .3, fog: false, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }));
velo.position.y = 7; scena.add(velo);

// Pavimento: lastra semitrasparente sopra l'edificio specchiato
texPavimento.repeat.set((2 * META + 1) / 2.2, LUNGO / 2.2);
mat.pavimento = new THREE.MeshStandardMaterial({ map: texPavimento, roughness: .32, metalness: .05, transparent: true, opacity: .84 });
const pavimento = new THREE.Mesh(new THREE.PlaneGeometry(2 * META + 1, LUNGO), mat.pavimento);
pavimento.rotation.x = -Math.PI / 2; pavimento.position.z = centro; scena.add(pavimento);
const riflesso = edificio.clone(); riflesso.scale.y = -1; scena.add(riflesso);

// Raggi e macchie di luce colorata sul pavimento, dalle finestre di sinistra
{
  const g = new THREE.BufferGeometry(), y1 = 10.6, x0 = -META, x1 = 3.6, w = 1.2;
  g.setAttribute('position', new THREE.Float32BufferAttribute([x0, y1, -w, x0, y1, w, x1, 0, w - 1.6, x1, 0, -w - 1.6], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const pos = [], macchie = [];
  for (let i = 0; i < CAMPATE; i++) { for (const d of [-.7, 0, .7]) pos.push(M(0, 0, zCampata(i) + d)); macchie.push(M(0, 0, zCampata(i))); }
  mat.raggio = new THREE.MeshBasicMaterial({ map: texRaggio, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  scena.add(somma(g, mat.raggio, pos));
  // La sagoma della finestra, coricata e inclinata come una proiezione
  const m = new THREE.ShapeGeometry(new THREE.Shape(sagomaFinestra(FIN.w)));
  const p = m.attributes.position, uv = m.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i), b = p.getY(i) - FIN.base;
    uv.setXY(i, a / (2 * FIN.w) + .5, b / 4.9);
    p.setXYZ(i, -.2 + b * .88, .012, a * 1.1 - 1 - b * .2);
  }
  mat.macchia = new THREE.MeshBasicMaterial({ map: texProiezione, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  scena.add(somma(m, mat.macchia, macchie));
}
// Pulviscolo che segue chi cammina
const GRANI = 420, polvere = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: texAlone, color: 0xffe2ad, size: .026, transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false }));
{ const p = []; for (let i = 0; i < GRANI; i++) p.push(caso(-4.6, 4.6), caso(.2, 8), caso(-15, 15)); polvere.geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); polvere.frustumCulled = false; scena.add(polvere); }

// ---------- Arredi ----------
export const mesh = (g, m, x = 0, y = 0, z = 0, ry = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = ry; return o; };
export const liscio = (color, roughness = .6) => new THREE.MeshStandardMaterial({ color, roughness });
export function tavolo(w, d) {
  const g = [scatola(w, .09, d, 0, .82, 0), scatola(w - .2, .12, d - .16, 0, .72, 0)];
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.push(scatola(.11, .78, .11, x * (w / 2 - .12), .39, z * (d / 2 - .12)));
  return mesh(mergeGeometries(g), mat.legno);
}
function sedia() {
  const g = [scatola(.5, .05, .48, 0, .48, 0)];
  for (const x of [-.21, .21]) g.push(scatola(.05, .48, .05, x, .24, -.2), scatola(.05, 1.08, .05, x, .54, .21), scatola(.03, .04, .4, x, .22, 0));
  for (const y of [.68, .84, 1.02]) g.push(scatola(.42, .08, .03, 0, y, .21));
  return mesh(mergeGeometries(g), mat.legno);
}
const volume = (x, y, z, c, ry = 0) => {
  const o = new THREE.Group();
  o.add(mesh(scatola(.44, .085, .32), liscio(c)), mesh(scatola(.43, .06, .32, .012, 0, .008), liscio(0xeadfc4)));
  o.position.set(x, y, z); o.rotation.y = ry; return o;
};
export const foglio = (x, z, ry) => { const o = mesh(new THREE.PlaneGeometry(.32, .43).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: texPagina, roughness: .9 }), x, .872, z, ry); return o; };

const scrittoio = new THREE.Group(); scrittoio.position.z = -4;
const fiamma = mesh(new THREE.SphereGeometry(.028, 10, 10).scale(1, 2.5, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.4, .8) }), .5, 1.18, -.08);
const luceCandela = new THREE.PointLight(0xffa040, 9, 14, 1.7); luceCandela.position.set(.5, 1.45, -.04);
{
  const s = sedia(); s.position.set(-.1, 0, .72); s.rotation.y = .06;
  scrittoio.add(tavolo(2, 1), s, volume(-.66, .91, -.12, '#8e2a19', .16), volume(-.65, .995, -.12, '#28467e', .08), foglio(-.05, .08, .08),
    mesh(cilindro(.1, .11, .02), liscio(0x4a3018, .4), .5, .875, -.08), mesh(cilindro(.036, .038, .24), new THREE.MeshStandardMaterial({ color: 0xffe9b8, emissive: 0xb0661a, emissiveIntensity: .5 }), .5, 1, -.08), fiamma, luceCandela);
}
scena.add(scrittoio);
// Rettangoli [x min, x max, z min, z max] in cui non si cammina
export const ostacoli = [[-1.3, 1.3, -4.8, -2.7]];

// ---------- Pagine in volo ----------
const PAGINE = 560, dati = [];
const gPag = new THREE.PlaneGeometry(.42, .56, 6, 6);
{ const p = gPag.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .5 * p.getX(i) ** 2 * 3 - .35 * p.getY(i) ** 2 + p.getX(i) * p.getY(i) * .7); gPag.computeVertexNormals(); }
const pagine = new THREE.InstancedMesh(gPag, new THREE.MeshLambertMaterial({ map: texPagina, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: texPagina, emissiveIntensity: .2 }), PAGINE);
pagine.frustumCulled = false; scena.add(pagine);
for (let i = 0; i < PAGINE; i++) dati.push({ x: caso(-4.2, 4.2), y: caso(.5, 13.5), z: caso(-186, -113), a: caso(0, 6.28), v: caso(.25, .8), r: caso(.2, 1), s: caso(.75, 1.4) });
const o3 = new THREE.Object3D();
function muoviPagine(t) {
  for (let i = 0; i < PAGINE; i++) {
    const d = dati[i];
    o3.position.set(d.x + Math.sin(t * d.v * .6 + d.a) * .55, 4.3 + (d.y - t * d.v * .28 % 9 + 9) % 9, d.z + Math.cos(t * d.v * .4 + d.a) * .8);
    o3.rotation.set(d.a + t * d.r * .5, d.a * 2 + t * d.r * .35, Math.sin(t * d.r + d.a) * .8);
    // Vicino a chi guarda le pagine rimpiccioliscono, per non coprire la vista
    o3.scale.setScalar(d.s * THREE.MathUtils.clamp((o3.position.distanceTo(camera.position) - 1) / 2.2, .001, 1)); o3.updateMatrix(); pagine.setMatrixAt(i, o3.matrix);
  }
  pagine.instanceMatrix.needsUpdate = true;
}

// ---------- Luce che cambia lungo la navata ----------
const cielo = new THREE.HemisphereLight(), sole = new THREE.DirectionalLight(); scena.add(cielo, sole, sole.target);
const vicine = Array.from({ length: 4 }, () => { const l = new THREE.PointLight(0xffa04a, 6, 9, 1.8); scena.add(l); return l; });
const C = h => new THREE.Color(h);
const FREDDO = { nebbia: C('#31425f'), dens: .015, vetro: C('#d9e8ff'), cielo: C('#93abd8'), terra: C('#232a3c'), amb: .95, sole: C('#cfdfff'), forza: .35, raggio: C('#b5ccff'), macchia: .3, ragg: .09, fondo: C('#a9c6f5'), lampade: .3, espos: 1 };
const CALDO = { nebbia: C('#96612f'), dens: .013, vetro: C('#ffbd4d'), cielo: C('#d3a87a'), terra: C('#4c2c15'), amb: 1.05, sole: C('#ffad4f'), forza: 1.1, raggio: C('#ffa54a'), macchia: .9, ragg: .16, fondo: C('#ffe8bd'), lampade: 1, espos: 1 };
const NOTTE = { nebbia: C('#10142c'), dens: .013, vetro: C('#34548f'), cielo: C('#56659c'), terra: C('#1d1512'), amb: .62, sole: C('#7c9be0'), forza: .15, raggio: C('#46609c'), macchia: .16, ragg: .02, fondo: C('#ffdcc0'), lampade: 1, espos: 1 };
const mescola = (a, b, t, su = {}) => { for (const n in a) if (n !== 'z') su[n] = a[n].isColor ? (su[n] ||= new THREE.Color()).lerpColors(a[n], b[n], t) : a[n] + (b[n] - a[n]) * t; return su; };
// Caldo: conoscenza che ha una fonte. Freddo: conoscenza sintetica.
const GALLERIA = mescola(FREDDO, CALDO, .7), DOPO = mescola(FREDDO, CALDO, .8), ATRIO = mescola(NOTTE, CALDO, .3);
export const atrio = calore => mescola(NOTTE, CALDO, calore, ATRIO);
const STATI = [[-24, ATRIO], [-38, GALLERIA], [-100, GALLERIA], [-116, FREDDO], [-184, FREDDO], [-196, DOPO], [-250, DOPO]];
// Buio improvviso, da 0 a 1: lo usa l'antagonista
export const buio = { v: 0 };
const k = {};
function atmosfera(z) {
  let i = 0; while (i < STATI.length - 2 && z < STATI[i + 1][0]) i++;
  const [za, a] = STATI[i], [zb, b] = STATI[i + 1];
  mescola(a, b, THREE.MathUtils.smoothstep((za - z) / (za - zb), 0, 1), k);
  const q = 1 - buio.v * .85;
  k.nebbia.multiplyScalar(q); k.amb *= q; k.forza *= q; k.lampade *= q; k.ragg *= q; k.macchia *= q; k.vetro.multiplyScalar(q);
  scena.fog.color.copy(k.nebbia); scena.background.copy(k.nebbia); scena.fog.density = k.dens;
  mat.vetro.color.copy(k.vetro).multiplyScalar(1.15); mat.bordo.color.copy(k.vetro).lerp(C('#fff'), .35);
  cielo.color.copy(k.cielo); cielo.groundColor.copy(k.terra); cielo.intensity = k.amb * 1.5;
  sole.color.copy(k.sole); sole.intensity = k.forza;
  mat.raggio.color.copy(k.raggio); mat.raggio.opacity = k.ragg;
  mat.macchia.color.copy(k.raggio); mat.macchia.opacity = k.macchia;
  mat.alone.opacity = .55 * k.lampade; fondo.material.color.copy(k.fondo); velo.material.color.copy(k.fondo);
  polvere.material.color.copy(k.raggio).lerp(C('#fff'), .5);
  renderer.toneMappingExposure = k.espos;
  vicine.forEach(l => l.intensity = 9 * k.lampade);
}

// ---------- Movimento ----------
export const io = { x: 0, z: -1.9, y: 0, p: -.3, passo: 0, vx: 0, vz: 0, attivo: false, limite: -29, corre: false };   // limite: la z oltre cui non si passa
const tasti = new Set(), leva = { x: 0, y: 0 };
const libero = (x, z) => Math.abs(x) < 3.9 && z < 3 && z > io.limite && !SOGLIE.some(s => Math.abs(z - s) < .7 && Math.abs(x) > VARCO - .35) && !ostacoli.some(([a, b, c, d]) => x > a - .25 && x < b + .25 && z > c - .25 && z < d + .25);
const MOTO = { w: [0, 1], arrowup: [0, 1], s: [0, -1], arrowdown: [0, -1], a: [-1, 0], arrowleft: [-1, 0], d: [1, 0], arrowright: [1, 0], q: 0, e: 0, shift: 0 };
addEventListener('keydown', e => {
  const t = e.key.toLowerCase();
  if (!io.attivo || !(t in MOTO) || e.ctrlKey || e.metaKey || e.altKey) return;
  tasti.add(t); e.preventDefault();
});
addEventListener('keyup', e => tasti.delete(e.key.toLowerCase()));
addEventListener('blur', () => tasti.clear());
let presa = null;
$('scena').addEventListener('pointerdown', e => { if (io.attivo && !presa) { presa = { id: e.pointerId, x: e.clientX, y: e.clientY }; $('scena').setPointerCapture(e.pointerId); } });
$('scena').addEventListener('pointermove', e => {
  if (presa?.id !== e.pointerId) return;
  const f = 2.6 / Math.min(innerWidth, 1100);
  io.y += (e.clientX - presa.x) * f; io.p = THREE.MathUtils.clamp(io.p + (e.clientY - presa.y) * f, -.85, .45);
  presa.x = e.clientX; presa.y = e.clientY;
});
for (const n of ['pointerup', 'pointercancel']) $('scena').addEventListener(n, e => { if (presa?.id === e.pointerId) presa = null; });
{
  const L = $('leva'), pomo = L.firstElementChild;
  const muovi = e => {
    const r = L.getBoundingClientRect(); let x = (e.clientX - r.left - 60) / 46, y = (e.clientY - r.top - 60) / 46; const m = Math.max(1, Math.hypot(x, y));
    leva.x = x / m; leva.y = -y / m; pomo.style.transform = `translate(${leva.x * 36}px,${-leva.y * 36}px)`;
  };
  L.addEventListener('pointerdown', e => { L.setPointerCapture(e.pointerId); muovi(e); });
  L.addEventListener('pointermove', e => { if (L.hasPointerCapture(e.pointerId)) muovi(e); });
  L.addEventListener('lostpointercapture', () => { leva.x = leva.y = 0; pomo.style.transform = ''; });
}
export function ferma() { tasti.clear(); leva.x = leva.y = io.vx = io.vz = 0; }
export function vai(x, z, y = 0, p = 0) { ferma(); Object.assign(io, { x, z, y, p }); }

function cammina(dt) {
  let l = leva.x, f = leva.y;
  for (const t of tasti) if (MOTO[t]) { l += MOTO[t][0]; f += MOTO[t][1]; }
  io.y += ((tasti.has('q') ? 1 : 0) - (tasti.has('e') ? 1 : 0)) * dt * 1.5;
  const m = Math.max(1, Math.hypot(l, f)), c = Math.cos(io.y), s = Math.sin(io.y), V = io.corre || tasti.has('shift') ? 5.8 : 3.5, morbido = 1 - Math.exp(-dt * 9);
  io.vx += ((l * c - f * s) / m * V - io.vx) * morbido; io.vz += ((-l * s - f * c) / m * V - io.vz) * morbido;
  const nx = io.x + io.vx * dt, nz = io.z + io.vz * dt;
  if (libero(nx, io.z)) io.x = nx; if (libero(io.x, nz)) io.z = nz;
  io.passo += Math.hypot(io.vx, io.vz) * dt;
}

// ---------- Qualità e ciclo ----------
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scena, camera));
const bagliore = new UnrealBloomPass(new THREE.Vector2(256, 256), .38, .6, .82);
composer.addPass(bagliore); composer.addPass(new OutputPass());
export let leggera = false; let scelta = false;
function misura() {
  const w = innerWidth, h = innerHeight, r = leggera ? Math.min(1, devicePixelRatio) : Math.min(1.75, devicePixelRatio);
  renderer.setPixelRatio(r); renderer.setSize(w, h, false); composer.setPixelRatio(r); composer.setSize(w, h);
  camera.aspect = w / h; camera.fov = w < h ? 76 : 62; camera.updateProjectionMatrix();
}
export function qualita(v) {
  leggera = v;
  riflesso.visible = fregi.visible = !v; mat.pavimento.transparent = !v; mat.pavimento.opacity = v ? 1 : .84; mat.pavimento.needsUpdate = true;
  pagine.count = v ? 220 : PAGINE; misura();
}
export const cambiaQualita = () => { scelta = true; qualita(!leggera); };
addEventListener('resize', misura);

// Camera in terza persona: segue alle spalle e non attraversa le pareti
let distanza = 3.3;
const mira = new THREE.Vector3(), verso = new THREE.Vector3();
function inquadra(dt) {
  const y = io.y + (io.entrato || calmo.matches ? 0 : Math.sin(tempo * .25) * .05), cp = Math.cos(io.p);
  verso.set(-Math.sin(y) * cp, Math.sin(io.p), -Math.cos(y) * cp);
  mira.set(io.x + Math.cos(y) * .5, 1.55, io.z - Math.sin(y) * .5);
  let d = 3.3;
  if (verso.x) { const lim = verso.x > 0 ? (mira.x + 4.4) / verso.x : (mira.x - 4.4) / verso.x; if (lim > 0) d = Math.min(d, lim); }
  if (verso.y > 0) d = Math.min(d, 1.2 / verso.y);
  for (const s of SOGLIE) {
    const t = (mira.z - s) / verso.z;   // la camera sta in mira - verso * t
    if (t > 0 && t < d + .6 && Math.abs(mira.x - verso.x * t) > VARCO - .4) d = Math.min(d, Math.max(.7, t - .6));
  }
  distanza += (d - distanza) * (d < distanza ? 1 : 1 - Math.exp(-dt * 4));
  camera.position.copy(mira).addScaledVector(verso, -distanza);
  camera.lookAt(mira.x + verso.x, mira.y + verso.y, mira.z + verso.z);
}

const orologio = new THREE.Clock(); let tempo = 0, lenti = 0, contati = 0;
export const ciclo = [];   // funzioni (tempo, dt) chiamate a ogni fotogramma
function fotogramma() {
  const grezzo = orologio.getDelta(), dt = Math.min(.05, grezzo);
  if (!calmo.matches) tempo += dt;
  if (io.attivo) {
    cammina(dt);
    // Se il dispositivo fatica, passa da solo alla grafica leggera
    if (!scelta && !leggera && grezzo < 1 && ++contati < 150) { if (grezzo > .045) lenti++; if (contati === 149 && lenti > 75) qualita(true); }
  }
  inquadra(dt);
  atmosfera(io.z);
  sole.position.set(-8, 12, io.z + 4); sole.target.position.set(4, 0, io.z - 2);
  fondo.position.z = io.z - 115; velo.position.z = io.z - 90; pagine.visible = io.z < -80 && io.z > -200; polvere.position.set(0, 0, io.z - 8 + (tempo * .12) % 3); polvere.position.y = Math.sin(tempo * .2) * .3;
  const guarda = Math.cos(io.y) >= 0 ? -1 : 1, c = Math.round((PASSO * 1.5 - io.z) / PASSO);
  vicine.forEach((l, i) => { const n = THREE.MathUtils.clamp(c + (i >> 1) * -guarda, 0, CAMPATE), p = applique[n * 2 + i % 2]; l.position.set(p.x * .86, p.y + .1, p.z); });
  const f = 1 + (Math.sin(tempo * 11) + Math.sin(tempo * 17.3) + Math.sin(tempo * 5.1)) * .045;
  luceCandela.intensity = 9 * f * (1 - buio.v); fiamma.scale.set(1, f, 1);
  if (pagine.visible) muoviPagine(tempo + 20);
  for (const f of ciclo) f(tempo, dt);
  leggera ? renderer.render(scena, camera) : composer.render();
}
export function avvia() { muoviPagine(20); qualita(false); fotogramma(); renderer.setAnimationLoop(fotogramma); }
export { THREE, renderer, calmo };
