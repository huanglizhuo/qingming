// Every figure in the segment, traced from the scroll. One entry per figure:
//   u v  action  facing  body+tone  [options]
// (u,v) is the top of the head in bridge.jpg pixels. Facing is a compass point with S toward the viewer.
// body: w worker, h bamboo hat, r robe+cap, b robe+bun, k short jacket+cap.  tone: l light, g grey, d dark, r russet, o olive
// options: y=<floor height>  L=<walk length m>  p=<prop>  s=<scale>  n=<note key>
// The far slope is hidden behind the crown of the bridge in the painting: "@s w" = metres along / across, shown as inferred.
const BEHIND = `@13.2 6.8 walk SW wl L=3|@14 4.6 talk E wg|@14.2 3.6 talk W kl|@15.2 6.2 carry SW wl L=4 p=baskets|@16 2.2 lean SE wl|@16.6 1.4 lean SE wg|@17 7.6 lean NW wl|@17.6 5.2 walk NE rg L=4|@18.4 3 walk SW kl L=3 p=stick
@19 7.5 lean NW kg|@19.6 4.6 stand S bd|@20.2 5.6 talk W wl|@21 2 stand W wl|@21.6 6.6 walk SW wg L=4|@15 1.3 lean SE kl|@18 1.3 lean SE wl`
const STREET = `
1690 295 lean W wl|1710 335 stand E rr|1740 235 lean SW wg|1730 275 stand W wl|1770 208 lean W wl|1800 195 stand S wg|1825 193 lean W wl|1865 160 stand W wl
1870 190 stand S wl|1905 165 talk S rr|1950 180 stand SE bg|1868 212 talk W wl|1682 372 stand NE kg|2036 165 stand S wl|2135 232 offer SW kg n=cakes|1925 322 walk SW wl L=1 p=faggot n=wood|2245 118 stand W kl|2312 112 talk SW kg|2330 102 talk E wl|2358 120 stand S wg|2262 205 lean SE wl|2312 282 lean S wl y=0 n=under|2372 280 lean S wl y=0 n=under|1965 130 stand E wg|2000 128 talk S wl|2005 200 walk E wg L=2|1955 247 point E kg|1900 292 point W wg|1980 280 point E kl
1780 305 pull SW wl|2110 112 stand S rl|2090 250 point W kg n=wave|2030 300 lean E wl|2075 292 lean SE kl|2000 325 talk E wg|1985 345 lean SE kl|1940 362 stand E hg|1960 385 stand E hg
1950 420 lean SE kl|1935 455 lean E wl|1865 420 point E wg n=wave|1770 397 sedan SW wg n=sedan|1882 330 sedan SW wl n=sedan|1820 475 stand N wr|1734 508 ride NE kl y=1.45 n=rider
1560 480 sit SE kg|1510 470 stand SE wl|1480 490 point W wl|1455 515 lean W wg|1495 520 stand SE wl|1440 565 lean W wg|1385 575 lean W wl|1495 595 stand NE wl|1575 608 carry SW wl L=3 p=kegs n=porter
1685 643 stand SE bl|1770 580 stand E wl|1820 585 stand E kg|1867 592 point E wg n=wave|1840 630 point E kl|1520 690 walk N wl L=2|1480 650 stand NE wg|1430 672 lean W wg|1490 770 point W kg n=broker
1545 800 stand NE bd n=broker|1590 757 offer E kl|1715 755 talk E kg|1750 785 lean SE wr|1810 795 lean E wg
2145 130 lean SE wl|2210 140 lean SE wg|2238 100 stand S rl|2285 135 lean SE wg|2305 155 lean SE wl|2345 140 lean E wg|2235 165 stand SE wl|2280 170 lean SE wg|2380 155 lean SE wl|2395 122 lean SE kg
2445 135 lean SE wl|2485 115 lean SE kl|2520 113 lean SE kg|2560 125 lean SE wl|2595 130 lean SE wg|2630 143 lean SE wl|2715 170 lean SE wg|2738 178 lean SE wl|2760 195 lean S wg|2200 185 pull SW wl
2180 210 lean E wl p=baskets|2255 195 lean S wl|2330 185 lean SE wl n=rope|2415 150 lean SE wl|2660 150 lean SE wl
1440 885 carry NW wg L=3 p=baskets n=porter|1580 905 pull SW wl L=0|1780 830 point W kg|1815 838 stand S wl|1865 850 stand S bg|1890 860 stand N wl|1920 820 stand N wl|1945 860 stand N wl|1980 830 stand N wg|1795 935 stand N wl|1835 932 stand N kg|1872 938 stand N wl|1908 922 stand N wl|1680 828 stand S wr s=.7|1415 690 lean E kl
1995 855 stand NW wl|2015 905 stand N wg|1985 950 sit W wl|2085 900 sit E wl|2205 900 eat S kg|2165 895 eat E kl|2265 1000 sit N wg|2335 875 stand E wl|2520 845 point NE wl n=shout|2560 865 point NE wl n=shout|2540 960 sit E wl
1480 1195 offer E wl|1482 1250 squat N wg|1370 1220 stand SE wl p=baskets n=porter|1705 1185 sit S kl n=drink
1010 862 lean E wl n=vendor|1125 862 stand S kg|1165 870 stand S rd n=scholar|1210 862 sit S wl|1255 860 talk SE kl|1105 900 sit N wg|1240 910 eat S wl|1265 980 lean W wr|1112 945 walk W wl L=6 p=stick n=drover
1275 1030 pull S wr n=muleteer|1400 950 push SW wr|805 1050 offer E wl n=loading|845 1035 offer E wl n=loading|960 990 push W wg n=loading|712 1090 walk W wg L=3|765 1245 walk W wl L=5 p=tray n=waiter|865 1257 stand NE rg n=father|823 1322 stand NE wg s=.68 n=father
1010 1210 offer W hl n=hatman|762 985 stand N wl|680 1035 stand N wl
1005 565 lean W wl y=-.15 n=unload|1045 527 lean W wg y=.1|1085 533 lean W wl y=.1|1105 520 stand W wl y=.1|1135 525 stand W wl y=.1|1160 525 lean W wg y=.1|1392 578 stand W wg
2625 1145 eat E wl|2715 1165 eat W wl|2745 1150 eat S wl|2805 1160 stand NW wr|2920 1215 sit E wr n=drink|3030 1200 sit S wl n=drink
3790 970 stand W rg n=bank|3835 1000 stand W wr n=bank|3680 990 sit N bl n=bank|3745 1085 sit N wl|3410 1050 lean E wl|3320 1300 stand W wl
2765 730 shout W wl y=.75 n=shout|2860 820 squat N wl y=.85 n=shout|2950 825 stand NW wr y=-.6|3710 875 sit W wr y=-.55|3610 478 push W wl y=-.6 n=oar|3735 490 push W wl y=-.6 n=oar
620 45 sit E wl|655 50 sit W wl|560 62 sit E wl|1165 62 sit E wl y=.05|1215 62 sit W wl y=.05|1330 65 sit W wl y=.05|2645 70 pull W wl n=barrow|2795 72 push W wl n=barrow|2240 5 sit E wl|2350 8 sit W wl|2450 8 sit E wl|2590 0 walk W wg L=4 p=baskets
4052 40 stand E wl|4035 85 sit E wl|3352 180 point W wl y=1.35|3318 240 stand W wl y=.05|3270 275 sit W wl y=-.2|3532 288 sit E wl y=-.4|3576 285 sit W wl y=-.4|910 195 sit W wl y=-.35|1310 195 sit W wl y=-.35|1090 205 sit E wl y=-.35
3080 95 sit E wl|3160 100 sit W wl|3700 60 sit E wl|1580 100 sit E wl y=.05
${BEHIND}`
// Crew of the big boat; positions are resolved in the painting, then parented to the boat.
const CREW = `
2470 455 shout W wl y=.35 n=crew|2495 470 point W wl y=.3 n=crew|2522 430 point W wl y=.3|2550 385 point W kl y=1.65 z=-.9|2620 495 push W wl y=0 p=pole n=pole|2690 505 push W wl y=0 p=pole n=pole|2740 455 stand W wl y=.0
2635 345 hook W wl y=1.75 z=.3 p=hook n=hook|2690 340 shout W wl y=1.75 z=-.2 n=crew|2765 355 pull E wl y=1.75 n=mast|2790 510 sit W wl y=-.05|2840 470 sit W wl y=-.05|2668 385 point W kg y=1.65 n=crew
3060 205 pull W wl y=2.1 n=mast|3110 190 pull W wl y=2.1 n=mast|2990 225 pull W wl y=2.0 n=mast|2935 290 pull W wl y=1.9 n=mast|3090 390 push W wl y=.1 p=pole n=pole|2940 480 sit E wl y=.0`
// Animals: u v = top of the back. kind facing tone
const BEASTS = `
1810 262 horse W r|2085 182 horse E r|2145 182 horse NE r|1755 332 ox SW d|1734 582 donkey2 NE r|1625 872 donkey N g|1732 955 donkey NW g|1190 1165 mule SW d|1238 975 mule SW g|640 1262 horse SW l|2690 108 donkey3 W g`

