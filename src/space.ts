// The camera fitted to the painting. Keep the constants in sync with tools/build_scene.py.
import { Vector3 } from 'three'
import layout from '../data/layout.json'

export const F = 4100, H = 30.5, VH = -1374, U0 = 2150, Z0 = 60
export const IMG_W = 4300, IMG_H = 1400
export { layout }

const { a, t, n, span, rise, width } = layout.bridge
/** Distance along (s) and across (w) the bridge for a world position. */
const bridgeCoords = (x: number, z: number) => [(x - a[0]) * t[0] + (z - a[2]) * t[2], (x - a[0]) * n[0] + (z - a[2]) * n[2]]
export const deckHeight = (s: number) => {
  const q = (s - span / 2) / ((span / 2) * 1.014), y = rise * (1 - q * q)
  return 0.5 * (y + Math.sqrt(y * y + 0.35))
}
/** Point on the deck, s metres along and w across. */
export const deckPoint = (s: number, w: number) => new Vector3(a[0] + t[0] * s + n[0] * w, Math.max(0, deckHeight(s)), a[2] + t[2] * s + n[2] * w)
export function onDeck(x: number, z: number, pad = 0) {
  const [s, w] = bridgeCoords(x, z)
  return s > -2.5 && s < span + 2.5 && w >= pad && w <= width - pad
}
export const groundY = (x: number, z: number) => (onDeck(x, z) ? Math.max(0, deckHeight(bridgeCoords(x, z)[0])) : 0)

const bankZ = (line: number[][], x: number) => {
  let i = line.findIndex(p => p[0] > x)
  if (i < 0) return line[line.length - 1][2]
  if (i === 0) return line[0][2]
  const [p, q] = [line[i - 1], line[i]]
  return p[2] + ((q[2] - p[2]) * (x - p[0])) / (q[0] - p[0])
}
export const inRiver = (x: number, z: number) => !onDeck(x, z, 0.3) && z < bankZ(layout.near, x) + 0.3 && z > bankZ(layout.far, x) - 0.3

/** World point on the ray of painting pixel (u,v) at camera distance d. */
const ray = (u: number, v: number, d: number) => new Vector3(((u - U0) * d) / F, H - ((v - VH) * d) / F, Z0 - d)
/** Feet position of something whose top, h metres up, is painted at (u,v). `y` pins the floor height. */
export function place(u: number, v: number, h: number, y?: number) {
  if (y !== undefined) return ray(u, v, (F * (H - y - h)) / (v - VH)).setY(y)
  let p = ray(u, v, 38)
  for (let d = 38; d < 130; d += 0.02) {
    p = ray(u, v, d)
    const g = groundY(p.x, p.z)
    if (p.y - h <= g) return p.setY(g)
  }
  return p.setY(0)
}
