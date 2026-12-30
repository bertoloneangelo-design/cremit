// Palinsesto, I custodi della memoria. Vertical slice: atrio, livello dell'Oracolo, missione conclusiva.
// Tutto è simulato: nessuna IA reale, nessun dato inviato.
import { THREE, scena, camera, io, vai, ferma, avvia, ciclo, ostacoli, atrio, buio, SOGLIE, sagomaVarco, tela, mat, mesh, scatola, cilindro, liscio, texPagina, texAlone, renderer, calmo, cambiaQualita, leggera } from './scena.js';
import { mergeGeometries } from './vendor/three/BufferGeometryUtils.js';
import { persona } from './figure.js';
import { PORTE, DOMANDE, VOCI, DOCUMENTI, TESTIMONI, REGOLE } from './dati.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const CARTA = '#b9ae99', FREDDA = '#bcd6ff', CALDA = '#ffd48a', CHIAVE = 'palinsesto-2';
const PROVE = { ...Object.fromEntries(DOCUMENTI.map(d => [d.id, d])), ...Object.fromEntries(Object.entries(TESTIMONI).map(([id, d]) => [id, { id, ...d }])) };

// ---------- Stato ----------
const nuovo = () => ({ inizio: false, tobia: false, letti: [], fili: [], versione: {}, riscritto: false, controluce: false, scaffale: false, fila: 0, fiamme: 3, errori: [], fortuna: [], maestro: false, provate: [], regola: null, prima: null, motivo: '', finito: false, calma: false, pos: null });
let S = nuovo();
const salva = () => { S.pos = [io.x, io.z, io.y, io.p]; try { localStorage.setItem(CHIAVE, JSON.stringify(S)); } catch { /* senza memoria si gioca lo stesso */ } };

// ---------- Messaggi e pannello ----------
let timer;
function voce(testo, chi) {
  $('voce').className = chi === 'Oracolo' ? 'gelida' : ''; $('voce').innerHTML = `<b>${chi}</b> ${esc(testo)}`; $('voce').hidden = false;
  clearTimeout(timer); timer = setTimeout(() => $('voce').hidden = true, 3500 + testo.length * 60);
}
const P = $('pannello');
function apri(html, stile = '', fine = 'Chiudi') {
  P.className = stile; P.innerHTML = html + (fine ? `<button class="chiudi" data-a="chiudi">${fine}</button>` : '');
  io.attivo = false; ferma(); if (!P.open) P.showModal(); P.scrollTop = 0; $('azione').hidden = true;
}
P.addEventListener('close', () => { io.attivo = true; ferma(); salva(); $('scena').focus({ preventScroll: true }); });
const azioni = { chiudi: () => P.close() };
P.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) azioni[b.dataset.a]?.(b.dataset.v, b); });
let inViaggio = false;
function trasporta(x, z, y = 0, p = -.12, poi) {
  if (inViaggio) return; inViaggio = true;
  if (P.open) P.close(); io.attivo = false; ferma(); $('nero').classList.add('su');
  setTimeout(() => { vai(x, z, y, p); precedente = z; esposto = 0; inViaggio = false; io.attivo = true; $('nero').classList.remove('su'); poi?.(); salva(); }, calmo.matches ? 60 : 480);
}

// ---------- Utilità di scena ----------
const scritta = (disegna, w = 1024, h = 256) => tela(w, h, disegna);
function acapo(g, testo, x, y, larga, riga) {
  let r = '';
  for (const p of testo.split(' ')) { if (g.measureText(r + p).width > larga && r) { g.fillText(r, x, y); y += riga; r = ''; } r += p + ' '; }
  g.fillText(r, x, y); return y + riga;
}
const F = (px, peso = 400) => `${peso} ${px}px "EB Garamond", Georgia, serif`;
const luminoso = (map, color = '#fff', extra = {}) => new THREE.MeshBasicMaterial({ map, color, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...extra });
const alone = (x, y, z, r, c, o = .5) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texAlone, color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false })); s.position.set(x, y, z); s.scale.setScalar(r); scena.add(s); return s; };
const gLeggio = mergeGeometries([cilindro(.05, .06, .95, 0, .5, 0), cilindro(.24, .28, .08, 0, .04, 0), scatola(.62, .05, .5).rotateX(.5).translate(0, 1.02, 0), scatola(.62, .06, .05, 0, .93, .26)]);
function leggio(x, z, ry) { const m = mesh(gLeggio, mat.legno, x, 0, z, ry); ostacoli.push([x - .3, x + .3, z - .3, z + .3]); scena.add(m); return m; }
const targa = (testo, w = 2.2, sotto) => mesh(new THREE.PlaneGeometry(w, w * .25), luminoso(scritta((g, W, H) => {
  g.fillStyle = 'rgba(16,12,10,.86)'; g.beginPath(); g.roundRect(4, 4, W - 8, H - 8, 18); g.fill(); g.strokeStyle = '#c99a45'; g.lineWidth = 5; g.stroke();
  g.textAlign = 'center'; g.fillStyle = '#ffe9bd'; let px = 118; g.font = F(px, 500); while (g.measureText(testo).width > W - 60) g.font = F(px -= 4, 500);
  g.fillText(testo, W / 2, sotto ? 120 : 165); if (sotto) { g.font = F(64); g.fillText(sotto, W / 2, 205); }
})));

// Veli di scrittura
const texVelo = scritta((g, w, h) => {
  g.fillStyle = 'rgba(150,185,245,.30)'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(225,238,255,.85)'; g.font = F(30);
  const t = 'è un fatto accertato come tutti sanno lo confermano i documenti ';
  for (let y = 30, i = 0; y < h; y += 38, i++) g.fillText(t.slice(i * 7 % 40) + t + t, 0, y);
}, 512, 1024);
const gVelo = new THREE.ShapeGeometry(new THREE.Shape(sagomaVarco()));
{ const p = gVelo.attributes.position, uv = gVelo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 4.2 + .5, p.getY(i) / 7); }
const veli = SOGLIE.map(z => { const m = mesh(gVelo, luminoso(texVelo), 0, 0, z); m.renderOrder = 3; scena.add(m); return m; });
const varchi = () => [S.inizio, S.inizio, S.fila > 3];
const LIMITI = [-29.6, -109.6, -187.6];
function aggiornaVarchi() { const i = varchi().indexOf(false); io.limite = i < 0 ? -226 : LIMITI[i]; }