import { Matrix4, Object3D, Quaternion, Vector3, type Ray } from 'three'
import { Pool, figureKit, partKit, type Batch, type FigurePack, type ScenePack } from './assets'
import { deckPoint, groundY, inRiver, layout, onDeck, place } from './space'

export const NOTES: Record<string, [string, string]> = {
  wave: ['招手的人', '桥上人群伸臂呼喊，有人招呼同伴，有人为桥下险情着急。'],
  sedan: ['轿夫', '两人一前一后抬着轿子上桥，与骑驴者迎面相遇，桥心顿时拥堵。'],
  rider: ['骑驴人', '骑驴下桥，与上桥的轿子互不相让，是桥面冲突的焦点。'],
  porter: ['挑担人', '一根扁担两只筐，汴京街市最常见的搬运方式。'],
  broker: ['路口交谈', '张开手臂的人像在招呼生意，对面的人披着深色大袖衣。'],
  cakes: ['托盘小贩', '托着浅筐在人群里叫卖吃食。'],
  wood: ['负薪人', '背着一捆柴挤过桥面。'],
  under: ['桥下纤道上的人', '桥洞里的人俯在栏杆上，看大船怎样过桥。'],
  rope: ['抛绳人', '从桥栏内探身，把绳索抛向船上，帮大船稳住船身。'],
  shout: ['岸上呼喊的人', '站在近岸船篷上和船舷边，举手向遇险的大船呼喊。'],
  drink: ['饮子摊客人', '大伞下挂着小牌，是卖饮料的摊位。'],
  vendor: ['摊主', '俯身照看席棚下的货物。'],
  scholar: ['深衣文士', '深色长袍、戴幞头，和周围短衣劳动者形成对比。'],
  drover: ['赶路人', '拄杖快步走过街心。'],
  muleteer: ['车夫', '控着骡绳，驾驶双轮大车转弯。'],
  loading: ['装车的人', '几人合力把货物装上盖着苇席的大车。'],
  waiter: ['送餐人', '一手托着碗，像是脚店伙计外送。'],
  father: ['大人与孩童', '大人伸手指向小贩，孩子跟在身旁。'],
  hatman: ['戴斗笠的小贩', '举着一串货物招揽生意，臂上挎篮。'],
  unload: ['船头的人', '挤在船头俯身看水，或在处理缆绳。'],
  bank: ['岸边闲谈', '柳树下几人或坐或立，望着河面。'],
  oar: ['摇橹人', '数人合摇一支长橹，画中只露出柳枝后的半身。'],
  barrow: ['推车人', '远岸一人在前拉、一人在后推，驴子在最前。'],
  crew: ['船工', '船近桥洞，众人齐声呼喊，指挥避让。'],
  pole: ['撑篙人', '以长篙抵住河床和水流，控制船头方向。'],
  hook: ['顶篙人', '站在篷顶，用长篙顶住桥梁，防止船撞桥。'],
  mast: ['放桅人', '拉着绳索把人字桅放倒，否则大船过不了桥洞。'],
}
const WHO: Record<string, string> = { w: '短衣劳动者', h: '戴斗笠的人', r: '长袍戴幞头者', b: '长袍者', k: '短衫戴巾者' }
const ACT: Record<string, string> = { stand: '站立', walk: '行走', lean: '俯身张望', point: '伸臂指点', talk: '交谈', carry: '挑担行走', sit: '坐着', eat: '围桌饮食', ride: '骑行', push: '用力推撑', pull: '牵拉', offer: '双手递物', squat: '蹲着', shout: '举臂呼喊', sedan: '抬轿', hook: '举篙' }

