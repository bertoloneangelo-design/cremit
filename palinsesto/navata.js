// Prima milestone: una navata completa, costruita con i moduli del motore. Qui c'è solo la composizione dell'ambiente.
import { creaMotore, LIVELLI } from './motore/motore.js';
import * as A from './motore/architettura.js';
import { creaLibri, ostacoli, solido } from './motore/fisica.js';
import { mat } from './motore/materiali.js';
import * as THREE from 'three';

const $ = id => document.getElementById(id), CAMPATE = 16;
await Promise.all([document.fonts.load('400 40px "EB Garamond"'), document.fonts.load('500 40px "EB Garamond"')]).catch(() => {});
let M;
try {
  M = creaMotore($('scena'), $('leva'), ({ scena, luce }) => {
    const { z0, z1 } = A.navata(scena, luce, { campate: CAMPATE, aperture: [{ lato: 1, z: -24 }, { lato: 1, z: -60 }] });
    A.testata(scena, z0, 1, true); A.testata(scena, z1, -1, false);
    A.scala(scena, -1, -88, -79); A.galleria(scena, -1, -79, -45.6, [[-47.2, -45.9]]); A.passerella(scena, -47.2, -45.8); A.galleria(scena, 1, -47.4, -10, [[-47.2, -45.8]]);
    A.corridoio(scena, luce, -66, -18, [-24, -60]);
    const segreto = A.anta(scena, -24), porta = A.anta(scena, -60, { segreta: false }), ruota = A.ingranaggio(scena, 7.1, 1.5, -65.75);
    A.passaggio(-24, 1, () => segreto.aperta); A.passaggio(-60, 1, () => porta.aperta);
    A.tavolo(scena, luce, 0, -7); A.leggio(scena, 0, -70, 0); A.leggio(scena, 3.75, -14, Math.PI / 2 * -1, A.QUOTA); A.leggio(scena, 7.4, -40, -Math.PI / 2);
    for (const [x, z] of [[-3.5, -12], [3.4, -36], [-3.4, -56], [1.1, -70.6]]) A.lampada(scena, luce, x, z); A.lampada(scena, luce, 4.36, -28, A.QUOTA);
    creaLibri(scena, [[-1.7, -7.2, 4], [1.6, -6.4, 3], [2.4, -18, 6], [-2.6, -30, 5], [.8, -33, 3], [2.7, -52, 5], [-1.2, -58, 4], [2, -66, 6]], A.gLibro);
    // Scaffale su binario: ostacolo dinamico
    const mobile = new THREE.Group(); mobile.position.z = -40; mobile.add(A.mesh(A.scatola(2.2, .1, .6, 0, 2.2, 0), mat.legno), A.mesh(A.scatola(2.2, .1, .6, 0, .25, 0), mat.legno), A.mesh(A.scatola(2.2, .08, .56, 0, 1.2, 0), mat.legno), A.mesh(A.scatola(.08, 2.1, .6, -1.06, 1.2, 0), mat.legno), A.mesh(A.scatola(.08, 2.1, .6, 1.06, 1.2, 0), mat.legno)); 
    { const l = new THREE.InstancedMesh(A.gLibro, mat.libri, 34), m = new THREE.Matrix4(), c = new THREE.Color(); for (let i = 0; i < 34; i++) { const h = .5 + (i * 7 % 5) * .06; m.compose(new THREE.Vector3(-.96 + (i % 17) * .118, (i < 17 ? .3 : 1.24) + h / 2, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2 * -1, 0)), new THREE.Vector3(.34, h, .105)); l.setMatrixAt(i, m); l.setColorAt(i, c.setHSL([.03, .09, .6, .36, .98][i * 3 % 5], .3, .26)); } l.castShadow = true; mobile.add(l); }
    const rotaia = A.mesh(A.scatola(7.8, .02, .05), mat.ottone, 0, .012, -40); scena.add(mobile, rotaia); const oMob = [0, 0, -40.3, -39.7, 0, 2.3], sMob = solido(0, 0, 0, 2.3, -40.3, -39.7); ostacoli.push(oMob);
    // Segnaposto di chi esplora: una lanterna. Il personaggio arriverà nella fase successiva.
    const lanterna = new THREE.Group(), corpoL = new THREE.Group(); corpoL.add(A.mesh(A.cilindro(.075, .075, .17), mat.luce), A.mesh(A.cilindro(.04, .12, .08, 0, .125, 0), mat.ottone), A.mesh(A.cilindro(.115, .105, .04, 0, -.105, 0), mat.ottone)); for (let i = 0; i < 4; i++) corpoL.add(A.mesh(A.cilindro(.008, .008, .2, Math.cos(i * 1.57) * .095, 0, Math.sin(i * 1.57) * .095, 6), mat.ottone)); corpoL.add(A.mesh(new THREE.TorusGeometry(.07, .01, 8, 20), mat.ottone, 0, .22, 0)); corpoL.position.y = -.28; corpoL.scale.setScalar(.72); lanterna.add(corpoL); lanterna.traverse(o => o.castShadow = false); scena.add(lanterna);
    return { segreto, porta, ruota, mobile, oMob, sMob, lanterna };
  });
} catch (e) { $('stato').textContent = 'Questo dispositivo non riesce ad avviare la grafica 3D (WebGL 2). Prova con un browser aggiornato.'; throw e; }

