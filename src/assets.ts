// Loading of the packed models (tools/pack.mjs), the shared realistic materials, and GPU instancing with levels of detail.
import * as THREE from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

type Vert = [offset: number, bytes: number, count: number, stride: number]
interface Entry { min: number[]; ext: number; lods: [number, number, number][] }
interface GroupEntry extends Entry { pos: Vert; nor: Vert; uv: Vert; tint: Vert; aux: Vert; r?: number; X?: Vert; C?: Vert; G?: [number, number] }
interface FigEntry extends Entry { rmin: number[]; rext: number; rest: Vert; tint: Vert; frames: Vert[]; head?: number[][]; grip?: number[][][]; base?: number[] }

export async function download(urls: string[], progress: (k: number) => void) {
  const got = urls.map(() => 0), size = urls.map(() => 6e6)
  return Promise.all(urls.map(async (u, i) => {
    const r = await fetch(u); if (!r.ok || !r.body) throw new Error(`${u} ${r.status}`)
    size[i] = +(r.headers.get('content-length') ?? 6e6)
    const count = new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({ transform(c, out) { got[i] += c.length; progress(Math.min(1, got.reduce((a, b) => a + b) / size.reduce((a, b) => a + b))); out.enqueue(c) } })
    const s = r.body.pipeThrough(count)
    return new Response(u.endsWith('.bin') ? s.pipeThrough(new DecompressionStream('gzip')) : s).arrayBuffer()
  }))
}

export class Pack<H> {
  head: H; private base: number; private b: Uint8Array
  constructor(buf: ArrayBuffer) { const n = new DataView(buf).getUint32(0, true); this.b = new Uint8Array(buf); this.head = JSON.parse(new TextDecoder().decode(this.b.subarray(4, 4 + n))); this.base = 4 + n }
  raw([o, n]: number[]) { return this.b.slice(this.base + o, this.base + o + n) }
  vert([o, n, count, stride]: Vert) { const t = new Uint8Array(count * stride); MeshoptDecoder.decodeVertexBuffer(t, count, stride, this.b.subarray(this.base + o, this.base + o + n)); return t.buffer }
  index([o, n, count]: [number, number, number]) { const t = new Uint8Array(count * 4); MeshoptDecoder.decodeIndexBuffer(t, count, 4, this.b.subarray(this.base + o, this.base + o + n)); return new Uint32Array(t.buffer) }
}
export type ScenePack = Pack<{ groups: Record<string, GroupEntry>; parts: Record<string, GroupEntry>; names: string[] }>
export type FigurePack = Pack<Record<string, FigEntry>>

// ---------------------------------------------------------------- materials
export const U = { uTime: { value: 0 }, tCol: { value: null as THREE.Texture | null }, tNor: { value: null as THREE.Texture | null } }
const N = 1024, LAYERS = 12
export async function layerTexture(buf: ArrayBuffer, renderer: THREE.WebGLRenderer) {
  const img = await createImageBitmap(new Blob([buf], { type: 'image/jpeg' })), c = new OffscreenCanvas(N, N), g = c.getContext('2d', { willReadFrequently: true })!, d = new Uint8Array(N * N * 4 * LAYERS)
  for (let i = 0; i < LAYERS; i++) { g.drawImage(img, 0, -i * N); d.set(g.getImageData(0, 0, N, N).data, i * N * N * 4) }
  img.close(); const t = new THREE.DataArrayTexture(d, N, N, LAYERS)
  Object.assign(t, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()), needsUpdate: true })
  return t
}

