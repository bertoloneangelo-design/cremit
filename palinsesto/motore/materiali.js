// Materiali fisici (PBR) disegnati in codice: colore, rilievo e rugosità di ogni superficie.
import * as THREE from 'three';

let seme = 7;   // la biblioteca è uguale a ogni visita
export const caso = (a = 0, b = 1) => { seme = (seme * 1664525 + 1013904223) >>> 0; return a + (b - a) * seme / 4294967296; };

export function tela(w, h, disegna, ripeti, dati) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  disegna(c.getContext('2d', { willReadFrequently: !!dati }), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = dati ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 8;
  if (ripeti) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
// Da una mappa di altezze (grigi) alla mappa delle normali
function rilievo(altezze, forza) {
  const { width: w, height: h } = altezze.image, a = altezze.image.getContext('2d').getImageData(0, 0, w, h).data, d = new Uint8Array(w * h * 4);
  const H = (x, y) => a[(((y + h) % h) * w + (x + w) % w) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x - 1, y) - H(x + 1, y)) * forza, dy = (H(x, y + 1) - H(x, y - 1)) * forza, l = 1 / Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    d[i] = (dx * l * .5 + .5) * 255; d[i + 1] = (dy * l * .5 + .5) * 255; d[i + 2] = (l * .5 + .5) * 255; d[i + 3] = 255;
  }
  const t = new THREE.DataTexture(d, w, h); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
const grigio = v => `rgb(${v | 0},${v | 0},${v | 0})`;
function superficie(w, h, colore, altezza, rugosita, forza) {
  const s0 = seme, map = tela(w, h, colore, true); seme = s0;   // stesso seme: le tre mappe combaciano
  const alt = tela(w, h, altezza, true, true); seme = s0;
  return { map, normalMap: rilievo(alt, forza), roughnessMap: tela(w, h, rugosita, true, true) };
}

