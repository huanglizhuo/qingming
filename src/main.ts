import * as THREE from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { Pack, U, download, eye, groupMesh, layerTexture, partKit, placed, surface, type Batch, type FigurePack, type ScenePack } from './assets'
import { Crowd } from './people'
import { makeRenderer, makeSky, makeSun, makeWater } from './render'
import { F, H, IMG_H, IMG_W, U0, VH, Z0, groundY, inRiver, layout, onDeck } from './space'

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const canvas = $<HTMLCanvasElement>('#c'), paint = $<HTMLImageElement>('#paint'), split = $('#split'), hint = $('#hint'), card = $('#card'), go = $('#go')
const renderer = makeRenderer(canvas), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(45, 1, 0.3, 420)

// ---- scene ----
const INFO: Record<string, [string, string]> = {
  bridge: ['虹桥', '木构拱桥，全桥无柱。巨木交叠成拱，横木贯穿捆束，一跨过河，船只可从桥下通行。'],
  huabiao: ['华表', '桥头四角各立一根，柱顶有十字木和立鹤，用来测风，也是桥的标识。'],
  mainboat: ['过桥大船', '船已近桥洞，桅杆正在放倒，船工撑篙、顶梁、呼喊，是全卷最紧张的一刻。'],
  mainmast: ['人字桅', '可放倒的桅杆。船过虹桥前须放下，绳索正由船工牵拉。'],
  boat: ['停泊的船', '汴河上的客船与货船，苇席作篷，船侧开窗。'],
  gate: ['脚店彩楼欢门', '竹木扎成的门楼，酒店的招牌。灯箱上写“十千脚店”，酒旗写“新酒”。'],
  inn: ['脚店店堂', '彩楼欢门后面的店屋。脚店从正店批酒零卖，兼供歇脚。'],
  house_gable: ['临街瓦屋', '悬山顶民居，山面朝向街口。'], house_front: ['近景瓦屋', '画面最前方的屋顶，只露出上半部。'],
  house_right: ['河岸房屋', '临河铺面，柳树掩映。'], tavern: ['临河食铺', '敞开的店堂里摆着桌凳，客人临河而坐。'],
  far_hut: ['对岸茅棚', '对岸的草顶小棚。'], far_shops: ['对岸店铺', '沿河一排敞棚铺面，多为茶酒饭食。'], far_pavilion: ['对岸棚屋', '临水棚屋，供人歇坐。'], far_tavern: ['对岸酒肆', '河对岸的店家。'], far_market: ['对岸摊铺', '桌凳成排，尚待客人。'],
  stall: ['桥头摊铺', '席棚、案桌和货物一直摆到桥面上，占道经营在当时已成问题。'], umbrella: ['大伞', '街边摊贩用的遮阳伞，伞下常设饮食。'],
  cart: ['双轮大车', '高轮货车，用骡牛牵引，车上盖着苇席。'], sedan: ['轿子', '两人肩抬的小轿，正在上桥。'], tree: ['柳树', '汴河两岸的老柳，枝干粗短，新条细长，点明时令。'],
  quay: ['石岸', '桥基处的条石驳岸。'], inferred: ['画外补建', '原画没有画到这里，按同类建筑推测补全。'],
}
type Hit = { title: string; text: string; inferred?: boolean; at?: [number, number] }
const world = new THREE.Group(), boat = new THREE.Group(), mast = new THREE.Group(), batches: Batch[] = []
let crowd: Crowd, water: ReturnType<typeof makeWater>
scene.add(world, boat); boat.add(mast)
boat.position.fromArray(layout.boat.pos); boat.rotation.y = layout.boat.rot

