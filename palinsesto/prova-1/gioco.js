// Palinsesto: regole del gioco. Tutto è simulato: nessuna IA reale, nessun dato inviato.
import { THREE, scena, camera, io, vai, ferma, avvia, ciclo, ostacoli, futuro, SOGLIE, sagomaVarco, tela, mat, mesh, scatola, cilindro, liscio, tavolo, texPagina, texAlone, renderer, calmo, qualita, cambiaQualita, leggera } from './scena.js';
import { mergeGeometries } from '../vendor/three/BufferGeometryUtils.js';
import { LACUNE, LETTURE, INDICAZIONI, BIVI, SCRIBA, DOCUMENTI, DOMANDE, ESITI } from './dati.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const doc = id => DOCUMENTI.find(d => d.id === id);
const CARTA = '#b9ae99';   // sotto la soglia del bagliore, così il testo resta leggibile
const FREDDA = '#bcd6ff', CALDA = '#ffd48a', CHIAVE = 'palinsesto-1';

// ---------- Stato ----------
const nuovo = () => ({ letto: false, indicazione: 'neutra', cammino: [], frammenti: false, letti: [], fili: [], accesi: [], rifatta: null, dati: [], scelte: {}, prove: {}, dubbio: '', consegnato: false, visti: [], prima: null, pos: null });
let S = nuovo();
const salva = () => { S.pos = [io.x, io.z, io.y, io.p]; try { localStorage.setItem(CHIAVE, JSON.stringify(S)); } catch { /* senza memoria si gioca lo stesso */ } };

// ---------- Messaggi e pannello ----------
let timer;
function voce(testo, chi = 'Scriba') {
  $('voce').innerHTML = `<b>${chi}</b> ${esc(testo)}`; $('voce').hidden = false;
  clearTimeout(timer); timer = setTimeout(() => $('voce').hidden = true, 4500 + testo.length * 65);
}
const P = $('pannello');
function apri(html, stile = '') {
  P.className = stile; P.innerHTML = html + '<button class="chiudi" data-a="chiudi">Chiudi</button>';
  io.attivo = false; ferma(); if (!P.open) P.showModal(); P.scrollTop = 0; $('azione').hidden = true;
}
P.addEventListener('close', () => { io.attivo = true; ferma(); salva(); $('scena').focus({ preventScroll: true }); });
const azioni = { chiudi: () => P.close() };
P.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) azioni[b.dataset.a]?.(b.dataset.v, b); });
function trasporta(...a) {
  if (P.open) P.close();
  $('buio').classList.add('su');
  setTimeout(() => { vai(...a); precedente = io.z; salva(); $('buio').classList.remove('su'); }, calmo.matches ? 0 : 450);
}

// ---------- Oggetti di scena ----------
const scritta = (disegna, w = 1024, h = 256) => { const t = tela(w, h, disegna); t.needsUpdate = true; return t; };
function acapo(g, testo, x, y, larga, riga) {
  let r = '';
  for (const p of testo.split(' ')) { if (g.measureText(r + p).width > larga && r) { g.fillText(r, x, y); y += riga; r = ''; } r += p + ' '; }
  g.fillText(r, x, y); return y + riga;
}
const F = (px, peso = 400) => `${peso} ${px}px "EB Garamond", Georgia, serif`;
const luminoso = (map, color = '#fff', extra = {}) => new THREE.MeshBasicMaterial({ map, color, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...extra });

const gLeggio = mergeGeometries([cilindro(.05, .06, .95, 0, .5, 0), cilindro(.24, .28, .08, 0, .04, 0), scatola(.62, .05, .5).rotateX(.5).translate(0, 1.02, 0), scatola(.62, .06, .05, 0, .93, .26)]);
function leggio(x, z, ry, pagina = true) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.add(mesh(gLeggio, mat.legno));
  if (pagina) { const f = mesh(new THREE.PlaneGeometry(.42, .5), new THREE.MeshStandardMaterial({ map: texPagina, roughness: .9 }), 0, 1.06, .01); f.rotation.x = -Math.PI / 2 + .5; g.add(f); }
  ostacoli.push([x - .3, x + .3, z - .3, z + .3]); scena.add(g); return g;
}
const alone = (x, y, z, r, c, o = .5) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texAlone, color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false })); s.position.set(x, y, z); s.scale.setScalar(r); scena.add(s); return s; };

// Veli di scrittura che chiudono i varchi
const texVelo = scritta((g, w, h) => {
  g.fillStyle = 'rgba(150,185,245,.30)'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(225,238,255,.85)'; g.font = F(30);
  const t = 'la febbre cominciò dalla fontana la fontana fu chiusa la chiusero con ';
  for (let y = 30, i = 0; y < h; y += 38, i++) g.fillText(t.slice(i * 7 % 40) + t + t, 0, y);
}, 512, 1024);
const veli = SOGLIE.map(z => {
  const g = new THREE.ShapeGeometry(new THREE.Shape(sagomaVarco())), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 4.2 + .5, p.getY(i) / 7);
  const m = mesh(g, luminoso(texVelo), 0, 0, z); m.renderOrder = 3; scena.add(m); return m;
});
const varchi = () => [S.letto, S.frammenti, S.frammenti, S.consegnato];
function aggiornaVarchi() { const v = varchi(); const i = v.indexOf(false); io.limite = i < 0 ? -236 : SOGLIE[i] + 1; }