// --- Pietra antica: conci, giunti consumati, macchie di umidità
const conci = (g, w, h, tinta, giunto, granelli) => {
  g.fillStyle = giunto; g.fillRect(0, 0, w, h);
  for (let r = 0; r < 4; r++) for (let c = -1; c < 3; c++) { g.fillStyle = tinta(caso()); const j = 2 + caso(0, 2); g.fillRect(c * 256 + (r % 2) * 128 + j, r * 128 + j, 256 - 2 * j, 128 - 2 * j); }
  for (let i = 0; i < 5200; i++) { const s = caso(); granelli(g, caso(0, w), caso(0, h), caso(1, 6), s); }
};
const pietra = superficie(512, 512,
  (g, w, h) => {
    conci(g, w, h, v => `rgb(${150 + v * 34},${142 + v * 32},${132 + v * 30})`, '#6f675e', (g, x, y, r, s) => { g.fillStyle = s < .5 ? 'rgba(52,46,44,.10)' : 'rgba(236,226,208,.09)'; g.fillRect(x, y, r * 1.6, r); });
    for (let i = 0; i < 16; i++) { const x = caso(0, w), y = caso(0, h), r = caso(30, 110), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(48,44,40,${caso(.08, .24)})`); q.addColorStop(1, 'rgba(48,44,40,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); }
  },
  (g, w, h) => conci(g, w, h, v => grigio(165 + v * 45), '#404040', (g, x, y, r, s) => { g.fillStyle = s < .55 ? 'rgba(40,40,40,.20)' : 'rgba(255,255,255,.13)'; g.beginPath(); g.arc(x, y, r * .8, 0, 7); g.fill(); }),
  (g, w, h) => conci(g, w, h, v => grigio(205 + v * 30), '#fafafa', (g, x, y, r, s) => { g.fillStyle = `rgba(${s < .5 ? '150,150,150' : '255,255,255'},.12)`; g.fillRect(x, y, r * 2, r); }), 2.6);

// --- Legno scuro usurato: venature, graffi, spigoli lucidati dalle mani
const venature = (g, w, h, base, scura, chiara, n) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { g.strokeStyle = caso() < .55 ? scura(caso(.06, .3)) : chiara(caso(.04, .18)); g.lineWidth = caso(.5, 3); const y = caso(0, h), a = caso(-9, 9), b = caso(-9, 9); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + a, w * .6, y + b, w, y); g.stroke(); }
};
const graffi = (g, w, h, c, n) => { for (let i = 0; i < n; i++) { g.strokeStyle = c; g.lineWidth = caso(.4, 1.4); const x = caso(0, w), y = caso(0, h); g.beginPath(); g.moveTo(x, y); g.lineTo(x + caso(-60, 60), y + caso(-14, 14)); g.stroke(); } };
const legno = superficie(512, 512,
  (g, w, h) => { venature(g, w, h, '#5d3a20', a => `rgba(24,11,5,${a})`, a => `rgba(160,104,58,${a})`, 460); graffi(g, w, h, 'rgba(190,140,92,.22)', 40); },
  (g, w, h) => { venature(g, w, h, '#a0a0a0', a => `rgba(20,20,20,${a})`, a => `rgba(255,255,255,${a})`, 460); graffi(g, w, h, 'rgba(20,20,20,.5)', 40); },
  (g, w, h) => { venature(g, w, h, '#9a9a9a', a => `rgba(235,235,235,${a})`, a => `rgba(70,70,70,${a})`, 460); graffi(g, w, h, 'rgba(240,240,240,.5)', 40); }, 1.5);

// --- Ottone ossidato: patina verde e bruna, zone ancora lucide
const chiazze = (g, w, h, base, l) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 150; i++) { const x = caso(0, w), y = caso(0, h), r = caso(6, 42), k = caso(), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, l(k)); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); } };
const ottone = superficie(256, 256,
  (g, w, h) => chiazze(g, w, h, '#b98a42', k => k < .3 ? 'rgba(70,104,84,.65)' : k < .7 ? 'rgba(74,48,22,.6)' : 'rgba(226,184,104,.35)'),
  (g, w, h) => chiazze(g, w, h, '#808080', k => k < .6 ? 'rgba(30,30,30,.4)' : 'rgba(240,240,240,.25)'),
  (g, w, h) => chiazze(g, w, h, '#5e5e5e', k => k < .7 ? 'rgba(225,225,225,.6)' : 'rgba(45,45,45,.4)'), 1.4);

// --- Cuoio dei dorsi: grana, nervi in rilievo, filetti dorati
const NERVI = [.12, .3, .5, .7, .88];
const cuoio = superficie(128, 256,
  (g, w, h) => { g.fillStyle = '#c9c2ba'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${caso() < .6 ? '40,30,24' : '255,246,232'},.10)`; g.fillRect(caso(0, w), caso(0, h), caso(1, 5), caso(1, 5)); } g.fillStyle = 'rgba(40,30,24,.35)'; g.fillRect(0, 0, w, 9); g.fillRect(0, h - 9, w, 9); },
  (g, w, h) => { g.fillStyle = '#707070'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${caso() < .6 ? '20,20,20' : '255,255,255'},.14)`; g.fillRect(caso(0, w), caso(0, h), caso(1, 5), caso(1, 5)); } for (const n of NERVI) { const q = g.createLinearGradient(0, n * h - 9, 0, n * h + 9); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.5, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, n * h - 9, w, 18); } },
  (g, w, h) => { g.fillStyle = '#a8a8a8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${caso() < .5 ? '90,90,90' : '240,240,240'},.16)`; g.fillRect(caso(0, w), caso(0, h), caso(1, 6), caso(1, 6)); } }, 1.8);