const W = M.mondo, B = M.braccio, K = M.corpo, NOMI = Object.keys(M.PRESET); K.sposta(0, -1); B.y = 0; B.p = -.02;
let timer; const voce = t => { $('voce').textContent = t; $('voce').hidden = false; clearTimeout(timer); timer = setTimeout(() => $('voce').hidden = true, 5500); };

// Lanterna sospesa: oscilla per inerzia
let ox = 0, oz = 0, wx = 0, wz = 0, pvx = 0, pvz = 0, gira = 0;
M.ogni.push((t, dt) => {
  if (dt > 0) { const ax = (K.vx - pvx) / dt, az = (K.vz - pvz) / dt; pvx = K.vx; pvz = K.vz; wx += (-32 * ox - 3 * wx - Math.max(-30, Math.min(30, ax)) * 1.1) * dt; wz += (-32 * oz - 3 * wz - Math.max(-30, Math.min(30, az)) * 1.1) * dt; ox += wx * dt; oz += wz * dt; }
  const passo = Math.hypot(K.vx, K.vz); W.lanterna.position.set(K.x, K.y + 1.42 + Math.sin(t * (2 + passo * 2)) * .008 * (1 + passo), K.z); W.lanterna.rotation.set(-oz, 0, ox); M.luce.lanterna.position.set(K.x + ox * .3, K.y + 1.15, K.z + oz * .3); M.luce.lanterna.intensity = 5 * (1 + Math.sin(t * 8.3) * .04);
  // Anomalia localizzata, usata dal preset «presenza»: precede chi cammina, sospesa in alto
  M.foc.lerp(new THREE.Vector3(Math.sin(t * .23) * 1.6, 6.8 + Math.sin(t * .5) * .4, Math.max(-86, K.z - 13)), 1 - Math.exp(-dt * .5));
  W.segreto.aggiorna(dt); W.porta.aggiorna(dt); if (W.porta.aperta && gira < 6) { gira += dt * 2; W.ruota.rotation.z = gira; }
  if (!M.calmo.matches) W.mobile.position.x = Math.sin(t * .28) * 2.6; else W.mobile.position.x = 2.6; const x = W.mobile.position.x; W.oMob[0] = x - 1.1; W.oMob[1] = x + 1.1; W.sMob.min.x = x - 1.1; W.sMob.max.x = x + 1.1;
  if (Math.abs(K.z + 40) < .5 && K.y < 2 && Math.abs(K.x - x) < 1.34) { K.z += (K.z > -40 ? 1 : -1) * dt * 1.5; }   // lo scaffale sposta chi gli sta davanti
});