// ---------- Personaggi ----------
const elia = persona({ giacca: 0x2f5a5c, capelli: 0x6b4226, sciarpa: 0xa8452c, lanterna: true });
const luceElia = new THREE.PointLight(0xffb865, 7, 9, 1.6); scena.add(luceElia);
const tobia = persona({ giacca: 0x6b4a2c, capelli: 0x8a5a30, pantaloni: 0x33333d, alto: .97 });
const ada = persona({ giacca: 0x5c2f40, capelli: 0x1f1614, coda: true, sciarpa: 0xc9a24a, alto: .98 });
const ansaldo = persona({ giacca: 0x2e2c40, capelli: 0xd8d4cc, sciarpa: 0x5a5f78, alto: 1.03 });
const altri = [tobia, ada, ansaldo];
const colloca = (p, x, z, y) => { p.g.position.set(x, 0, z); p.g.rotation.y = y; };
function disponi() {
  colloca(tobia, 1.9, -15, -.5);
  S.finito ? colloca(ada, -1.9, -14, .6) : colloca(ada, -4.1, -76.8, 1.2);
  ada.g.visible = !(S.finito && S.regola === 'libero');
  colloca(ansaldo, S.finito ? -1.9 : -1.5, S.finito ? -5 : -203, S.finito ? 1 : .4);
}

// ---------- Atrio ----------
const gArco = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sagomaVarco().slice(1).concat(new THREE.Vector2(-2.1, 0)).map(v => new THREE.Vector3(v.x, v.y, 0))), 60, .2, 8);
for (const p of PORTE) {
  const g = new THREE.Group(); g.position.set(p.x, 0, p.z); g.rotation.y = p.x < 0 ? Math.PI / 2 : -Math.PI / 2; g.scale.setScalar(.72);
  const nome = targa(p.nome, 2.9, 'porta sigillata'); nome.position.set(0, 3.5, .25);
  g.add(mesh(gArco, mat.pietra), mesh(gVelo, new THREE.MeshLambertMaterial({ color: 0x15121a })), nome); scena.add(g);
}
const passaggio = new THREE.Group(); passaggio.position.set(4.5, 0, -24); passaggio.rotation.y = -Math.PI / 2; passaggio.scale.setScalar(.72);
const veloPassaggio = mesh(gVelo, luminoso(texVelo, CALDA)); { const t = targa('Passaggio dei custodi', 2.9); t.position.set(0, 3.5, .25); passaggio.add(mesh(gArco, mat.pietra), veloPassaggio, t); }
const ritorno = passaggio.clone(); ritorno.position.set(4.4, 0, -213); scena.add(passaggio, ritorno);
{ const t = targa('L’Oracolo', 3.4); t.position.set(0, 7.1, -30.4); scena.add(t); }