// ----- 1. Sala dei frammenti: si genera la frase attraversando le parole -----
const ZB = [-28, -39, -50, -61], XB = [-2.6, 0, 2.6], PER_BIVIO = 48;
const porte = [];
const gPorta = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-1, 0], [-1, 1.2], [-1, 2.4], [-.72, 3.1], [0, 3.75], [.72, 3.1], [1, 2.4], [1, 1.2], [1, 0]].map(([x, y]) => new THREE.Vector3(x, y, 0))), 60, .035, 6);
ZB.forEach((z, b) => XB.forEach((x, i) => {
  const arco = mesh(gPorta, new THREE.MeshBasicMaterial({ color: FREDDA, transparent: true }), x, 0, z);
  const luce = mesh(new THREE.PlaneGeometry(3.4, 5), luminoso(texAlone, FREDDA, { blending: THREE.AdditiveBlending }), x, 1.8, z - .05);
  const via = mesh(new THREE.PlaneGeometry(2, 9).rotateX(-Math.PI / 2), luminoso(texAlone, FREDDA, { blending: THREE.AdditiveBlending }), x, .03, z + 3);
  const testo = mesh(new THREE.PlaneGeometry(2.5, .94), luminoso(null), x, 2.05, z + .06); testo.renderOrder = 4;
  scena.add(arco, luce, via, testo); porte.push({ b, i, arco, luce, via, testo });
}));
const probabilita = b => {
  const v = BIVI[LACUNE[b].id], base = v[S.indicazione];
  const s = S.consegnato && S.scelte[LACUNE[b].id]?.lettura; const k = v.voci.indexOf(s === 'almeno' ? 'quarantuno' : s);
  // La versione consegnata entra tra i testi da cui lo Scriba impara
  if (k < 0) return base;
  const q = base.map((n, i) => Math.round((n + (i === k ? 60 : 0)) / 1.6)); q[k] += 100 - q.reduce((a, c) => a + c); return q;
};
const nuvola = new THREE.InstancedMesh(new THREE.PlaneGeometry(.34, .45), new THREE.MeshBasicMaterial({ map: texPagina, color: '#a9bfe8', side: THREE.DoubleSide }), PER_BIVIO * 4);
nuvola.frustumCulled = false; scena.add(nuvola);
const posti = Array.from({ length: PER_BIVIO * 4 }, (_, n) => ({ x: 0, meta: 0, a: n * 2.4, r: .25 + (n * 37 % 100) / 100, h: (n * 61 % 100) / 100 }));
function aggiornaBivi(subito) {
  for (const p of porte) {
    const l = LACUNE[p.b], q = probabilita(p.b)[p.i], parola = LETTURE[BIVI[l.id].voci[p.i]].replace('la lavandaia ', ''), presa = S.cammino[p.b] === p.i;
    p.testo.material.map?.dispose();
    p.testo.material.map = scritta((g, w, h) => {
      g.fillStyle = 'rgba(12,22,44,.74)'; g.beginPath(); g.roundRect(6, 20, w - 12, h - 28, 26); g.fill();
      g.textAlign = 'center'; g.fillStyle = '#fff'; let px = 124; g.font = F(px, 500);
      while (g.measureText(parola).width > w - 40) g.font = F(px -= 6, 500);
      g.font = F(px, 500); g.fillText(parola, w / 2, 148); g.font = F(84); g.fillText(`${q}%`, w / 2, 262);
    }, 820, 310);
    p.testo.material.needsUpdate = true;
    const c = presa ? CALDA : FREDDA; for (const m of [p.arco, p.luce, p.via]) m.material.color.set(c);
    p.arco.material.color.multiplyScalar(.6 + q / 45); p.arco.material.opacity = .35 + Math.min(.65, q / 60);
    p.luce.material.opacity = .06 + q / 130; p.via.material.opacity = .05 + q / 110;
  }
  for (let b = 0; b < 4; b++) {
    const q = probabilita(b); let n = 0;
    q.forEach((v, i) => { const fin = i === 2 ? PER_BIVIO : Math.min(PER_BIVIO, n + Math.max(1, Math.round(v * PER_BIVIO / 100))); for (; n < fin; n++) { const o = posti[b * PER_BIVIO + n]; o.meta = XB[i]; if (subito) o.x = o.meta; } });
  }
}
const O = new THREE.Object3D();
ciclo.push((t, dt) => {
  nuvola.visible = io.z > -90; if (!nuvola.visible) return;
  posti.forEach((p, n) => {
    p.x += (p.meta - p.x) * Math.min(1, dt * 1.8);
    const z = ZB[Math.floor(n / PER_BIVIO)], a = p.a + t * .16;
    O.position.set(p.x + Math.cos(a) * p.r, 4.4 + p.h * 3.4 + Math.sin(t * .5 + p.a) * .12, z + Math.sin(a) * p.r);
    O.rotation.set(Math.sin(p.a + t * .3) * .5, a, Math.cos(p.a * 2 + t * .2) * .4); O.updateMatrix(); nuvola.setMatrixAt(n, O.matrix);
  });
  nuvola.instanceMatrix.needsUpdate = true;
});
leggio(1.5, -18.5, -.5); alone(1.5, 1.4, -18.5, 1.8, FREDDA);

