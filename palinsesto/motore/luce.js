// Illuminazione: sole con ombre dalle vetrate, luci pratiche, componente indiretta minima e tre preset.
import * as THREE from 'three';
import { mat, uPav, uAlt, texAlone } from './materiali.js';
import { uP } from './particelle.js';

const C = h => new THREE.Color(h);
// vetro: colore delle vetrate; sole: luce diretta; indiretta: quanto si vede nelle ombre; lampade: applique e candele
export const PRESET = {
  integro: { nome: 'Archivio integro', nebbia: C('#3a2415'), dens: .013, vetro: C('#ffb84a'), sole: C('#ffc182'), forza: 7, cielo: C('#d3ae8a'), indiretta: .72, raggio: C('#ff9d48'), ragg: .13, macchia: 5.5, fondo: C('#ffcf8a'), lampade: 1, freddo: 0, anom: 0, loc: 0, pagine: 0, espos: 1.05 },
  alterato: { nome: 'Archivio alterato', nebbia: C('#1c2a44'), dens: .017, vetro: C('#bcd4ff'), sole: C('#b9d0ff'), forza: 5, cielo: C('#7f9ad0'), indiretta: .75, raggio: C('#9dbcff'), ragg: .11, macchia: 4, fondo: C('#a9c8ff'), lampade: .35, freddo: .85, anom: .62, loc: 0, pagine: .75, espos: 1.05 },
  presenza: { nome: 'Presenza antagonista', nebbia: C('#070a14'), dens: .024, vetro: C('#6f93dd'), sole: C('#dfeaff'), forza: 9, cielo: C('#43527c'), indiretta: .24, raggio: C('#a9c6ff'), ragg: .20, macchia: 5, fondo: C('#5f7fc0'), lampade: .08, freddo: 1, anom: .06, loc: 1.5, pagine: 1, espos: 1 },
};
export const DIREZIONE = new THREE.Vector3(.78, -1, -.2).normalize();