// ---------- Interazioni ----------
let narrando = false;
const imposta = n => { M.luce.imposta(n); if (n === 'presenza') setTimeout(() => M.urto(K.x, K.z - 3, 5), 1300); aggiornaBanco(); };
function manoscritto() {   // sequenza narrativa: camera ravvicinata, profondità di campo, cambio di atmosfera
  if (narrando) { narrando = false; B.narra(null); return; }
  narrando = true; B.narra([.42, 1.62, -69.1], [0, 1.08, -70]); const n = NOMI[(NOMI.indexOf(M.luce.preset) + 1) % 3]; setTimeout(() => imposta(n), 900); voce(`La biblioteca cambia stato: ${M.PRESET[n].nome.toLowerCase()}.`);
}
const COSE = [
  { x: 0, z: -70, y: 0, r: 1.9, t: () => narrando ? 'Allontanati dal manoscritto' : 'Tocca il manoscritto', f: manoscritto },
  { x: 4.6, z: -24, y: 0, r: 2, t: () => 'Raddrizza il libro inclinato', f: () => { W.segreto.apri(M.calmo.matches); voce('Lo scaffale scorre: dietro c’è un corridoio.'); }, se: () => !W.segreto.aperta },
  { x: 7.1, z: -65.6, y: 0, r: 1.8, t: () => 'Gira l’ingranaggio', f: () => { W.porta.apri(M.calmo.matches); voce('La porta sulla navata si apre.'); }, se: () => !W.porta.aperta },
  { x: 4.6, z: -60, y: 0, r: 1.8, t: () => 'Esamina la porta', f: () => voce('È chiusa dall’altra parte.'), se: () => !W.porta.aperta && K.x < 5 },
];
let vicina = null, conta = 0, tFps = 0;
M.ogni.push((t, dt) => {
  let m = null, md = 9; if (M.comandi.attivo && !M.percorso) for (const c of COSE) { if (c.se && !c.se()) continue; const d = Math.hypot(c.x - K.x, c.z - K.z); if (d < c.r && d < md && Math.abs(K.y - c.y) < 1.5) { m = c; md = d; } }
  if (narrando && Math.hypot(K.vx, K.vz) > .6) { narrando = false; B.narra(null); }
  vicina = m; $('azione').hidden = !m; if (m && $('azione').textContent !== m.t()) $('azione').textContent = m.t();
});
$('azione').addEventListener('click', () => vicina?.f());
addEventListener('keydown', e => { if (e.key === 'Enter' && M.comandi.attivo && !e.repeat && vicina && !e.target.closest?.('button')) { e.preventDefault(); vicina.f(); } });

// ---------- Banco di prova ----------
$('atmosfere').innerHTML = NOMI.map(n => `<button data-n="${n}">${M.PRESET[n].nome}</button>`).join(''); $('grafica').innerHTML = Object.keys(LIVELLI).map(n => `<button data-n="${n}">Grafica ${n}</button>`).join('');
function aggiornaBanco() { for (const b of $('atmosfere').children) b.setAttribute('aria-pressed', b.dataset.n === M.luce.preset); for (const b of $('grafica').children) b.setAttribute('aria-pressed', b.dataset.n === M.livello); }
$('atmosfere').addEventListener('click', e => { const n = e.target.dataset?.n; if (n) imposta(n); }); $('grafica').addEventListener('click', e => { const n = e.target.dataset?.n; if (n) { M.qualita(n); aggiornaBanco(); } });
$('corri').addEventListener('click', () => { M.comandi.corre = !M.comandi.corre; $('corri').setAttribute('aria-pressed', M.comandi.corre); });
let ultimoT = performance.now(), livelloVisto = '';
M.ogni.push(() => { conta++; const o = performance.now(); if (o - ultimoT > 1000) { const i = M.info; $('dati').textContent = `${Math.round(conta * 1000 / (o - ultimoT))} fotogrammi al secondo, ${Math.round(M.scala * 100)}% di risoluzione`; conta = 0; ultimoT = o; if (livelloVisto !== M.livello) { livelloVisto = M.livello; aggiornaBanco(); } } });

