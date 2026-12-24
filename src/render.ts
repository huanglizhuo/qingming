// Light, sky, shadows and water for the realistic view.
import * as THREE from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { U } from './assets'

export const SUN = new THREE.Vector3(.557, .741, .376).normalize() // where the sun stands in public/sky.hdr
const HAZE = new THREE.Color('#c3c6c1')

export function makeRenderer(canvas: HTMLCanvasElement) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .86; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; return r
}
export function makeSky(renderer: THREE.WebGLRenderer, scene: THREE.Scene, buf: ArrayBuffer) {
  const d = new HDRLoader().parse(buf), t = new THREE.DataTexture(d.data, d.width, d.height, THREE.RGBAFormat, d.type); t.mapping = THREE.EquirectangularReflectionMapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.flipY = true; t.needsUpdate = true
  const p = new THREE.PMREMGenerator(renderer); scene.environment = p.fromEquirectangular(t).texture; p.dispose(); scene.background = t; scene.environmentIntensity = .75; scene.backgroundIntensity = .9; scene.fog = new THREE.FogExp2(HAZE, .0058)
}
/** One sun with a shadow map that follows the part of the scene being looked at. */
export function makeSun(scene: THREE.Scene, size: number) {
  const s = new THREE.DirectionalLight('#ffe9c9', 3.6); s.castShadow = true; s.shadow.mapSize.set(size, size); s.shadow.bias = -.0004; s.shadow.normalBias = .03; s.shadow.radius = 2; scene.add(s, s.target)
  const c = s.shadow.camera; c.near = 1; c.far = 160; let R = 0; const right = new THREE.Vector3().crossVectors(THREE.Object3D.DEFAULT_UP, SUN).normalize(), up = new THREE.Vector3().crossVectors(SUN, right), at = new THREE.Vector3(1e9, 0, 0)
  return (focus: THREE.Vector3, r: number) => { // returns true when the map has to be drawn again
    r = Math.ceil(r / 6) * 6; const step = (2 * r / size) * 64; const a = Math.round(focus.dot(right) / step) * step, b = Math.round(focus.dot(up) / step) * step, q = right.clone().multiplyScalar(a).addScaledVector(up, b).addScaledVector(SUN, focus.dot(SUN))
    q.addScaledVector(SUN, -q.y / SUN.y); if (r === R && q.distanceToSquared(at) < 1e-6) return false // slide along the sun ray to the ground, so only the framing matters
    if (r !== R) { R = r; c.left = c.bottom = -r; c.right = c.top = r; c.updateProjectionMatrix() } at.copy(q); s.target.position.copy(q); s.position.copy(q).addScaledVector(SUN, 80); s.updateMatrixWorld(); s.target.updateMatrixWorld(); return true
  }
}

const VERT = `uniform mat4 textureMatrix; varying vec4 vR; varying vec3 vW; varying float vD;
void main(){ vR=textureMatrix*vec4(position,1.); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 m=viewMatrix*w; vD=-m.z; gl_Position=projectionMatrix*m; }`
const FRAG = `uniform sampler2D tDiffuse; uniform vec3 color; uniform float uTime; uniform vec3 uSun, uHaze; varying vec4 vR; varying vec3 vW; varying float vD;
float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y); }
float wave(vec2 p){ // the current runs west and is squeezed and stirred under the bridge
  float t=uTime, st=exp(-dot(p-vec2(3.,-6.),p-vec2(3.,-6.))/260.); vec2 q=p+vec2(t*.55,0.); q+=(vec2(vn(q*.22),vn(q*.22+7.))-.5)*(1.6+5.*st);
  float a=vn(q*vec2(.55,1.5)+vec2(0.,t*.10))*.9+vn(q*vec2(1.5,3.4)-vec2(t*.25,0.))*.42*(1.+st)+vn(q*vec2(4.2,7.5)+vec2(t*.6,t*.3))*.16+vn(q*vec2(11.,17.)+vec2(t*1.1,0.))*.05; return a*(.55+.75*st); }
void main(){
  vec2 p=vW.xz; float e=.035+vD*.0012, a=wave(p), fade=1./(1.+vD*.012); vec2 g=vec2(wave(p+vec2(e,0.))-a, wave(p+vec2(0.,e))-a)/e*.13*fade;
  vec3 n=normalize(vec3(-g.x,1.,-g.y)), V=normalize(cameraPosition-vW); float c=max(dot(n,V),0.), F=.02+.98*pow(1.-c,5.);
  vec3 refl=texture2D(tDiffuse, vR.xy/vR.w+vec2(n.x,-abs(n.z)*.6+n.z*.5)*.16).rgb;
  vec3 deep=mix(vec3(.070,.080,.046),vec3(.150,.140,.082),clamp(a*.8,0.,1.));
  float sp=pow(max(dot(reflect(-uSun,n),V),0.),260.);
  gl_FragColor=vec4(mix(deep,refl,clamp(F*1.25+.10,0.,1.))+vec3(1.,.9,.72)*sp*1.6, 1.);
  gl_FragColor.rgb=mix(gl_FragColor.rgb,uHaze,1.-exp(-vD*vD*.0058*.0058));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
export function makeWater(w: number, h: number) {
  const r = new Reflector(new THREE.PlaneGeometry(260, 40), { textureWidth: w, textureHeight: h, multisample: 0, clipBias: .003, shader: { name: 'River', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uTime: { value: 0 }, uSun: { value: SUN }, uHaze: { value: HAZE } }, vertexShader: VERT, fragmentShader: FRAG } })
  ;(r.material as THREE.ShaderMaterial).uniforms.uTime = U.uTime; r.rotation.x = -Math.PI / 2; r.position.set(0, -1.2, -5); r.name = 'water'; return r
}