function sign(w: number, h: number, pos: number[], draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, yaw = 0) {
  const c = document.createElement('canvas'); c.width = 256 * w / Math.max(w, h) * 2; c.height = 256 * h / Math.max(w, h) * 2
  draw(c.getContext('2d')!, c.width, c.height)
  const tex = new THREE.CanvasTexture(c); tex.anisotropy = 8; tex.colorSpace = THREE.SRGBColorSpace
  const mat = new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: .9 })
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(pos[0], pos[1], pos[2]); m.rotation.y = yaw; m.name = 'gate'; m.castShadow = m.receiveShadow = true; world.add(m)
}
const text = (bg: string, fg: string, lines: string[], size: number) => (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = `600 ${size * w}px "Kaiti SC","STKaiti","KaiTi",serif`; g.textAlign = 'center'; g.textBaseline = 'middle'
  lines.forEach((s, i) => g.fillText(s, w / 2, (h * (i + 0.5)) / lines.length))
}
function signs() {
  const s = layout.signs
  sign(0.56, 1.05, s.sign, text('#f3e6cc', '#2b211c', ['十', '千', '脚', '店'], 0.42))
  sign(0.34, 1.5, [s.door[0], s.door[1], s.door[2] + 0.12], text('#ead8b6', '#2b211c', ['天', '之'], 0.7))
  sign(0.34, 1.5, [s.door0[0], s.door0[1], s.door0[2] + 0.12], text('#ead8b6', '#2b211c', ['美', '禄'], 0.7))
  sign(1.5, 2.1, s.banner, (g, w, h) => { for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#f0e2c6' : '#6f6a66'; g.fillRect((i * w) / 5, 0, w / 5 + 1, h) } text('#0000', '#2b211c', ['新', '酒'], 0.3)(g, w, h) })
}

// Walls and furniture as a map of blocked 15 cm cells, filled from every triangle between knee and head height.
const CELL = .15, GX = 960, GZ = 660, solid = new Uint8Array(GX * GZ), cell = (x: number, z: number) => Math.floor((x + 72) / CELL) + GX * Math.floor((z + 49.5) / CELL)
function block(m: THREE.Mesh) {
  const p = m.geometry.getAttribute('position'), ix = m.geometry.index!.array, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3()
  for (let i = 0; i < ix.length; i += 3) {
    a.fromBufferAttribute(p, ix[i]).applyMatrix4(m.matrixWorld); b.fromBufferAttribute(p, ix[i + 1]).applyMatrix4(m.matrixWorld); c.fromBufferAttribute(p, ix[i + 2]).applyMatrix4(m.matrixWorld)
    const g = groundY(a.x, a.z); if (Math.max(a.y, b.y, c.y) < g + .4 || Math.min(a.y, b.y, c.y) > g + 1.5) continue
    const n = Math.min(60, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / .12)); for (let u = 0; u <= n; u++) for (let v = 0; u + v <= n; v++) { const w = n - u - v, y = (a.y * u + b.y * v + c.y * w) / n; if (y > g + .4 && y < g + 1.5) solid[cell((a.x * u + b.x * v + c.x * w) / n, (a.z * u + b.z * v + c.z * w) / n)] = 1 }
  }
}
const blocked = (x: number, z: number) => { for (let i = 0; i < 8; i++) if (solid[cell(x + Math.cos(i * .785) * .25, z + Math.sin(i * .785) * .25)]) return true; return false }

// ---- views ----
type Mode = 'scroll' | 'orbit' | 'walk'
let mode: Mode = 'scroll', W = 1, HH = 1, compare = false, cut = 0.5
const view = { u: 2000, v: 560, h: 1100 } // painting window: centre and height in pixels
const orbit = new OrbitControls(cam, canvas)
Object.assign(orbit, { enableDamping: true, maxPolarAngle: 1.5, minDistance: 3, maxDistance: 90, zoomToCursor: true })
const look = { yaw: 0, pitch: 0 }, keys = new Set<string>()
let fly: { t: number; p0: THREE.Vector3; q0: THREE.Quaternion; p1: THREE.Vector3; q1: THREE.Quaternion; then: () => void } | null = null
const HINT: Record<Mode, string> = matchMedia('(pointer:coarse)').matches ? { scroll: '拖动展卷，双指缩放，点人物或房屋看原画', orbit: '单指旋转，双指平移缩放', walk: '拖动转头，按住“前行”走动' } : { scroll: '拖动展卷，滚轮缩放，点击人物或房屋看原画', orbit: '左键旋转，右键平移，滚轮推近', walk: 'W A S D 行走，Shift 快走，拖动转头' }
const EYE = 1.6

function scrollCamera() {
  const min = Math.min(IMG_H, (IMG_W * HH) / W)
  view.h = THREE.MathUtils.clamp(view.h, 160, min); const w = (view.h * W) / HH
  view.u = THREE.MathUtils.clamp(view.u, w / 2, IMG_W - w / 2); view.v = THREE.MathUtils.clamp(view.v, view.h / 2, IMG_H - view.h / 2)
  const n = cam.near / F
  cam.position.set(0, H, Z0); cam.quaternion.identity()
  cam.projectionMatrix.makePerspective((view.u - w / 2 - U0) * n, (view.u + w / 2 - U0) * n, (VH - view.v + view.h / 2) * n, (VH - view.v - view.h / 2) * n, cam.near, cam.far)
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  const k = HH / view.h
  paint.style.transform = `translate(${W / 2 - view.u * k}px,${HH / 2 - view.v * k}px) scale(${k})`
  const x = (cut * W - W / 2) / k + view.u
  paint.style.clipPath = `inset(0 ${IMG_W - x}px 0 0)`; split.style.left = cut * 100 + '%'; split.setAttribute('aria-valuenow', String(Math.round(cut * 100)))
}
function lens(fov: number) { cam.fov = fov; cam.updateProjectionMatrix() }
function setCompare(on: boolean) {
  compare = on
  if (on) { if (!paint.src) paint.src = '/painting.jpg'; if (mode !== 'scroll') setMode('scroll') }
  paint.style.display = split.style.display = on ? 'block' : 'none'; $('#cmp').setAttribute('aria-pressed', String(on))
}
function setMode(m: Mode, at?: { p: number[]; t: number[] }) {
  mode = m; fly = null; keys.clear(); if (m !== 'scroll') setCompare(false)
  document.querySelectorAll<HTMLElement>('nav [data-m]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === m)))
  hint.textContent = HINT[m]; orbit.enabled = m === 'orbit'; go.style.display = m === 'walk' && matchMedia('(pointer:coarse)').matches ? 'block' : 'none'
  if (m === 'scroll') return
  const d = at ?? (m === 'orbit' ? { p: [-20, 24, 40], t: [2, 0, -4] } : { p: [-6.2, 0, 5.2], t: [2, 2.2, -5] })
  const p1 = new THREE.Vector3(...d.p as [number, number, number]), t = new THREE.Vector3(...d.t as [number, number, number])
  if (m === 'walk') p1.y = groundY(p1.x, p1.z) + EYE
  const o = new THREE.PerspectiveCamera(); o.position.copy(p1); o.lookAt(t)
  if (cam.position.z === Z0 && cam.position.y === H) { cam.position.set(0, 32, 58); cam.lookAt(0, 0, 0) }
  lens(m === 'walk' ? 62 : 38)
  fly = { t: 0, p0: cam.position.clone(), q0: cam.quaternion.clone(), p1, q1: o.quaternion.clone(), then: () => {
    orbit.target.copy(t); const e = new THREE.Euler().setFromQuaternion(cam.quaternion, 'YXZ'); look.yaw = e.y; look.pitch = e.x } }
}
const SPOTS: [string, Mode, number[], number[]][] = [
  ['桥心', 'walk', [-3.4, 0, -7.6], [6.3, 5.6, -10.6]], ['桥下险情', 'orbit', [2.6, 2.2, 5], [6.5, 1.8, -8]], ['十字街口', 'walk', [-9.2, 0, 17], [-13, 1.2, 8]],
  ['脚店门前', 'walk', [-14.6, 0, 20.4], [-19, 2.6, 14]], ['隔岸回望', 'orbit', [22, 12, -34], [0, 1, -3]],
]
for (const [name, m, p, t] of SPOTS) { const b = document.createElement('button'); b.textContent = name; b.onclick = () => setMode(m, { p, t }); $('#spots').append(b) }
document.querySelectorAll<HTMLElement>('nav [data-m]').forEach(b => (b.onclick = () => setMode(b.dataset.m as Mode)))
$('#cmp').onclick = () => setCompare(!compare)

function walk(dt: number) {
  const f = +(keys.has('KeyW') || keys.has('ArrowUp')) - +(keys.has('KeyS') || keys.has('ArrowDown')), s = +(keys.has('KeyD') || keys.has('ArrowRight')) - +(keys.has('KeyA') || keys.has('ArrowLeft'))
  if (f || s) {
    const v = new THREE.Vector3(s, 0, -f).normalize().applyAxisAngle(THREE.Object3D.DEFAULT_UP, look.yaw), step = dt * (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 5 : 2.4)
    // try the full move, then each axis alone, so walls and banks are slid along
    for (const d of [v, new THREE.Vector3(v.x, 0, 0), new THREE.Vector3(0, 0, v.z)]) {
      const len = d.length(); if (len < 0.05) continue
      const x = cam.position.x + d.x * step, z = cam.position.z + d.z * step
      if (Math.abs(x) > 60 || Math.abs(z) > 45 || inRiver(x, z)) continue
      if (onDeck(cam.position.x, cam.position.z) !== onDeck(x, z) && groundY(x, z) + groundY(cam.position.x, cam.position.z) > 0.9) continue // bridge railings
      if (blocked(x, z) && !blocked(cam.position.x, cam.position.z)) continue
      cam.position.x = x; cam.position.z = z; break
    }
  }
  cam.position.y += (groundY(cam.position.x, cam.position.z) + EYE - cam.position.y) * Math.min(1, dt * 10)
  cam.quaternion.setFromEuler(new THREE.Euler(look.pitch, look.yaw, 0, 'YXZ'))
}

// ---- input ----
const ptr = new Map<number, [number, number]>(); let moved = 0
canvas.addEventListener('pointerdown', e => { if (!ptr.size) moved = 0; ptr.set(e.pointerId, [e.clientX, e.clientY]); if (mode !== 'orbit') canvas.setPointerCapture(e.pointerId) })
canvas.addEventListener('pointermove', e => {
  const p = ptr.get(e.pointerId); if (!p) return
  const dx = e.clientX - p[0], dy = e.clientY - p[1]; moved += Math.abs(dx) + Math.abs(dy)
  if (mode === 'scroll') {
    const k = view.h / HH
    if (ptr.size === 2) { const q = [...ptr].find(([i]) => i !== e.pointerId)![1]; const a = Math.hypot(p[0] - q[0], p[1] - q[1]), b = Math.hypot(e.clientX - q[0], e.clientY - q[1]); zoom(a / Math.max(b, 1), (e.clientX + q[0]) / 2, (e.clientY + q[1]) / 2) }
    view.u -= (dx * k) / ptr.size; view.v -= (dy * k) / ptr.size
  } else if (mode === 'walk') { look.yaw += dx * 0.0035; look.pitch = THREE.MathUtils.clamp(look.pitch + dy * 0.0035, -1.2, 1.2) }
  ptr.set(e.pointerId, [e.clientX, e.clientY])
})
const up = (e: PointerEvent) => { if (ptr.delete(e.pointerId) && !ptr.size && moved < 6 && e.type === 'pointerup') pickAt(e.clientX, e.clientY) }
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up)
function zoom(k: number, x: number, y: number) { const a = view.h, b = THREE.MathUtils.clamp(a * k, 160, Math.min(IMG_H, (IMG_W * HH) / W)); view.u += ((x - W / 2) * (a - b)) / HH; view.v += ((y - HH / 2) * (a - b)) / HH; view.h = b }
canvas.addEventListener('wheel', e => { e.preventDefault(); if (mode === 'scroll') e.ctrlKey || Math.abs(e.deltaX) < Math.abs(e.deltaY) ? zoom(Math.exp(e.deltaY * 0.0015), e.clientX, e.clientY) : (view.u += e.deltaX * view.h / HH) }, { passive: false })
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey) return; keys.add(e.code); if (e.code === 'Escape') card.hidden = true; if (mode === 'walk' && e.code.startsWith('Arrow')) e.preventDefault() })
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear())
go.onpointerdown = () => keys.add('KeyW'); go.onpointerup = go.onpointercancel = go.onpointerleave = () => keys.delete('KeyW')
split.onpointerdown = e => split.setPointerCapture(e.pointerId)
split.onpointermove = e => { if (split.hasPointerCapture(e.pointerId)) cut = THREE.MathUtils.clamp(e.clientX / W, 0.02, 0.98) }
split.onkeydown = e => { cut = THREE.MathUtils.clamp(cut + (e.key === 'ArrowRight' ? 0.03 : e.key === 'ArrowLeft' ? -0.03 : 0), 0.02, 0.98) }