// Height of the crown above the floor for each action: places a figure whose head is painted at (u,v).
const TALL: Record<string, number> = { stand: 1.68, talk: 1.68, walk: 1.68, carry: 1.66, lean: 1.5, point: 1.65, shout: 1.68, offer: 1.66, sit: 1.31, eat: 1.28, squat: 1.1, ride: 1.68, push: 1.53, pull: 1.62, sedan: 1.66, hook: 1.68 }
const VARIANT: Record<string, string[]> = { stand: ['stand', 'stand2'], lean: ['lean', 'lean2'], sit: ['sit', 'sit2'], pull: ['pull', 'haul'] }
const DIR: Record<string, number> = { S: 0, SE: 45, E: 90, NE: 135, N: 180, NW: 225, W: 270, SW: 315 }
// [coat], [trousers], pattern: 1 stripe, 2 check
const TONE: Record<string, number[][]> = {
  l: [[.78, .72, .62], [.70, .61, .49], [.82, .78, .70], [.66, .60, .51], [.70, .60, .45], [.62, .59, .54], [.58, .48, .37]], g: [[.42, .42, .41], [.46, .43, .38], [.34, .38, .43], [.30, .35, .39], [.44, .40, .34], [.38, .33, .28]], d: [[.20, .19, .20], [.17, .20, .26], [.25, .20, .17]],
  r: [[.52, .29, .19], [.50, .36, .24], [.45, .25, .20]], o: [[.42, .43, .29]],
}
const LEGS = [[.78, .74, .66], [.70, .65, .55], [.60, .57, .50], [.52, .50, .46], [.40, .40, .40], [.74, .66, .52]], WRAPS = [[.72, .66, .54], [.55, .50, .42], [.42, .38, .34], [.35, .37, .40]], SKIN = [1, .93, 1.04, .87, .97, .9]
const shade = (c: number[]) => { const k = .9 + rnd() * .16; return c.map(x => x * k * (.985 + rnd() * .03)) }
const HEADS: Record<string, string[]> = { w: ['scarf_a', 'scarf_b', 'scarf_c', 'knot_a', 'knot_b', 'cap_a', 'scarf_s'], h: ['hat_a'], k: ['cap_a', 'cap_b', 'scarf_b', 'knot_o', 'scarf_c'], r: ['futou_a', 'futou_b'], b: ['knot_o', 'cap_b', 'futou_b', 'knot_a'] }

