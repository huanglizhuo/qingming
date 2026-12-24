// Pack data/*.qm into public/*.bin: levels of detail, quantisation, meshopt + gzip compression. Read back by src/assets.ts.
// Run: node tools/pack.mjs [scene|figures]
import { readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { MeshoptEncoder as E, MeshoptSimplifier as S } from 'meshoptimizer'
await E.ready; await S.ready
const root = new URL('..', import.meta.url).pathname, TYPES = { float32: Float32Array, uint32: Uint32Array, uint8: Uint8Array }
function qm(file) {
  const b = readFileSync(root + file), n = b.readUInt32LE(0), h = JSON.parse(b.subarray(4, 4 + n)), at = (k) => { const [t, s, o] = h.arrays[k], C = TYPES[t], len = s.reduce((a, x) => a * x, 1); return Object.assign(new C(b.buffer.slice(b.byteOffset + 4 + n + o, b.byteOffset + 4 + n + o + len * C.BYTES_PER_ELEMENT)), { shape: s }) }
  return { meta: h.meta, at, keys: Object.keys(h.arrays) }
}
const cl = (x, a = 0, b = 255) => Math.min(b, Math.max(a, Math.round(x))), bytes = a => new Uint8Array(a.buffer, a.byteOffset, a.byteLength)
class Out {
  blobs = []; off = 0; head = {}
  blob(b) { const o = this.off; this.blobs.push(b); this.off += b.length; return [o, b.length] }
  vert(a, stride) { const n = a.byteLength / stride; return [...this.blob(E.encodeVertexBuffer(bytes(a), n, stride)), n, stride] }
  index(a) { return [...this.blob(E.encodeIndexBuffer(bytes(new Uint32Array(a)), a.length, 4)), a.length] }
  save(name) { const h = Buffer.from(JSON.stringify(this.head)), l = Buffer.alloc(4); l.writeUInt32LE(h.length); const z = gzipSync(Buffer.concat([l, h, ...this.blobs]), { level: 9 }); writeFileSync(root + 'public/' + name, z); console.log(name, (z.length / 1e6).toFixed(1), 'MB') }
}
function lods(T, P, at, w, targets, err) {
  const out = [T]; let cur = T
  for (const t of targets) {
    const want = Math.max(12, Math.floor(t / 3) * 3); if (want >= cur.length) { out.push(cur); continue }
    let [r] = S.simplifyWithAttributes(cur, P, 3, at, w.length, w, null, want, err, ['Permissive'])
    if (r.length > want * 1.6) { const [q] = S.simplifySloppy(cur, P, 3, null, want, 1); if (q.length > 11) r = q }
    out.push(r); cur = r
  }
  return out
}
/** Reorder for the vertex cache and drop unused vertices. Returns lists and old index per new vertex. */
function compact(lists, n) {
  const [remap, unique] = E.reorderMesh(new Uint32Array(lists[0]), true, true), inv = new Uint32Array(unique); let m = unique
  for (let i = 0; i < n; i++) if (remap[i] !== 0xffffffff) inv[remap[i]] = i
  return { inv, lists: lists.map((l, k) => { const r = Uint32Array.from(l, i => remap[i]); if (k) { const [m, u] = E.reorderMesh(r, true, false), back = new Uint32Array(u); m.forEach((v, i) => { if (v !== 0xffffffff) back[v] = i }); return r.map(i => back[i]) } return r }) }
}
function bounds(P) { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { const k = i % 3; a[k] = Math.min(a[k], P[i]); b[k] = Math.max(b[k], P[i]) } return [a, Math.max(b[0] - a[0], b[1] - a[1], b[2] - a[2])] }
const which = process.argv[2]
if (which !== 'figures') {
  const q = qm('data/scene.qm'), o = new Out(); o.head = { groups: {}, parts: {} }
  for (const k of q.keys.filter(k => k.endsWith('/P'))) {
    const [pre, name] = k.split('/'), g = x => q.at(`${pre}/${name}/${x}`), P = g('P'), U = g('U'), C = g('C'), A = g('A'), N = g('N'), AO = g('AO'), T = g('T'), n = P.length / 3
    if (pre === 'p' && !q.keys.includes(`i/${name}/X`) && !['rod', 'flatb', 'bowlg', 'bun'].includes(name)) continue
    const at = new Float32Array(n * 6); for (let i = 0; i < n; i++) at.set([N[i * 3], N[i * 3 + 1], N[i * 3 + 2], C[i * 3], C[i * 3 + 1], C[i * 3 + 2]], i * 6)
    const raw = pre === 'p' ? lods(T, P, at, [.3, .3, .3, .5, .5, .5], [T.length * .34, T.length * .1], .25) : [T], { inv, lists } = compact(raw, n), m = inv.length, [min, ext] = bounds(P)
    const pos = new Uint16Array(m * 4), nor = new Int8Array(m * 4), uv = new Int16Array(m * 2), tint = new Uint8Array(m * 4), aux = new Uint8Array(m * 4); let umax = 0
    inv.forEach((i, j) => {
      for (let c = 0; c < 3; c++) { pos[j * 4 + c] = cl((P[i * 3 + c] - min[c]) / ext * 65535, 0, 65535); nor[j * 4 + c] = cl(N[i * 3 + c] * 127, -127, 127); tint[j * 4 + c] = cl(C[i * 3 + c] * 255) }
      if (A[i * 2] !== 9) for (let c = 0; c < 2; c++) { umax = Math.max(umax, Math.abs(U[i * 2 + c])); uv[j * 2 + c] = cl(U[i * 2 + c] * 1000, -32767, 32767) } // the ground takes its uv from the world position
      aux.set([A[i * 2], cl(AO[i] * 255), cl(A[i * 2 + 1] * 255), 0], j * 4)
    })
    if (umax > 32.7) console.warn(name, 'uv out of range', umax)
    const e = { min, ext, pos: o.vert(pos, 8), nor: o.vert(nor, 4), uv: o.vert(uv, 4), tint: o.vert(tint, 4), aux: o.vert(aux, 4), lods: lists.map(l => o.index(l)) }
    if (pre === 'g') o.head.groups[name] = e
    else {
      let r = 0; for (let i = 0; i < P.length; i += 3) r = Math.max(r, Math.hypot(P[i], P[i + 1], P[i + 2])); e.r = r
      if (q.keys.includes(`i/${name}/X`)) { e.X = o.vert(q.at(`i/${name}/X`), 4 * 12); e.C = o.vert(q.at(`i/${name}/C`), 12); e.G = [...o.blob(q.at(`i/${name}/G`))] } // X is column-major 4 vec3
      o.head.parts[name] = e; if (T.length > 900) console.log(name, lists.map(l => l.length / 3).join(' '))
    }
  }
  o.head.names = Object.keys(o.head.groups); o.save('scene.bin')
}
if (which !== 'scene') {
  const q = qm('data/figures.qm'), o = new Out()
  for (const [name, meta] of Object.entries(q.meta)) {
    const g = x => q.at(`${name}/${x}`), P = g('P'), N = g('N'), R = g('R'), T = g('T'), C = g('C'), Z = g('Z'), n = R.length / 3, F = P.length / 3 / n, P0 = P.slice(0, n * 3), at = new Float32Array(n * 6), kind = name[0]
    for (let i = 0; i < n; i++) at.set([N[i * 3], N[i * 3 + 1], N[i * 3 + 2], C[i * 3], C[i * 3 + 1], C[i * 3 + 2]], i * 6)
    const goal = { p: [15000, 3400, 900], h: [26000, 3200, 600], b: [30000, 6000, 1500] }[kind].map(x => x * 3), l = lods(T, P0, at, [.02, .02, .02, .05, .05, .05], goal, .05).slice(1), { inv, lists } = compact(l, n), m = inv.length, [min, ext] = bounds(P), [rmin, rext] = bounds(R)
    const rest = new Uint16Array(m * 4), tint = new Uint8Array(m * 4), frames = []
    inv.forEach((i, j) => { for (let c = 0; c < 3; c++) { rest[j * 4 + c] = cl((R[i * 3 + c] - rmin[c]) / rext * 65535, 0, 65535); tint[j * 4 + c] = cl(C[i * 3 + c] * 127) } tint[j * 4 + 3] = Z[i] })
    for (let f = 0; f < F; f++) {
      const a = new Uint16Array(m * 4)
      inv.forEach((i, j) => {
        const b = (f * n + i) * 3; for (let c = 0; c < 3; c++) a[j * 4 + c] = cl((P[b + c] - min[c]) / ext * 65535, 0, 65535)
        let [x, y, z] = [N[b], N[b + 1], N[b + 2]]; const s = Math.abs(x) + Math.abs(y) + Math.abs(z) + 1e-9; x /= s; y /= s; if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)] // octahedral normal
        a[j * 4 + 3] = cl((x * .5 + .5) * 255) | (cl((y * .5 + .5) * 255) << 8)
      })
      frames.push(o.vert(a, 8))
    }
    o.head[name] = { ...meta, min, ext, rmin, rext, rest: o.vert(rest, 8), tint: o.vert(tint, 4), frames, lods: lists.map(x => o.index(x)) }; if (name === 'p/w_walk' || kind !== 'p') console.log(name, m, lists.map(x => x.length / 3).join(' '))
  }
  o.save('figures.bin')
}