const FETCH = `
uniform highp sampler2D uInst; uniform vec4 uDeq; uniform float uTime; attribute float iid;
vec4 I(int k){ int a=int(iid)*TX+k; return texelFetch(uInst, ivec2(a&1023, a>>10), 0); }
vec3 place3(vec3 p){ vec4 h=vec4(p,1.); return vec3(dot(I(0),h),dot(I(1),h),dot(I(2),h)); }
vec3 turn3(vec3 n){ vec3 a=I(0).xyz,b=I(1).xyz,c=I(2).xyz; n/=a*a+b*b+c*c; return normalize(vec3(dot(a,n),dot(b,n),dot(c,n))); }`
const FRAMES = `
uniform highp usampler2D uFrames; uniform int uCount;
uvec4 F(float f){ int a=int(f)*uCount+gl_VertexID; return texelFetch(uFrames, ivec2(a&1023, a>>10), 0); }
vec3 oct(uint w){ vec2 e=vec2(float(w&255u),float(w>>8))/127.5-1.; vec3 n=vec3(e,1.-abs(e.x)-abs(e.y)); if(n.z<0.) n.xy=(1.-abs(n.yx))*vec2(n.x<0.?-1.:1.,n.y<0.?-1.:1.); return normalize(n); }`
const POS = {
  merged: 'vec3 transformed = position;',
  part: `vec3 lp = position*uDeq.w+uDeq.xyz; vec3 transformed = place3(lp);
#ifdef SWAY
  { float k=lp.y*lp.y*length(vec3(I(0).y,I(1).y,I(2).y)); transformed += vec3(sin(uTime*1.1+transformed.x*.35+transformed.z*.2)+.4*sin(uTime*2.7+transformed.z*1.3), 0., .6*sin(uTime*.9+transformed.x*.3))*.045*k; }
#endif`,
  figure: `vec4 an=I(3); uvec4 fa=F(an.x), fb=F(an.y); vec3 lp = mix(vec3(fa.xyz),vec3(fb.xyz),an.z)/65535.*uDeq.w+uDeq.xyz; vec3 transformed = place3(lp);`,
}
const NOR = {
  merged: 'vec3 objectNormal = normal;', part: 'vec3 objectNormal = turn3(normal);',
  figure: 'vec4 an0=I(3); vec3 objectNormal = turn3(normalize(mix(oct(F(an0.x).w),oct(F(an0.y).w),an0.z)));',
}
type Kind = keyof typeof POS
const FRAG = `
uniform highp sampler2DArray tCol, tNor;
varying vec2 vUvM; varying vec3 vTint; varying vec3 vAux; varying vec3 vPw; flat varying float vLay;
float SC(float l){ return l<1.5?.9: l<2.5?.62: l<3.5?1.: l<4.5?1.1: l<5.5?.55: l<6.5?.5: l<7.5?.4: l<8.5?1.7: l<10.5?.33: .7; }
vec3 rel(vec2 uv,float l){ vec3 c=texture(tCol,vec3(uv,l)).rgb; return c*c*4.; }
`
/** Adds the shared layered surface to a standard material. */
function patch(m: THREE.Material, kind: Kind, own: Record<string, THREE.IUniform>, sway = false, depth = false) {
  m.defines = { ...m.defines, TX: kind === 'figure' ? 8 : 4, ...(sway ? { SWAY: 1 } : {}) }
  m.customProgramCacheKey = () => kind + sway + depth
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, own, U)
    const fig = kind === 'figure', head = (kind === 'merged' ? '' : FETCH) + (fig ? FRAMES : '') + '\n'
    if (depth) { s.vertexShader = head + s.vertexShader.replace('#include <begin_vertex>', POS[kind]); return }
    s.vertexShader = head + `attribute vec4 tint; ${fig ? '' : 'attribute vec4 aux;'} varying vec2 vUvM; varying vec3 vTint; varying vec3 vAux; varying vec3 vPw; flat varying float vLay; ${fig ? 'uniform vec4 uRest; varying vec3 vRest; varying float vPat;' : ''}
` + s.vertexShader.replace('#include <beginnormal_vertex>', NOR[kind]).replace('#include <begin_vertex>', POS[kind]).replace('#include <project_vertex>', `#include <project_vertex>
vPw=(modelMatrix*vec4(transformed,1.)).xyz;` + (fig ? `
{ float z=floor(tint.a*255.+.5); vec3 c=tint.rgb*2.008; vRest=position*uRest.w+uRest.xyz; vPat=0.; float ro=.85; vLay=8.;
  if(z<.5){ c*=I(4).rgb; vPat=I(4).a; } else if(z<1.5) c*=I(5).rgb; else if(z<2.5){ c*=I(7).rgb; c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,.80)*1.12; vLay=0.; ro=.52; } else if(z<3.5) c*=I(4).rgb*.62; else if(z<4.5) c*=I(6).rgb*1.15;
  else if(z<5.5) ro=.8; else if(z<6.5) vLay=4.; else if(z<7.5) c*=vec3(.8,.76,.68); else if(z<8.5){ vLay=0.; ro=.12; } else if(z<9.5){ vLay=0.; ro=.42; } else if(z<10.5) c*=I(6).rgb; else { vLay=0.; ro=.38; }
  if(an.w>.5&&an.w<1.5&&z<.5){ vLay=0.; ro=.6; }
  vTint=c; vAux=vec3(an.w>1.5?1.:mix(.55,1.,smoothstep(0.,.7,lp.y)),ro,0.); vUvM=vec2(0.); }` : `
vLay=floor(aux.x*255.+.5); vAux=vec3(aux.y,aux.z,0.); vUvM=uv*.001${kind === 'part' ? '+vec2(fract(iid*.3819),fract(iid*.7237))*3.' : ''}; vTint=tint.rgb${kind === 'part' ? '*I(3).rgb' : ''}; if(vLay>8.5&&vLay<9.5) vUvM=vPw.xz;`))
    s.fragmentShader = FRAG + (fig ? 'varying vec3 vRest; varying float vPat;\n' : '') + s.fragmentShader.replace('#include <map_fragment>', `
vec2 quv=vUvM; ${fig ? `{ vec3 g=abs(cross(dFdx(vRest),dFdy(vRest))); quv=g.x>g.y&&g.x>g.z?vRest.zy:g.y>g.z?vRest.xz:vRest.xy; }` : ''}
quv*=SC(vLay); vec3 dt=vLay<.5?vec3(1.):rel(quv,vLay); vec3 base=pow(max(vTint,0.),vec3(2.2)); float grassy=0.;
if(vLay>8.5&&vLay<9.5){ // earth: broad wear patches, second octave to hide tiling, grass where the mask says so
  vec3 lo=rel(quv*.13,9.); float pebb=smoothstep(.75,1.15,rel(quv*.047+.2,9.).g); dt=mix(vec3(1.),mix(dt,rel(quv.yx*.41+.3,9.),.5),.16+.42*pebb)*mix(vec3(1.),lo,.6); grassy=smoothstep(.35,.8,vAux.y+(lo.g-1.)*.35)*.85;
  vec3 gr=rel(quv*1.1,10.); gr=mix(vec3(dot(gr,vec3(.3,.6,.1))),gr,.55)*vec3(.80,.92,.60); dt=mix(dt,gr,grassy); }
${fig ? `if(vPat>.5){ float f=vPat<1.5?step(.5,fract(vRest.x*16.)):step(.82,fract(vRest.x*14.))+step(.82,fract(vRest.y*14.)); base*=mix(1.,.72,min(f,1.)); }` : ''}
diffuseColor.rgb=base*mix(vec3(1.),dt,vLay>7.5&&vLay<8.5?.8:.95);`)
      .replace('#include <roughnessmap_fragment>', 'vec3 nt=vLay<.5?vec3(.5):texture(tNor,vec3(quv,vLay)).xyz; float roughnessFactor=clamp((vLay>8.5&&vLay<9.5?.95:vAux.y)+(nt.z-.5)*.5,.08,1.);')
      .replace('#include <normal_fragment_maps>', `if(vLay>.5){ vec3 q0=dFdx(vViewPosition),q1=dFdy(vViewPosition); vec2 s0=dFdx(quv),s1=dFdy(quv); vec3 c1=cross(q1,normal),c0=cross(normal,q0); vec3 T=c1*s0.x+c0*s1.x,B=c1*s0.y+c0*s1.y; float d=max(dot(T,T),dot(B,B)); vec2 k=(nt.xy*2.-1.)*${fig ? '.55' : '1.'}; if(d>1e-16) normal=normalize(normal-(T*k.x+B*k.y)*inversesqrt(d)*float(1)); }`)
      .replace('#include <aomap_fragment>', `float ao=vAux.x; float deep=mix(.35,1.,smoothstep(.0,.4,ao)); reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=ao*ao; reflectedLight.directDiffuse*=deep; reflectedLight.directSpecular*=deep;`)
  }
  return m
}
export const surface = (kind: Kind, own: Record<string, THREE.IUniform> = {}, sway = false) => ({
  material: patch(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, metalness: 0 }), kind, own, sway) as THREE.MeshStandardMaterial,
  depth: patch(new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }), kind, own, sway, true),
})