const ray = new THREE.Raycaster()
function pickAt(x: number, y: number) {
  const ndc = new THREE.Vector4((x / W) * 2 - 1, 1 - (y / HH) * 2, 0.5, 1).applyMatrix4(cam.projectionMatrixInverse)
  ray.set(cam.getWorldPosition(new THREE.Vector3()), new THREE.Vector3(ndc.x / ndc.w, ndc.y / ndc.w, ndc.z / ndc.w).normalize().transformDirection(cam.matrixWorld))
  const who = crowd.pick(ray.ray), hits = ray.intersectObjects(scene.children, true)
  if (who && (!hits.length || who.d < hits[0].distance + .5)) { const f = who.f; return show({ title: f.title, text: f.inferred ? '原画中桥背一侧被桥拱挡住，此人按常理补上。' : f.text, inferred: f.inferred, at: [f.u, f.v + 45] }) }
  for (const h of hits) {
    const info = INFO[h.object.name]; if (!info) { if (h.object.name === 'water' || h.object.name === 'land') break; continue }
    const D = Z0 - h.point.z
    return show({ title: info[0], text: info[1], inferred: h.object.name === 'inferred', at: [U0 + (h.point.x * F) / D, VH + ((H - h.point.y) * F) / D] })
  }
  card.hidden = true
}
async function show(h: Hit) {
  const [t, p] = [card.querySelector('h2')!, card.querySelector('p')!], c = card.querySelector('canvas')!, person = h.text.length && Object.values(INFO).every(i => i[0] !== h.title)
  t.textContent = h.title; if (h.inferred) { const e = document.createElement('em'); e.textContent = '推测'; t.append(e) }
  p.textContent = h.text; const inside = !h.inferred && !!h.at && h.at[0] > 0 && h.at[0] < IMG_W && h.at[1] > 0 && h.at[1] < IMG_H
  c.style.display = inside ? 'block' : 'none'; card.hidden = false
  if (inside) { if (!paint.src) paint.src = '/painting.jpg'; await paint.decode(); const w = person ? 260 : 640, hh = (w * 380) / 600; c.getContext('2d')!.drawImage(paint, THREE.MathUtils.clamp(h.at![0] - w / 2, 0, IMG_W - w), THREE.MathUtils.clamp(h.at![1] - hh / 2, 0, IMG_H - hh), w, hh, 0, 0, 600, 380) }
}
card.querySelector('button')!.onclick = () => (card.hidden = true)

