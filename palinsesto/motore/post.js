// Post-produzione: occlusione ambientale, profondità di campo, bagliore contenuto, grana e correzione colore.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from '../vendor/three/postprocessing/Pass.js';
import { EffectComposer } from '../vendor/three/postprocessing/EffectComposer.js';
import { UnrealBloomPass } from '../vendor/three/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../vendor/three/postprocessing/OutputPass.js';
import { ShaderPass } from '../vendor/three/postprocessing/ShaderPass.js';

const vs = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const prof = 'uniform sampler2D tProf; uniform vec2 uPiani; float lin(vec2 u) { float d = texture2D(tProf, u).r; return uPiani.x * uPiani.y / (uPiani.y - d * (uPiani.y - uPiani.x)); }';
const mk = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: vs, fragmentShader, depthTest: false, depthWrite: false });

class Scatto extends Pass {
  constructor(scena, camera) {
    super(); this.needsSwap = false; Object.assign(this, { scena, camera, ao: true, fuoco: 0, distanza: 4 });
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); this.rt.depthTexture = new THREE.DepthTexture(4, 4);
    this.rtAo = new THREE.WebGLRenderTarget(4, 4);
    const piani = { value: new THREE.Vector2(camera.near, camera.far) }, p = { value: this.rt.depthTexture };
    this.mAo = mk({ tProf: p, uPiani: piani, uTan: { value: new THREE.Vector2() }, uPx: { value: new THREE.Vector2() } }, `varying vec2 vUv; uniform vec2 uTan, uPx; ${prof}
      vec3 pos(vec2 u) { return vec3((u * 2. - 1.) * uTan, -1.) * lin(u); }
      void main() { float z = lin(vUv); if (z > 60.) { gl_FragColor = vec4(1.); return; }
        vec3 P = pos(vUv), a = pos(vUv + vec2(uPx.x, 0.)) - P, a2 = P - pos(vUv - vec2(uPx.x, 0.)), b = pos(vUv + vec2(0., uPx.y)) - P, b2 = P - pos(vUv - vec2(0., uPx.y));
        vec3 N = normalize(cross(abs(a.z) < abs(a2.z) ? a : a2, abs(b.z) < abs(b2.z) ? b : b2));
        float r0 = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.283, o = 0., R = .55;
        for (int i = 0; i < 12; i++) { float f = (float(i) + .5) / 12., t = r0 + float(i) * 2.399; vec2 u = vUv + vec2(cos(t), sin(t)) * sqrt(f) * R / z / uTan * .5;
          vec3 d = pos(u) - P; float l = length(d); o += max(0., dot(d / max(l, .001), N) - .12) * smoothstep(R * 1.6, R * .2, l); }
        gl_FragColor = vec4(vec3(mix(clamp(1. - o / 12. * 2.3, 0., 1.), 1., smoothstep(25., 60., z))), 1.); }`);
    this.mFin = mk({ tCol: { value: this.rt.texture }, tAo: { value: this.rtAo.texture }, tProf: p, uPiani: piani, uAo: { value: 1 }, uFuoco: { value: 0 }, uDist: { value: 4 }, uPx: { value: new THREE.Vector2() }, uAsp: { value: 1 } }, `varying vec2 vUv; uniform sampler2D tCol, tAo; uniform float uAo, uFuoco, uDist, uAsp; uniform vec2 uPx; ${prof}
      float coc(float z) { return clamp(abs(z - uDist) / z - .10, 0., 1.) * uFuoco; }
      void main() { float z = lin(vUv); vec3 c = texture2D(tCol, vUv).rgb;
        if (uFuoco > .01) { float r = coc(z) * .016, n = 1.; if (r > .0006) for (int i = 0; i < 22; i++) { float t = float(i) * 2.399, q = sqrt((float(i) + .5) / 22.); vec2 u = vUv + vec2(cos(t), sin(t) * uAsp) * q * r; float w = lin(u) < z - .6 ? coc(lin(u)) : 1.; c += min(texture2D(tCol, u).rgb, 4.) * w; n += w; } c /= n; }
        if (uAo > .5) { float a = 0., n = 0.; for (int x = -1; x <= 2; x++) for (int y = -1; y <= 2; y++) { vec2 u = vUv + (vec2(x, y) - .5) * uPx; float w = exp(-abs(lin(u) - z) * 5.) + .001; a += texture2D(tAo, u).r * w; n += w; } a /= n; float l = dot(c, vec3(.3, .6, .1)); c *= mix(a, 1., smoothstep(.6, 1.6, l)); }
        gl_FragColor = vec4(c, 1.); }`);
    this.q = new FullScreenQuad(this.mAo);
  }
  setSize(w, h) { this.rt.setSize(w, h); const a = Math.ceil(w / 2), b = Math.ceil(h / 2); this.rtAo.setSize(a, b); this.mAo.uniforms.uPx.value.set(1 / w, 1 / h); this.mFin.uniforms.uPx.value.set(1 / a, 1 / b); this.mFin.uniforms.uAsp.value = w / h; }
  render(r, _, esce) {
    r.setRenderTarget(this.rt); r.clear(); r.render(this.scena, this.camera);
    const t = Math.tan(this.camera.fov * Math.PI / 360); this.mAo.uniforms.uTan.value.set(t * this.camera.aspect, t);
    if (this.ao) { this.q.material = this.mAo; r.setRenderTarget(this.rtAo); this.q.render(r); }
    const u = this.mFin.uniforms; u.uAo.value = this.ao ? 1 : 0; u.uFuoco.value = this.fuoco; u.uDist.value = this.distanza;
    this.q.material = this.mFin; r.setRenderTarget(esce); this.q.render(r);
  }
}
export function creaPost(renderer, scena, camera) {
  const composer = new EffectComposer(renderer), scatto = new Scatto(scena, camera), bagliore = new UnrealBloomPass(new THREE.Vector2(256, 256), .26, .55, .95);
  const colore = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uFreddo: { value: 0 }, uGrana: { value: .028 } }, vertexShader: vs, fragmentShader: `varying vec2 vUv; uniform sampler2D tDiffuse; uniform float uT, uFreddo, uGrana;
    void main() { vec3 c = texture2D(tDiffuse, vUv).rgb; float l = dot(c, vec3(.2126, .7152, .0722));
      vec3 om = mix(vec3(-.004, .001, .016), vec3(-.012, .0, .030), uFreddo), lu = mix(vec3(1.045, 1.005, .93), vec3(.95, 1., 1.07), uFreddo);
      c = mix(c + om * (1. - l), c * lu, smoothstep(0., .75, l)); c = mix(vec3(l), c, mix(1.04, .90, uFreddo)); c = mix(c, c * c * (3. - 2. * c), .22);
      float g = fract(sin(dot(gl_FragCoord.xy + uT, vec2(12.9898, 78.233))) * 43758.5453) - .5; c += g * uGrana * (1. - l * .7);
      gl_FragColor = vec4(c, 1.); }` });
  for (const p of [scatto, bagliore, new OutputPass(), colore]) composer.addPass(p);
  return { composer, scatto, colore: colore.uniforms };
}
