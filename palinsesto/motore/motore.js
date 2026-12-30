// Motore ambientale di Palinsesto. Unisce i moduli e offre ai livelli una sola interfaccia:
// scena, luce.imposta(preset), braccio.narra(...), corpo, qualita(livello), ogni(funzione).
// Non contiene regole di gioco, personaggi o testi.
import * as THREE from 'three';
import { creaLuce, PRESET } from './luce.js';
import { creaParticelle, uP } from './particelle.js';
import { creaPost } from './post.js';
import { creaComandi } from './comandi.js';
import { Braccio } from './camera.js';
import { Corpo, passoFisico, urto } from './fisica.js';
import { gruppiLibri } from './architettura.js';

export const LIVELLI = {
  alta: { px: 1.5, ombre: 2048, ao: true, msaa: 4, part: 1, lod: 30, post: true },
  media: { px: 1, ombre: 1024, ao: false, msaa: 2, part: .6, lod: 16, post: true },
  leggera: { px: .85, ombre: 0, ao: false, msaa: 0, part: .3, lod: 0, post: false },
};
export function creaMotore(tela, leva, costruisci) {
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new THREE.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' }); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.info.autoReset = false;
  const scena = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, .08, 160), luce = creaLuce(scena, renderer), braccio = new Braccio(camera), corpo = new Corpo(0, 0), comandi = creaComandi(tela, leva, braccio);
  const mondo = costruisci({ scena, luce, corpo }), part = creaParticelle(scena), post = creaPost(renderer, scena, camera), ogni = [], foc = new THREE.Vector3(0, 7, -40), pos = new THREE.Vector3();
  let livello = 'alta', scala = 1, tempo = 0, ultimo = 0, automatico = true; const storia = [];
  const m = {
    renderer, scena, camera, luce, braccio, corpo, comandi, mondo, foc, ogni, calmo, urto, PRESET, percorso: null,
    get livello() { return livello; }, get scala() { return scala; }, get info() { return { triangoli: renderer.info.render.triangles, disegni: renderer.info.render.calls }; },
    qualita(l, scelta = true) { livello = l; if (scelta) automatico = false; const q = LIVELLI[l]; scala = 1; luce.ombre(q.ombre); post.scatto.ao = q.ao; if (post.scatto.rt.samples !== q.msaa) { post.scatto.rt.samples = q.msaa; post.scatto.rt.dispose(); } part.densita(q.part); m.misura(); },
    misura() { const w = innerWidth, h = innerHeight, r = Math.min(LIVELLI[livello].px, devicePixelRatio) * scala; renderer.setPixelRatio(r); renderer.setSize(w, h, false); post.composer.setPixelRatio(r); post.composer.setSize(w, h); braccio.misura(w, h); uP.uH.value = h * r; },
    avvia() { renderer.setAnimationLoop(m.passo); },
    passo(ora = performance.now()) {
      const grezzo = Math.min(1, (ora - ultimo) / 1000 || 0), dt = Math.min(.05, grezzo); ultimo = ora; if (!calmo.matches) tempo += dt; renderer.info.reset();
      const v = m.percorso ? { dx: 0, dz: 0 } : comandi.attivo ? comandi.leggi(dt) : { dx: 0, dz: 0 };
      if (m.percorso) m.percorso(dt, grezzo); else corpo.muovi(dt, v.dx, v.dz, v.corri);
      passoFisico(dt, corpo.x, corpo.y, corpo.z, corpo.vx, corpo.vz); pos.set(corpo.x, corpo.y + 1.1, corpo.z);
      const ripresa = braccio.segui(dt, corpo, calmo.matches); for (const f of ogni) f(tempo, dt); luce.aggiorna(dt, tempo, pos, foc);
      uP.uT.value = tempo; uP.uCam.value.copy(camera.position); post.scatto.fuoco = ripresa.fuoco; post.scatto.distanza = ripresa.distanza; post.colore.uT.value = calmo.matches ? 0 : tempo % 7; post.colore.uFreddo.value = luce.stato.freddo;
      const lod = LIVELLI[livello].lod; for (const g of gruppiLibri) { const vicino = Math.abs(g.z - camera.position.z) < lod + 6; g.vicino.visible = vicino; g.lontano.visible = !vicino; }
      LIVELLI[livello].post ? post.composer.render(dt) : renderer.render(scena, camera);
      if (automatico && comandi.attivo && !document.hidden) regola(grezzo);
    },
  };
  // Adattamento: prima riduce la risoluzione, poi il livello grafico
  function regola(d) { storia.push(d); if (storia.length < 70) return; const med = storia.sort((a, b) => a - b)[35]; storia.length = 0; if (med > .024) { if (scala > .72) { scala -= .14; m.misura(); } else if (livello !== 'leggera') m.qualita(livello === 'alta' ? 'media' : 'leggera', false); } else if (med < .0125 && scala < 1) { scala = Math.min(1, scala + .07); m.misura(); } }
  addEventListener('resize', m.misura); return m;
}