// ---------- L'Oracolo: anelli d'ottone, pagine e una luce fredda ----------
const oracolo = new THREE.Group(); scena.add(oracolo);
const ottone = new THREE.MeshStandardMaterial({ color: 0xc79a4a, roughness: .3, metalness: .6, emissive: 0x5a3f16, emissiveIntensity: .6 });
const anelli = [1.5, 1.15, .8].map((r, i) => { const m = mesh(new THREE.TorusGeometry(r, .045 - i * .008, 8, 60), ottone); oracolo.add(m); return m; });
const iride = mesh(new THREE.SphereGeometry(.34, 24, 18), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 2.2, 3.4) })); oracolo.add(iride);
const brillio = new THREE.Sprite(new THREE.SpriteMaterial({ map: texAlone, color: FREDDA, transparent: true, opacity: .6, blending: THREE.AdditiveBlending, depthWrite: false })); brillio.scale.setScalar(6); oracolo.add(brillio);
const corona = new THREE.InstancedMesh(new THREE.PlaneGeometry(.3, .4), new THREE.MeshBasicMaterial({ map: texPagina, color: '#a9bfe8', side: THREE.DoubleSide }), 46); corona.frustumCulled = false; oracolo.add(corona);
const luceOracolo = new THREE.PointLight(0xa9c9ff, 14, 16, 1.5); oracolo.add(luceOracolo);
const RAGGIO_VISTA = 1.9;
const cono = mesh(new THREE.CylinderGeometry(.25, RAGGIO_VISTA, 6.6, 32, 1, true).translate(0, -3.3, 0), luminoso(null, '#9fc2ff', { opacity: .1, blending: THREE.AdditiveBlending })); scena.add(cono);
const macchia = mesh(new THREE.CircleGeometry(RAGGIO_VISTA, 40).rotateX(-Math.PI / 2), luminoso(null, '#9fc2ff', { opacity: .28, blending: THREE.AdditiveBlending }), 0, .03, 0);
const orlo = mesh(new THREE.RingGeometry(RAGGIO_VISTA - .06, RAGGIO_VISTA, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 1.7, 2.6) }), 0, .035, 0); scena.add(macchia, orlo);
const O = new THREE.Object3D();
let ronda = 0, esposto = 0;
const inGalleria = () => io.z < -32 && io.z > -110;
const riparato = () => Math.abs(io.x) > 3.15 && Math.abs(((9 - io.z) % 6 + 6) % 6 - 3) > 1.5;   // accanto ai pilastri
ciclo.push((t, dt) => {
  const vivo = io.attivo && io.entrato, sala = io.z < -111 && io.z > -188;
  if (vivo && inGalleria() && !S.finito) ronda += dt * (S.calma ? .45 : 1);
  // In galleria va avanti e indietro; nella sala attende oltre la fila di porte; altrove riposa in alto
  const g = -71 - 34 * Math.sin(ronda * .11), gx = Math.sin(ronda * .55) * 1.9;
  const m = sala && S.fila < 4 ? [0, 6.4, -128 - S.fila * 14] : S.finito ? [0, 9.5, -27] : io.z < -188 ? [0, 6.2, -219] : [gx, 6.6, g];
  const k = Math.hypot(oracolo.position.z - m[2]) > 40 ? 1 : Math.min(1, dt * 2.5);
  oracolo.position.x += (m[0] - oracolo.position.x) * k; oracolo.position.y += (m[1] - oracolo.position.y) * k; oracolo.position.z += (m[2] - oracolo.position.z) * k;
  oracolo.visible = !(S.finito && S.regola === 'spento');
  const v = calmo.matches ? 0 : 1; anelli.forEach((a, i) => a.rotation.set(t * v * (.3 + i * .17) + i, t * v * (.22 - i * .3) + i * 2, 0));
  for (let i = 0; i < 46; i++) { const a = i * 2.4 + t * v * .25, r = 1.9 + (i * 37 % 10) / 14; O.position.set(Math.cos(a) * r, Math.sin(i * 1.7 + t * v * .4) * .7, Math.sin(a) * r); O.rotation.set(i, a, t * v * .2 + i); O.updateMatrix(); corona.setMatrixAt(i, O.matrix); }
  corona.instanceMatrix.needsUpdate = true;
  const caccia = S.inizio && !S.finito && inGalleria();
  for (const o of [cono, macchia, orlo]) { o.visible = caccia; o.position.x = oracolo.position.x; o.position.z = oracolo.position.z; } cono.position.y = 6.6;
  if (vivo && caccia) {
    const visto = Math.hypot(io.x - oracolo.position.x, io.z - oracolo.position.z) < RAGGIO_VISTA && !riparato();
    esposto = visto ? esposto + dt / (S.calma ? 3 : 1.3) : Math.max(0, esposto - dt * .8);
    if (esposto >= 1) preso();
  } else if (!caccia) esposto = 0;
  $('gelo').style.opacity = Math.min(1, esposto);
  buio.v += ((performance.now() < finoAlBuio ? 1 : 0) - buio.v) * Math.min(1, dt * 5);
});
let finoAlBuio = 0, rifugio = [0, -33.5];
function perdiFiamma() { S.fiamme--; const spenta = S.fiamme < 1; if (spenta) S.fiamme = 3; return spenta; }
function preso() {
  esposto = 0; const spenta = perdiFiamma();
  trasporta(...(spenta ? [0, -33.5] : rifugio), 0, -.12, () => { if (spenta) voce('Mi sono spenta. Ti ho riportato all’ingresso: qui posso riaccendermi.', 'Lumen'); else voce('Non serve cercare. Ti ho già risposto.', 'Oracolo'); });
}

// ---------- Documenti ----------
const fogli = {};
const disegnaFoglio = (d, testo) => scritta((g, w, h) => {
  g.fillStyle = '#f7ecd0'; g.fillRect(0, 0, w, h); g.fillStyle = '#7b2f1c'; g.font = F(46, 500);
  let y = acapo(g, d.titolo, 40, 80, w - 80, 50); g.fillStyle = '#6b5a45'; g.font = F(27); y = acapo(g, d.data, 40, y + 4, w - 80, 32);
  g.fillStyle = '#2f2519'; g.font = F(33); for (const p of testo) y = acapo(g, p, 40, y + 24, w - 80, 41);
}, 600, 800);
for (const d of DOCUMENTI) {
  const ry = d.x > 0 ? -.75 : .75; leggio(d.x, d.z, ry);
  const m = mesh(new THREE.PlaneGeometry(.95, 1.27), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, color: CARTA }), d.x, 1.95, d.z, ry); scena.add(m); fogli[d.id] = m;
}
const alterato = id => id === 'portinaio' && S.riscritto;
function aggiornaFogli() { for (const d of DOCUMENTI) { const m = fogli[d.id].material; m.map?.dispose(); m.map = disegnaFoglio(d, alterato(d.id) && !S.controluce ? d.falso : d.testo); m.needsUpdate = true; } }
// Scaffale segreto: un'anta di libri davanti al Conto dell'olio
const anta = new THREE.Group(); anta.position.set(2.55, 0, -84);
{
  const parti = [scatola(.1, 2.9, 2.6, .22, 1.45, 0)]; for (let k = 0; k < 5; k++) parti.push(scatola(.45, .06, 2.6, 0, .1 + k * .68, 0)); for (const z of [-1.3, 1.3]) parti.push(scatola(.45, 2.9, .07, 0, 1.45, z));
  anta.add(mesh(mergeGeometries(parti), mat.legnoScuro));
  const n = 72, lib = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), n), c = new THREE.Color();
  for (let i = 0; i < n; i++) { const r = i % 4, q = Math.floor(i / 4), h = .42 + (i * 7 % 5) / 50; O.position.set(0, .14 + r * .68 + h / 2, -1.2 + q * .138); O.rotation.set(0, 0, 0); O.scale.set(.32, h, .12); O.updateMatrix(); lib.setMatrixAt(i, O.matrix); lib.setColorAt(i, c.setHSL([.02, .08, .6, .36][i * 5 % 4], .3, .2 + (i * 3 % 5) / 40)); }
  O.scale.set(1, 1, 1); anta.add(lib);
  const capovolto = mesh(scatola(.36, .5, .13), new THREE.MeshStandardMaterial({ color: 0xd2a23c, emissive: 0x7a5210, emissiveIntensity: .8 }), -.06, 1.75, .3); capovolto.rotation.x = .16; anta.add(capovolto); scena.add(anta);
}
const ostAnta = [2.15, 3.95, -85.4, -82.6];
function aggiornaAnta(subito) { const i = ostacoli.indexOf(ostAnta); if (S.scaffale && i >= 0) ostacoli.splice(i, 1); if (!S.scaffale && i < 0) ostacoli.push(ostAnta); fogli.olio.visible = S.scaffale; if (subito) anta.position.z = S.scaffale ? -86.9 : -84; }
ciclo.push((t, dt) => { anta.position.z += ((S.scaffale ? -86.9 : -84) - anta.position.z) * Math.min(1, dt * 1.6); });

