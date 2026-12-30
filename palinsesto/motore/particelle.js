// Particelle calcolate sulla scheda grafica: la CPU aggiorna soltanto pochi valori comuni.
import * as THREE from 'three';
import { texAlone, texPagina, tela } from './materiali.js';

export const uP = { uT: { value: 0 }, uCam: { value: new THREE.Vector3() }, uNebbia: { value: new THREE.Color() }, uDens: { value: .01 }, uTinta: { value: new THREE.Color() }, uOmbra: { value: new THREE.Color() }, uAnom: { value: 0 }, uFoc: { value: new THREE.Vector3() }, uH: { value: 500 }, uArea: { value: new THREE.Vector3(0, -90, 4.5) }, uPag: { value: 0 } };
const nebbia = 'uniform vec3 uNebbia; uniform float uDens; varying float vD; float neb() { return 1. - exp(-uDens * uDens * vD * vD); }';
const semi = (n, k) => { const a = new Float32Array(n * k); for (let i = 0; i < a.length; i++) a[i] = Math.random(); return a; };
const comuni = (vertexShader, fragmentShader, extra) => new THREE.ShaderMaterial({ uniforms: { ...uP, ...extra?.uniforms }, vertexShader, fragmentShader, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, ...extra?.m });

export function creaParticelle(scena) {
  // Polvere e scintille: un volume che segue la camera e si ripete ai bordi
  const n = 2600, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(semi(n, 3), 3)); g.setAttribute('s', new THREE.BufferAttribute(semi(n, 2), 2));
  const polvere = new THREE.Points(g, comuni(`attribute vec2 s; uniform float uT, uAnom, uH; uniform vec3 uCam; varying float vA, vS; ${nebbia}
    void main() { vec3 L = vec3(12., 8., 26.), p = position * L; p += vec3(sin(uT * .13 + s.x * 40.), .06 * uT * (s.y - .3), cos(uT * .11 + s.y * 40.)) + (s.x > .93 ? vec3(0., uT * .5 * uAnom, 0.) : vec3(0.));
      p = mod(p - uCam + L * .5, L) - L * .5 + uCam; vS = step(.93, s.x); vec4 m = viewMatrix * vec4(p, 1.); vD = -m.z;
      vA = smoothstep(.6, 2., vD) * smoothstep(13., 8., vD) * (.35 + .65 * s.y); gl_PointSize = min(uH * (vS > .5 ? .010 + .012 * uAnom : .008 + .008 * s.y) / vD, 9.); gl_Position = projectionMatrix * m; }`,
    `uniform sampler2D tA; uniform vec3 uTinta; uniform float uAnom; varying float vA, vS; ${nebbia} void main() { float a = texture2D(tA, gl_PointCoord).a * vA; gl_FragColor = vec4(mix(uTinta, vec3(.6, .85, 1.5), vS * uAnom), a * mix(.42, .3 + uAnom, vS));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`, { uniforms: { tA: { value: texAlone } } }));
  polvere.frustumCulled = false; scena.add(polvere);

  // Pagine in volo nella Sala delle porte, attorno all'antagonista
  const gp = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(.42, .56, 5, 6), N = 1300; gp.index = b.index; gp.setAttribute('position', b.attributes.position); gp.setAttribute('uv', b.attributes.uv);
  gp.setAttribute('s', new THREE.InstancedBufferAttribute(semi(N, 4), 4)); gp.instanceCount = N;
  const pagine = new THREE.Mesh(gp, comuni(`attribute vec4 s; uniform float uT, uAnom, uPag; uniform vec3 uCam, uArea; varying vec2 vUv; varying vec3 vN; ${nebbia}
    mat3 rot(vec3 a) { vec3 c = cos(a), n = sin(a); return mat3(c.y, 0., -n.y, 0., 1., 0., n.y, 0., c.y) * mat3(1., 0., 0., 0., c.x, n.x, 0., -n.x, c.x) * mat3(c.z, n.z, 0., -n.z, c.z, 0., 0., 0., 1.); }
    void main() { vUv = uv; vec3 p = position; p.z += 1.5 * p.x * p.x - .35 * p.y * p.y + p.x * p.y * .7 + sin(uT * 3. + s.w * 40. + p.y * 5.) * .02;
      vec3 a = vec3(s.w * 6.3 + uT * (.2 + s.x * .5), s.z * 12. + uT * (.1 + s.y * .4), sin(uT * s.x + s.w * 6.) * .8); mat3 R = rot(a); vN = R * normalize(vec3(-3. * position.x - position.y * .7, .7 * position.y - position.x * .7, 1.));
      vec3 c = vec3((s.x - .5) * 8.4 + sin(uT * .3 * (.4 + s.y) + s.w * 6.) * .6, uArea.z + mod(s.y * 9. - uT * (.05 + s.x * .15), 9.), uArea.x + s.z * uArea.y + cos(uT * .2 + s.w * 6.) * .8);
      float d = distance(c, uCam); p = R * p * (.75 + s.w * .65) * clamp((d - 1.) / 2.2, 0., 1.) * smoothstep(0., .08, uPag - s.w); vec4 m = viewMatrix * vec4(p + c, 1.); vD = -m.z; gl_Position = projectionMatrix * m; }`,
    `uniform sampler2D tP; uniform vec3 uTinta, uOmbra; varying vec2 vUv; varying vec3 vN; ${nebbia} void main() { vec3 c = texture2D(tP, vUv).rgb, n = normalize(vN); float l = abs(dot(n, normalize(vec3(-.6, .8, .15)))); gl_FragColor = vec4(mix(c * (uOmbra + uTinta * (.10 + .55 * l)), uNebbia, neb()), 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
    { uniforms: { tP: { value: texPagina } }, m: { side: THREE.DoubleSide, transparent: false, depthWrite: true, blending: THREE.NormalBlending } }));
  pagine.frustumCulled = false; scena.add(pagine);

  // Frammenti di testo: compaiono quando la biblioteca si altera
  const PAROLE = ['accertato', 'come è noto', 'senza dubbio', 'confermato', 'è scritto', 'da sempre', 'tutti sanno', 'evidente'];
  const atl = tela(512, 512, (c, w) => { c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '500 64px "EB Garamond", Georgia, serif'; PAROLE.forEach((t, i) => c.fillText(t, w / 2, i * 64 + 46, w - 20)); });
  const gt = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1.4, .175), T = 260; gt.index = q.index; gt.setAttribute('position', q.attributes.position); gt.setAttribute('uv', q.attributes.uv); gt.setAttribute('s', new THREE.InstancedBufferAttribute(semi(T, 4), 4)); gt.instanceCount = T;
  const testi = new THREE.Mesh(gt, comuni(`attribute vec4 s; uniform float uT, uAnom; uniform vec3 uFoc; varying vec2 vUv; varying float vA; ${nebbia}
    void main() { vUv = vec2(uv.x, (uv.y + floor(s.w * 8.)) / 8.); float a = s.x * 6.283 + uT * (.1 + .25 * s.y) , r = 2. + s.z * 7.; vec3 c = uFoc + vec3(cos(a) * r * .55, (s.y - .5) * 6. + sin(uT * .5 + s.w * 9.) * .4, sin(a) * r * 1.5);
      vec4 m = viewMatrix * vec4(c, 1.); m.xy += position.xy * (.5 + s.y); vD = -m.z; vA = smoothstep(1.5, 4., vD) * step(s.z, uAnom * 1.1) * (.5 + .5 * sin(uT * 1.3 + s.w * 20.)); gl_Position = projectionMatrix * m; }`,
    `uniform sampler2D tT; varying vec2 vUv; varying float vA; ${nebbia} void main() { gl_FragColor = vec4(vec3(.55, .78, 1.25), texture2D(tT, vUv).a * vA * .55 * (1. - neb()));
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`, { uniforms: { tT: { value: atl } } }));
  testi.frustumCulled = false; scena.add(testi);
  return { polvere, pagine, testi, densita(f) { g.setDrawRange(0, n * f | 0); gp.instanceCount = N * f | 0; gt.instanceCount = T * f | 0; } };
}