// ---- the boat passes under the bridge ----
const P0 = boat.position.clone(), R0 = boat.rotation.y
const route = new THREE.CatmullRomCurve3([P0, new THREE.Vector3(7, -1.2, -7.5), new THREE.Vector3(1.1, -1.2, -8), new THREE.Vector3(-8, -1.2, -9.4), new THREE.Vector3(-19, -1.2, -8.2), new THREE.Vector3(-32, -1.2, -6.5)])
let sail = 0, sailing = false
$('#sail').onclick = () => { sailing = !sailing; $('#sail').setAttribute('aria-pressed', String(sailing)); $('#sail').textContent = sailing ? '船归原位' : '放舟过桥' }
function moveBoat(dt: number, t: number) {
  sail = THREE.MathUtils.clamp(sail + (sailing ? dt / 34 : -dt / 5), 0, 1)
  const k = THREE.MathUtils.smoothstep(sail, 0.12, 1), a = route.getPointAt(k), d = route.getTangentAt(Math.max(k, 0.001)), turn = Math.atan2(d.z, -d.x), blend = THREE.MathUtils.smoothstep(k, 0, 0.12)
  boat.position.copy(a); boat.position.y += Math.sin(t * 0.9) * 0.025 * (compare ? 0 : 1); boat.rotation.y = R0 + (turn - R0) * blend; boat.rotation.x = Math.sin(t * 0.7) * 0.006
  mast.rotation.z = -THREE.MathUtils.smoothstep(sail, 0, 0.14) * 0.26; // rests just above the mat roof
  crowd.duck = THREE.MathUtils.smoothstep(sail, 0, .14)
}