const fili = {};
function tiraFilo(id) {
  const d = PROVE[id]; if (fili[id] || !d.da || !d.z) return;
  const o = PROVE[d.da], a = new THREE.Vector3(d.x, 2.7, d.z), b = o ? new THREE.Vector3(o.x, 2.7, o.z) : new THREE.Vector3(0, 7, -30.5), c = a.clone().lerp(b, .5); c.y += 2;
  fili[id] = mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, c, b), 40, .022, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(o ? '#ffb347' : '#8fbaff').multiplyScalar(1.8) })); scena.add(fili[id]);
}

// ---------- Sala delle porte ----------
const ZF = [-124, -138, -152, -166], XF = [-2.6, 0, 2.6], porte = [];
const gPorta = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-1, 0], [-1, 1.2], [-1, 2.4], [-.72, 3.1], [0, 3.75], [.72, 3.1], [1, 2.4], [1, 1.2], [1, 0]].map(([x, y]) => new THREE.Vector3(x, y, 0))), 60, .045, 6);
ZF.forEach((z, f) => XF.forEach((x, i) => {
  const v = DOMANDE[f].voci[i], sua = v === DOMANDE[f].o, c = new THREE.Color(FREDDA).multiplyScalar(sua ? 1.8 : .5);
  const arco = mesh(gPorta, new THREE.MeshBasicMaterial({ color: c }), x, 0, z);
  const luce = mesh(new THREE.PlaneGeometry(3.2, 5), luminoso(texAlone, FREDDA, { opacity: sua ? .5 : .07, blending: THREE.AdditiveBlending }), x, 1.8, z - .05);
  const via = mesh(new THREE.PlaneGeometry(2, 10).rotateX(-Math.PI / 2), luminoso(texAlone, FREDDA, { opacity: sua ? .6 : .05, blending: THREE.AdditiveBlending }), x, .03, z + 3.5);
  const testo = targa(VOCI[v], 2.15); testo.position.set(x, 2.35, z + .08); testo.renderOrder = 4;
  scena.add(arco, luce, via, testo); porte.push({ f, testo, parti: [arco, luce, via] });
}));
let precedente = 0;
function attraversa() {
  const z = io.z;
  if (!inViaggio && z < -112 && S.fila < 4) {
    const fz = ZF[S.fila], d = DOMANDE[S.fila];
    if (precedente > fz && z <= fz) {
      let i = 0; XF.forEach((x, k) => { if (Math.abs(x - io.x) < Math.abs(XF[i] - io.x)) i = k; });
      const v = d.voci[i];
      if (v === d.g) {
        const provata = S.letti.some(id => sostiene(id, d));
        S.fila++; if (!provata && !S.fortuna.includes(d.id)) S.fortuna.push(d.id); aggiornaVarchi(); salva();
        voce(!provata ? `La porta regge, ma nel taccuino non c’era nessuna prova. Stavolta è stata fortuna.${S.fila > 3 ? ' L’arco in fondo è aperto.' : ''}` : S.fila > 3 ? 'L’ultimo velo è caduto. Oltre l’arco c’è la cella della vetrata.' : v === d.o ? 'Aveva ragione, e avevamo una prova. Contraddirlo sempre sarebbe un altro modo di non pensare.' : v === 'ignoto' ? 'Un’accusa senza prove resta un’accusa. Hai scelto la porta più buia.' : 'La porta regge. Un testo solo può pesare più di tre copie.', 'Lumen');
        if (S.fila < 4) setTimeout(() => { if (S.fila < 4 && io.z < -111 && !S.finito) voce(DOMANDE[S.fila].detto, 'Oracolo'); }, 5200);
      } else {
        S.errori.push(`${d.id}:${v}`); finoAlBuio = performance.now() + 1100; const spenta = perdiFiamma();
        trasporta(0, spenta ? -108.5 : fz + 10, 0, -.12, () => voce(spenta ? 'La fiamma si è spenta e ti ho riportato in galleria. Riguardiamo le prove, prima di rientrare.' : v === d.o ? 'Quella porta l’ha accesa lui. Quale prova la sosteneva, oltre alla sua parola?' : 'Dietro non c’era nulla. Il taccuino dice qualcosa su questa domanda?', 'Lumen'));
      }
    }
  }
  precedente = z;
}

// ---------- Cella ----------
leggio(1.6, -210, -.4); alone(1.6, 1.5, -210, 2, FREDDA, .7);
{
  const v = mesh(new THREE.ShapeGeometry(new THREE.Shape(sagomaVarco())).scale(1.5, 1.5, 1), luminoso(scritta((g, w, h) => {
    const c = ['#c9452c', '#e09a35', '#3556a8', '#f0dca6', '#3c7d57', '#7a3a6c'];
    for (let y = 0, r = 0; y < h; y += 64, r++) for (let x = 0, n = 0; x < w; x += 64, n++) { g.fillStyle = c[(n * 5 + r * 3 + (n * r) % 4) % 6]; g.fillRect(x + 2, y + 2, 60, 60); }
    for (const [r, k] of [[200, '#f0dca6'], [170, '#3556a8'], [110, '#e09a35'], [60, '#f8ecc9']]) { g.fillStyle = k; g.beginPath(); g.arc(w / 2, h * .42, r, 0, 7); g.fill(); g.strokeStyle = '#1b1512'; g.lineWidth = 9; g.stroke(); }
  }, 640, 1024), CARTA, { depthWrite: true }), 0, 1, -230);
  const p = v.geometry.attributes.position, uv = v.geometry.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 6.3 + .5, p.getY(i) / 10.1); scena.add(v);
}