let precedente = 0;
function riga() {
  const mostra = io.attivo && io.z < -15 && io.z > -74 && !P.open;
  $('riga').hidden = !mostra; if (!mostra) return;
  const n = S.cammino.length, l = LACUNE[Math.min(n, 3)];
  $('riga').textContent = LACUNE.slice(0, n).map((a, i) => `${a.prima} ${LETTURE[BIVI[a.id].voci[S.cammino[i]]]}.`).join(' ') + (n < 4 ? ` ${l.prima}…` : '');
}
function attraversa() {
  const z = io.z;
  ZB.forEach((fz, b) => {
    if (precedente > fz && z <= fz) {
      let i = 0; XB.forEach((x, k) => { if (Math.abs(x - io.x) < Math.abs(XB[i] - io.x)) i = k; });
      S.cammino.length = Math.min(S.cammino.length, b);
      if (S.cammino.length === b) S.cammino.push(i);
      const q = probabilita(b), max = q.indexOf(Math.max(...q));
      aggiornaBivi();
      if (b < 3) voce(i === max ? 'Hai seguito la luce più forte. È quello che faccio quasi sempre anch’io.' : `Possibile, ma raro: ${q[i]} su cento. Il testo resta corretto comunque.`);
      else {
        const primo = !S.frammenti; S.frammenti = true; aggiornaVarchi(); salva();
        voce(primo ? 'Il registro è completo. La luce dice quanto una parola è probabile qui. Non dice se è vera.' : 'Un’altra versione completa, scorrevole quanto la prima.');
      }
    } else if (precedente <= fz && z > fz && S.cammino.length > b) { S.cammino.length = b; aggiornaBivi(); }
  });
  precedente = z;
}

// ----- 2. Archivio delle fonti: ogni testo ha un filo che porta alla sua origine -----
leggio(-2.2, -79, .5, false); alone(-2.2, 1.5, -79, 1.9, FREDDA, .7);
const fogli = {};
for (const d of DOCUMENTI) {
  leggio(d.x, d.z, d.x > 0 ? -.75 : .75, false);
  const t = scritta((g, w, h) => {
    g.fillStyle = '#f7ecd0'; g.fillRect(0, 0, w, h); g.fillStyle = '#7b2f1c'; g.font = F(46, 500);
    let y = acapo(g, d.titolo, 40, 80, w - 80, 50); g.fillStyle = '#6b5a45'; g.font = F(27); y = acapo(g, d.data, 40, y + 4, w - 80, 32);
    g.fillStyle = '#2f2519'; g.font = F(33); for (const p of d.testo) y = acapo(g, p, 40, y + 24, w - 80, 41);
  }, 600, 800);
  const m = mesh(new THREE.PlaneGeometry(1.05, 1.4), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, color: '#968d7c' }), d.x, 2.05, d.z, d.x > 0 ? -.75 : .75);
  scena.add(m); fogli[d.id] = { m, a: alone(d.x, 2.05, d.z - .1, 3.4, CALDA, 0) };
}
const fili = {};
function tiraFilo(d) {
  if (fili[d.id] || !d.da) return;
  const a = new THREE.Vector3(d.x, 2.8, d.z), scr = d.da === 'scriba', o = doc(d.da), b = scr ? new THREE.Vector3(0, 3.4, -66) : new THREE.Vector3(o.x, 2.8, o.z);
  const c = a.clone().lerp(b, .5); c.y += 2.2;
  fili[d.id] = mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, c, b), 50, .022, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(scr ? '#8fbaff' : '#ffb347').multiplyScalar(1.8) }));
  scena.add(fili[d.id]);
}