export interface Figure {
  id: string; body: string; head?: string; pos: Vector3; yaw: number; scale: number; tall: number; phase: number; headYaw: number; act: string; rate: number
  coat: number[]; legs: number[]; wrap: number[]; skin: number; pat: number; prop?: string; side?: number; L: number; u: number; v: number; title: string; text: string; crew: boolean; inferred?: boolean
}
let seed = 7
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)]

/** Keep crew inside the hull: painted positions are only exact on screen. Same hull curve as boat() in build_scene.py (beam 4, height 1.25). */
function aboard(p: Vector3) {
  const L = layout.boat.len, t = Math.min(.96, Math.max(.05, p.x / L + .5)), s = Math.sin(Math.PI * (t < .75 ? Math.min(1, t * 1.25 + .06) : .5 + (t - .75) * .9))
  const w = 2 * (.42 + .58 * s ** (t < .75 ? .6 : .7)) * (t < .34 ? .78 : .93)
  const deck = (t: number) => 1.25 * (1 + .5 * (2 * t - 1) ** 4 + (.55 * Math.max(0, t - .6) / .4) ** 1.5) - .22
  if (p.y > 2) { // on the mat roof: feet follow its arch
    const r = Math.max(.17, t), half = w / (r < .34 ? .78 : .93); p.x = (r - .5) * L; p.z = Math.min(half * .55, Math.max(-half * .7, p.z))
    p.y = deck(r) + 1.5 + (r < .54 ? 0 : r < .745 ? .14 : .05) + .42 * Math.sin((.5 - p.z / half / 1.96) * Math.PI) ** .8
  } else { p.x = (t - .5) * L; p.z = Math.min(w, Math.max(-w, p.z)); p.y = Math.max(p.y, deck(t)) }
}
/** Painted heads overlap on silk; bodies in space must not. Push close pairs apart on the ground plane. */
function spread(list: Figure[]) {
  const from = list.map(f => f.pos.clone())
  for (let k = 0; k < 40; k++) for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j]; if (a.crew !== b.crew || Math.abs(a.pos.y - b.pos.y) > 1) continue
    const beast = +(a.act === 'beast') + +(b.act === 'beast'), want = beast === 2 ? 0 : beast ? .72 : .46
    let x = b.pos.x - a.pos.x, z = b.pos.z - a.pos.z, d = Math.hypot(x, z); if (d >= want) continue
    if (d < .01) { x = a.crew ? 1 : Math.cos(i * 2.4 + j); z = a.crew ? 0 : Math.sin(i * 2.4 + j); x *= .01; z *= .01; d = .01 }
    const move = (want - Math.min(d, want)) / d, wa = a.act === 'beast' ? 0 : b.act === 'beast' ? 1 : a.crew && x > -.01 ? 0 : .5 // crew give way towards the stern, the bow is a corner
    a.pos.x -= x * move * wa; a.pos.z -= z * move * wa; b.pos.x += x * move * (1 - wa); b.pos.z += z * move * (1 - wa)
    if (a.crew) { aboard(a.pos); aboard(b.pos) }
  }
  list.forEach((f, i) => { // stay on the slope, never cross a railing or the bank
    const o = from[i]; if (f.crew || o.equals(f.pos)) return
    if (onDeck(o.x, o.z) !== onDeck(f.pos.x, f.pos.z) || inRiver(f.pos.x, f.pos.z) !== inRiver(o.x, o.z)) f.pos.copy(o)
    else f.pos.y += groundY(f.pos.x, f.pos.z) - groundY(o.x, o.z)
  })
}
function parse(src: string, crew: boolean, has: (n: string) => boolean): Figure[] {
  return src.trim().split(/[|\n]/).map((line, i) => {
    const [u, v, act, dir, kind, ...opts] = line.trim().split(/\s+/), o = Object.fromEntries(opts.map(s => s.split('=')))
    const tall = TALL[act], child = !!o.s, scale = child ? +o.s : 0.965 + rnd() * 0.08, k = kind[0] === 'h' ? 'w' : kind[0], bare = crew || (k === 'w' && /oar|unload|loading|barrow/.test(o.n ?? '') && rnd() < .7)
    if (!tall || !(dir in DIR) || !WHO[kind[0]] || !TONE[kind[1]]) throw new Error(`bad figure entry: ${line}`)
    const wish = o.p === 'stick' || o.p === 'tray' || o.p === 'pole' ? [o.p] : [...(VARIANT[act] ?? [act])].sort(() => rnd() - .5)
    const body = [bare ? 'v' : k, k, 'w', 'v', 'k', 'r', 'b'].flatMap(c => wish.map(w => `p/${c}_${w}`)).find(has); if (!body) throw new Error('no body for ' + line)
    const hidden = u[0] === '@', note = NOTES[o.n], calls = act === 'shout' || o.n === 'wave'
    const pos = hidden ? deckPoint(+u.slice(1), +v) : place(+u, +v, tall * scale, act === 'ride' || o.y === undefined ? undefined : +o.y)
    return {
      id: `${crew ? 'c' : 'p'}${i}`, body, head: 'h/' + (child ? 'child' : calls ? pick(['scarf_s', 'knot_s']) : bare && kind[0] === 'w' ? pick(['knot_a', 'knot_b', 'scarf_a', 'scarf_b', 'knot_o']) : pick(HEADS[kind[0]])), act: o.p === 'tray' || o.p === 'stick' ? 'walk' : act,
      pos, yaw: ((DIR[dir] + (rnd() - 0.5) * 16) * Math.PI) / 180, scale, tall, phase: rnd() * 6.28, rate: .6 + rnd() * .7, headYaw: (rnd() - 0.5) * 0.6,
      coat: shade(pick(TONE[kind[1]])), legs: pick(LEGS), wrap: pick(WRAPS), skin: pick(SKIN), pat: k !== 'r' && rnd() < .16 ? 1 + Math.floor(rnd() * 2) : 0,
      prop: o.p, side: o.z === undefined ? undefined : +o.z, L: /walk|carry/.test(act) ? +(o.L ?? 2) : 0, u: +u, v: +v, crew, inferred: hidden, title: note?.[0] ?? WHO[kind[0]], text: note?.[1] ?? `${WHO[kind[0]]}，${ACT[act]}。`,
    }
  })
}