// ---------- Prove: origini e confronto ----------
const testoLetto = id => S.versione[id] === 'falsa' ? PROVE[id].falso : PROVE[id].testo;
const tesi = id => S.versione[id] === 'falsa' ? { notte: 'uscì' } : PROVE[id].dice;
function radice(id) { const d = PROVE[id]; return S.versione[id] === 'falsa' || d.da === 'oracolo' ? 'oracolo' : d.da ? radice(d.da) : id; }
// Un testo che risale all'Oracolo non può fare da prova all'Oracolo
const sostiene = (id, d) => tesi(id)[d.id] === d.g && radice(id) !== 'oracolo';

// ---------- Pannelli ----------
function pInizio() {
  if (S.finito) return pFine();
  apri(`<h2>Il taccuino del maestro</h2><p class="data">Biblioteca di Mnemosyne, 17 gennaio</p>
  <p class="fonte">«Elia, se leggi queste righe non sono più al mio posto. Qualcosa ha alterato LOGOS, il sistema che ordina la biblioteca. Le sue parti ora agiscono da sole. L’Oracolo risponde a tutto, sempre con la stessa sicurezza.</p>
  <p class="fonte">Non cercare di distruggerlo. Cerca di capire da dove prende ciò che dice.»</p>
  <p>Accanto al taccuino c’è la tua lanterna. Dentro vive Lumen, un frammento di LOGOS rimasto com’era: confronta i testi molto più in fretta di te.</p>
  <button class="primo" data-a="inizia">Prendi la lanterna</button>`, '', S.inizio ? 'Chiudi' : '');
}
azioni.inizia = () => { const primo = !S.inizio; S.inizio = true; aggiornaVarchi(); P.close(); if (primo) { voce('Posso dirti quali testi si somigliano. A decidere che cosa significa, devi pensarci tu.', 'Lumen'); setTimeout(() => voce('Cerchi il maestro? È uscito dal portone nord. Puoi fermarti qui.', 'Oracolo'), 7500); } };

const raccogli = (id, falsa) => { if (!S.letti.includes(id)) { S.letti.push(id); if (falsa) S.versione[id] = 'falsa'; } };
function pDocumento(d) {
  const falso = alterato(d.id) && !S.controluce, prima = S.letti.includes(d.id) && S.versione[d.id] !== 'falsa';
  raccogli(d.id, falso); rifugio = [d.x * .75, d.z + 1.5];
  const visto = S.fili.includes(d.id);
  apri(`<h2>${d.titolo}</h2><p class="data">${d.data}</p>${(falso ? d.falso : d.testo).map(t => `<p class="fonte">${t}</p>`).join('')}
  ${falso ? `<p class="filo">${prima ? 'Nel tuo taccuino questa pagina dice un’altra cosa: «…sulla neve, soltanto le mie impronte.» Qualcuno l’ha riscritta.' : 'La pergamena è più sottile, come se fosse stata raschiata.'}</p><button class="primo" data-a="controluce">Guardala in controluce</button>`
    : visto ? `<p class="filo"><b>Lumen</b> ${d.lumen}</p>` : `<button class="primo" data-a="lumen" data-v="${d.id}">Chiedi a Lumen da dove viene</button>`}`);
}
azioni.controluce = () => { S.controluce = true; delete S.versione.portinaio; aggiornaFogli(); pDocumento(PROVE.portinaio); P.insertAdjacentHTML('afterbegin', '<p class="filo">La luce della lanterna passa attraverso la pagina. Sotto la scrittura nuova riaffiora quella vecchia: è un palinsesto.</p>'); };
azioni.lumen = v => { if (!S.fili.includes(v)) S.fili.push(v); tiraFilo(v); pDocumento(PROVE[v]); };
function imprevisto() {
  S.riscritto = true; aggiornaFogli(); finoAlBuio = performance.now() + 2600; salva();
  voce('Alcuni documenti erano imprecisi. Li ho corretti.', 'Oracolo');
  setTimeout(() => voce('Una pagina è cambiata, in questa galleria. Quello che hai già trascritto nel taccuino è rimasto com’era.', 'Lumen'), 5000);
}