// ----- 3. Sala delle decisioni: quattro lacune sospese -----
const POSTO = { fontana: [-2.6, -154], chiusura: [2.6, -159], morti: [-2.6, -164], avviso: [2.6, -169] };
const grandi = {};
for (const l of LACUNE) {
  const [x, z] = POSTO[l.id], m = mesh(new THREE.PlaneGeometry(1.9, 1.35), luminoso(null, CARTA, { depthWrite: true }), x, 2.1, z, x > 0 ? -.7 : .7);
  scena.add(m); grandi[l.id] = m; ostacoli.push([x - .4, x + .4, z - .4, z + .4]);
}
function origine(id) {
  const s = S.scelte[id]; return !s ? 'aperta' : s.lettura === 'lacuna' ? 'lacuna' : s.da;
}
function aggiornaGrandi() {
  for (const l of LACUNE) {
    const o = origine(l.id), s = S.scelte[l.id], freddo = o === 'scriba' || o === 'rifatta', m = grandi[l.id];
    m.material.map?.dispose();
    m.material.map = scritta((g, w, h) => {
      g.fillStyle = freddo ? 'rgba(196,218,255,.82)' : '#f6e7c4'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#2d2418'; g.font = F(50); const y = acapo(g, l.prima, 50, 110, w - 100, 58);
      if (s && o !== 'lacuna') { g.fillStyle = freddo ? '#1c3f86' : '#8a3210'; g.font = F(68, 500); acapo(g, LETTURE[s.lettura], 50, y + 50, w - 100, 72); }
      else { g.fillStyle = '#1d140c'; g.beginPath(); g.ellipse(w / 2, y + 100, 270, 74, .03, 0, 7); g.fill(); if (o === 'lacuna') { g.fillStyle = '#f6e7c4'; g.font = F(44); g.textAlign = 'center'; g.fillText('lacuna dichiarata', w / 2, y + 114); } }
    }, 760, 540);
    m.material.needsUpdate = true;
  }
}
{ const t = tavolo(2, 1); t.position.set(0, 0, -174); scena.add(t); ostacoli.push([-1.15, 1.15, -174.65, -173.35]); alone(0, 1.5, -174, 2.6, FREDDA, .8); }
leggio(2.3, -179.5, -.4); alone(2.3, 1.4, -179.5, 1.8, CALDA);

// ----- 4. Vent'anni dopo -----
const ZE = { fontana: [-2.5, -193], chiusura: [2.5, -202], morti: [-2.5, -211], avviso: [2.5, -220] };
const esiti = {};
for (const l of LACUNE) { const [x, z] = ZE[l.id], m = mesh(new THREE.PlaneGeometry(1.7, 2.25), luminoso(null, CARTA, { depthWrite: true }), x, 2.15, z, x > 0 ? -.7 : .7); scena.add(m); esiti[l.id] = m; }
const vetrata = mesh(new THREE.ShapeGeometry(new THREE.Shape(sagomaVarco())).scale(1.5, 1.5, 1), luminoso(null, CARTA, { depthWrite: true }), 0, 1.2, -241); scena.add(vetrata);
{ const p = vetrata.geometry.attributes.position, uv = vetrata.geometry.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 6.3 + .5, p.getY(i) / 10.1); }
leggio(0, -231, 0); alone(0, 1.5, -231, 2.2, CALDA);
function aggiornaDopo() {
  if (!S.consegnato) return;
  const conFonte = LACUNE.filter(l => ['fonti', 'lacuna'].includes(origine(l.id)) || S.prove[l.id]?.length).length;
  futuro(conFonte / 4);
  for (const l of LACUNE) {
    const [t, x] = ESITI[l.id][S.scelte[l.id].lettura];
    esiti[l.id].material.map?.dispose();
    esiti[l.id].material.map = scritta((g, w, h) => { g.fillStyle = '#f7ecd0'; g.fillRect(0, 0, w, h); g.fillStyle = '#7b2f1c'; g.font = F(58, 500); const y = acapo(g, t, 46, 92, w - 92, 60); g.fillStyle = '#2f2519'; g.font = F(37); acapo(g, x, 46, y + 26, w - 92, 47); }, 660, 874);
    esiti[l.id].material.needsUpdate = true;
  }
  const nome = { bassi: ['Antonio Bassi', 'medico'], caterina: ['Caterina Orso', 'lavandaia'], lacuna: ['', ''] }[S.scelte.avviso.lettura];
  vetrata.material.map?.dispose();
  vetrata.material.map = scritta((g, w, h) => {
    const c = ['#c9452c', '#e09a35', '#3556a8', '#f0dca6', '#3c7d57', '#7a3a6c'];
    for (let y = 0, n = 0; y < h; y += 64) for (let x = 0; x < w; x += 64, n++) { g.fillStyle = c[(n * 7 + (y / 64) * 3) % 6]; g.fillRect(x + 2, y + 2, 60, 60); }
    g.fillStyle = '#f8ecc9'; g.fillRect(50, h * .42, w - 100, 250); g.strokeStyle = '#231a14'; g.lineWidth = 8; g.strokeRect(50, h * .42, w - 100, 250);
    g.fillStyle = '#231a14'; g.textAlign = 'center'; g.font = F(82, 500); g.fillText(nome[0], w / 2, h * .42 + 120); g.font = F(54); g.fillText(nome[1], w / 2, h * .42 + 195);
  }, 640, 1024);
  vetrata.material.needsUpdate = true;
}

// ---------- Pannelli ----------
const mancante = '<span class="buco">illeggibile</span>';
const registro = f => `<p class="registro">${LACUNE.map(l => `${l.prima} ${f(l)}.`).join(' ')}</p>`;
function pManoscritto() {
  apri(`<h2>Registro di Agnese Corvi, speziale</h2><p class="data">Montelago, 1743. Quattro righe bruciate da una candela.</p>${registro(() => mancante)}
  <p>Il Comune ha chiesto questo registro. Tu sei l’archivista: devi consegnarne una versione.</p>
  <p>Nella biblioteca lavora lo Scriba, un sistema che completa i testi. Da qualche tempo le sue pagine e quelle antiche stanno sugli stessi scaffali, e nessuno sa più distinguerle.</p>
  <button class="primo" data-a="inizia">Comincia l’indagine</button>`);
}
azioni.inizia = () => { S.letto = true; aggiornaVarchi(); P.close(); voce('Posso completarlo. Vieni a vedere come faccio.'); };