// Percorso fisso di 24 secondi, uguale su ogni dispositivo, 8 secondi per atmosfera
const PUNTI = [[0, 0, -1, 0], [.12, 0, -20, .25], [.28, -1.5, -36, -.35], [.42, 1.5, -46, .2], [.6, 0, -62, 0], [.72, 0, -80, 2.2], [.86, 1, -60, 3.1], [1, 0, -30, 3.5]];
function percorri(durata, passo, fine) {
  const prima = [K.x, K.z, K.y, B.y, B.p, M.luce.preset], d = []; let t = 0, ip = -1; M.comandi.ferma(); B.narra(null); narrando = false; K.sposta(0, -1); B.p = .05;
  M.percorso = (dt, g) => { t += g; const k = Math.min(1, t / durata); let i = 0; while (i < PUNTI.length - 2 && k > PUNTI[i + 1][0]) i++; const a = PUNTI[i], b = PUNTI[i + 1], q = THREE.MathUtils.smoothstep((k - a[0]) / (b[0] - a[0]), 0, 1); K.x = a[1] + (b[1] - a[1]) * q; K.z = a[2] + (b[2] - a[2]) * q; B.y = a[3] + (b[3] - a[3]) * q; const n = Math.min(2, k * 3 | 0); if (n !== ip) { ip = n; M.luce.imposta(NOMI[n]); aggiornaBanco(); } if (t > .6) { d.push(g * 1000); passo?.(k); } if (k >= 1) { M.percorso = null; K.sposta(prima[0], prima[1], prima[2]); B.y = prima[3]; B.p = prima[4]; M.luce.imposta(prima[5]); aggiornaBanco(); fine(d); } };
}
function esito(d) {
  const o = [...d].sort((a, b) => a - b), media = d.reduce((a, b) => a + b, 0) / d.length, p99 = o[Math.floor(o.length * .99)] ?? media, fps = 1000 / media, i = M.info, gl = M.renderer.getContext(), ex = gl.getExtension('WEBGL_debug_renderer_info');
  return { fps: Math.round(fps), p99: Math.round(1000 / p99), righe: [`Fluidità media: ${Math.round(fps)} fotogrammi al secondo`, `Nei momenti peggiori (1%): ${Math.round(1000 / p99)}`, `Grafica ${M.livello}, risoluzione ${Math.round(M.renderer.domElement.width)} x ${Math.round(M.renderer.domElement.height)}`, `Triangoli per fotogramma: ${i.triangoli.toLocaleString('it-IT')}; chiamate di disegno: ${i.disegni}`, `Scheda grafica: ${ex ? gl.getParameter(ex.UNMASKED_RENDERER_WEBGL) : 'non dichiarata dal browser'}`] };
}
const P = $('pannello');
$('misura').addEventListener('click', () => {
  if (M.percorso) return; $('banco').inert = true; M.qualita(M.livello);
  percorri(24, k => { $('voce').hidden = false; $('voce').textContent = `Misura in corso: ${Math.round(k * 100)}%`; clearTimeout(timer); }, d => {
    $('voce').hidden = true; $('banco').inert = false; const e = esito(d), g = e.p99 >= 30 ? 'Questo dispositivo regge il livello grafico scelto.' : e.fps >= 30 ? 'La media è sufficiente, ma ci sono rallentamenti visibili. Prova un livello più basso.' : 'Il livello scelto è troppo pesante per questo dispositivo.';
    P.innerHTML = '<h2>Prestazioni</h2><p></p><ul></ul><button data-a="copia">Copia i dati</button> <button data-a="chiudi">Chiudi</button><p role="status"></p>'; P.querySelector('p').textContent = g; for (const r of e.righe) { const li = document.createElement('li'); li.textContent = r; P.querySelector('ul').append(li); }
    M.comandi.attivo = false; P.showModal(); P.onclick = async ev => { const a = ev.target.dataset?.a; if (a === 'chiudi') P.close(); if (a === 'copia') { try { await navigator.clipboard.writeText(e.righe.join('\n')); P.lastChild.textContent = 'Dati copiati.'; } catch { P.lastChild.textContent = 'Il browser non permette la copia: seleziona il testo qui sopra.'; } } };
  });
});
P.addEventListener('close', () => { M.comandi.attivo = true; $('scena').focus({ preventScroll: true }); });

function entra() { M.comandi.attivo = true; $('inizio').classList.add('via'); $('banco').hidden = false; const t = matchMedia('(pointer: coarse)').matches; $('banco').open = !t; $('leva').hidden = $('corri').hidden = !t; $('scena').focus({ preventScroll: true }); }
$('entra').addEventListener('click', entra);
M.qualita(matchMedia('(pointer: coarse)').matches ? 'media' : 'alta', false); aggiornaBanco(); M.luce.imposta('integro', true); M.avvia();
$('stato').textContent = 'Una sola navata, da esplorare: galleria, corridoio nascosto, tre atmosfere.'; $('entra').disabled = false;
globalThis.navata = { M, percorri, esito, entra };   // per le prove
window.claude?.hot?.snapshot?.(() => ({ dentro: M.comandi.attivo, x: K.x, y: K.y, z: K.z, a: B.y, p: M.luce.preset }));
window.claude?.hot?.ready?.(d => { if (d?.dentro) { K.sposta(d.x, d.z, d.y); B.y = d.a; M.luce.imposta(d.p, true); entra(); aggiornaBanco(); } });
