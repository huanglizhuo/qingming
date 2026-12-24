// Resolve every figure of src/people.ts to its place in the scene and write data/people.json for Blender (tools/scene.py).
// Runs the site's own Crowd code, so the positions are exactly the approved ones. Run: node tools/people.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { createServer } from 'vite'
const root = new URL('..', import.meta.url).pathname, s = await createServer({ root, configFile: false, server: { middlewareMode: true, ws: false }, appType: 'custom', logLevel: 'error', cacheDir: (process.env.TMPDIR ?? '/tmp') + '/qm-vite', optimizeDeps: { noDiscovery: true } })
const A = await s.ssrLoadModule('/src/assets.ts'), P = await s.ssrLoadModule('/src/people.ts'), T = await s.ssrLoadModule('three'), layout = JSON.parse(readFileSync(root + 'data/layout.json'))
await (await s.ssrLoadModule('three/addons/libs/meshopt_decoder.module.js')).MeshoptDecoder.ready
const pack = f => { const b = gunzipSync(readFileSync(root + 'public/' + f)); return new A.Pack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }
const sp = pack('scene.bin'), fp = pack('figures.bin'), world = new T.Group(), boat = new T.Group(); boat.position.fromArray(layout.boat.pos); boat.rotation.y = layout.boat.rot; world.add(boat)
const { spots } = A.placed(sp, A.partKit(sp), g => g.startsWith('main') ? boat : world)
const c = new P.Crowd(fp, sp, spots.filter(s => s.part === 'bench' || s.part === 'stool'), world, boat, () => new T.Vector3(-1, 9, 0)), r = x => +x.toFixed(4)
const out = c.list.map(f => ({ id: f.id, act: f.act, body: f.body, prop: f.prop, pos: f.pos.toArray().map(r), yaw: r(f.yaw), scale: r(f.scale), title: f.title, u: f.u, v: f.v, crew: f.crew, inferred: !!f.inferred, coat: f.coat.map(r), legs: f.legs.map(r) }))
console.assert(out.length > 200 && out.every(f => f.pos.every(Number.isFinite)))
writeFileSync(root + 'data/people.json', JSON.stringify(out)); console.log(out.length, 'figures'); await s.close(); process.exit()