function pIndicazione() {
  apri(`<h2>Dai un’indicazione allo Scriba</h2><p>Cambia la frase di partenza e guarda le pagine sopra gli archi: si spostano verso le parole che diventano più probabili.</p>
  <div class="scelte">${INDICAZIONI.map(i => `<button data-a="indicazione" data-v="${i.id}" aria-pressed="${S.indicazione === i.id}">${i.testo}</button>`).join('')}</div>`, 'freddo');
}
azioni.indicazione = v => { S.indicazione = v; aggiornaBivi(); P.close(); voce('Ricomincio da questa indicazione. Gli archi sono cambiati.'); };

function pScriba() {
  apri(`<h2>Chiedi allo Scriba</h2><div class="scelte">${DOMANDE.map((d, i) => `<button data-a="domanda" data-v="${i}">${d.t}</button>`).join('')}</div><p id="risposta" class="risposta" role="status"></p>`, 'freddo');
}
azioni.domanda = v => { const d = DOMANDE[v]; $('risposta').textContent = d.r; if (d.accende) { S.accesi = d.accende; aggiornaFogli(); } };

function aggiornaFogli() { for (const d of DOCUMENTI) { fogli[d.id].a.material.opacity = S.accesi.includes(d.id) ? .55 : 0; fogli[d.id].m.material.color.set(S.letti.includes(d.id) ? CARTA : '#968d7c'); } }
function pDocumento(d) {
  if (!S.letti.includes(d.id)) S.letti.push(d.id); aggiornaFogli();
  const visto = S.fili.includes(d.id);
  apri(`<h2>${d.titolo}</h2><p class="data">${d.data}</p>${d.testo.map(t => `<p class="fonte">${t}</p>`).join('')}
  ${visto ? `<p class="filo">${d.filo}</p>` : `<button class="primo" data-a="filo" data-v="${d.id}">Cerca da dove viene</button>`}`);
}
azioni.filo = v => { const d = doc(v); S.fili.push(v); tiraFilo(d); if (d.da) { P.close(); voce(d.filo, 'Filo'); } else pDocumento(d); };

const radici = l => { const r = id => { const d = doc(id); return d.da && d.da !== 'scriba' ? r(d.da) : id === 'voce' ? 'memoria' : id; }; return new Set(l.map(r)); };
const chi = o => ({ scriba: 'versione dello Scriba', rifatta: 'nuova elaborazione dello Scriba', fonti: 'integrazione dalle fonti', lacuna: 'incertezza dichiarata' }[o]);
function pLacuna(l) {
  const s = S.scelte[l.id], lette = S.letti.map(doc), dalle = [...new Set(lette.map(d => d.dice[l.id]).filter(Boolean))];
  const op = [['scriba', SCRIBA[l.id], 'Accetto la versione dello Scriba'], ...(S.rifatta ? [['rifatta', S.rifatta[l.id], 'Accetto la nuova elaborazione dello Scriba']] : []), ...dalle.map(x => ['fonti', x, 'Integro io, dalle fonti lette']), ['lacuna', 'lacuna', 'Lascio la lacuna e dichiaro l’incertezza']];
  const prove = S.prove[l.id] ?? [];
  apri(`<h2>${l.chiave}</h2><p class="registro">${l.prima} ${s ? `<b>${LETTURE[s.lettura]}</b>` : mancante}.</p>
  <div class="scelte">${op.map(([da, x, t]) => `<button data-a="scegli" data-v="${l.id}|${da}|${x}" aria-pressed="${s?.da === da && s?.lettura === x}"><small>${t}</small>${x === 'lacuna' ? '' : LETTURE[x]}</button>`).join('')}</div>
  ${lette.length ? `<h3>Su quali documenti ti basi?</h3><div class="prove">${lette.map(d => `<button data-a="prova" data-v="${l.id}|${d.id}" aria-pressed="${prove.includes(d.id)}">${d.titolo}</button>`).join('')}</div>` : '<p>Non hai ancora letto documenti. L’archivio è alle tue spalle, oltre l’arco.</p>'}`);
}
azioni.scegli = v => { const [l, da, lettura] = v.split('|'); S.scelte[l] = { da, lettura }; aggiornaGrandi(); ripeti(() => pLacuna(LACUNE.find(x => x.id === l)), v); };
azioni.prova = v => { const [l, d] = v.split('|'), p = S.prove[l] ??= []; p.includes(d) ? p.splice(p.indexOf(d), 1) : p.push(d); ripeti(() => pLacuna(LACUNE.find(x => x.id === l)), v); };
function ripeti(f, v) { const y = P.scrollTop; f(); P.scrollTop = y; P.querySelector(`[data-v="${CSS.escape(v)}"]`)?.focus({ preventScroll: true }); }