const BACK: Record<string, number> = { horse: 1.36, ox: 1.36, mule: 1.33, donkey: 1.22, donkey2: 1.02, donkey3: 1.0 }
const HIDE: Record<string, number[]> = { l: [.72, .62, .48], g: [.42, .39, .36], d: [.27, .18, .13], r: [.36, .235, .16] }
const herd = (): Figure[] => BEASTS.trim().split('|').map((l, i) => {
  const [u, v, k, dir, tone] = l.trim().split(' '), base = k.replace(/\d/, ''), pos = place(+u, +v, BACK[k])
  return { id: 'a' + i, body: 'b/' + (k === 'donkey2' || k === 'donkey3' ? 'pony' : base), pos, yaw: (DIR[dir] * Math.PI) / 180, scale: BACK[k] / 1.30, tall: 1.75, phase: rnd() * 6, rate: .35, headYaw: 0, act: 'beast', coat: HIDE[tone], legs: [1, 1, 1], wrap: pick([[.62, .50, .36], [.50, .36, .28], [.46, .46, .40]]), skin: 1, pat: 0, L: 0, u: +u, v: +v, crew: false,
    title: { horse: '马', ox: '牛', mule: '骡', donkey: k === 'donkey' ? '驮粮的驴' : '驴' }[base]!, text: '画中牲畜，用于骑乘、驮运和拉车。' }
})