// ---- loop ----
let dpr = Math.min(devicePixelRatio, 2)
function resize() { W = innerWidth; HH = innerHeight; renderer.setPixelRatio(dpr); renderer.setSize(W, HH, false); water?.getRenderTarget().setSize(W * dpr / 2, HH * dpr / 2); cam.aspect = W / HH; if (mode !== 'scroll') cam.updateProjectionMatrix() }
addEventListener('resize', resize)
let last = 0, clock = 0, slow = 0, moveSun: ReturnType<typeof makeSun>
const stats = { frames: 0, ms: 16, calls: 0, tris: 0 }, seen = new THREE.Matrix4(), focus = new THREE.Vector3(), dir = new THREE.Vector3()
function frame(now: number) {
  const raw = now - last, dt = Math.min(0.05, raw / 1000); last = now; stats.frames++; if (raw < 200) stats.ms += (raw - stats.ms) * .04
  // too slow for a second: draw fewer pixels
  slow = stats.ms > 26 ? slow + 1 : 0; if (slow > 60 && dpr > .8) { dpr *= .8; slow = 0; stats.ms = 16; resize() }
  clock += dt; U.uTime.value = clock
  if (fly) { fly.t = Math.min(1, fly.t + dt / 1.4); const k = fly.t * fly.t * (3 - 2 * fly.t); cam.position.lerpVectors(fly.p0, fly.p1, k); cam.quaternion.slerpQuaternions(fly.q0, fly.q1, k); if (fly.t === 1) { const f = fly; fly = null; f.then() } }
  else if (mode === 'orbit') orbit.update(dt)
  else if (mode === 'walk') walk(dt)
  if (mode === 'scroll') scrollCamera()
  moveBoat(dt, clock); crowd.update(clock, compare ? 0 : 1); boat.updateMatrixWorld(true); cam.updateMatrixWorld()
  eye.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); eye.half = HH * dpr / 2; eye.px = cam.projectionMatrix.elements[5] * eye.half
  const still = eye.m.equals(seen); if (!still) seen.copy(eye.m); for (const b of still ? crowd.batches : batches) b.update()
  // shadows cover what the camera is looking at
  if (mode === 'scroll') { const d = F * H / (view.v - VH); focus.set((view.u - U0) * d / F, 0, Z0 - d) } else { cam.getWorldDirection(dir); const far = mode === 'walk' ? 16 : THREE.MathUtils.clamp(dir.y < -.05 ? cam.position.y / -dir.y : 40, 8, 60); focus.copy(cam.position).addScaledVector(dir, far).setY(0) }
  const reach = mode === 'scroll' ? view.h * Math.max(1, W / HH) / F * 48 + 6 : mode === 'walk' ? 26 : THREE.MathUtils.clamp(focus.distanceTo(cam.position) * .8, 18, 54)
  if (moveSun(focus, reach) || stats.frames % 3 === 0) renderer.shadowMap.needsUpdate = true
  renderer.render(scene, cam); stats.calls = renderer.info.render.calls; stats.tris = renderer.info.render.triangles
}