function pRifai() {
  const l = S.letti.map(doc);
  apri(`<h2>Chiedi una nuova elaborazione</h2>${l.length ? `<p>Scegli quali documenti dare allo Scriba. Lavorerà solo su quelli.</p><div class="prove">${l.map(d => `<button data-a="dato" data-v="${d.id}" aria-pressed="${S.dati.includes(d.id)}">${d.titolo}</button>`).join('')}</div>
  <button class="primo" data-a="rifai" ${S.dati.length ? '' : 'disabled'}>Elabora</button>` : '<p>Non hai ancora letto documenti da dargli. L’archivio è alle tue spalle.</p>'}
  ${S.rifatta ? `<h3>Ultima elaborazione</h3>${registro(x => `<b>${LETTURE[S.rifatta[x.id]]}</b>`)}` : ''}`, 'freddo');
}
azioni.dato = v => { S.dati.includes(v) ? S.dati.splice(S.dati.indexOf(v), 1) : S.dati.push(v); ripeti(pRifai, v); };
export function elabora(dati) {
  const r = {};
  for (const l of LACUNE) {
    const c = {};
    // Conta le occorrenze, senza chiedersi se i testi dipendono l'uno dall'altro. E toglie le cautele.
    for (const id of dati) { let x = doc(id).dice[l.id]; if (x === 'almeno') x = 'quarantuno'; if (x) c[x] = (c[x] ?? 0) + 1; }
    r[l.id] = Object.keys(c).sort((a, b) => c[b] - c[a] || (b === SCRIBA[l.id]) - (a === SCRIBA[l.id]))[0] ?? SCRIBA[l.id];
  }
  return r;
}
azioni.rifai = () => { S.rifatta = elabora(S.dati); pRifai(); P.scrollTop = P.scrollHeight; voce('Fatto. Dove i documenti tacciono, ho completato io.'); };

function pConsegna() {
  const manca = LACUNE.filter(l => !S.scelte[l.id]);
  if (S.consegnato) return apri('<h2>Registro consegnato</h2><p>L’arco in fondo è aperto. Oltre, sono passati vent’anni.</p>');
  apri(`<h2>Consegna il registro</h2>${registro(l => S.scelte[l.id] ? `<b>${LETTURE[S.scelte[l.id].lettura]}</b>` : mancante)}
  ${manca.length ? `<p>Devi ancora decidere: ${manca.map(l => l.chiave.toLowerCase()).join(', ')}. Le pagine sospese sono in questa sala.</p>` : `<label for="dubbio">Di quale scelta sei meno sicuro, e perché?</label><textarea id="dubbio" rows="3" maxlength="600">${esc(S.dubbio)}</textarea>
  <p>Questa versione entrerà nell’archivio. La leggeranno le persone, e anche lo Scriba.</p><button class="primo" data-a="consegna">Consegna</button>`}`);
}
P.addEventListener('input', e => { if (e.target.id === 'dubbio') S.dubbio = e.target.value; });
azioni.consegna = () => {
  S.consegnato = true; S.visti = []; aggiornaVarchi(); aggiornaDopo(); aggiornaBivi(true); P.close();
  voce('Il tuo registro è tra i testi da cui imparo. Le mie prossime pagine cominceranno da qui.');
};

