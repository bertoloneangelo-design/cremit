// Personaggi, costruiti con forme semplici e animati in codice
import { THREE, mesh, liscio, scena } from './scena.js';

export function persona({ giacca, capelli, pantaloni = 0x2a2630, sciarpa, lanterna, alto = 1, coda }) {
  const g = new THREE.Group(), pelle = liscio(0xd9a27c, .8), panno = liscio(giacca, .9), scuro = liscio(pantaloni, .9), cuoio = liscio(0x4a2c18, .6), chioma = liscio(capelli, .85);
  const corpo = new THREE.Group(); g.add(corpo);
  // Cappotto lungo, aperto in basso
  corpo.add(mesh(new THREE.LatheGeometry([[.27, .52], [.235, .78], [.19, 1.0], [.215, 1.22], [.2, 1.34], [.09, 1.42]].map(p => new THREE.Vector2(...p)), 18), panno));
  panno.side = THREE.DoubleSide;
  corpo.add(mesh(new THREE.TorusGeometry(.2, .022, 6, 20).rotateX(Math.PI / 2), cuoio, 0, 1.0, 0));
  if (sciarpa) corpo.add(mesh(new THREE.TorusGeometry(.105, .05, 8, 18).rotateX(Math.PI / 2), liscio(sciarpa, .95), 0, 1.42, 0), mesh(new THREE.BoxGeometry(.1, .34, .035), liscio(sciarpa, .95), .07, 1.24, .2));
  const testa = new THREE.Group(); testa.position.y = 1.58; corpo.add(testa);
  testa.add(mesh(new THREE.SphereGeometry(.135, 18, 14).scale(.94, 1.1, 1), pelle), mesh(new THREE.SphereGeometry(.15, 18, 12, 0, 6.3, 0, 1.75).scale(1, 1.08, 1.05).rotateX(-.42), chioma, 0, .015, -.012));
  for (const x of [-.05, .05]) testa.add(mesh(new THREE.SphereGeometry(.014, 8, 8), liscio(0x1a1414, .3), x, .005, .128));
  testa.add(mesh(new THREE.SphereGeometry(.02, 8, 8), pelle, 0, -.03, .14));
  if (coda) testa.add(mesh(new THREE.CapsuleGeometry(.045, .24, 4, 10), chioma, 0, -.1, -.16));
  const arto = (x, y, l, r, m, fine) => { const a = new THREE.Group(); a.position.set(x, y, 0); a.add(mesh(new THREE.CapsuleGeometry(r, l, 4, 10), m, 0, -l / 2 - r * .5, 0), fine(l)); g.add(a); return a; };
  const gs = [-.1, .1].map(x => arto(x, .72, .46, .068, scuro, l => mesh(new THREE.BoxGeometry(.11, .09, .24), cuoio, 0, -l - .13, .05)));
  const br = [-.225, .225].map(x => arto(x, 1.31, .42, .055, panno, l => mesh(new THREE.SphereGeometry(.05, 10, 8), pelle, 0, -l - .08, 0)));
  br.forEach((b, i) => b.rotation.z = i ? (lanterna ? .5 : .12) : -.12);
  let lume;
  if (lanterna) {
    corpo.add(mesh(new THREE.BoxGeometry(.26, .22, .1), cuoio, -.24, .84, -.08));
    const l = new THREE.Group(); l.position.set(.05, -.7, .06); l.scale.setScalar(1.7);
    lume = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.1, .9) });
    const ottone = liscio(0xb07c2c, .35);
    l.add(mesh(new THREE.CylinderGeometry(.05, .05, .11, 10), lume), mesh(new THREE.CylinderGeometry(.03, .075, .05, 10), ottone, 0, .08, 0), mesh(new THREE.CylinderGeometry(.075, .07, .03, 10), ottone, 0, -.07, 0), mesh(new THREE.TorusGeometry(.05, .007, 6, 14), ottone, 0, .13, 0));
    br[1].add(l);
  }
  g.scale.setScalar(alto); scena.add(g);
  let fase = Math.random() * 6;
  return {
    g, lume, testa,
    anima(t, dt, v) {
      fase += v * dt * 2.5; const a = Math.min(1, v / 3) * .62, s = Math.sin(fase);
      gs[0].rotation.x = s * a; gs[1].rotation.x = -s * a;
      br[0].rotation.x = -s * a * .8; br[1].rotation.x = lanterna ? -.6 + s * a * .15 : s * a * .8;
      corpo.position.y = Math.abs(Math.cos(fase)) * a * .05 + Math.sin(t * 1.7 + g.position.z) * .005; corpo.rotation.x = Math.min(.12, v * .02);
    },
  };
}