download(['/scene.bin', '/figures.bin', '/tex_color.jpg', '/tex_normal.jpg', '/sky.hdr'], k => { $('#load').textContent = `展卷中… ${Math.min(99, Math.round(k * 100))}%` }).then(async ([sb, fb, tc, tn, sky]) => {
  await MeshoptDecoder.ready; const sp = new Pack(sb) as ScenePack, fp = new Pack(fb) as FigurePack
  ;[U.tCol.value, U.tNor.value] = await Promise.all([layerTexture(tc, renderer), layerTexture(tn, renderer)]); makeSky(renderer, scene, sky); moveSun = makeSun(scene, matchMedia('(pointer:coarse)').matches ? 2048 : 4096)
  mast.position.set(-0.08 * layout.boat.len, 2.7, 0); const mat = surface('merged'), home = (g: string) => (g === 'mainmast' ? mastIn : g === 'mainboat' ? boat : world), mastIn = new THREE.Group(); mastIn.position.copy(mast.position).negate(); mast.add(mastIn)
  let tip = new THREE.Vector3(0, -1, 0)
  for (const name of sp.head.names) {
    const m = groupMesh(sp, name, mat); home(name).add(m)
    if (name === 'mainmast') { const p = m.geometry.getAttribute('position'), v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).multiplyScalar(m.scale.x).add(m.position); if (v.y > tip.y) tip = v.clone() } }
    if (/^(house|tavern|inn|gate|far_|stall|cart|inferred|sedan|tree|umbrella)/.test(name)) { m.updateMatrixWorld(true); block(m) }
  }
  const { batches: b, spots } = placed(sp, partKit(sp), home); batches.push(...b)
  for (const s of spots) if (s.y < 1.2 + groundY(s.x, s.z) && /^(table|bench|jar|stove|barrel|sack|bucket|deepb|basket)$/.test(s.part)) for (let i = 0; i < 9; i++) solid[cell(s.x + (i % 3 - 1) * .2, s.z + (Math.floor(i / 3) - 1) * .2)] = 1
  water = makeWater(512, 512); world.add(water); signs(); scene.updateMatrixWorld(true)
  crowd = new Crowd(fp, sp, spots.filter(s => s.part === 'bench' || s.part === 'stool'), world, boat, () => boat.worldToLocal(mastIn.localToWorld(tip.clone()))); batches.push(...crowd.batches)
  resize(); setMode('scroll'); renderer.setAnimationLoop(frame)
  $('#load').style.opacity = '0'; setTimeout(() => $('#load').remove(), 700)
}).catch(e => { $('#load').textContent = '载入失败：' + e.message; console.error(e) })
if (import.meta.env.DEV) Object.assign(window, { q: { view, cam, setMode, look, stats, scene, renderer, boat, setCompare, get crowd() { return crowd }, set cut(v: number) { cut = v } } })