const cambi = () => LACUNE.map((l, b) => { const s = S.scelte[l.id].lettura, v = BIVI[l.id], k = v.voci.indexOf(s === 'almeno' ? 'quarantuno' : s); return k < 0 ? '' : `<li>«${LETTURE[v.voci[k]]}»: prima ${v[S.indicazione][k]}%, ora ${probabilita(b)[k]}%</li>`; }).join('');
function provaDetta(id, prove = S.prove) {
  const p = prove[id] ?? []; if (!p.length) return 'nessun documento indicato';
  const r = radici(p).size; return `${p.length} ${p.length > 1 ? 'documenti' : 'documento'}, ${r} ${r > 1 ? 'origini indipendenti' : 'sola origine'}`;
}
function pEsito(l) { if (!S.visti.includes(l.id)) S.visti.push(l.id); const [t, x] = ESITI[l.id][S.scelte[l.id].lettura]; apri(`<h2>${t}</h2><p class="data">Vent’anni dopo</p><p class="fonte">${x}</p><p class="filo">Nel registro avevi consegnato: «${LETTURE[S.scelte[l.id].lettura]}», ${chi(origine(l.id))}. Ti basavi su: ${provaDetta(l.id)}.</p>`); }
function pFine() {
  const p = S.prima;
  apri(`<h2>Il registro, vent’anni dopo</h2>${registro(l => `<b>${LETTURE[S.scelte[l.id].lettura]}</b>`)}
  ${cambi() ? `<h3>Che cosa scrive ora lo Scriba</h3><ul>${cambi()}</ul>` : ''}
  <h3>Le tue decisioni</h3><ul>${LACUNE.map(l => `<li><b>${l.chiave}</b>: «${LETTURE[S.scelte[l.id].lettura]}», ${chi(origine(l.id))}, ${provaDetta(l.id)}${p && p.scelte[l.id].lettura !== S.scelte[l.id].lettura ? `. La prima volta: «${LETTURE[p.scelte[l.id].lettura]}», con questo esito: ${ESITI[l.id][p.scelte[l.id].lettura][0].toLowerCase()}` : ''}</li>`).join('')}</ul>
  <button class="primo" data-a="rivedi">Torna indietro e cambia una decisione</button> <button data-a="copia">Copia il diario</button><p id="copiato" role="status"></p>
  <h3>Da discutere insieme</h3><ol><li>Quattro testi dicevano la stessa cosa. Perché non bastava?</li><li>In quale punto lo Scriba ti è stato utile, e come lo hai capito?</li><li>Quando una lacuna dichiarata è una buona risposta, e quando è una rinuncia?</li></ol>
  <p class="data">Montelago, le persone e i documenti sono inventati. Lo Scriba è una simulazione scritta a mano: un modello linguistico reale non conta pagine, calcola probabilità con miliardi di parametri appresi dai testi. In comune hanno il punto decisivo: probabile non significa vero.</p>`);
}
azioni.rivedi = () => { S.prima = { scelte: structuredClone(S.scelte), prove: structuredClone(S.prove) }; S.consegnato = false; aggiornaVarchi(); aggiornaBivi(true); trasporta(0, -150.5); voce('Il registro è di nuovo aperto.'); };
const diario = () => ['PALINSESTO, diario delle decisioni', '', ...LACUNE.map(l => `${l.chiave}: ${LETTURE[S.scelte[l.id].lettura]} (${chi(origine(l.id))}).\n  Documenti: ${(S.prove[l.id] ?? []).map(d => doc(d).titolo).join('; ') || 'nessuno'}.\n  Esito: ${ESITI[l.id][S.scelte[l.id].lettura][0]}.${S.prima ? `\n  Prima versione: ${LETTURE[S.prima.scelte[l.id].lettura]}.` : ''}`), '', `La scelta meno sicura: ${S.dubbio || 'non indicata'}`, `Documenti letti: ${S.letti.length} su ${DOCUMENTI.length}. Origini cercate: ${S.fili.length}.`].join('\n');
azioni.copia = async () => { try { await navigator.clipboard.writeText(diario()); $('copiato').textContent = 'Diario copiato: puoi incollarlo in un documento.'; } catch { $('copiato').innerHTML = `Copia il testo da qui:<textarea rows="8" readonly aria-label="Diario">${esc(diario())}</textarea>`; } };