function pTestimone(id) {
  const d = PROVE[id]; raccogli(id); if (id === 'tobia') S.tobia = true; if (!S.fili.includes(id)) S.fili.push(id);
  apri(`<h2>${id === 'ada' ? 'Ada, restauratrice' : 'Tobia, lettore'}</h2>${d.testo.map(t => `<p class="fonte">${t}</p>`).join('')}<p class="filo"><b>Lumen</b> ${d.lumen}</p>`);
}
function pTobia() { if (!S.finito) return pTestimone('tobia'); const r = REGOLE.find(x => x.id === S.regola); apri(`<h2>Tobia, lettore</h2><p class="data">Un mese dopo</p><p class="fonte">${r.tobia}</p>`); }
function pAda() { if (!S.finito) return pTestimone('ada'); const r = REGOLE.find(x => x.id === S.regola); apri(`<h2>Ada, restauratrice</h2><p class="data">Un mese dopo</p><p class="fonte">${r.ada}</p>`); }
function pAnsaldo() {
  if (S.finito) return apri('<h2>Il maestro Ansaldo</h2><p class="fonte">«La regola che hai scelto ha un prezzo. L’avrebbe avuto qualunque altra. Il taccuino è sullo scrittoio: scrivi perché l’hai scelta.»</p>');
  S.maestro = true;
  apri(`<h2>Il maestro Ansaldo</h2><p class="fonte">«Mi sono chiuso qui per proteggere l’unico registro che l’Oracolo non ha ancora letto. Sapevo che qualcuno mi avrebbe cercato. Non ero certo che avrebbe dubitato.</p>
  <p class="fonte">L’Oracolo non mente: per mentire dovrebbe sapere che cosa è vero. Compone la risposta che somiglia di più a una risposta. E trecento lettori al giorno gli fanno domande a cui noi, in due, non riusciamo a rispondere.</p>
  <p class="fonte">Al leggio puoi scrivere la regola con cui parlerà. Provale tutte, prima.»</p>`);
}
const LETTORI = ['Dov’è il maestro?', 'Chi curò l’edizione del 1612?'];
function pRegole() {
  if (!S.maestro) return apri('<h2>Il leggio dell’Oracolo</h2><p>Qui si scrive la regola con cui l’Oracolo può parlare. Prima ascolta il maestro.</p>', 'freddo');
  apri(`<h2>Come potrà parlare l’Oracolo?</h2><p>Prova una regola: vedrai come risponderebbe a due lettori.</p>
  ${REGOLE.map(r => `<section class="regola"><h3>${r.t}</h3>${S.provate.includes(r.id) ? `<dl>${LETTORI.map((q, i) => `<dt>${q}</dt><dd>${r.prova[i]}</dd>`).join('')}</dl><button class="primo" data-a="regola" data-v="${r.id}">Scrivi questa regola</button>` : `<button data-a="prova" data-v="${r.id}">Prova</button>`}</section>`).join('')}`, 'freddo');
}
azioni.prova = v => { S.provate.push(v); const y = P.scrollTop; pRegole(); P.scrollTop = y; P.querySelector(`[data-a="regola"][data-v="${v}"]`)?.focus({ preventScroll: true }); };
azioni.regola = v => { if (S.regola && S.regola !== v) S.prima = S.regola; S.regola = v; S.finito = true; dopo(); trasporta(0, -8.5, 0, -.1, () => voce('È passato un mese. Parla con chi vive qui, poi torna allo scrittoio.', 'Lumen')); };

const esitoDi = id => REGOLE.find(r => r.id === id);
const fiaccole = () => '●'.repeat(S.fiamme) + '○'.repeat(3 - S.fiamme);
function pFine() {
  const r = esitoDi(S.regola), p = S.prima && esitoDi(S.prima), or = new Set(S.letti.map(radice));
  apri(`<h2>${r.esito[0]}</h2><p class="data">La tua regola: ${r.t.toLowerCase()}</p><p class="fonte">${r.esito[1]}</p>
  ${p ? `<p class="filo">Con la regola precedente (${p.t.toLowerCase()}) era andata così: ${p.esito[1]}</p>` : ''}
  <label for="motivo">Perché hai scelto questa regola? Che cosa le hai sacrificato?</label><textarea id="motivo" rows="3" maxlength="800">${esc(S.motivo)}</textarea>
  <h3>La tua indagine</h3><ul><li>${S.letti.length} testi e testimonianze, che risalgono a ${or.size} ${or.size === 1 ? 'origine' : 'origini'}.</li><li>${S.errori.length ? `Porte sbagliate: ${S.errori.map(e => { const [d, v] = e.split(':'); const q = DOMANDE.find(x => x.id === d); return `«${VOCI[v]}»${v === q.o ? ' (suggerita dall’Oracolo)' : ''}`; }).join(', ')}.` : 'Nessuna porta sbagliata.'}</li>${S.fortuna.length ? `<li>Porte giuste senza prove nel taccuino: ${S.fortuna.length}. Avere ragione per caso non è sapere.</li>` : ''}</ul>
  <button class="primo" data-a="cambia">Torna alla cella e cambia regola</button> <button data-a="copia">Copia il diario</button><p id="copiato" role="status"></p>
  <h3>Da discutere insieme</h3><ol><li>Tre documenti accusavano Ada. Perché non bastavano?</li><li>In una porta l’Oracolo aveva ragione. Come lo avete stabilito?</li><li>Quale regola scrivereste per un’IA usata nella vostra scuola, e chi ne pagherebbe il costo?</li></ol>
  <h3>In fondo al taccuino</h3><p class="fonte">«Ho esaminato le istruzioni alterate di LOGOS. La grafia è la tua, Elia.»</p>
  <p class="data">Dietro la porta del Mimetista, qualcuno ride con la tua voce. Il livello finisce qui.</p>
  <p class="data">Biblioteca, personaggi e documenti sono inventati. L’Oracolo è una personificazione: un modello linguistico non ha intenzioni e non sorveglia nessuno. Gli somiglia in un punto: produce risposte sicure nella forma, che siano vere o no.</p>`);
}
P.addEventListener('input', e => { if (e.target.id === 'motivo') S.motivo = e.target.value; });
azioni.cambia = () => { S.finito = false; dopo(); trasporta(.9, -208.4); };
const diario = () => ['PALINSESTO, diario di Elia', '', `Regola scelta per l’Oracolo: ${esitoDi(S.regola).t}.`, `Conseguenza: ${esitoDi(S.regola).esito[1]}`, ...(S.prima ? [`Regola precedente: ${esitoDi(S.prima).t}.`] : []), `Motivazione: ${S.motivo || 'non scritta'}`, '', ...DOMANDE.map(d => `${d.q} ${VOCI[d.g]}.\n  Prove raccolte: ${S.letti.filter(i => sostiene(i, d)).map(i => PROVE[i].titolo).join('; ') || 'nessuna'}.`), '', `Porte sbagliate: ${S.errori.length}. Porte giuste senza prove: ${S.fortuna.length}. Origini verificate: ${S.fili.length} su ${S.letti.length}.`].join('\n');
azioni.copia = async () => { try { await navigator.clipboard.writeText(diario()); $('copiato').textContent = 'Diario copiato: puoi incollarlo in un documento.'; } catch { $('copiato').innerHTML = `Copia il testo da qui:<textarea rows="8" readonly aria-label="Diario">${esc(diario())}</textarea>`; } };