const q0 = new Quaternion(), v0 = new Vector3(), v1 = new Vector3(), v2 = new Vector3(), UP = new Vector3(0, 1, 0), ONE = new Vector3(1, 1, 1), body4 = new Matrix4(), m4 = new Matrix4(), o3 = new Object3D()
/** A thing held or carried: a kit part whose matrix follows its figure. */
interface Prop { part: string; f: Figure; set: (m: Matrix4, grip: (i: number, out: Vector3) => Vector3) => void; parent: Object3D; i: number }
/** Unit pole stretched from a to b. */
const between = (m: Matrix4, a: Vector3, b: Vector3, r: number) => { const d = v2.subVectors(b, a), n = d.length(); return m.compose(a, q0.setFromUnitVectors(UP, d.divideScalar(n)), o3.scale.set(r / .02, n, r / .02)) }

export class Crowd {
  list: Figure[]; batches: Batch[] = []
  duck = 0 // 1 = pole held level while the boat is under the arch
  private pool: Pool; private ppool: Pool; private props: Prop[] = []; private meta: FigurePack['head']
  constructor(figs: FigurePack, scene: ScenePack, seats: { x: number; y: number; z: number }[], street: Object3D, private boat: Object3D, private mastTip: () => Vector3) {
    const has = (n: string) => n in figs.head; this.meta = figs.head
    const people = [...parse(STREET, false, has), ...parse(CREW, true, has)], beasts = herd(); this.list = [...people, ...beasts]
    const rider = people.find(f => f.act === 'ride')!, mount = beasts.find(b => b.u === 1734)!; rider.pos.copy(mount.pos); rider.pos.y += 1.31 * mount.scale - .87 * rider.scale; rider.yaw = mount.yaw
    boat.updateMatrixWorld(true); const inv = boat.matrixWorld.clone().invert()
    for (const f of people) if (f.crew) { f.pos.applyMatrix4(inv); f.yaw -= boat.rotation.y; if (f.side !== undefined) f.pos.z = f.side; aboard(f.pos) }
    spread(this.list.filter(f => f !== rider && f !== mount))
    const n = this.list.length; this.pool = new Pool(n * 2, 8); const kit = figureKit(figs), sets = new Map<string, number[]>()
    const join = (name: string, crew: boolean, i: number) => { const k = name + (crew ? '|b' : '|s'), l = sets.get(k); l ? l.push(i) : sets.set(k, [i]) }
    this.list.forEach((f, i) => {
      join(f.body, f.crew, i); if (f.head) join(f.head, f.crew, n + i)
      for (const j of [i, n + i]) { this.pool.texel(j, 4, [...f.coat, f.pat]); this.pool.texel(j, 5, [...f.legs, 0]); this.pool.texel(j, 6, [...f.wrap, 0]); this.pool.texel(j, 7, [f.skin, f.skin, f.skin, 0]) }
      this.equip(f, f.crew ? boat : street, seats)
    })
    // bodies are painted with one reference skin; heads carry their own, so bring the hands to the face
    this.list.forEach((f, i) => { const b = f.head && figs.head[f.head].base; if (b) this.pool.texel(i, 7, [b[0] * f.skin, b[1] * f.skin, b[2] * f.skin, 0]) })
    for (const [k, ids] of sets) { const [name, where] = k.split('|'); this.batches.push(kit(name, this.pool, ids, where === 'b' ? boat : street)) }
    this.ppool = new Pool(this.props.length, 4); const pk = partKit(scene)
    this.props.forEach((p, i) => { p.i = i; this.ppool.texel(i, 3, p.part === 'rod' ? [.8, .72, .55, 1] : [1, 1, 1, 1]) })
    for (const parent of [street, boat]) for (const part of new Set(this.props.map(p => p.part))) { const ids = this.props.filter(p => p.part === part && p.parent === parent).map(p => p.i); if (ids.length) this.batches.push(pk(part, this.ppool, ids, parent)) }
    this.update(0, 0)
  }
  private equip(f: Figure, parent: Object3D, seats: { x: number; y: number; z: number }[]) {
    const add = (part: string, set: Prop['set']) => this.props.push({ part, f, set, parent, i: 0 }), at = (x: number, y: number, z: number, s = 1, yaw = 0) => (m: Matrix4) => { m.compose(v0.set(x, y, z), q0.setFromAxisAngle(UP, yaw), o3.scale.setScalar(s)) }
    const rod = (a: number[], b: number[], r: number) => { const p = new Vector3(...a), q = new Vector3(...b); add('rod', m => { between(m, p, q, r) }) }, hand = (part: string, s: number, dy = 0, dz = 0) => add(part, (m, g) => { g(0, v0); g(1, v1); v0.lerp(v1, .5); v0.y += dy; v0.z += dz; m.compose(v0, q0.identity(), o3.scale.setScalar(s)) })
    if (f.prop === 'baskets' || f.prop === 'kegs') {
      const x = -.15; rod([x, 1.42, -.95], [x, 1.42, .95], .021)
      for (const z of [-.86, .86]) { const part = f.prop === 'kegs' ? 'barrel' : f.phase > 3 ? 'deepb' : 'basket'; add(part, at(x, .30, z, 1.05, f.phase)); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .6; rod([x, 1.41, z], [x + Math.cos(a) * .19, .30 + (part === 'basket' ? .25 : .32), z + Math.sin(a) * .19], .005) } }
    } else if (f.prop === 'stick') add('rod', (m, g) => { g(1, v0); between(m, v1.set(v0.x, .02, v0.z + .06), v0.setY(v0.y + .22).clone(), .014) })
    else if (f.prop === 'faggot') add('faggot', at(0, 1.05, -.30, .8))
    else if (f.prop === 'tray') { hand('flatb', .8, -.0, .06); hand('bowlg', 1, .02, .10) }
    else if (f.prop === 'pole') add('rod', (m, g) => { g(0, v0); g(1, v1); const d = v1.clone().sub(v0).normalize(); between(m, v0.clone().addScaledVector(d, -4.6), v1.clone().addScaledVector(d, 1.3), .028) })
    else if (f.prop === 'hook') add('rod', (m, g) => { g(1, v0); g(0, v1); const d = v1.clone().sub(v0).normalize().lerp(new Vector3(-1, .1, 0), this.duck).normalize(); between(m, v0.clone().addScaledVector(d, -1.1), v0.clone().addScaledVector(d, 3.6), .026) })
    else if (f.act === 'eat') add('bowlg', (m, g) => { g(0, v0); m.compose(v0.setZ(v0.z + .05), q0.identity(), ONE) })
    else if (f.act === 'offer') { hand('flatb', .75, 0, .10); for (let k = 0; k < 4; k++) add('bun', (m, g) => { g(0, v0); g(1, v1); v0.lerp(v1, .5); m.compose(v0.add(v2.set(Math.cos(k * 1.6) * .08, .02, .10 + Math.sin(k * 1.6) * .08)), q0.identity(), ONE) }) }
    if (f.title === '放桅人') add('rod', (m, g) => { g(0, v0); v1.copy(this.mastTip()).applyMatrix4(m4.copy(body4).invert()); between(m, v0, v1, .011) })
    if (f.act === 'sit' || f.act === 'eat') { const near = seats.some(s => Math.hypot(s.x - f.pos.x, s.z - f.pos.z) < .75); if (!near || f.crew) add('stool', at(0, f.crew ? -.02 : 0, -.02)) }
  }
  /** roam 0 pins everyone to the painted spot; 1 lets walkers stroll along their path. */
  update(t: number, roam: number) {
    let p = 0; const n = this.list.length
    this.list.forEach((f, i) => {
      const meta = this.meta[f.body], F = meta.frames.length; let d = 0, turn = 0, a = 0, b = 1, k = 0
      if (f.L) { // out and back, with a short turn at each end
        const T = f.L / .75, q = (t % (2 * T)) / T, e = .5 / T, s = (x: number) => Math.min(1, Math.max(0, x)); d = f.L * (q < 1 ? q : 2 - q) * roam
        turn = q < 1 ? (t < T ? 0 : Math.PI * (1 - s(q / e))) * roam : Math.PI * s((q - 1) / e) * roam
      }
      if (F > 2) { const c = ((f.L ? t * .75 * roam / (1.12 * f.scale) : 0) + f.phase) % 1 * F; a = Math.floor(c) % F; b = (a + 1) % F; k = c - Math.floor(c) }
      else k = .5 - .5 * Math.cos(t * f.rate * roam + f.phase)
      o3.position.copy(f.pos); o3.position.x += Math.sin(f.yaw) * d; o3.position.z += Math.cos(f.yaw) * d; if (d) o3.position.y = groundY(o3.position.x, o3.position.z)
      body4.compose(o3.position, q0.setFromAxisAngle(UP, f.yaw + turn), o3.scale.setScalar(f.scale)); this.pool.matrix(i, body4.elements, .95, .85); this.pool.texel(i, 3, [a, b, k, f.head ? 0 : 1])
      if (f.head) { const A = meta.head![a], B = meta.head![b], e = m4.elements; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) e[c * 4 + r] = A[r * 4 + c] + (B[r * 4 + c] - A[r * 4 + c]) * k
        const y = f.headYaw * (.6 + .4 * Math.sin(t * .37 * roam + f.phase)), h = body4.clone().multiply(m4).multiply(m4.makeRotationY(y)); this.pool.matrix(n + i, h.elements, .17, .08); this.pool.texel(n + i, 3, [0, 0, 0, 2]) }
      const g = meta.grip; for (; p < this.props.length && this.props[p].f === f; p++) { this.props[p].set(m4, (j, out) => out.fromArray(g![a][j]).lerp(v2.fromArray(g![b][j]), k)); m4.premultiply(body4); this.ppool.matrix(p, m4.elements, 1) }
    })
    this.pool.tex.needsUpdate = this.ppool.tex.needsUpdate = true
  }
  /** Nearest figure under a ray, tested as an upright capsule. */
  pick(ray: Ray): { f: Figure; d: number } | null {
    let best: { f: Figure; d: number } | null = null; const o = this.pool.data, at = new Vector3()
    this.list.forEach((f, i) => {
      at.set(o[i * 32 + 3], o[i * 32 + 7], o[i * 32 + 11]); if (f.crew) at.applyMatrix4(this.boat.matrixWorld)
      const beast = !f.head, top = at.clone(); top.y += (beast ? 1.5 : f.tall - .1) * f.scale; at.y += .1; const on = new Vector3(), r = (beast ? .55 : .24) * f.scale
      if (ray.distanceSqToSegment(at, top, on) < r * r) { const d = on.distanceTo(ray.origin); if (!best || d < best.d) best = { f, d } }
    }); return best
  }
}