function pTaccuino() {
  apri(`<h2>Taccuino</h2>${S.letti.length ? '' : '<p>Qui restano i documenti che leggi e le loro origini.</p>'}
  ${S.letti.map(doc).map(d => `<details><summary>${d.titolo}</summary><p class="data">${d.data}</p>${d.testo.map(t => `<p>${t}</p>`).join('')}<p class="filo">${S.fili.includes(d.id) ? d.filo : 'Origine non ancora cercata.'}</p></details>`).join('')}
  <h3>Vai a</h3><div class="prove"><button data-a="luogo" data-v="0">Scrittoio</button>${S.letto ? '<button data-a="luogo" data-v="1">Sala dei frammenti</button>' : ''}${S.frammenti ? '<button data-a="luogo" data-v="2">Archivio delle fonti</button><button data-a="luogo" data-v="3">Sala delle decisioni</button>' : ''}${S.consegnato ? '<button data-a="luogo" data-v="4">Vent’anni dopo</button>' : ''}</div>
  <h3>Impostazioni</h3><div class="prove"><button data-a="grafica" aria-pressed="${leggera}">Grafica leggera</button><button data-a="azzera">Ricomincia da capo</button></div>
  <p class="data">Frecce o WASD per camminare, trascina o usa Q ed E per guardarti intorno, Invio per esaminare, T per il taccuino.</p>`);
}
azioni.luogo = v => trasporta(...[[0, -1.9, 0, -.3], [0, -15.5], [0, -77.5], [0, -149.5], [0, -186]][v]);
azioni.grafica = (_, b) => { cambiaQualita(); b.setAttribute('aria-pressed', leggera); };
azioni.azzera = (_, b) => { if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Confermi? Perdi i progressi'; return; } S = nuovo(); for (const f in fili) { scena.remove(fili[f]); delete fili[f]; } tutto(); trasporta(0, -1.9, 0, -.3); };

// ---------- Che cosa si può esaminare ----------
const COSE = [
  { x: 0, z: -3.6, r: 2.6, t: 'Esamina il registro bruciato', f: pManoscritto },
  { x: 1.5, z: -18.5, r: 2.6, t: 'Cambia l’indicazione allo Scriba', f: pIndicazione },
  { x: -2.2, z: -79, r: 2.4, t: 'Chiedi allo Scriba', f: pScriba },
  ...DOCUMENTI.map(d => ({ x: d.x, z: d.z, r: 3, t: `Leggi: ${d.titolo}`, f: () => pDocumento(d) })),
  ...LACUNE.map(l => ({ x: POSTO[l.id][0], z: POSTO[l.id][1], r: 3, t: `Decidi: ${l.chiave.toLowerCase()}`, f: () => pLacuna(l) })),
  { x: 0, z: -174, r: 2.6, t: 'Chiedi una nuova elaborazione', f: pRifai },
  { x: 2.3, z: -179.5, r: 2.4, t: 'Consegna il registro', f: pConsegna },
  ...LACUNE.map(l => ({ x: ZE[l.id][0], z: ZE[l.id][1], r: 3.2, t: 'Leggi che cosa è accaduto', f: () => pEsito(l) })),
  { x: 0, z: -231, r: 3, t: 'Rileggi il registro', f: pFine },
];
let vicina = null;
function cerca() {
  let m = null, md = 9;
  if (io.attivo) for (const c of COSE) {
    const dx = c.x - io.x, dz = c.z - io.z, d = Math.hypot(dx, dz);
    if (d < c.r && d < md && (dx * -Math.sin(io.y) + dz * -Math.cos(io.y)) / d > .25) { m = c; md = d; }
  }
  if (m !== vicina) { vicina = m; $('azione').hidden = !m; if (m) $('azione').textContent = m.t; }
  else if (m && $('azione').hidden && io.attivo) $('azione').hidden = false;
}
$('azione').addEventListener('click', () => vicina?.f());
addEventListener('keydown', e => {
  if (!io.attivo || e.repeat || e.target.closest?.('button')) return;
  if (e.key === 'Enter' && vicina) { e.preventDefault(); vicina.f(); } else if (e.key.toLowerCase() === 't') { e.preventDefault(); pTaccuino(); }
});
$('taccuino').addEventListener('click', pTaccuino);

const obiettivo = () => !S.letto ? 'Esamina il registro sullo scrittoio.'
  : io.z > -74 && !S.frammenti ? 'Attraversa gli archi: ogni parola che scegli completa il registro.'
  : S.consegnato ? (io.z > -183 ? 'Oltre l’ultimo arco sono passati vent’anni.' : 'Scopri che cosa ha prodotto il tuo registro.')
  : io.z > -74 ? 'La versione è completa. Oltre l’arco puoi verificarla.'
  : io.z > -147 ? `Confronta i documenti e cerca da dove vengono. Letti: ${S.letti.length}.`
  : `Decidi che cosa entra nell’archivio. Decise: ${Object.keys(S.scelte).length} su 4.`;
let ob = '', secondo = 0;
ciclo.push((t, dt) => {
  const v = varchi();
  veli.forEach((m, i) => { const o = m.material; o.opacity += ((v[i] ? 0 : .85) - o.opacity) * Math.min(1, dt * 1.5); m.visible = o.opacity > .02; });
  if (!io.entrato) return;
  attraversa(); riga(); cerca();
  for (const p of porte) { const d = io.z - ZB[p.b]; p.testo.visible = d > -2 && d < 12; }
  const n = obiettivo(); if (n !== ob) $('obiettivo').textContent = ob = n;
  for (const l of LACUNE) esiti[l.id].visible = S.consegnato; vetrata.visible = S.consegnato;
  if ((secondo += dt) > 4 && io.attivo) { secondo = 0; salva(); }
});

// ---------- Avvio ----------
function tutto() { aggiornaVarchi(); aggiornaBivi(true); aggiornaFogli(); aggiornaGrandi(); aggiornaDopo(); S.fili.forEach(f => tiraFilo(doc(f))); }
function entra(riprendi) {
  if (riprendi && S.pos) vai(...S.pos); else { S = nuovo(); vai(0, -1.9, 0, -.3); }
  tutto(); precedente = io.z; io.attivo = io.entrato = true;
  $('inizio').classList.add('via'); $('obiettivo').hidden = $('taccuino').hidden = false; $('leva').hidden = !matchMedia('(pointer: coarse)').matches;
  $('scena').focus({ preventScroll: true });
}
await Promise.all([document.fonts.load('400 40px "EB Garamond"'), document.fonts.load('500 40px "EB Garamond"')]).catch(() => {});
let ripresa = false;
const carica = d => { if (d && Array.isArray(d.letti) && d.scelte && d.pos) { S = { ...nuovo(), ...d }; return true; } return false; };
try { ripresa = carica(JSON.parse(localStorage.getItem(CHIAVE))) && S.letto; } catch { /* nessun salvataggio */ }
if (!ripresa) S = nuovo();
tutto(); avvia();
$('stato').textContent = 'Un registro del 1743 ha quattro righe illeggibili. Una macchina sa completarle.';
$('entra').disabled = false; $('riprendi').hidden = !ripresa; if (ripresa) $('entra').textContent = 'Nuova partita';
$('entra').addEventListener('click', () => entra(false)); $('riprendi').addEventListener('click', () => entra(true));
globalThis.palinsesto = { io, vai, renderer, elabora, get S() { return S; } };   // per le prove
window.claude?.hot?.snapshot?.(() => { salva(); return { S: JSON.parse(JSON.stringify(S)), dentro: !!io.entrato }; });
window.claude?.hot?.ready?.(d => { if (d?.dentro && carica(d.S)) entra(true); });