export function creaLuce(scena, renderer) {
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scena.fog = new THREE.FogExp2(0, .01); scena.background = C('#000');
  const sole = new THREE.DirectionalLight(0xffffff, 1); sole.castShadow = true;
  Object.assign(sole.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 60 }); sole.shadow.mapSize.set(2048, 2048); sole.shadow.bias = -.0004; sole.shadow.normalBias = .035;
  const cielo = new THREE.HemisphereLight(0xffffff, 0x3a2a1c, 1); scena.add(sole, sole.target, cielo);
  // Ambiente da riflettere, molto tenue: serve soprattutto ai metalli
  { const st = new THREE.Scene(), p = (c, k, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); st.add(m); };
    st.background = C('#0c0908'); p('#ffcf90', 5, -5, 4, 0, 7, 3); p('#ffcf90', 3, 5, 4, 0, 7, 3); p('#cfe0ff', 5, 0, 3, -8, 3, 5); p('#5c3a20', .6, 0, -4, 0, 12, 12);
    const g = new THREE.PMREMGenerator(renderer); scena.environment = g.fromScene(st, .035).texture; g.dispose(); }
  const punto = (c, r = 9, k = 1.8) => { const l = new THREE.PointLight(c, 0, r, k); scena.add(l); return l; };
  const vicine = [0, 1, 2, 3].map(() => punto(0xffb478)), rimbalzo = punto(0xffffff, 13, 1.5), speciale = punto(0xffffff, 11, 1.6), lanterna = punto(0xffb060, 8, 1.6);
  const fuoco = new THREE.Sprite(new THREE.SpriteMaterial({ map: texAlone, color: 0x9fc4ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); fuoco.scale.setScalar(7); scena.add(fuoco);
  const fonti = [], applique = [], stato = {}; let ora = 'integro', da = PRESET.integro, t = 1;
  const mescola = (a, b, q) => { for (const n in a) if (n !== 'nome') stato[n] = a[n].isColor ? (stato[n] ||= new THREE.Color()).lerpColors(a[n], b[n], q) : a[n] + (b[n] - a[n]) * q; };
  mescola(da, da, 1);
  const clona = s => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v.isColor ? v.clone() : v]));
  return {
    sole, stato, applique, fonti, lanterna, get preset() { return ora; },
    // Gli eventi narrativi chiamano preset(nome): la transizione è graduale
    imposta(nome, subito) { if (!PRESET[nome]) return; da = clona(stato); ora = nome; t = subito ? 1 : 0; },
    ombre(px) { sole.castShadow = px > 0; if (px) { sole.shadow.mapSize.set(px, px); sole.shadow.map?.dispose(); sole.shadow.map = null; } },
    aggiorna(dt, tempo, c, foc) {
      t = Math.min(1, t + dt / 3.2); mescola(da, PRESET[ora], t * t * (3 - 2 * t)); const s = stato, tre = .97 + .03 * Math.sin(tempo * 9) * Math.sin(tempo * 5.3);
      const lampo = ora === 'presenza' ? .82 + .18 * Math.sin(tempo * 1.1) : 1;
      scena.fog.color.copy(s.nebbia); scena.background.copy(s.nebbia); scena.fog.density = s.dens; renderer.toneMappingExposure = s.espos;
      sole.color.copy(s.sole); sole.intensity = s.forza * lampo;
      // Il cono d'ombra segue chi cammina, a scatti di un texel per non tremolare
      const q = 34 / sole.shadow.mapSize.x * 4, ax = Math.round(c.x / q) * q * .3, az = Math.round((c.z - 3) / q) * q; sole.target.position.set(ax, 2, az); sole.position.set(ax, 2, az).addScaledVector(DIREZIONE, -26);
      cielo.color.copy(s.cielo); cielo.groundColor.copy(s.cielo).multiplyScalar(.45); cielo.intensity = s.indiretta; scena.environmentIntensity = .05 + s.indiretta * .28;
      mat.vetro.color.copy(s.vetro).multiplyScalar(1.25); mat.luce.color.setRGB(2.6, 1.75, .8).multiplyScalar(.25 + s.lampade); mat.alone.opacity = .34 * s.lampade * tre; mat.raggio.color.copy(s.raggio); mat.raggio.opacity = s.ragg * lampo;
      uPav.uVetro.value.copy(mat.vetro.color); uPav.uRaggio.value.copy(s.raggio); uPav.uMacchia.value = s.macchia * lampo; uPav.uFondo.value.copy(s.fondo);
      mat.rosone.color.copy(s.fondo).multiplyScalar(1.5);
      uAlt.uT.value = tempo; uAlt.uAnom.value = s.anom; uAlt.uLoc.value = s.loc; uAlt.uFoc.value.copy(foc);
      uP.uNebbia.value.copy(s.nebbia); uP.uDens.value = s.dens; uP.uTinta.value.copy(s.sole); uP.uOmbra.value.copy(s.cielo).multiplyScalar(.10 + s.indiretta * .35); uP.uAnom.value = Math.max(s.anom, s.loc * .7); uP.uPag.value = s.pagine; uP.uFoc.value.copy(foc);
      fuoco.position.copy(foc); fuoco.material.opacity = Math.min(1, s.loc * .55) * lampo; fuoco.visible = s.loc > .02;
      // Un numero fisso di luci puntiformi si sposta sulle sorgenti più vicine
      const v = applique.map(a => [a, a.distanceToSquared(c)]).sort((a, b) => a[1] - b[1]); vicine.forEach((l, i) => { const a = v[i][0]; l.position.set(a.x * .9, a.y + .1, a.z); l.intensity = 13 * s.lampade * tre; });
      rimbalzo.position.set(1.4, .9, c.z - 2.5); rimbalzo.color.copy(s.raggio); rimbalzo.intensity = s.forza * .75;
      let f = null, fd = 14; for (const x of fonti) { const d = x.p.distanceTo(c); if (d < fd) { fd = d; f = x; } }
      if (s.loc > .3) { speciale.position.copy(foc); speciale.color.set(0x8fb8ff); speciale.intensity = 26 * s.loc * lampo; } else if (f) { speciale.position.copy(f.p); speciale.color.set(f.c); speciale.intensity = f.k * (.4 + .6 * s.lampade) * tre * THREE.MathUtils.smoothstep(14 - fd, 0, 4); } else speciale.intensity = 0;
    },
  };
}