function righe(g, x, y, w, h, passo, colore, spesso) {
  g.strokeStyle = colore; g.lineWidth = spesso;
  for (let r = y; r < y + h; r += passo) { let p = x + caso(0, 6); while (p < x + w - 8) { const l = Math.min(caso(8, 34), x + w - p); g.beginPath(); g.moveTo(p, r + caso(-1.5, 1.5)); g.quadraticCurveTo(p + l / 2, r + caso(-4, 4), p + l, r + caso(-1.5, 1.5)); g.stroke(); p += l + caso(5, 10); } }
}
// Carta ingiallita: bordi bruniti, macchie, fibre
export function carta(g, w, h) {
  g.fillStyle = '#ecdcb4'; g.fillRect(0, 0, w, h);
  const q = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .3, w / 2, h / 2, Math.hypot(w, h) * .56); q.addColorStop(0, 'rgba(120,76,28,0)'); q.addColorStop(1, 'rgba(120,76,28,.42)'); g.fillStyle = q; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '110,70,30' : '255,250,232'},.09)`; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 14, 1); }
}
export const texPagina = tela(256, 340, (g, w, h) => { carta(g, w, h); righe(g, 26, 40, w - 52, h - 80, 14, '#5e4a34', 2.4); g.fillStyle = '#a8472a'; g.fillRect(w - 66, 26, 34, 34); });
export const texVetrata = tela(512, 1024, (g, w, h) => {
  g.fillStyle = '#f7edd2'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < 6; y++) for (let x = 0; x < 2; x++) { g.fillStyle = `rgba(${['236,190,96', '196,212,236', '240,214,170'][(x + y * 2) % 3]},.35)`; g.fillRect(x * w / 2, y * 170, w / 2, 170); }
  righe(g, 50, 60, w - 100, h - 110, 21, '#6d5f4e', 5);
  for (const [r, c] of [[104, '#d8351c'], [92, '#f7edd2'], [84, '#3346d8'], [58, '#ef9a2d'], [46, '#f7edd2']]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 48; i++) { const a = i / 48 * 6.283, q = r * (1 + .12 * Math.cos(a * 6)); g.lineTo(w / 2 + Math.cos(a) * q, 300 + Math.sin(a) * q); } g.fill(); }
  g.fillStyle = '#1c1512'; g.fillRect(w / 2 - 6, 0, 12, h); for (let y = 150; y < h; y += 170) g.fillRect(0, y, w, 9);
  for (let y = 0, i = 0; y < h; y += 42, i++) { g.fillStyle = i % 2 ? '#d8351c' : '#3346d8'; g.fillRect(0, y, 30, 42); g.fillRect(w - 30, y, 30, 42); }
  for (let x = 0, i = 0; x < w; x += 42, i++) { g.fillStyle = i % 2 ? '#3346d8' : '#d8351c'; g.fillRect(x, h - 34, 42, 34); }
});
export const texAlone = tela(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.38)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
export const texRaggio = tela(256, 256, (g, w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x / w, v = y / h; im.data.set([255, 255, 255, Math.sin(Math.PI * u) ** 1.5 * (1 - v) ** 1.3 * Math.min(1, v * 8) * (.8 + .2 * Math.sin(u * 38)) * 255], (y * w + x) * 4); } g.putImageData(im, 0, 0); });

// Alterazione delle superfici: crepe luminose e scrittura che affiora. uAnom: intensità ovunque; uLoc: intensità attorno a uFoc.
export const uAlt = { uT: { value: 0 }, uAnom: { value: 0 }, uLoc: { value: 0 }, uFoc: { value: new THREE.Vector3() } };
const rumore = `float hh(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float nn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hh(i), hh(i + vec2(1, 0)), f.x), mix(hh(i + vec2(0, 1)), hh(i + 1.), f.x), f.y); }
float fb(vec2 p) { float a = .5, r = 0.; for (int i = 0; i < 4; i++) { r += a * nn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return r; }
uniform float uT, uAnom, uLoc; uniform vec3 uFoc; varying vec3 vMondo;
float forzaAlt() { float d = distance(vMondo, uFoc); return max(uAnom, uLoc * smoothstep(9., 1.5, d)); }
vec3 crepe(vec2 p) { float f = forzaAlt(); if (f < .01) return vec3(0.); float n = fb(p * .55 + 3.), c = pow(1. - abs(sin((p.x * .7 + p.y) * 1.3 + n * 11.)), 26.) * smoothstep(.62 - f * .28, .78 - f * .2, fb(p * .35 - uT * .02 + 11.)); return vec3(.16, .42, 1.) * c * f * (1.1 + .5 * sin(uT * 1.7 + n * 20.)); }`;
export function altera(m, piano, vertice = '') {
  const prima = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    prima?.call(m, s, r); Object.assign(s.uniforms, uAlt);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMondo; uniform float uT, uAnom, uLoc; uniform vec3 uFoc;').replace('#include <begin_vertex>', `#include <begin_vertex>
vec4 pm = vec4(transformed, 1.);
#ifdef USE_INSTANCING
pm = instanceMatrix * pm;
#endif
vMondo = (modelMatrix * pm).xyz; ${vertice}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + rumore).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += crepe(${piano});`);
  };
  m.customProgramCacheKey = () => piano + vertice.length + (prima ? prima.toString().length : 0);
  return m;
}
const S = THREE.MeshStandardMaterial, due = THREE.DoubleSide;
export const mat = {
  pietra: new S({ ...pietra, side: due, normalScale: new THREE.Vector2(.8, .8) }),
  volta: new S({ ...pietra, side: due, color: 0xb9b4b2 }),
  legno: new S({ ...legno, color: 0xd9b48e }),
  legnoScuro: new S({ ...legno, color: 0x9a7f6a }),
  ottone: new S({ ...ottone, metalness: .85, envMapIntensity: 4 }),
  libri: new S({ ...cuoio }),
  carta: new S({ map: texPagina, roughness: .92, side: due }),
  vetro: new THREE.MeshBasicMaterial({ map: texVetrata }),
  luce: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.75, .8) }),
  paralume: new S({ color: 0x1f5a36, emissive: 0x2d8a4c, emissiveIntensity: .9, roughness: .3, side: due }),
};
// Filetti dorati accanto ai nervi dei dorsi
mat.libri.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
  float oro = 0.; for (int i = 0; i < 5; i++) { float n = i == 0 ? .12 : i == 1 ? .3 : i == 2 ? .5 : i == 3 ? .7 : .88; oro += 1. - smoothstep(.004, .010, abs(abs(vMapUv.y - n) - .042)); }
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.50, .33, .11), clamp(oro, 0., 1.) * .75);`); };