const attrs = (p: ScenePack, e: GroupEntry) => ({
  position: new THREE.BufferAttribute(new Uint16Array(p.vert(e.pos)), 4, true), normal: new THREE.BufferAttribute(new Int8Array(p.vert(e.nor)), 4, true), uv: new THREE.BufferAttribute(new Int16Array(p.vert(e.uv)), 2),
  tint: new THREE.BufferAttribute(new Uint8Array(p.vert(e.tint)), 4, true), aux: new THREE.BufferAttribute(new Uint8Array(p.vert(e.aux)), 4, true),
})
/** One merged group as a mesh; positions are quantised to 16 bits and scaled back by the mesh matrix. */
export function groupMesh(p: ScenePack, name: string, mat: ReturnType<typeof surface>) {
  const e = p.head.groups[name], g = new THREE.BufferGeometry(); Object.assign(g.attributes, attrs(p, e)); g.setIndex(new THREE.BufferAttribute(p.index(e.lods[0]), 1))
  const m = new THREE.Mesh(g, mat.material); m.position.fromArray(e.min); m.scale.setScalar(e.ext); m.name = name; m.castShadow = m.receiveShadow = true; return m
}

// ---------------------------------------------------------------- instances
/** Per-instance data in one float texture; `tx` texels each, the first three are the rows of the matrix. */
export class Pool {
  data: Float32Array; tex: THREE.DataTexture; x: Float32Array // x: centre and radius for level-of-detail choice
  constructor(public n: number, public tx: number) {
    const h = Math.max(1, Math.ceil((n * tx) / 1024)); this.data = new Float32Array(1024 * h * 4); this.x = new Float32Array(n * 4)
    this.tex = new THREE.DataTexture(this.data, 1024, h, THREE.RGBAFormat, THREE.FloatType); this.tex.needsUpdate = true
  }
  matrix(i: number, e: ArrayLike<number>, r: number, lift = 0) { // e: column-major 4x4
    const o = i * this.tx * 4, d = this.data; for (let k = 0; k < 3; k++) for (let c = 0; c < 4; c++) d[o + k * 4 + c] = e[c * 4 + k]
    this.x.set([e[12] + e[4] * lift, e[13] + e[5] * lift, e[14] + e[6] * lift, r * Math.max(Math.hypot(e[0], e[1], e[2]), Math.hypot(e[4], e[5], e[6]), Math.hypot(e[8], e[9], e[10]))], i * 4)
  }
  texel(i: number, k: number, v: ArrayLike<number>) { this.data.set(v, (i * this.tx + k) * 4) }
}
export const eye = { m: new THREE.Matrix4(), px: 1, half: 1 } // view-projection, focal length and half the view height in pixels, set once per frame
const pm = new THREE.Matrix4()
export class Batch {
  lods: { g: THREE.InstancedBufferGeometry; a: THREE.InstancedBufferAttribute }[] = []
  constructor(public pool: Pool, public ids: number[], public parent: THREE.Object3D, geo: Record<string, THREE.BufferAttribute>, index: Uint32Array[], mat: ReturnType<typeof surface>, public cut: number[]) {
    for (const ix of index) {
      const g = new THREE.InstancedBufferGeometry(); Object.assign(g.attributes, geo); g.setIndex(new THREE.BufferAttribute(ix, 1))
      const a = new THREE.InstancedBufferAttribute(new Float32Array(ids.length), 1); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iid', a); g.instanceCount = 0
      const m = new THREE.Mesh(g, mat.material); m.customDepthMaterial = mat.depth; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.raycast = () => {}; parent.add(m); this.lods.push({ g, a })
    }
  }
  /** Choose a level for every instance by its size on screen. Whatever is off screen keeps the coarsest one, for shadows and reflections. */
  update() {
    const e = pm.multiplyMatrices(eye.m, this.parent.matrixWorld).elements, x = this.pool.x, L = this.lods.length, n = [0, 0, 0]
    for (const i of this.ids) {
      const X = x[i * 4], Y = x[i * 4 + 1], Z = x[i * 4 + 2], r = x[i * 4 + 3], w = e[3] * X + e[7] * Y + e[11] * Z + e[15]; let l = L - 1
      if (w > -r) {
        const d = Math.max(w, .3), cx = (e[0] * X + e[4] * Y + e[8] * Z + e[12]) / d, cy = (e[1] * X + e[5] * Y + e[9] * Z + e[13]) / d, s = (r * eye.px) / d, pad = 1 + s / eye.half
        if (Math.abs(cx) < pad && Math.abs(cy) < pad || d < r * 3) l = s > this.cut[0] ? 0 : s > this.cut[1] ? 1 : 2; if (s < .5) continue
      }
      this.lods[l].a.array[n[l]++] = i
    }
    this.lods.forEach(({ g, a }, l) => { g.instanceCount = n[l]; if (n[l]) { a.clearUpdateRanges(); a.addUpdateRange(0, n[l]); a.needsUpdate = true } })
  }
}
export function partKit(p: ScenePack) {
  const memo = new Map<string, { geo: Record<string, THREE.BufferAttribute>; index: Uint32Array[]; e: GroupEntry }>()
  return (name: string, pool: Pool, ids: number[], parent: THREE.Object3D) => {
    let k = memo.get(name); if (!k) { const e = p.head.parts[name]; if (!e) throw new Error('missing part ' + name); k = { e, geo: attrs(p, e), index: e.lods.map(l => p.index(l)) }; memo.set(name, k) }
    return new Batch(pool, ids, parent, k.geo, k.index, surface('part', { uInst: { value: pool.tex }, uDeq: { value: new THREE.Vector4(...k.e.min as [number, number, number], k.e.ext) } }, name === 'whip'), [38, 11])
  }
}
/** Everything placed by the scene builder. `home` gives the parent of each group. Returns the batches and the placements. */
export function placed(p: ScenePack, kit: ReturnType<typeof partKit>, home: (group: string) => THREE.Object3D) {
  const names = Object.keys(p.head.parts).filter(n => p.head.parts[n].X), total = names.reduce((a, n) => a + p.head.parts[n].X![2], 0), pool = new Pool(total, 4), out: Batch[] = [], spots: { part: string; group: string; x: number; y: number; z: number; r: number }[] = []; let o = 0
  for (const n of names) {
    const e = p.head.parts[n], X = new Float32Array(p.vert(e.X!)), C = new Float32Array(p.vert(e.C!)), G = p.raw(e.G!), by = new Map<THREE.Object3D, number[]>()
    const sway = n === 'whip' || n === 'tuft' ? .5 : 0
    for (let i = 0; i < G.length; i++, o++) {
      const c = X.subarray(i * 12, i * 12 + 12), m = [c[0], c[1], c[2], 0, c[3], c[4], c[5], 0, c[6], c[7], c[8], 0, c[9], c[10], c[11], 1], name = p.head.names[G[i]], h = home(name)
      pool.matrix(o, m, sway ? .5 : e.r!, sway); pool.texel(o, 3, [C[i * 3], C[i * 3 + 1], C[i * 3 + 2], 1]); let l = by.get(h); if (!l) by.set(h, l = []); l.push(o); spots.push({ part: n, group: name, x: c[9], y: c[10], z: c[11], r: e.r! })
    }
    for (const [h, ids] of by) out.push(kit(n, pool, ids, h))
  }
  return { batches: out, spots }
}
export function figureKit(p: FigurePack) {
  const memo = new Map<string, { geo: Record<string, THREE.BufferAttribute>; index: Uint32Array[]; mat: ReturnType<typeof surface> }>()
  return (name: string, pool: Pool, ids: number[], parent: THREE.Object3D) => {
    let k = memo.get(name)
    if (!k) {
      const e = p.head[name]; if (!e) throw new Error('missing figure ' + name)
      const n = e.rest[2], h = Math.ceil((n * e.frames.length) / 1024), d = new Uint16Array(1024 * h * 4); e.frames.forEach((f, i) => d.set(new Uint16Array(p.vert(f)), i * n * 4))
      const t = new THREE.DataTexture(d, 1024, h, THREE.RGBAIntegerFormat, THREE.UnsignedShortType); t.internalFormat = 'RGBA16UI'; t.needsUpdate = true
      const v4 = (a: number[], w: number) => ({ value: new THREE.Vector4(a[0], a[1], a[2], w) }), rest = new THREE.BufferAttribute(new Uint16Array(p.vert(e.rest)), 4, true)
      const tint = new THREE.BufferAttribute(new Uint8Array(p.vert(e.tint)), 4, true)
      k = { geo: { position: rest, tint, normal: tint }, index: e.lods.map(l => p.index(l)), mat: surface('figure' /* `normal` is a stand-in: without one three.js switches to flat shading */, { uInst: { value: pool.tex }, uDeq: v4(e.min, e.ext), uRest: v4(e.rmin, e.rext), uFrames: { value: t }, uCount: { value: n } }) }; memo.set(name, k)
    }
    return new Batch(pool, ids, parent, k.geo, k.index, k.mat, name[0] === 'h' ? [15, 5] : name[0] === 'b' ? [110, 26] : [105, 26])
  }
}