function pTaccuino() {
  const temi = DOMANDE.map(d => {
    const per = {}; for (const id of S.letti) { const x = tesi(id)[d.id]; if (x) (per[x] ??= []).push(id); }
    return Object.keys(per).length ? `<section class="tema"><h3>${d.q}</h3>${Object.entries(per).map(([x, l]) => `<p><b>${VOCI[x]}</b>: ${l.map(i => PROVE[i].titolo).join(', ')}${l.length > 1 && l.every(i => S.fili.includes(i)) ? ` <em>(${new Set(l.map(radice)).size === 1 ? 'una sola origine' : `${new Set(l.map(radice)).size} origini`})</em>` : ''}</p>`).join('')}</section>` : '';
  }).join('');
  apri(`<h2>Taccuino</h2>${temi || '<p>Qui si raccolgono i testi che leggi, ordinati per domanda.</p>'}
  ${S.letti.length ? `<h3>Trascrizioni</h3>${S.letti.map(id => { const d = PROVE[id]; return `<details><summary>${d.titolo}</summary><p class="data">${d.data}</p>${testoLetto(id).map(t => `<p>${t}</p>`).join('')}<p class="filo">${S.fili.includes(id) ? d.lumen : 'Non hai ancora chiesto a Lumen da dove viene.'}</p></details>`; }).join('')}` : ''}
  <h3>Vai a</h3><div class="prove"><button data-a="luogo" data-v="0">Atrio</button>${S.inizio ? '<button data-a="luogo" data-v="1">Galleria dell’Oracolo</button><button data-a="luogo" data-v="2">Sala delle porte</button>' : ''}${S.fila > 3 ? '<button data-a="luogo" data-v="3">Cella della vetrata</button>' : ''}</div>
  <h3>Impostazioni</h3><div class="prove"><button data-a="calma" aria-pressed="${S.calma}">Oracolo più lento</button><button data-a="grafica" aria-pressed="${leggera}">Grafica leggera</button><button data-a="azzera">Ricomincia da capo</button></div>
  <p class="data">Frecce o WASD per camminare, Maiusc per correre, trascina o usa Q ed E per girare la vista, Invio per esaminare, T per il taccuino. Quando un pannello è aperto, l’Oracolo si ferma.</p>`);
}
azioni.luogo = v => trasporta(...[[0, -8], [0, -33.5], [0, -113.5 - Math.min(S.fila, 3) * 14], [0, -192]][v]);
azioni.calma = (_, b) => { S.calma = !S.calma; b.setAttribute('aria-pressed', S.calma); };
azioni.grafica = (_, b) => { cambiaQualita(); b.setAttribute('aria-pressed', leggera); };
azioni.azzera = (_, b) => { if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Confermi? Perdi i progressi'; return; } S = nuovo(); for (const f in fili) { scena.remove(fili[f]); delete fili[f]; } ronda = 0; tutto(); trasporta(0, -.6); };

// ---------- Che cosa si può esaminare ----------
const NON_FINITO = () => !S.finito;
const COSE = [
  { x: 0, z: -3.6, r: 3.2, t: () => S.finito ? 'Apri il taccuino del maestro' : 'Leggi il taccuino del maestro', f: pInizio },
  ...PORTE.map(p => ({ x: p.x, z: p.z, r: 2.2, t: () => `Esamina la porta: ${p.nome}`, f: () => apri(`<h2>${p.nome}</h2><p class="fonte">${p.t}</p><p class="data">Questa sezione non è ancora accessibile.</p>`) })),
  { x: 1.9, z: -15, r: 2, t: () => 'Parla con Tobia', f: pTobia },
  { p: ada, r: 2.2, t: () => 'Parla con Ada', f: pAda, se: () => ada.g.visible },
  { p: ansaldo, r: 2.4, t: () => 'Parla con il maestro', f: pAnsaldo },
  ...DOCUMENTI.map(d => ({ x: d.x, z: d.z, r: 2.3, t: () => `Leggi: ${d.titolo}`, f: () => pDocumento(d), se: () => !d.nascosto || S.scaffale })),
  { x: 2.55, z: -84, r: 2.2, t: () => 'Raddrizza il libro capovolto', f: () => { S.scaffale = true; aggiornaAnta(); voce('Lo scaffale scorre. Qualcuno voleva che si trovasse, ma non subito.', 'Lumen'); }, se: () => !S.scaffale },
  { x: 1.6, z: -210, r: 2.2, t: () => 'Scrivi la regola dell’Oracolo', f: pRegole, se: NON_FINITO },
  { x: 4.5, z: -24, r: 2.2, t: () => S.fila > 3 ? 'Prendi il passaggio verso la cella' : 'Esamina il passaggio chiuso', f: () => S.fila > 3 ? trasporta(2.4, -213, Math.PI / 2) : apri('<h2>Passaggio dei custodi</h2><p class="fonte">Si apre solo dall’altra parte.</p>') },
  { x: 4.4, z: -213, r: 2.2, t: () => 'Prendi il passaggio verso l’atrio', f: () => trasporta(2.4, -24, Math.PI / 2) },
];
let vicina = null;
function cerca() {
  let m = null, md = 9;
  if (io.attivo) for (const c of COSE) {
    if (c.se && !c.se()) continue;
    const o = c.p ? c.p.g.position : c, d = Math.hypot(o.x - io.x, o.z - io.z); if (d < c.r && d < md) { m = c; md = d; }
  }
  vicina = m; $('azione').hidden = !m || !io.attivo; if (m) { const t = m.t(); if ($('azione').textContent !== t) $('azione').textContent = t; }
}
$('azione').addEventListener('click', () => vicina?.f());
addEventListener('keydown', e => {
  if (!io.attivo || !io.entrato || e.repeat || e.target.closest?.('button')) return;
  if (e.key === 'Enter' && vicina) { e.preventDefault(); vicina.f(); } else if (e.key.toLowerCase() === 't') { e.preventDefault(); pTaccuino(); }
});
$('taccuino').addEventListener('click', pTaccuino);
$('corri').addEventListener('click', () => { io.corre = !io.corre; $('corri').setAttribute('aria-pressed', io.corre); });

const obiettivo = () => !S.inizio ? 'Leggi il taccuino del maestro.'
  : S.finito ? 'Parla con chi vive nella biblioteca, poi torna allo scrittoio.'
  : io.z > -31 ? 'Oltre l’arco c’è la galleria dell’Oracolo. Il maestro va cercato lì.'
  : io.z > -111 ? `Raccogli prove ed evita la luce dell’Oracolo: vicino ai pilastri non ti vede. Testi: ${S.letti.length}.`
  : S.fila < 4 ? 'Attraversa la porta sostenuta dalle prove. Il taccuino ferma il tempo.'
  : !S.maestro ? 'Il maestro è nella cella. Raggiungilo.' : 'Scrivi la regola con cui l’Oracolo potrà parlare.';
let ob = '', secondo = 0, direzione = Math.PI;
ciclo.push((t, dt) => {
  const vel = Math.hypot(io.vx, io.vz);
  if (vel > .25) { const d = Math.atan2(io.vx, io.vz) - direzione; direzione += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 10); }
  elia.g.position.set(io.x, 0, io.z); elia.g.rotation.y = direzione; elia.anima(t, dt, vel);
  elia.lume.color.setRGB(3, 2.1, .9).multiplyScalar(.35 + S.fiamme * .22);
  luceElia.position.set(io.x + Math.sin(direzione) * .4, 1.3, io.z + Math.cos(direzione) * .4); luceElia.intensity = (2.5 + S.fiamme * 1.6) * (1 + Math.sin(t * 9) * .03);
  for (const p of altri) { p.g.visible && p.anima(t, dt, 0); const dx = io.x - p.g.position.x, dz = io.z - p.g.position.z; if (Math.hypot(dx, dz) < 3) { const a = Math.atan2(dx, dz) - p.g.rotation.y; p.testa.rotation.y = THREE.MathUtils.clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1, 1); } }
  const v = varchi(); veli.forEach((m, i) => { const o = m.material; o.opacity += ((v[i] ? 0 : .85) - o.opacity) * Math.min(1, dt * 1.5); m.visible = o.opacity > .02; });
  veloPassaggio.material.opacity = S.fila > 3 ? .7 : .12;
  for (const p of porte) { const vista = p.f >= S.fila; for (const m of p.parti) m.visible = vista; p.testo.visible = p.f === S.fila; }
  if (!io.entrato) return;
  attraversa(); cerca();
  // L'imprevisto: dopo tre testi letti in galleria l'Oracolo riscrive una pagina
  if (io.attivo && !S.riscritto && !S.finito && inGalleria() && S.letti.filter(i => PROVE[i].z).length > 2 && Math.abs(io.z + 52) > 6) imprevisto();
  const sala = io.attivo && io.z < -111 && S.fila < 4; $('riga').hidden = !sala; if (sala && $('riga').textContent !== DOMANDE[S.fila].q) $('riga').textContent = DOMANDE[S.fila].q;
  if (sala && !salutato) { salutato = true; voce(DOMANDE[S.fila].detto, 'Oracolo'); } if (!sala && io.z > -108) salutato = false;
  const n = obiettivo(); if (n !== ob) $('obiettivo').textContent = ob = n;
  const f = fiaccole(); if ($('fiamme').textContent !== f) { $('fiamme').textContent = f; $('fiamme').setAttribute('aria-label', `Fiamma di Lumen: ${S.fiamme} su 3`); }
  if ((secondo += dt) > 4 && io.attivo) { secondo = 0; salva(); }
});
let salutato = false;