// --- Pavimento: marmo a scacchiera calcolato nello shader, in coordinate di mondo.
// I riflessi non sono uno specchio: per ogni punto si cerca quale vetrata vedrebbe il raggio riflesso,
// con una sfocatura che cresce con la rugosità del marmo e con la distanza.
altera(mat.pietra, 'vec2(vMondo.x + vMondo.z, vMondo.y)'); altera(mat.volta, 'vMondo.xz'); altera(mat.legnoScuro, 'vec2(vMondo.x + vMondo.z, vMondo.y)');
// Nelle zone alterate i libri scivolano fuori dagli scaffali
altera(mat.libri, 'vec2(vMondo.x + vMondo.z, vMondo.y) * .001', `\n#ifdef USE_INSTANCING\n{ float f = max(uAnom * .6, uLoc * smoothstep(9., 1.5, distance(vMondo, uFoc))), h = fract(sin(dot(floor(instanceMatrix[3].xyz * 9.), vec3(12.99, 78.2, 37.7))) * 43758.5); transformed.x -= f * .5 * step(.72, h) * (.5 + .5 * sin(uT * .9 + h * 60.)); }\n#endif`);
export const uPav = { uVetro: { value: new THREE.Color() }, uRaggio: { value: new THREE.Color() }, uMacchia: { value: 0 }, uFondo: { value: new THREE.Color() }, tVetrata: { value: texVetrata } };
mat.pavimento = new S({ color: 0xffffff, roughness: .4 });
mat.pavimento.onBeforeCompile = s => {
  Object.assign(s.uniforms, uPav, uAlt);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMondo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMondo = (modelMatrix * vec4(transformed, 1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
${rumore}
uniform vec3 uVetro, uRaggio, uFondo; uniform float uMacchia; uniform sampler2D tVetrata;
float ruvido; vec2 onda;`)
    .replace('#include <map_fragment>', `
  vec2 p = vMondo.xz / 1.1, w = max(abs(dFdx(p)), abs(dFdy(p))) + .0008, id = floor(p), f = fract(p);
  vec2 fi = 2. * (abs(fract((p - .5 * w) * .5) - .5) - abs(fract((p + .5 * w) * .5) - .5)) / w;
  float scacco = .5 - .5 * fi.x * fi.y, vicino = 1. - smoothstep(.02, .16, max(w.x, w.y));
  float k = hh(id + 3.1); vec2 q = (k < .5 ? vMondo.xz : vMondo.zx) + vec2(k, hh(id + 9.7)) * 41.;
  float n = fb(q * 1.7), v1 = pow(1. - abs(sin((q.x * .8 + q.y * .5) * 1.5 + n * 4.2)), 11.), v2 = pow(1. - abs(sin((q.x * .4 - q.y) * 2.9 + n * 6.5)), 20.);
  vec3 chiaro = mix(vec3(.40, .355, .30), vec3(.52, .47, .40), n) * (.9 + .2 * k); chiaro = mix(chiaro, vec3(.17, .14, .125), clamp(v1 * .65 + v2 * .4, 0., 1.) * vicino);
  vec3 scuro = mix(vec3(.022, .020, .024), vec3(.055, .047, .05), n); scuro = mix(scuro, vec3(.33, .29, .25), clamp(v1 * .5 + v2 * .45, 0., 1.) * vicino);
  diffuseColor.rgb = mix(scuro, chiaro, scacco);
  vec2 g = q * mat2(.86, .5, -.5, .86); float graffio = smoothstep(.80, .93, nn(g * vec2(2., 55.))) * smoothstep(.45, .7, nn(g * 3.1)) * (1. - smoothstep(.003, .010, max(w.x, w.y)));
  float usura = fb(vMondo.xz * .45 + 7.), bordo = min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)), giunto = (1. - smoothstep(.004, .014, bordo)) * vicino;
  diffuseColor.rgb = mix(diffuseColor.rgb * mix(.82, 1.06, usura), vec3(.05, .043, .038), giunto * .85) + graffio * .035;
  ruvido = clamp(.20 + usura * .34 + n * .08 + graffio * .3 + giunto * .4 + k * .06, .12, .9);
  onda = (vec2(fb(vMondo.xz * 3.1), fb(vMondo.zx * 3.1 + 19.)) - .47) * .035 + (vec2(k, hh(id + 21.)) - .5) * .012;`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = ruvido;')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + (viewMatrix * vec4(onda.x, 0., onda.y, 0.)).xyz);')
    .replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>')
    .replace('#include <opaque_fragment>', `
  { vec3 V = normalize(vMondo - cameraPosition), N = normalize(vec3(onda.x, 1., onda.y)), R = reflect(V, N);
    float fr = .035 + .75 * pow(1. - max(dot(-V, N), 0.), 4.), lato = R.x > 0. ? 5. : -5., t = (lato - vMondo.x) / (abs(R.x) < .001 ? .001 : R.x);
    vec3 h = vMondo + R * t; float sf = .05 + ruvido * ruvido * t * .42, dz = abs(mod(h.z + 3., 6.) - 3.);
    float largo = h.y < 9. ? 1.22 : mix(1.22, 0., pow(clamp((h.y - 9.) / 1.95, 0., 1.), 1.7));
    float m = smoothstep(largo + sf, largo - sf, dz) * smoothstep(6.1 - sf, 6.1 + sf, h.y) * smoothstep(11. + sf, 11. - sf, h.y) * step(abs(vMondo.x), 5.);
    outgoingLight += uVetro * m * fr * (1. - ruvido) * .9 / (1. + sf);
    outgoingLight += crepe(vMondo.xz) * 1.6;
    float fondo = exp(-pow(R.x * 9., 2.) - pow(max(R.y - .04, 0.) * 9., 2.)) * step(0., -R.z); outgoingLight += uFondo * fondo * fr * (1. - ruvido) * .55;
    // Disegno della vetrata portato a terra dal sole, dove il sole arriva davvero
    float y = (vMondo.x + 4.75) / .78, z = vMondo.z + .2 * y; vec2 uvv = vec2((mod(z + 3., 6.) - 3.) / 2.7 + .5, (y - 6.15) / 4.9);
    if (uMacchia > .01 && uvv.y > 0. && uvv.y < 1. && abs(uvv.x - .5) < .5) outgoingLight += texture2D(tVetrata, uvv).rgb * uRaggio * uMacchia * getShadowMask() * (diffuseColor.rgb + .06); }
#include <opaque_fragment>`);
};