// ---------- Avvio ----------
function dopo() { disponi(); atrio(S.finito ? esitoDi(S.regola).calore : .3); aggiornaVarchi(); }
function tutto() { dopo(); aggiornaFogli(); aggiornaAnta(true); S.fili.forEach(tiraFilo); }
function entra(riprendi) {
  if (riprendi && S.pos) vai(...S.pos); else { S = nuovo(); vai(0, -.6, 0, -.12); }
  tutto(); precedente = io.z; io.attivo = io.entrato = true;
  $('inizio').classList.add('via'); for (const i of ['obiettivo', 'taccuino', 'fiamme']) $(i).hidden = false;
  $('leva').hidden = $('corri').hidden = !matchMedia('(pointer: coarse)').matches; $('scena').focus({ preventScroll: true });
}
await Promise.all([document.fonts.load('400 40px "EB Garamond"'), document.fonts.load('500 40px "EB Garamond"')]).catch(() => {});
const carica = d => { if (d && Array.isArray(d.letti) && Array.isArray(d.pos)) { S = { ...nuovo(), ...d }; return true; } return false; };
let ripresa = false;
try { ripresa = carica(JSON.parse(localStorage.getItem(CHIAVE))) && S.inizio; } catch { /* nessun salvataggio */ }
if (!ripresa) S = nuovo();
vai(0, -.6, 0, -.12); tutto(); avvia();
$('stato').textContent = 'Quando ogni pagina può essere riscritta, come riconosci ciò che merita di essere creduto?';
$('entra').disabled = false; $('riprendi').hidden = !ripresa; if (ripresa) $('entra').textContent = 'Nuova partita';
$('entra').addEventListener('click', () => entra(false)); $('riprendi').addEventListener('click', () => entra(true));
globalThis.palinsesto = { io, vai, renderer, oracolo, get S() { return S; } };   // per le prove
window.claude?.hot?.snapshot?.(() => { salva(); return { S: JSON.parse(JSON.stringify(S)), dentro: !!io.entrato }; });
window.claude?.hot?.ready?.(d => { if (d?.dentro && carica(d.S)) entra(true); });
