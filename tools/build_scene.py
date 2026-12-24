"""Build the Rainbow Bridge segment (realistic version) and write data/scene.qm + data/layout.json.

Run:  tools/bl.sh tools/build_scene.py       (Blender is used for ambient occlusion only)
Positions come from the painting: P(u, v, Y) back-projects a pixel of the bridge crop (source/bridge.jpg, 4300x1400)
onto height Y, through the camera fitted to the scroll. Axes: x along the scroll, y up, z toward the viewer (metres).
Unique geometry is merged per clickable group; small repeated parts (tools/kit.py) are placed as instances.
"""
import sys, pathlib, json, time
ROOT = pathlib.Path(__file__).resolve().parent.parent; sys.path.insert(0, str(ROOT / 'tools'))
from kit import *
import qm
random.seed(1127); uni = random.uniform
F, H, VH, U0, Z0 = 4100.0, 30.5, -1374.0, 2150.0, 60.0   # keep in sync with src/space.ts
WATER = -1.2
def P(u, v, y=0.0): d = F * (H - y) / (v - VH); return V((u - U0) * d / F, y, Z0 - d)

# ---- bridge frame (fitted to the painted arch) ----
BA, BT, BN = V(-3.52, 0, Z0 - 57.8), V(.7035, 0, -.7107), V(-.7107, 0, -.7035)
SPAN, RISE, WIDTH = 21.9, 4.93, 8.6
def arch(s): q = (s - SPAN / 2) / (SPAN / 2 * 1.014); return RISE * (1 - q * q)
def deck(s): y = arch(s); return .5 * (y + math.sqrt(y * y + .35))
def B(s, w, y): return BA + BT * s + BN * w + V(0, y, 0)
def surf(p):  # ground or bridge deck height under p
    d = p - BA; s, w = d @ BT, d @ BN
    return max(0, deck(s)) if -2.5 < s < SPAN + 2.5 and 0 <= w <= WIDTH else 0

GROUPS, INST, CUR = {}, [], 'land'
def G(name): global CUR; CUR = name; return GROUPS.setdefault(name, M(random.Random(len(GROUPS))))
def put(part, p, yaw=0, s=1, tint=None, R=None, j=.08):
    """Place a kit part. s: scale or (sx, sy, sz); R: 3x3 with the part axes in its columns (instead of yaw)."""
    if R is None: c, q = math.cos(yaw), math.sin(yaw); R = np.array([[c, 0, q], [0, 1, 0], [-q, 0, c]])
    t = np.array(tint if tint is not None else (1, 1, 1), float) * (1 + uni(-j, j)); INST.append((CUR, part, np.column_stack([np.asarray(R) * np.ones(3) * s, np.asarray(p, float)]), t))
def yaw_of(d): return math.atan2(-d[2], d[0])  # yaw that turns +x to d
def basis(x, y): x = unit(x); z = unit(np.cross(x, y)); return np.column_stack([x, np.cross(z, x), z])
def lash(p, axis=UP, r=.05): a = unit(np.asarray(axis, float)); put('lash', p, R=basis(np.cross(a, V(.3, .2, .9)), a) * (r / .05))
def nails(a, b, n, out): R = basis(b - a, out); [put('nail', a + (b - a) * (i + .5) / n, R=R, j=.02) for i in range(n)]

# =============================== land ===============================
near_px = [(-900, 960), (-300, 960), (300, 940), (600, 905), (760, 935), (900, 915), (1050, 830), (1250, 742), (1400, 645), (1532, 590), (1900, 838),
           (2020, 905), (2300, 950), (2600, 985), (3000, 1030), (3400, 1075), (3850, 1125), (4100, 1140), (4300, 1140), (4800, 1130), (5400, 1120)]
far_px = [(-900, 205), (-300, 205), (0, 200), (700, 178), (1400, 192), (1500, 245), (1690, 335), (1900, 362), (2150, 372), (2500, 366), (2800, 340), (3000, 262),
          (3250, 196), (3500, 128), (4300, 118), (4800, 120), (5400, 125)]
def fbm(x, z): return .5 * noise1(x * .31 + z * .17, 1) + .3 * noise1(z * .43 - x * .21, 2) + .2 * noise1(x * 1.1 + z * .9, 3)
def land(px, sign):
    m = G('land'); pts = [P(u, v) for u, v in px]; pts = [pts[0] + V(-140, 0, 0)] + pts + [pts[-1] + V(140, 0, 0)]; rs = []
    for a, b in zip(pts, pts[1:]):
        L = np.linalg.norm(b - a); k = max(1, int(L / (.45 if abs((a + b)[0] / 2) < 48 else 5))); rs += [a + (b - a) * i / k for i in range(k)]
    rs.append(pts[-1]); off = [-1.5, -1.0, -.6, -.35, -.18, -.06, .08, .3, .6] + [.6 + .45 * i for i in range(1, 80)] + [40, 48, 60, 90, 180]; hh = [WATER - 1, WATER - .35, -.85, -.5, -.2, -.05, 0, 0, 0]
    vs, uv, col, gr = [], [], [], []
    for i, p in enumerate(rs):
        w = .22 * math.sin(i * .55) + .16 * math.sin(i * 1.31) + .08 * math.sin(i * 2.9)
        for j, o in enumerate(off):
            z = p[2] + sign * (o + w * (o < 3)); y = hh[j] if j < 9 else 0; n = fbm(p[0], z)
            if y == 0: y = -.045 * n - .02 * (o < .5)
            elif j > 1: y += .16 * (noise1(i * .8 + j * 2.1, 5) - .5)
            wet = min(1, max(.42, (y - WATER + .05) / .9)); k = (.86 + .3 * n) * wet; vs.append(V(p[0], y, z)); uv.append((p[0], z)); col.append((.60 * k, .51 * k, .40 * k)); gr.append(max(0, min(1, 1.1 - abs(o - .4) / 1.9 + (n - .5) * 1.4)) * (wet > .9) + (.7 * max(0, min(1, (o - 16) / 12)) if sign < 0 else .8 * max(0, min(1, (o - 38) / 10))))
    n, k = len(rs), len(off); f = [(i * k + j, i * k + j + 1, (i + 1) * k + j + 1, (i + 1) * k + j) for i in range(n - 1) for j in range(k - 1)]; m.add(vs, f if sign > 0 else [q[::-1] for q in f], 'plaster', uv, col); m.A[-1][:, 0] = LAYERS.index('ground'); m.A[-1][:, 1] = gr; m.U[-1] = np.array(uv)
    for i, p in enumerate(rs):  # grass and pebbles along the bank
        if abs(p[0]) < 50:
            for _ in range(3):
                o = uni(-.05, 1.6) ** 1.0; q = p + V(uni(-.3, .3), 0, sign * o)
                if surf(q) == 0 and random.random() < .8: put('tuft', q - V(0, .03, 0), uni(0, 6), uni(.5, 1.25))
            if random.random() < .5: put('pebble', p + V(uni(-.3, .3), WATER + .06, -sign * uni(.45, .8)), uni(0, 6), uni(.7, 2.6))
land(near_px, 1); land(far_px, -1)

def ashlar(m, a, b, y0, y1, th=.6, L=1.0, h=.38):
    """Wall of individual dressed stones between a and b."""
    d = b - a; n = np.linalg.norm(d); d = d / n; q = unit(np.cross(d, UP)); k = round((y1 - y0) / h); hh = (y1 - y0) / k; y = yaw_of(d)
    for r in range(k):
        x = -uni(.1, .8)
        while x < n: w = uni(.7, 1.3) * L; e0, e1 = max(0, x), min(n, x + w); (e1 - e0 > .12) and put('block', a + d * (e0 + e1) / 2 + V(0, y0 + r * hh, 0) + q * uni(-.025, .025), y, (e1 - e0 - .012, hh - .012, th), (1, .98, .95), j=.14); x += w
m = G('quay'); a, b = P(2130, 372) + V(0, 0, 1.1), P(2830, 352) + V(0, 0, 1.1); d = unit(b - a); ashlar(m, a, b, WATER - .4, .02); m.bar(a + V(0, .06, -.02), b + V(0, .06, -.02), .78, .10, 'stone')
for y in (.36, .62): m.bar(a + V(0, y, .12), b + V(0, y, .12), .05, .09, 'wood')
m.log(a + V(0, .93, .12), b + V(0, .93, .12), .05, 'wood')
for i in range(15): p = a + (b - a) * i / 14 + V(0, 0, .12); m.bar(p, p + V(0, 1.02, 0), .11, mt='wood'); m.lathe(p + V(0, 1.02, 0), [(.07, 0), (.075, .03), (.05, .07), (0, .09)], 10, 'wood')

# =============================== bridge ===============================
m = G('bridge'); s = -.9
while s < SPAN + .9:  # individual deck planks, laid across, with gaps and uneven ends
    w = uni(.20, .30); w1 = uni(2.5, 6); y0, y1 = deck(s + .006), deck(s + w); t = unit(BT * w + V(0, y1 - y0, 0)); nn = np.cross(BN, t); nn = nn if nn[1] > 0 else -nn
    for e0, e1 in ((-.04 - uni(0, .03), w1 - .005), (w1 + .005, WIDTH + .04 + uni(0, .03))):
        z = uni(-.008, .008); a, b = B(s + w / 2, e0, (y0 + y1) / 2 - .045 + z), B(s + w / 2, e1, (y0 + y1) / 2 - .045 + z); m.bar(a, b, math.hypot(w, y1 - y0) - .006, .09, 'deck', up=nn, ch=.007)
        for e in (e0 + .12, e1 - .12): [put('nail', B(s + w * f, e, deck(s + w * f) + z + .001), R=basis(BN, nn), j=.02) for f in (.28, .72)]
    s += w
for w in (.33, WIDTH - .33):  # kerb timbers along both sides
    for i in range(12): s0, s1 = SPAN * i / 12, SPAN * (i + 1) / 12; [m.bar(B(s0 + (s1 - s0) * k / 3, w, deck(s0 + (s1 - s0) * k / 3) + .08), B(s0 + (s1 - s0) * (k + 1) / 3, w, deck(s0 + (s1 - s0) * (k + 1) / 3) + .08), .16, .16, 'wood', jit=0) for k in range(3)]
def rib(knots, w, off, r=.165):
    pts = [B(s, w, arch(s) - off) for s in knots]
    for p, q in zip(pts, pts[1:]): d = unit(q - p) * .3; m.log(p - d, q + d, r * uni(.92, 1.06), 'red', 11, .94, 4)
sysA = [.15, SPAN * .2, SPAN * .5 - 2.9, SPAN * .5 + 2.9, SPAN * .8, SPAN - .15]; sysB = [.15, SPAN * .12, SPAN * .33, SPAN * .5, SPAN * .67, SPAN * .88, SPAN - .15]
for i in range(15):
    rib(sysA, .25 + i * (WIDTH - .5) / 14, .47)
    if i < 14: rib(sysB, .25 + (i + .5) * (WIDTH - .5) / 14, .33)
for s in sysA[1:-1] + sysB[1:-1]:
    y = arch(s) - .72; m.log(B(s, -.22, y), B(s, WIDTH + .22, y), .15, 'red', 11, 1, 5)
    for i in range(15): p = B(s, .25 + i * (WIDTH - .5) / 14, y + .12); lash(p, BN, .19)  # hemp binding at every crossing
    for w, sg in ((-.26, -1), (WIDTH + .26, 1)):  # carved beam-end plaques
        c = B(s, w, arch(s) - .56); m.bar(c - UP * .23, c + UP * .23, .74, .055, 'pale', up=BN); o = BN * sg * .035
        for y0 in (-.20, .20): m.bar(c + o - BT * .35 + UP * y0, c + o + BT * .35 + UP * y0, .035, mt='red')
        for x0 in (-.34, .34): m.bar(c + o + BT * x0 - UP * .2, c + o + BT * x0 + UP * .2, .035, mt='red')
        for x0, y0, r0, tw in ((-.2, .03, .10, 1), (.2, .03, .10, -1), (0, -.04, .11, 1), (-.09, .11, .06, -1), (.1, .11, .06, 1), (-.27, -.1, .06, -1), (.27, -.1, .06, 1)):  # cloud scrolls in relief
            m.tube([c + o + BT * (x0 + tw * r0 * (1 - k / 22) * math.cos(k * .55 - .6)) + UP * (y0 + r0 * (1 - k / 22) * math.sin(k * .55 - .6)) for k in range(20)], [.017 - .0005 * k for k in range(20)], 6, 'pale', col=(.40, .44, .33)); m.ball(c + o + BT * x0 + UP * y0, (.02, .02, .02), 'pale', 8, 6, col=(.40, .44, .33))
for w, sg in ((-.10, -1), (WIDTH + .10, 1)):
    for i in range(9):  # pale fascia boards: long curved planks butted end to end
        s0, s1 = SPAN * i / 9 + .006, SPAN * (i + 1) / 9 - .006; j = uni(-.04, .04)
        for k in range(5): a0, a1 = s0 + (s1 - s0) * k / 5, s0 + (s1 - s0) * (k + 1) / 5; [m.bar(B(a0, w + sg * e, arch(a0) - y0), B(a1, w + sg * e, arch(a1) - y0), .07, hh, 'cream', jit=j, ch=.008 if k in (0, 4) else 0) for y0, hh, e in ((.10, .19, 0), (.285, .17, -.012))]
        for e in (s0 + .1, (s0 + s1) / 2, s1 - .1): [put('nail', B(e, w + sg * .036, arch(e) - y0), R=basis(BT, BN * sg) * 1.5) for y0 in (.06, .14, .27)]
    rs = [-.6 + (SPAN + 1.2) * i / 26 for i in range(27)]; wr = w - sg * .16
    for s0, s1 in zip(rs, rs[1:]):
        for y in (.18, .275, .37, .465, .56, .655, .75): m.bar(B(s0, wr, deck(s0) + y), B(s1, wr, deck(s1) + y), .03, .055, 'wood')
        m.log(B(s0 - .02, wr, deck(s0) + .92), B(s1 + .02, wr, deck(s1) + .92), .055, 'wood', 9, 1, 1)
    for i, s in enumerate(rs):
        big = i % 13 == 0; h = 1.35 if big else 1.02; t = .17 if big else .11; m.bar(B(s, wr, deck(s) - .25), B(s, wr, deck(s) + h), t, mt='wood'); m.lathe(B(s, wr, deck(s) + h), [(t * .55, 0), (t * .75, .02), (t * .7, .05), (t * .4, .07), (t * .55, .12), (t * .35, .17), (0, .19)], 10, 'wood')
        if i % 2: m.bar(B(s, w + sg * .40, deck(s) - .22), B(s, wr + sg * .04, deck(s) + .78), .065, mt='wood')  # raking struts
for s0 in (-.45, SPAN + .45): ashlar(m, B(s0, -.5, 0), B(s0, WIDTH + .5, 0), WATER - .4, .0, 1.5, 1.1, .4)
for s0, sg in ((-.2, 1), (SPAN + .2, -1)):
    for w in (-.55, WIDTH + .55): ashlar(m, B(s0 - sg * 2.2, w, 0), B(s0 + sg * .5, w, 0), WATER - .4, .0, .6, 1, .4)

def huabiao(base, h):
    m = G('huabiao'); b = np.asarray(base, float); m.lathe(b, [(.34, 0), (.34, .1), (.26, .16), (.24, .3), (.15, .34), (.13, .36)], 16, 'stone'); m.tube([b, b + V(.01, h * .3, 0), b + V(-.01, h * .6, 0), b + V(0, h, 0)], [.10, .092, .082, .07], 12, 'red', wob=.06)
    for q, d in ((0, V(.50, .04, .22)), (.02, V(-.30, .05, .45))): c = b + V(0, h - .85 + q * 5, 0); m.bar(c - d, c + d, .05, .13, 'wood'); lash(c, UP, .09)
    m.lathe(b + V(0, h, 0), [(.08, 0), (.17, .03), (.19, .06), (.17, .09), (.06, .10), (0, .1)], 16, 'red'); c = b + V(0, h + .50, 0); W, K = (.90, .89, .86), (.07, .07, .08)
    m.tube([c + V(-.32, .03, 0), c + V(-.2, .05, 0), c + V(-.05, .05, 0), c + V(.1, .06, 0), c + V(.2, .11, 0), c + V(.26, .2, 0)], [.012, .075, .11, .105, .06, .03], 14, 'cloth', col=W, shape=(1, .9)); m.tube([c + V(.22, .13, 0), c + V(.3, .27, 0), c + V(.29, .40, 0), c + V(.35, .47, 0), c + V(.40, .465, 0)], [.045, .026, .021, .031, .018], 10, 'cloth', col=[W, K, K, W, W]); m.tube([c + V(.40, .465, 0), c + V(.55, .44, 0)], [.014, .003], 6, 'plain' if 'plain' in MT else 'clay', col=(.45, .42, .30)); m.ball(c + V(.35, .497, 0), (.02, .01, .016), 'crimson', 8, 5)
    for z in (-.085, .085): m.tube([c + V(.13, .07, z), c + V(-.05, .075, z * 1.15), c + V(-.25, .03, z * .7), c + V(-.4, -.03, z * .3)], [.03, .075, .05, .008], 8, 'cloth', col=[W, W, K, K], shape=(.4, 1))
    for x, z in ((-.02, .035), (.05, -.035)): m.tube([c + V(x, -.03, z), c + V(x + .02, -.2, z), c + V(x, -.40, z)], [.016, .011, .008], 6, 'iron'); [m.tube([c + V(x, -.395, z), c + V(x + .07 * math.cos(a), -.405, z + .05 * math.sin(a))], .005, 4, 'iron') for a in (-.6, 0, .6, 3.1)]
huabiao(P(908, 1015), 6.0); huabiao(P(2042, 1000), 6.0); huabiao(P(2868, 262), 6.0); huabiao(P(2162, 175), 6.0)

# =============================== buildings ===============================
def roof(m, o, ax, L, half, eave, ridge, over=.45, kind='tile', sag=.28, lift=.16, trim=True, skew=0, finial=True, detail=1):
    """Gabled roof centred on o; ax = ridge direction. Concave slopes with lifted ends (juzhe), covered with real tiles."""
    pr = V(ax[2], 0, -ax[0]); L2, h2 = L / 2 + over, half + over; pr = -pr if pr[2] < 0 else pr; pr = pr + ax * skew
    def pt(a, b, sg, up=0): t = 2 * a - 1; y = ridge + (eave - ridge) * (b * half + b * over) / half - sag * math.sin(math.pi * b) * .9 + lift * t * t * (.4 + .6 * b); return o + ax * t * L2 + pr * sg * b * h2 + V(0, y + up, 0)
    sl = math.hypot(h2, ridge - eave)
    for sg in (1, -1):
        m.grid(lambda a, b: pt(a, b, sg, -.05), 14, 8, 'dark' if kind == 'tile' else 'matd', (2 * L2, sl), th=.05)
        n = int(2 * L2 / .32)
        for i in range(n + 1): a = (i + .5) / (n + 1); m.log(pt(a, .55, sg, -.16), pt(a, .985, sg, -.15), .042, 'wood', 7, 1, 1)  # rafters
        if kind == 'tile':
            row = .175; nr = int(sl / row); nc = max(3, round(2 * L2 / .245)); w = 2 * L2 / nc
            for j in range(nr + 1):
                b = min(j / nr, 1) * (1 - .25 / sl); d = unit(pt(.5, min(1, b + .04), sg) - pt(.5, b, sg))
                for i in range(nc + (j % 2)):
                    a = (i + (.5 if j % 2 == 0 else 0)) / nc; a = min(1 - .3 / nc, max(.3 / nc, a)); x = ax * (1 if sg > 0 else -1); up_ = unit(np.cross(d, x)); up_ = up_ if up_[1] > 0 else -up_; tl = .055 + uni(-.012, .012); dz = unit(d + up_ * tl); R = np.column_stack([np.cross(np.cross(dz, x), dz), np.cross(dz, x), dz])
                    if R[1, 1] < 0: R[:, 0] *= -1; R[:, 1] *= -1
                    R = R @ np.array([[1, 0, uni(-.03, .03)], [0, 1, 0], [0, 0, 1]]); g = uni(.78, 1.18); put('tile', pt(a, b, sg, .0), R=R, s=(w / .235, 1, 1), tint=(g, g * uni(.97, 1.01), g * uni(.93, 1.0)), j=0)
        else:
            for k in range(1, int(2 * L2 / .8)): a = k / int(2 * L2 / .8); m.cane(pt(a, 0, sg, .03), pt(a, 1, sg, .03), .016)
            for b in (.12, .4, .7, .97): m.cane(pt(0, b, sg, .055), pt(1, b, sg, .055), .018)
        if trim:
            for e in (0, 1):
                n = round(sl / .29)
                for k in range(n): p, q = pt(e, k / n, sg, .055), pt(e, (k + 1) / n, sg, .055); d = unit(q - p); put('cap', p + ax * (.07 if e == 0 else -.07), R=np.column_stack([unit(np.cross(UP, d)), np.cross(d, unit(np.cross(UP, d))), d]) * V(1, 1, np.linalg.norm(q - p) / .30))
                for k in range(6): m.bar(pt(e, k / 6, sg, -.20) + ax * (-.02 if e == 0 else .02), pt(e, (k + 1) / 6, sg, -.20) + ax * (-.02 if e == 0 else .02), .035, .22, 'wood', jit=.0)  # bargeboards
            m.bar(pt(0, .985, sg, -.10), pt(1, .985, sg, -.10), .05, .06, 'dark') if lift < .02 else [m.bar(pt(k / 12, .985, sg, -.10), pt((k + 1) / 12, .985, sg, -.10), .05, .07, 'dark', jit=0) for k in range(12)]
    if trim:
        R = [pt(a / 24, 0, 1) for a in range(25)]
        for k in range(5):  # ridge built of stacked flat tiles, capped with half-round ones
            for p, q in zip(R, R[1:]): m.bar(p + V(0, .05 + k * .042, 0), q + V(0, .05 + k * .042, 0), .20 - .012 * k + .03 * (k % 2), .036, 'tile', ch=.006)
        for p, q in zip(R, R[1:]): L_ = np.linalg.norm(q - p); k = max(1, round(L_ / .3)); [put('cap', p + (q - p) * i / k + V(0, .27, 0), R=basis(np.cross(UP, q - p), UP) * V(1, 1, L_ / k / .30)) for i in range(k)]
        for e, sg in ((0, -1), (1, 1)):
            p = R[0] if e == 0 else R[-1]
            if finial: q = ax * sg; m.tube([p + V(0, .1, 0) - q * .1, p + V(0, .36, 0) + q * .06, p + V(0, .56, 0) + q * .02, p + V(0, .66, 0) - q * .12, p + V(0, .60, 0) - q * .2], [.12, .11, .085, .05, .015], 8, 'tile', shape=(.55, 1))
            c = p + ax * sg * .045 - V(0, .42, 0); m.add([c + unit(pr) * x + V(0, y, 0) for x, y in ((0, .2), (.13, .12), (.10, -.05), (.17, -.14), (.06, -.18), (0, -.36), (-.06, -.18), (-.17, -.14), (-.10, -.05), (-.13, .12))], [tuple(range(10))], 'wood', [(x, y) for x, y in ((0, .2), (.13, .12), (.10, -.05), (.17, -.14), (.06, -.18), (0, -.36), (-.06, -.18), (-.17, -.14), (-.10, -.05), (-.13, .12))])  # hanging fish
    return pt

FOOD = ['bun', 'cakes', 'bowl', 'plate', 'bowlg', 'rice', 'steamer']; DRINK = ['ewer', 'cup', 'bowl', 'jar', 'vase', 'stackb', 'bowlg']
TOOL = ['shears', 'knife', 'tongs', 'axe', 'saw', 'coil', 'shears', 'knife']; FRUIT = ['pear', 'peach', 'cabbage', 'radish', 'pear', 'peach']
CLOTH = ['bolt', 'folded', 'shoes', 'fan', 'straw_hat', 'bolt']; FISH = ['fish', 'fish', 'cabbage', 'radish', 'fish']; BOOK = ['books', 'scrolls', 'fan', 'books']
KINDS = [FOOD, DRINK, TOOL, FRUIT, CLOTH, FISH, BOOK]
SIZE = dict(bun=(.105, .105), cakes=(.17, .17), bowl=(.18, .18), plate=(.27, .27), bowlg=(.19, .19), rice=(.2, .2), steamer=(.42, .42), ewer=(.30, .22), cup=(.12, .12), jar=(.45, .45), vase=(.22, .22), stackb=(.19, .19), shears=(.26, .10), knife=(.30, .09), tongs=(.33, .10), axe=(.40, .20), saw=(.66, .28), coil=(.32, .32),
    pear=(.08, .08), peach=(.08, .08), cabbage=(.17, .17), radish=(.36, .08), bolt=(.54, .16), folded=(.33, .26), shoes=(.24, .30), fan=(.24, .34), straw_hat=(.40, .40), fish=(.38, .13), books=(.28, .2), scrolls=(.42, .2))
CL = [(.88, .82, .70), (.36, .42, .52), (.68, .38, .24), (.60, .58, .50), (.42, .30, .26), (.76, .62, .34)]
def spread(c, L, W, rot, kinds, slope=0):
    """Lay goods out in tidy blocks, one kind per block, the way a stallholder would."""
    ax, az = V(math.cos(rot), 0, -math.sin(rot)), V(math.sin(rot), 0, math.cos(rot)); x = -L / 2 + .03; k = random.randrange(9)
    while x < L / 2 - .08:
        n = kinds[k % len(kinds)]; k += 1; sx, sz = SIZE[n]
        if sx > L / 2 - x: sx, sz = (sz, sx) if sz <= L / 2 - x and sx <= W else (0, 0)
        if not sx: n = min(kinds, key=lambda q: SIZE[q][0]); sx, sz = SIZE[n]; (sx > L / 2 - x) and (x := 9)
        if x > 8: break
        cols = max(1, int(min(uni(.3, .55), L / 2 - x) / sx)); rows = max(1, int((W - .04) / sz)); col = random.choice(CL); turn = sx != SIZE[n][0]
        for i in range(cols):
            for j in range(rows):
                if random.random() < .07: continue
                q = c + ax * (x + sx * (i + .5) + uni(-.01, .01)) + az * ((j + .5) / rows - .5) * (W - .04); q = q + V(0, -slope * ((j + .5) / rows - .5) * W, 0); t = (col if n == 'folded' else random.choice(CL)) if n in ('bolt', 'folded') else None
                put(n, q, rot + (math.pi / 2 if turn else 0) + (uni(-.12, .12) if n not in ('bun', 'pear', 'peach', 'cup', 'bowl') else uni(0, 6)), uni(.95, 1.05), t)
                if n in ('pear', 'peach', 'bun') and i < cols - 1 and j < rows - 1 and random.random() < .7: put(n, q + ax * sx * .5 + az * sz * .5 + V(0, .055, 0), uni(0, 6))
        x += cols * sx + .04
def table(c, rot=0, L=1.3, W=.65, h=.66, benches=True, laid=True, kinds=None):
    c = np.asarray(c, float); ax, az = V(math.cos(rot), 0, -math.sin(rot)), V(math.sin(rot), 0, math.cos(rot)); put('table', c, rot, (L / 1.3, h / .68, W / .65))
    if benches: [put('bench', c + az * z * (W / 2 + .34), rot + uni(-.05, .05), (L / 1.3, 1, 1)) for z in (-1, 1)]
    if kinds: spread(c + V(0, h, 0), L, W, rot, kinds)
    elif laid:
        put('ewer', c + ax * uni(-.15, .15) + V(0, h, 0), uni(0, 6)); put('plate', c + ax * uni(.2, .3) + V(0, h, 0)); put('plate', c - ax * uni(.2, .3) + V(0, h, 0))
        for x in (-.42, .42, 0): [put(random.choice(('bowl', 'bowlg', 'rice', 'cup')), c + ax * (x + uni(-.05, .05)) * L / 1.3 + az * z * .22 + V(0, h, 0), uni(0, 6)) for z in (-1, 1) if random.random() < .8]

def lattice(m, p, q, y0, y1, mt='wood'):
    """Song mullioned window: frame plus closely set upright bars (geometry, not a texture)."""
    d = q - p; L = np.linalg.norm(d); m.bar(p + V(0, y0, 0), q + V(0, y0, 0), .08, .07, mt); m.bar(p + V(0, y1, 0), q + V(0, y1, 0), .08, .07, mt); n = max(3, int(L / .115))
    for i in range(1, n): a = p + d * i / n; m.bar(a + V(0, y0, 0), a + V(0, y1, 0), .034, mt=mt, up=unit(d) + np.cross(UP, unit(d)), ch=0)
    m.bar(p + V(0, (y0 + y1) / 2, 0), q + V(0, (y0 + y1) / 2, 0), .05, .035, mt)
    for f in (.0, .5, 1.0): a = p + d * f; m.bar(a + V(0, y0, 0), a + V(0, y1, 0), .07, mt=mt)
def boards(m, p, q, y0, y1, mt='wood', w=.2):
    d = q - p; L = np.linalg.norm(d); n = max(1, round(L / w)); o = unit(np.cross(d, UP)); [m.bar(p + d * (i + .5) / n + V(0, y0, 0) + o * uni(-.004, .004), p + d * (i + .5) / n + V(0, y1 + uni(-.01, .01), 0) + o * uni(-.004, .004), .03, L / n - .008, mt, up=d, ch=.004) for i in range(n)]
def plaster(m, p, q, y0, y1):
    """Plaster panel set back between exposed timbers."""
    d = q - p; m.bar(p + V(0, (y0 + y1) / 2, 0), q + V(0, (y0 + y1) / 2, 0), .10, y1 - y0, 'plaster', ch=0); n = max(1, round(np.linalg.norm(d) / 1.5))
    for i in range(1, n): a = p + d * i / n; m.bar(a + V(0, y0, 0), a + V(0, y1, 0), .13, .11, 'wood', up=d)
    for y in (y0 + .05, y0 + (y1 - y0) * .55, y1 - .05): m.bar(p + V(0, y, 0), q + V(0, y, 0), .125, .10, 'wood')
def blind(m, p, q, y, drop): 
    """Split-bamboo blind, partly rolled."""
    d = unit(q - p); a, b = p + d * .12, q - d * .12; n = int(drop / .035); [m.bar(a + V(0, y - i * .035, 0), b + V(0, y - i * .035, 0), .008, .026, 'bamboo', ch=0) for i in range(n)]; m.tube([a + V(0, y - drop, 0), b + V(0, y - drop, 0)], .065, 10, 'bamboo'); [m.tube([a + (b - a) * f + V(0, y + .03, .02), a + (b - a) * f + V(0, y - drop - .06, .07)], .008, 4, 'rope') for f in (.2, .8)]

def house(name, c, L, half, eave, ridge, ang, walls='', gable=True, bays=3, tables=0, stilts=0, shop=None, **k):
    """ang: ridge direction in degrees from +x toward -z. walls: closed sides, f/b = long sides toward / away from the viewer
    (capital = window bays), l/r = gable ends at -ax / +ax."""
    m = G(name); a = math.radians(ang); ax = V(math.cos(a), 0, -math.sin(a)); pr = V(ax[2], 0, -ax[0]); c = np.asarray(c, float); pr = -pr if pr[2] < 0 else pr
    pr = pr + ax * k.get('skew', 0); dr = k.get('sag', .28) * .75; roof(m, c, ax, L, half, eave, ridge, **k); base = -stilts; yb = eave - dr - .12; mid = eave + (ridge - eave) * .5 - k.get('sag', .28) * .9 - .14; C = lambda x, z, y=0: c + ax * x * L / 2 + pr * z * half + V(0, y, 0)
    if stilts:
        nb = round((2 * half + .4) / .24)
        for i in range(nb): z = -half - .2 + (i + .5) * (2 * half + .4) / nb; m.bar(c + pr * z - ax * (L / 2 + .2) + V(0, -.05, 0), c + pr * z + ax * (L / 2 + .2) + V(0, -.05, 0), (2 * half + .4) / nb - .01, .07, 'plank', ch=.006)
        for x in np.linspace(-1, 1, bays + 1): m.log(C(x, -1.05, -.2), C(x, 1.05, -.2), .09, 'wood'); [m.log(C(x, z, -stilts - 1.0), C(x, z, -.1), .085, 'wood') for z in (-.95, 0, .95)]
        for y in (.30, .52): m.bar(C(-1, 1.03, y), C(1, 1.03, y), .035, .06, 'wood')
        m.log(C(-1.02, 1.03, .74), C(1.02, 1.03, .74), .04, 'wood'); [m.bar(C(x, 1.03, -.1), C(x, 1.03, .82), .07, mt='wood') for x in np.linspace(-1, 1, bays * 3 + 1)]
    else:
        q = [(-1.04, -1.08), (1.04, -1.08), (1.04, 1.08), (-1.04, 1.08)]; m.add([C(x, z, .045) for x, z in q], [(3, 2, 1, 0)], 'plaster', [(x * L / 2, z * half) for x, z in q], (.45, .38, .30))
        for i in range(4): p, r = C(*q[i], 0), C(*q[(i + 1) % 4], 0); n = max(1, round(np.linalg.norm(r - p) / 1.0)); [put('block', p + (r - p) * (j + .5) / n - V(0, .15, 0), yaw_of(r - p), (np.linalg.norm(r - p) / n - .01, .20 + uni(0, .02), .3), j=.12) for j in range(n)]
    for i in range(bays + 1):
        for z in (-1, 1): p = C(2 * i / bays - 1, z); put('plinth', p + V(0, 0 if stilts else .02, 0), 0, .75); m.log(p + V(0, base * 0 + .08, 0), p + V(0, eave - dr, 0), .105, 'wood', 12, .92); [m.bar(p + ax * e * .08 + V(0, yb - .42, 0), p + ax * e * .42 + V(0, yb - .08, 0), .06, .09, 'wood') for e in ((1,) if i == 0 else (-1,) if i == bays else (1, -1))]
    for z in (-1, 1): m.bar(C(-1, z, yb), C(1, z, yb), .13, .22, 'wood'); m.log(C(-1.04, z, yb + .19), C(1.04, z, yb + .19), .09, 'wood'); [m.log(C(-1.04, z * .5, mid - .05), C(1.04, z * .5, mid - .05), .08, 'wood')] if z else 0
    m.log(C(-1.04, 0, ridge - .34), C(1.04, 0, ridge - .34), .10, 'wood')
    for i in range(bays + 1):  # roof trusses, visible from below and at the gables
        x = 2 * i / bays - 1; m.log(C(x, -1, yb + .06), C(x, 1, yb + .06), .11, 'wood', 10, 1, 4); m.bar(C(x, -.5, mid - .18), C(x, .5, mid - .18), .11, .15, 'wood'); m.bar(C(x, 0, mid - .1), C(x, 0, ridge - .4), .12, mt='wood'); [m.bar(C(x, z * .5, yb + .1), C(x, z * .5, mid - .12), .11, mt='wood') for z in (-1, 1)]; [m.bar(C(x, z * .92, yb + .12), C(x, z * .52, mid - .12), .07, .10, 'wood') for z in (-1, 1)]; [m.bar(C(x, z * .42, mid - .1), C(x, z * .05, ridge - .42), .07, .10, 'wood') for z in (-1, 1)]
    for x, ch in ((-1, 'l'), (1, 'r')):
        if gable: g = -x * .06 / (L / 2); t = [C(x + g, -1, yb - .05), C(x + g, 1, yb - .05), C(x + g, .5, mid), C(x + g, 0, ridge - .3), C(x + g, -.5, mid)]; m.add(t, [(0, 1, 2, 3, 4)], 'plaster', [(-half, 0), (half, 0), (half / 2, mid - yb), (0, ridge - yb), (-half / 2, mid - yb)])
        if ch in walls: plaster(m, C(x, -.96), C(x, .96), .05, yb - .1)
    for z, ch in ((1, 'f'), (-1, 'b')):
        for i in range(bays):
            p, q = C(2 * i / bays - 1, z), C(2 * (i + 1) / bays - 1, z)
            if ch in walls: plaster(m, p, q, .05, yb - .1)
            elif ch.upper() in walls:
                if i == bays // 2: d = q - p; boards(m, p + d * .12, p + d * .49, .10, yb - .35, 'red'); boards(m, p + d * .51, p + d * .88, .10, yb - .35, 'red'); [m.bar(p + d * f + V(0, .05, 0), p + d * f + V(0, yb - .2, 0), .11, mt='wood') for f in (.08, .92)]; m.bar(p + V(0, yb - .28, 0), q + V(0, yb - .28, 0), .10, .12, 'wood'); o = unit(np.cross(d, UP)); o = o if o @ pr * z > 0 else -o; [put('nail', p + d * f + o * .02 + V(0, y, 0), R=basis(d, o) * 2.2) for f in (.17, .25, .33, .42, .58, .66, .75, .83) for y in (.4, .95, 1.5)]
                else: boards(m, p, q, .08, .72); lattice(m, p, q, .78, yb - .2)
            elif random.random() < .55: blind(m, p + pr * z * .05, q + pr * z * .05, yb - .12, uni(.18, .5))
    for i in range(tables): table(c + ax * ((i + .5) / tables - .5) * L * .92 + pr * (half * .38 * (-1) ** i), a + uni(-.06, .06))
    if tables:  # serving counter, jars and shelf along the closed side
        z = -.72 if 'b' in walls else -.62; w = min(1.8, L * .3); q = c - ax * (L / 2 - w / 2 - .35) + pr * half * z; boards(m, q - ax * w / 2 + pr * .2, q + ax * w / 2 + pr * .2, .05, .84, 'wood'); m.bar(q - ax * (w / 2 + .05) + V(0, .88, 0), q + ax * (w / 2 + .05) + V(0, .88, 0), .5, .06, 'plank'); spread(q + V(0, .91, 0), w, .42, a, shop or DRINK)
        for i in range(4): put('jar', c + ax * (L / 2 - .4 - .48 * i) + pr * half * z + V(0, .05, 0), uni(0, 6), uni(.8, 1.1))
        if 'b' in walls: s0, s1 = c - pr * half * .9 - ax * L * .32, c - pr * half * .9 + ax * L * .1; [(m.bar(s0 + V(0, y, 0), s1 + V(0, y, 0), .26, .035, 'plank'), spread((s0 + s1) / 2 + V(0, y + .02, 0), np.linalg.norm(s1 - s0), .22, a, ['vase', 'stackb', 'ewer', 'cup'])) for y in (1.25,)]
        put('stove', c + ax * (L / 2 - .5) + pr * half * .45 + V(0, .05, 0), uni(0, 6))
    return m
def ridge_house(name, f, b, yr, **k):  # foreground roofs, traced from ridge pixels
    p, q = P(*f, yr), P(*b, yr); d = q - p; c = (p + q) / 2; c[1] = 0; return house(name, c, k.pop('L', np.linalg.norm(d)), ridge=yr - .25, ang=math.degrees(math.atan2(-d[2], d[0])), **k)
ridge_house('house_gable', (1910, 1195), (2122, 925), 5.3, half=3.1, eave=3.3, walls='lr', over=.3, sag=.42, finial=False, tables=2)
ridge_house('tavern', (2700, 930), (3185, 950), 3.6, L=6.6, half=2.0, eave=2.35, bays=3, tables=4, over=.3, gable=False, sag=.12, skew=-.6, finial=False)
ridge_house('house_right', (3300, 1240), (3540, 1045), 5.0, half=3.3, eave=2.9, walls='lrb', over=.5, tables=2)
ridge_house('house_front', (2490, 1300), (2850, 1290), 4.0, half=1.9, eave=2.9, walls='lrf', over=.4)
p = P(180, 940, 5.2); house('inn', (p[0] - 1.6, 0, p[2] + 3.4), 9.5, 2.7, 3.1, 5.2, 72, walls='lb', bays=4, tables=3); house('inn', P(70, 962, 3.6) * V(1, 0, 1), 6, 1.8, 2.3, 3.5, 2, walls='bf', bays=3)
m = G('house_right'); a, b, c, d = P(3830, 1150, 2.3), P(4330, 1235, 2.3), P(4330, 1300, 1.9), P(3860, 1215, 1.9)  # thatched lean-to
for k in range(5): m.grid(lambda s, t: (a * (1 - s) + b * s) * (1 - (t * .28 + k * .19)) + (d * (1 - s) + c * s) * (t * .28 + k * .19) + V(0, .05 - .04 * t + .03 * noise1(s * 40 + k * 9, k), 0), 40, 2, 'thatch', (6, .45), th=.07)
for q in (a, b, c, d): m.cane(V(q[0], 0, q[2]), q, .045); lash(q - V(0, .1, 0), UP, .06)

house('far_hut', P(262, 140) + V(0, 0, -1.3), 2.5, 1.2, 1.6, 2.7, 0, walls='Flr', bays=2)
house('far_shops', P(735, 108) + V(0, 0, -1.6), 6.2, 1.7, 2.0, 3.7, 0, walls='blr', bays=3, tables=3); house('far_shops', P(985, 100) + V(0, 0, -1.7), 3.9, 1.7, 2.1, 3.9, 0, walls='Fblr', bays=2)
house('far_shops', P(1255, 122) + V(0, 0, -1.6), 5.6, 1.6, 2.0, 3.8, 0, walls='b', bays=3, tables=3, stilts=.7); house('far_pavilion', P(1660, 170) + V(-.2, 0, -.9), 6.2, 2.0, 2.2, 4.1, -14, walls='', gable=False, bays=3, tables=4, stilts=.8)
house('far_tavern', P(3010, 190) + V(0, 0, -1.8), 5.2, 1.9, 2.3, 4.1, 0, walls='Rb', bays=3, tables=2); house('far_shops', P(3790, 92) + V(0, 0, -1.6), 8.2, 1.6, 1.8, 3.4, 0, walls='Fblr', bays=4)
house('far_shops', P(4140, 70) + V(0, 0, -1.6), 4.6, 1.6, 1.8, 3.4, 0, walls='bl', bays=2, tables=2); house('far_shops', P(130, 60) + V(0, 0, -4), 8, 2, 2.4, 4.4, 0, walls='Fblr', bays=4)
m = G('far_market')
for i, u in enumerate((2230, 2330, 2440, 2560, 2660)): table(P(u, 40 + 12 * (i % 2)), .1 * i)
for i in range(44): p = P(3300 + i * 7.5, 160 - i * 1.6); m.cane(p - V(0, .1, 0), p + V(0, 1.5 + .12 * math.sin(i * 2.3), 0), .032)
for y in (.35, .8, 1.25): m.cane(P(3295, 160) + V(0, y, .05), P(3630, 90) + V(0, y, .05), .024)
for x, z, L, r in ((-34, -58, 7, 0), (-22, -60, 8, 4), (-6, -60, 7, -5), (6, -62, 8, 0), (22, -60, 7, 6), (36, -58, 8, -4)): house('inferred', (x, 0, z), L, 2, 2.4, 4.4, r, walls='Fblr', bays=3)  # beyond the picture edge

# =============================== the decorated tavern gate (cailou huanmen) ===============================
def gate():
    m = G('gate'); x0, x1 = P(312, 1060, 3.0)[0], P(505, 1100, 3.0)[0] + .3; zf = P(530, 1100, 3.0)[2]; zb = zf - 3.3; cs = [V(x0, 0, zf), V(x1, 0, zf), V(x1 + .5, 0, zb), V(x0 + .5, 0, zb)]; cen = sum(cs) / 4
    for c in cs: put('plinth', c, 0, .9); m.log(c, c + V(0, 3.4, 0), .12, 'red', 14); [m.lathe(c + V(0, y, 0), [(.125, 0), (.14, .015), (.14, .045), (.125, .06)], 14, 'iron') for y in (.35, 2.4)]
    for i in range(4):
        a, b = cs[i], cs[(i + 1) % 4]; m.bar(a + V(0, 2.75, 0), b + V(0, 2.75, 0), .16, .25, 'red'); m.bar(a + V(0, 2.42, 0), b + V(0, 2.42, 0), .08, .10, 'red'); [m.bar(a + (b - a) * f + V(0, 2.42, 0), a + (b - a) * f + V(0, 2.75, 0), .05, mt='red') for f in np.linspace(.08, .92, 9)]
        out = lambda q, k: cen + (q - cen) * k
        def can(s, t, dy=0): q = a + (b - a) * s; e = abs(2 * s - 1) ** 3; f = .018 * math.sin(s * 95) * t; return out(q, 1.02 + .3 * t + f) + V(0, 3.45 - .75 * t - .09 * math.sin(t * math.pi) + .5 * e * t + dy, 0)
        m.grid(can, 90, 8, 'cloth', (3.4, 1), th=.012, col=(.52, .45, .36)); m.grid(lambda s, t: can(s, .965 + .035 * t, .012 + .035 * math.sin(t * math.pi)), 90, 3, 'orange', (3.4, .1), th=.05)
        m.grid(lambda s, t: can(s, 1) - V(0, .05 + (.40 + .035 * abs(math.sin(s * 28))) * t, 0) + unit(np.cross(b - a, UP)) * .028 * math.sin(s * 150) * t, 150, 5, 'cloth', (3.4, .4), col=(.78, .66, .48)); m.grid(lambda s, t: can(s, 1) - V(0, .41 + .035 * abs(math.sin(s * 28)) + .05 * t, 0) + unit(np.cross(b - a, UP)) * .03 * math.sin(s * 150), 150, 1, 'crimson', (3.4, .05))
        for y in (3.52, 3.62, 4.02, 4.12): m.bar(a + V(0, y, 0), b + V(0, y, 0), .05, mt='dark')  # balustrade with lozenge fret
        for j in range(8):
            q0, q1 = a + (b - a) * j / 8, a + (b - a) * (j + 1) / 8; md = (q0 + q1) / 2; m.bar(q0 + V(0, 3.42, 0), q0 + V(0, 4.28, 0), .055, mt='dark')
            for k_ in (1, .55): e = (q1 - q0) / 2 * k_; [m.bar(md + e * sx + V(0, 3.82, 0), md + V(0, 3.82 + .2 * k_ * sy, 0), .022, mt='pale', ch=0) for sx in (-1, 1) for sy in (-1, 1)]
    m.grid(lambda s, t: cs[3] + (cs[2] - cs[3]) * s + (cs[0] - cs[3]) * t + V(0, 3.45, 0), 1, 1, 'mat', (3.4, 3.3), th=.05); at = lambda sx, sz, y: cs[3] + (cs[2] - cs[3]) * sx + (cs[0] - cs[3]) * sz + V(0, y, 0); cane = lambda a, b, r: m.cane(a, b, r, 'bamboo', 6)
    for t in range(5):  # lashed bamboo scaffold in tiers
        y0, y1 = 3.5 + t * .62, 3.5 + (t + 1) * .62; g = .06 * (t % 2)
        for i in range(7):
            for e in (0, 1): cane(at(i / 6, e, y0), at(i / 6, e, y1 + .22), .021); cane(at(e, i / 6, y0), at(e, i / 6, y1 + .22), .021); lash(at(i / 6, e, y1), UP, .034); lash(at(e, i / 6, y1), UP, .034)
        for e in (-g, 1 + g):
            for dy in (0, .22): cane(at(-.07, e, y1 - dy), at(1.07, e, y1 - dy), .020); cane(at(e, -.07, y1 - dy), at(e, 1.07, y1 - dy), .020)
        for i in range(0, 6, 2): cane(at(i / 6, 1, y0), at((i + 1) / 6, 1, y1), .014); cane(at(1, i / 6, y0), at(1, (i + 1) / 6, y1), .014)
    for sx, sz, h in ((.12, .9, 9.0), (.45, 1, 8.2), (.8, .95, 9.1), (.98, .5, 8.8), (1, .1, 8.0), (.3, .2, 8.6), (.6, .5, 9.3), (.05, .3, 8.0)):
        b = at(sx, sz, 6.4); k = 7; q = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
        for j in range(k):
            r0, r1 = .34 * (1 - j / k), .34 * (1 - (j + 1) / k); ya, yb = (h - 6.4) * j / k, (h - 6.4) * (j + 1) / k
            for i in range(4): (a, c), (d, e) = q[i], q[(i + 1) % 4]; cane(b + V(a * r0, ya, c * r0), b + V(a * r1, yb, c * r1), .016); cane(b + V(a * r0 * 1.3, ya, c * r0), b + V(d * r0 * 1.3, ya, e * r0), .014); j < 5 and lash(b + V(a * r0, ya, c * r0), UP, .024)
        cane(b, b + V(0, h - 6.1, 0), .024)
    for sx, sz, h in ((0, .7, 9.3), (.4, .6, 10.5), (.95, .7, 11.0)): m.log(at(sx, sz, 3.4), at(sx, sz, h), .055, 'wood', 9, .5)
    for sx, sz, dx, dz in ((0, 1, -.7, .3), (1, 1, .7, .4), (1, 0, .9, -.2), (0, .5, -.8, 0), (1, .5, .9, .2)):
        for j in range(3): e = at(sx, sz, 6.4 + j * .5) + V(dx * .7, .3, dz); cane(at(sx, sz, 5.0 + j * .6), e, .019); m.tube([e, e - V(0, .16, 0), e - V(0, .3, .01)], [.012, .02, .028], 6, 'crimson')
    a, b = P(640, 712, 6.2), P(884, 700, 6.2); b[2] = a[2] = zf - 1.6; b[0] = a[0] + 3.0; m.log(a, b, .05, 'red'); m.tube([a + (b - a) * .9 + V(0, .02, 0), a + V(-.1, -1.0, .2)], .009, 5, 'rope')
    for i in range(6):  # gathered striped curtain at the door
        q = cs[1] + (cs[2] - cs[1]) * (.08 + .075 * i); tie = cs[1] + (cs[2] - cs[1]) * (.24 + .012 * i) + V(.07, 1.05, 0); m.tube([q + V(.08, 2.62, 0), q + V(.11, 2.2, 0), q * .75 + tie * .25 + V(.03, .55 * 2.2, 0), tie, tie + V(.02, -.35, .03 * (i - 2.5)), tie + V(.0, -.75, .05 * (i - 2.5))], [.10, .105, .10, .045, .07, .085], 9, 'cloth', wob=.25, col=((.33, .34, .36), (.80, .70, .52))[i % 2])
    for a, b in ((cs[0] + V(0, 0, .35), cs[1] + V(.2, 0, .35)), (cs[1] + V(.5, 0, -.3), cs[2] + V(.4, 0, -.6))):
        for j in range(26): q = a + (b - a) * j / 25; m.bar(q, q + V(0, 1.04, 0), .045, mt='red'); m.lathe(q + V(0, 1.04, 0), [(.025, 0), (.03, .02), (0, .07)], 6, 'red')
        for y in (.22, .82): m.bar(a + V(0, y, 0), b + V(0, y, 0), .055, .07, 'red')
    q = P(440, 1330, .75); s0 = (q[0], 0, zf + .75); m.box((q[0], .85, zf + .75), (.62, 1.15, .4), 0, 'paper', ch=0); m.box((q[0], 2.0, zf + .75), (.82, .08, .58), 0, 'red'); m.box((q[0], 2.08, zf + .75), (.66, .07, .44), 0, 'red'); m.box((q[0], 0, zf + .75), (.5, .78, .3), 0, 'red'); m.box((q[0], .76, zf + .75), (.74, .09, .52), 0, 'red')
    for sx in (-1, 1):
        for sz in (-1, 1): m.bar(V(q[0] + sx * .32, .8, zf + .75 + sz * .21), V(q[0] + sx * .32, 2.05, zf + .75 + sz * .21), .05, mt='red'); m.lathe((q[0] + sx * .38, 2.08, zf + .75 + sz * .26), [(.03, 0), (.04, .03), (.015, .07), (.028, .1), (0, .14)], 8, 'orange')
    return dict(sign=[q[0], 1.42, zf + .96], flag=[a[0], 0, 0], banner=[P(640, 712, 6.2)[0] + 2.1, 5.1, zf - 1.54], door=[x1 + .02, 1.7, zf + .13], door0=[x0, 1.7, zf + .13])
SIGNS = gate()

# =============================== stalls ===============================
def solve(u, v, h):
    """First point along the pixel ray that is h above the walkable surface."""
    d = 38.0
    while d < 110:
        p = V((u - U0) * d / F, H - (v - VH) * d / F, Z0 - d)
        if p[1] - h <= surf(p): p[1] = surf(p); return p
        d += .02
    return p
def shed(px, h=2.15, name='stall'):
    """Reed-mat awning from its 4 painted corners (back-left, back-right, front-right, front-left)."""
    m = G(name); c = [solve(u, v, h + dh) + V(0, h + dh, 0) for (u, v), dh in zip(px, (.25, .25, 0, 0))]; f = lambda s, t, o=0: (c[0] * (1 - s) + c[1] * s) * (1 - t) + (c[3] * (1 - s) + c[2] * s) * t - V(0, .1 * math.sin(math.pi * s) * math.sin(math.pi * t) - o - .010 * math.sin(s * 23 + t * 9), 0); lu, lv = np.linalg.norm(c[1] - c[0]), np.linalg.norm(c[3] - c[0])
    for i, (s0, s1) in enumerate(((-.03, .36), (.33, .69), (.66, 1.03))): m.grid(lambda s, t: f(s0 + (s1 - s0) * s, -.04 + 1.08 * t, .012 * i), 12, 10, 'mat' if i % 2 else 'matd', (lu * .37, lv), th=.014)
    for s in np.linspace(0, 1, max(3, int(lu / .5))): m.cane(f(s, -.03, .045), f(s, 1.03, .045), .013); m.cane(f(s, 0, -.04), f(s, 1, -.04), .018)
    for t in (.06, .36, .66, .96): m.cane(f(-.03, t, .07), f(1.03, t, .07), .013); [lash(f(s, t, .06), UP, .02) for s in (.1, .5, .9)]
    for i in range(4): m.cane(c[i] - V(0, .06, 0), c[(i + 1) % 4] - V(0, .06, 0), .028); q = c[i] * .94 + sum(c) / 4 * .06; m.cane(V(q[0], surf(q), q[2]), q + V(0, .1, 0), .036); lash(q - V(0, .06, 0), UP, .05); g = q + (q - sum(c) / 4) * .35; m.tube([q, V(g[0], surf(q) + .02, g[2])], .007, 4, 'rope')
    return sum(c) / 4
def umbrella(u, v, rpx, h=2.1, tilt=(0, 0), name='umbrella', lanterns=False):
    m = G(name); p = solve(u, v, h); Rr = rpx * (Z0 - p[2]) / F; top = p + V(0, h, 0); n = 28; hy = .32 * Rr
    def cv(a, r, o=0): rr = Rr * r * (1 - .022 * abs(math.sin(a * n / 2)) * r); x, z = rr * math.cos(a), rr * math.sin(a); return top + V(x, hy * (1 - r ** 1.5) - .02 * r * abs(math.sin(a * n / 2)) + x * tilt[0] + z * tilt[1] + o, z)
    m.grid(lambda a, r: cv(a * tau, .02 + .98 * r), n * 4, 8, 'oilp', (tau * Rr, Rr), th=.006, col=np.repeat([[(.58, .45, .27), (.50, .37, .21), (.62, .49, .31)][(j // 2 + j // 3) % 3] for j in range(9)], n * 4 + 1, 0))
    for i in range(n): a = i / n * tau; m.tube([cv(a, r, -.014) for r in (.03, .3, .55, .8, 1.01)], [.007, .007, .006, .005, .004], 4, 'bamboo'); m.tube([cv(a, r, .003) for r in (.06, .35, .7, 1.0)], .0045, 3, 'dark', cap=False); i % 2 or m.tube([top + V(0, hy * .30, 0), cv(a, .52, -.02)], .006, 4, 'bamboo')
    m.tube([cv(a, 1.0, -.005) for a in np.linspace(0, tau, n * 4 + 1)], .006, 4, 'dark', cap=False); m.tube([p, top + V(0, hy + .06, 0)], .032, 10, 'bamboo'); m.lathe(top + V(0, hy - .04, 0), [(.09, -.02), (.085, .03), (.05, .07), (.045, .12), (0, .15)], 14, 'dark'); m.lathe(top + V(0, hy * .30 - .05, 0), [(.035, 0), (.06, .01), (.06, .07), (.035, .08)], 12, 'dark')
    for e in (V(.42, 0, .1), V(-.1, 0, .42)): m.bar(p - e + V(0, .05, 0), p + e + V(0, .05, 0), .09, mt='wood')
    [m.bar(p + e + V(0, .08, 0), p + V(0, .55, 0), .045, mt='wood') for e in (V(.38, 0, .09), V(-.38, 0, -.09), V(-.09, 0, .38), V(.09, 0, -.38))]
    if lanterns: [put('lantern', top + V(Rr * x, -.52, Rr * .55)) for x in (-.62, .55)]
    return p
def stall(u, v, L=1.6, W=.8, rot=0, kind=0, name='stall', h=.6):
    G(name); p = solve(u, v, h); ax, az = V(math.cos(rot), 0, -math.sin(rot)), V(math.sin(rot), 0, math.cos(rot)); table(p, rot, L, W, h, False, False, KINDS[kind]); q = p - az * (W / 2 + .3) * (1 if surf(p) == 0 else -1)  # reserves behind the table
    if surf(p) == 0:
        for i in range(int(L / .5)): put(random.choice(('basket', 'deepb', 'jar', 'sack', 'bucket')), q + ax * (-L / 2 + .3 + .5 * i), uni(0, 6), uni(.8, 1))
        put('stool', p - az * (W / 2 + .75) + ax * uni(-.3, .3), uni(0, 1))
    if kind in (0, 1): put('stove', p + ax * (L / 2 + .35) + V(0, surf(p + ax * (L / 2 + .35)) - p[1], 0), uni(0, 6), .9)
    return p
shed([(945, 735), (1118, 730), (1112, 848), (893, 857)]); shed([(1195, 725), (1345, 772), (1220, 865), (1085, 800)]); shed([(1290, 618), (1482, 628), (1425, 685), (1240, 682)]); shed([(1285, 572), (1420, 585), (1330, 640), (1215, 635)])
shed([(1552, 386), (1698, 400), (1600, 476), (1465, 455)]); shed([(1850, 472), (1996, 500), (1950, 578), (1805, 553)]); shed([(2375, 900), (2602, 905), (2505, 968), (2300, 968)])
q = P(2190, 985); house('stall', q + V(-.1, 0, -1.3), 4.1, 1.1, 1.5, 2.05, 3, gable=False, bays=2, tables=2, kind='mat', sag=0, lift=0, trim=False, over=.3)
umbrella(1345, 725, 108); umbrella(1612, 362, 66); umbrella(1845, 722, 106); umbrella(735, 985, 70, tilt=(-.35, .3)); umbrella(2420, 868, 104); umbrella(2648, 958, 66); umbrella(1700, 1092, 122, 2.3); umbrella(1650, 1142, 134, 2.0, lanterns=True); umbrella(3050, 1185, 104, 2.0)
stall(1625, 505, 2.0, .8, .75, 0); stall(1530, 580, 1.1, 1.1, 0, 4); stall(1925, 610, 1.5, .7, .75, 3); stall(1400, 805, 1.9, .9, .2, 2); stall(1330, 850, 1.4, .9, .5, 2); stall(975, 960, 1.7, .7, 0, 1); stall(1080, 925, 1.3, .7, 0, 0); stall(1195, 950, 1.4, .7, .1, 6); stall(700, 1065, 1.5, .8, .2, 0); stall(1840, 795, 1.6, .9, .6, 4)
stall(2370, 1000, 1.8, .8, 0, 5); stall(3030, 1255, 1.6, .8, 0, 1); stall(1590, 455, 1.4, .8, .75, 4); stall(1700, 1195, 1.4, .7, 0, 1); stall(2720, 1185, 1.5, .8, 0, 3)
m = G('stall'); q0 = P(1845, 1050); [put('faggot', q0 + V(.42 * (i % 3) - .4 + .2 * (i // 3 % 2), .20 * (i // 3), -.45 * ((i * 7) % 2)), 1.4 + uni(-.15, .15), uni(.9, 1.05)) for i in range(9)]
m = G('stall'); c = P(1335, 905); m.box(c + V(0, .012, 0), (2.3, .012, 1.25), .5, 'mat')  # tool seller's goods laid out on a ground mat
for i in range(9):
    for j in range(5): q = V(-.98 + .245 * i, .02, -.48 + .24 * j); put(TOOL[(i * 3 + j * 5) % len(TOOL)], c + V(q[0] * math.cos(.5) + q[2] * math.sin(.5), q[1], -q[0] * math.sin(.5) + q[2] * math.cos(.5)), uni(0, 6), .85)
for u, v, n in ((1470, 1290, 'deepb'), (1530, 1330, 'deepb'), (1500, 935, 'basket'), (1130, 1000, 'sack'), (1160, 1010, 'sack'), (640, 1180, 'jar'), (660, 1190, 'jar'), (2330, 1030, 'bucket'), (2290, 1040, 'barrel'), (2880, 1190, 'jar'), (2900, 1200, 'jar'), (3190, 1290, 'barrel'), (780, 1110, 'sack'), (800, 1120, 'sack'), (770, 1130, 'sack'), (2010, 1080, 'broom'), (2590, 1000, 'coil'), (2470, 990, 'coil'), (1000, 985, 'stool'), (3800, 1110, 'stool')): put(n, P(u, v), uni(0, 6))

# =============================== carts, sedan ===============================
def wheel(m, c, r, ax):
    fw = np.cross(ax, UP); at = lambda a, q: c + (UP * math.sin(a) + fw * math.cos(a)) * q
    for i in range(9):  # felloes with visible joints, iron tyre studs
        a0, a1 = i / 9 * tau + .012, (i + 1) / 9 * tau - .012; m.tube([at(a0 + (a1 - a0) * k / 4, r) for k in range(5)], .058, 8, 'wood', shape=(1, .8)); [put('nail', at(a0 + (a1 - a0) * f, r + .05), R=basis(ax, at(a0 + (a1 - a0) * f, 1) - c) * 1.6) for f in (.15, .4, .65, .9)]
    for i in range(18): a = (i + .5) / 18 * tau; m.tube([at(a, .08) + ax * (.05 if i % 2 else -.05), at(a, r - .04)], [.026, .019], 7, 'wood')
    m.tube([c - ax * .24, c - ax * .2, c - ax * .1, c + ax * .1, c + ax * .2, c + ax * .24], [.05, .075, .115, .115, .075, .05], 14, 'dark'); [m.tube([c + ax * e, c + ax * (e + .03)], .118, 14, 'iron') for e in (-.12, .09)]
def cart(name, p, rot, L=2.4, load='barrels', s=1.0):
    m = G(name); fw, sd = V(math.cos(rot), 0, -math.sin(rot)), V(math.sin(rot), 0, math.cos(rot)); r = .72 * s; p = np.asarray(p, float); bed = p + V(0, r + .02, 0); axle = p + V(0, r, 0); m.log(axle - sd * .82, axle + sd * .82, .045, 'dark', 9, 1, 1)
    for i in range(5): z = (i - 2) * .2; m.bar(bed + sd * z - fw * L / 2 + V(0, .08, 0), bed + sd * z + fw * L / 2 + V(0, .08, 0), .19, .04, 'plank')
    for f in (-.45, -.15, .15, .45): m.bar(bed + fw * f * L - sd * .54, bed + fw * f * L + sd * .54, .07, mt='wood')
    for e in (-1, 1):
        m.log(bed + sd * e * .52 - fw * L / 2, bed + sd * e * .42 + fw * (L / 2 + 1.6) + V(0, .1, 0), .045, 'wood', 9, .8); wheel(m, axle + sd * e * .68, r, sd); m.log(bed + sd * e * .53 + fw * -L * .52 + V(0, .50, 0), bed + sd * e * .53 + fw * L * .5 + V(0, .50, 0), .028, 'wood')
        for f in np.linspace(-.48, .46, 9): m.bar(bed + sd * e * .53 + fw * f * L, bed + sd * e * .53 + fw * f * L + V(0, .5, 0), .035, mt='wood')
    m.log(bed + fw * (L / 2 + 1.5) - sd * .5 + V(0, .12, 0), bed + fw * (L / 2 + 1.5) + sd * .5 + V(0, .12, 0), .035, 'wood'); m.log(bed - fw * L * .42 + sd * .2, V(*(p - fw * L * .5 + sd * .2)), .03, 'wood')
    top = .12 + (.95 if load == 'mat' else .92); prof = lambda b: (math.cos(b * math.pi) * (.60 if load == 'mat' else .56), .10 + (top - .1) * max(0, math.sin(b * math.pi)) ** .8)
    if load in ('mat', 'barrels'):  # the painted carts carry a great wicker body, roped down
        nu, nv = int(L / .045), 44; base = np.array(MT['wicker'][1]); col = [base * (1.15 if (i // 1 + j) % 2 else .6) * (.85 + .3 * noise1(j * 1.7 + i * .13, 3)) for j in range(nv + 1) for i in range(nu + 1)]
        def shell(a, b): i, j = round(a * nu), round(b * nv); x, y = prof(b); t = 2 * a - 1; k = (1 - .16 * t ** 4) * (1 + .013 * (1 if (i + j) % 2 else -1)); return bed + fw * t * L * .54 + sd * x * k + V(0, .08 + y * k, 0)
        m.grid(shell, nu, nv, 'wicker', (L, 2.2), th=.02, under='matd', col=np.array(col), jit=0)
        for a in np.linspace(.04, .96, 6): m.cane(shell(a, .02), shell(a, .02) + V(0, .05, 0), .02); m.tube([shell(a, b) + V(0, .018, 0) for b in np.linspace(0, 1, 15)], .017, 6, 'bamboo'); 
        for a in (.2, .5, .8): m.tube([shell(a + .02 * math.sin(b * 9), b) + V(0, .03, 0) for b in np.linspace(0, 1, 19)], .012, 5, 'rope'); m.tube([shell(a, .5) + V(0, .03, 0), shell(min(1, a + .18), .8) + V(0, .02, 0), shell(min(1, a + .28), .98) + V(0, .0, 0)], .011, 5, 'rope')
        if load == 'mat': [m.log(bed + fw * uni(-.75, -.45) * L + sd * uni(-.45, .45) + V(0, uni(.12, .35), 0), bed + fw * uni(.3, .6) * L + sd * uni(-.45, .45) + V(0, uni(.15, .5), 0), uni(.018, .032), 'bark', 6, .7, 2) for i in range(34)]; [put('coil', bed + sd * e * .62 + fw * x + V(0, .25, 0), R=basis(fw, sd * e)) for e, x in ((1, -.6), (1, .7), (-1, .2))]
        put('bucket', bed - fw * (L * .5 + .05) - sd * .3 - V(0, .55, 0), 0, .55)
    else: [put('barrel', bed + fw * (i - .5) * .5 * L / 2 + sd * z + V(0, .1, 0), uni(0, 6), .95) for i in (0, 1) for z in (-.25, .25)]
def barrow(p, q, L=2.7, front=True):
    """The painting's one-wheeled barrow: great central wheel under a slatted arch, goods slung on both sides, handled at both ends. Rolls from p towards q."""
    m = G('cart'); p = np.asarray(p, float); fw = unit((np.asarray(q, float) - p) * V(1, 0, 1)); sd = np.cross(fw, UP); r = .74; hub = p + V(0, r + .03, 0); f = lambda x, y, z: hub + fw * x + V(0, y, 0) + sd * z; wheel(m, hub, r, sd)
    for e in (-1, 1):
        m.log(f(-L * .5 - .75, .20, e * .40), f(L * .5 + .55, .10, e * .32), .042, 'wood', 10, .85, 1); m.log(f(-L * .46, -.04, e * .80), f(L * .46, -.04, e * .74), .032, 'wood', 9, .9, 1)  # shafts, outer rail
        for x in np.linspace(-.42, .42, 6): m.bar(f(x * L, .03, e * .17), f(x * L, -.04, e * .84), .055, mt='wood'); lash(f(x * L, .02, e * .37), fw, .055)
        for x in (-.98, .98): m.log(f(x, .10, e * .42), f(x * 1.06, -r - (0 if x < 0 else -.16), e * .46), .032, 'wood', 8, .8)  # prop legs
        for x in (-.55, -.18, .18, .55): m.bar(f(x, .0, e * .19), f(x * .98, .98 - .55 * x * x, e * .19), .036, mt='wood')
        m.tube([f(math.cos(a) * (r + .13), math.sin(a) * (r + .20), e * .19) for a in np.linspace(.12, math.pi - .12, 22)], .024, 7, 'bamboo')
        # woven pannier, heaped and roped
        nu, nv = 54, 30; base = np.array(MT['wicker'][1]); col = np.array([base * (1.12 if (i + j) % 2 else .55) * uni(.85, 1.1) for j in range(nv + 1) for i in range(nu + 1)])
        def pan(a, b, o=0): t = 2 * a - 1; k = (1 - abs(t) ** 3.2) ** .45; th = -.35 + b * 3.5; return f(t * L * .43, .20 + math.sin(th) * .36 * (.35 + .65 * k) + .05 * math.sin(a * 13 + e), e * (.52 + (math.cos(th) * (.30 + o) * k)))
        m.grid(pan, nu, nv, 'wicker', (L, 1.6), th=.018, under='matd', col=col, jit=0)
        for a in (.14, .32, .5, .68, .86): m.tube([pan(a + .015 * math.sin(b * 8 + a * 9), b, .025) for b in np.linspace(0, 1, 17)], .012, 5, 'rope')
        m.tube([pan(a, .36 + .12 * (-1) ** i, .06) for i, a in enumerate(np.linspace(.08, .92, 13))], .010, 5, 'rope')
        for i in range(26): x = uni(-.42, .30) * L; m.log(f(x, .50 + uni(0, .17), e * uni(.24, .62)), f(x + uni(.5, .95), .50 + uni(0, .17), e * uni(.24, .62)), uni(.012, .026), 'bark', 6, .75, 2)  # faggots on top
        for x in (-.7, .1, .75): m.tube([f(x, .16, e * .80), f(x + .03, .52, e * .74), f(x, .74, e * .45), f(x - .02, .60, e * .2)], .012, 5, 'rope')
        put('coil', f(-1.0, .12, e * .86), R=basis(fw, sd * e))
    for a in np.linspace(.12, math.pi - .12, 34): m.cane(f(math.cos(a) * (r + .145), math.sin(a) * (r + .215), -.21), f(math.cos(a) * (r + .145), math.sin(a) * (r + .215), .21), .013)
    for x, y in ((L * .5 + .48, .12), (-L * .5 - .5, .19), (L * .47, .10), (-L * .47, .18)): m.log(f(x, y, -.46), f(x, y, .46), .028, 'wood', 8); [lash(f(x, y, e * .36), fw, .055) for e in (-1, 1)]
    put('bucket', f(-.75, -.62, .52), 0, .5); return f
bf = barrow(P(1352, 1152), P(1262, 1186)); mu = P(1212, 1262); g0 = unit((bf(3, 0, 0) - bf(0, 0, 0)))
for e in (-1, 1): a, b = bf(1.85, .10, e * .34), mu + V(0, .82, 0) + np.cross(g0, UP) * e * .30 - g0 * .35; m = G('cart'); m.tube([a + (b - a) * k + V(0, -.16 * math.sin(math.pi * k), 0) for k in np.linspace(0, 1, 12)], .012, 5, 'rope')
barrow(P(912, 1226), P(1030, 1180), 2.9)
cart('cart', P(2760, 150), 3.1, 1.7, 'tubs', .85)
def sedan(p, rot):
    m = G('sedan'); fw, sd = V(math.sin(rot), 0, math.cos(rot)), V(math.cos(rot), 0, -math.sin(rot)); b = p + V(0, .28, 0); c = lambda x, z, y: b + sd * x * .46 + fw * z * .46 + V(0, y, 0)
    for x in (-1, 1):
        for z in (-1, 1): m.bar(c(x, z, -.06), c(x, z, 1.34), .06, mt='lacq')
        for y in (0, .5, 1.3): m.bar(c(x, -1, y), c(x, 1, y), .05, .06, 'lacq'); m.bar(c(-1, x, y), c(1, x, y), .05, .06, 'lacq')
        boards(m, c(x, -.95, 0), c(x, .95, 0), .03, .48, 'lacq', .15); lattice(m, c(x, -.95, 0), c(x, .95, 0), .56, 1.24, 'lacq'); m.grid(lambda s, t: c(x * .93, 1.8 * s - .9, .55 + .7 * t), 6, 4, 'indigo')
        m.log(b + sd * x * .53 + V(0, .55, 0) - fw * 1.9, b + sd * x * .53 + V(0, .55, 0) + fw * 1.9, .034, 'wood'); [lash(b + sd * x * .53 + V(0, .55, 0) + fw * z, fw, .05) for z in (-.44, .44)]
    boards(m, c(-.95, -1, 0), c(.95, -1, 0), .03, 1.26, 'lacq', .15); m.grid(lambda s, t: c(1.84 * s - .92, 1.02 + .05 * math.sin(s * 40), 1.28 - 1.25 * t), 60, 4, 'indigo', (1, 1.2)); m.bar(c(-.9, 0, .02), c(.9, 0, .02), .85, .05, 'plank'); m.bar(c(-.9, -.3, .42), c(.9, -.3, .42), .5, .06, 'plank')
    m.grid(lambda a, t: b + sd * (a - .5) * 1.16 + fw * (t - .5) * 1.16 + V(0, 1.34 + .34 * (max(0, math.sin(a * math.pi)) * max(0, math.sin(t * math.pi))) ** .55 + .05 * (abs(2 * a - 1) * abs(2 * t - 1)) ** 4, 0), 18, 18, 'black', (1.2, 1.2), th=.035); m.lathe(b + V(0, 1.66, 0), [(.07, 0), (.08, .03), (.03, .06), (.05, .11), (0, .17)], 14, 'brass')
    for e in (-1.8, 1.8): m.tube([b + sd * -.53 + fw * e + V(0, .55, 0), b + fw * e + V(0, .62, 0), b + sd * .53 + fw * e + V(0, .55, 0)], .014, 5, 'rope')
SEDAN = solve(1828, 452, 0); sedan(SEDAN, .75)

# =============================== boats ===============================
def boat(name, bow, stern, beam, hh, cabin=(.25, .85), ch=1.5, kind='house', mast=False, rudder=True, y0=WATER, seed=0, local=False, awn=True, fore=None):
    """Lap-strake hull lofted between bow and stern points at the waterline. Hull curves are mirrored in aboard() in src/people.ts."""
    m = G(name); bow, stern = np.asarray(bow, float), np.asarray(stern, float); bow[1] = stern[1] = y0
    if local: L = np.linalg.norm(stern - bow); bow, stern = V(-L / 2, 0, 0), V(L / 2, 0, 0)
    ax = stern - bow; L = np.linalg.norm(ax); ax /= L; sd = V(-ax[2], 0, ax[0]); sd = -sd if sd[2] < 0 else sd; big = L > 8
    w = lambda t: beam / 2 * (.42 + .58 * math.sin(math.pi * min(1, t * 1.25 + .06)) ** .6 if t < .75 else .42 + .58 * math.sin(math.pi * (.5 + (t - .75) * .9)) ** .7)
    sheer = lambda t: hh * (1 + .5 * (2 * t - 1) ** 4 + (.55 * max(0, t - .6) / .4) ** 1.5); o = lambda t: bow + ax * L * t; ns = 7 if big else 5
    for sg in (1, -1):
        def side(a, b, out=0): r = .55 + .45 * b ** .6; ex = (b - .5) * .06 * L * (2 * a - 1); return o(a) + ax * ex + sd * sg * (w(a) * r + out) + V(0, -.5 + (sheer(a) + .5) * b, 0)
        for k in range(ns):  # each strake overlaps the one below
            b0, b1 = k / ns - .012, (k + 1) / ns; j = uni(-.07, .07); m.grid(lambda t, a: side(a, b0 + (b1 - b0) * t, .030 * (1 - t) + .012 if t < 1 else .0), 2, 30, 'hull', ((sheer(.5) + .5) / ns, L), jit=j)
            m.grid(lambda t, a: side(a, b0, .042 - .05 * t), 1, 30, 'dark', (.05, L)); n = int(L / .28)
            if k: [put('nail', side((i + .5) / n, b0 + .035, .044), R=basis(ax, sd * sg) * 1.35, j=.02) for i in range(n)]
        m.tube([side(a / 30, 1, .02) for a in range(31)], .075, 8, 'wood', shape=(1, .8)); m.tube([side(a / 30, .74, .05) for a in range(31)], .055, 7, 'wood')
        for i in range(int(L / .9)): t = (i + .5) / int(L / .9); m.bar(side(t, .98, -.06), side(t, .62, -.05), .06, .05, 'wood', up=ax)
        if big: [m.tube([side(t, 1.0, .06), side(t, .8, .13), side(t, .55, .12)], [.05, .085, .06], 10, 'thatch') for t in (.22, .5, .8)]  # straw fenders
    for t in (0, 1):
        ex = .03 * L * (2 * t - 1); lo, hi = o(t) - ax * ex, o(t) + ax * ex; nb = 5
        for k in range(nb): f0, f1 = k / nb, (k + 1) / nb - .012; W = lambda f: w(t) * (.55 + .45 * f ** .6); q0, q1 = lo * (1 - f0) + hi * f0 + V(0, -.5 + (sheer(t) + .5) * f0, 0), lo * (1 - f1) + hi * f1 + V(0, -.5 + (sheer(t) + .5) * f1, 0); md = (q0 + q1) / 2; m.bar(md - sd * W(f0), md + sd * W(f0), .06, np.linalg.norm(q1 - q0), 'hull', up=unit(q1 - q0))
        m.log(hi + V(0, sheer(t), 0) - sd * (w(t) + .15), hi + V(0, sheer(t), 0) + sd * (w(t) + .15), .085, 'wood')
    n = int(L * .96 / .26)
    for i in range(n): t = .02 + .96 * (i + .5) / n; c = o(t) + V(0, sheer(t) - .24, 0); m.bar(c - sd * w(t) * .96, c + sd * w(t) * .96, .25, .04, 'plank', ch=.006)  # deck boards athwart
    dk = lambda t: sheer(t) - .22
    for t in ((.06, .1) if big else (.08,)): c = o(t) + V(0, dk(t), 0); [m.bar(c + sd * z, c + sd * z + V(0, .5, 0), .12, mt='wood') for z in (-.45, .45)]; m.log(c + sd * -.65 + V(0, .38, 0), c + sd * .65 + V(0, .38, 0), .06, 'wood'); m.tube([c + sd * (-.3 + .03 * k) + V(.075 * math.cos(k * 1.3), .38 + .075 * math.sin(k * 1.3), 0) for k in range(20)], .014, 5, 'rope')
    for t, q in ((.14, 'coil'), (.18, 'coil'), (.96, 'coil'), (.94, 'jar'), (.97, 'bucket')): put(q, o(t) + sd * uni(-.5, .5) * w(t) + V(0, dk(t), 0), uni(0, 6), .85)
    if big:  # wooden stock anchor on the foredeck
        c = o(.045) + V(0, dk(.05) + .12, 0); m.log(c - sd * .7, c + sd * .7, .05, 'dark'); [m.tube([c + sd * .7 * e * .2, c + sd * .45 * e + ax * .3 + V(0, .1, 0), c + sd * .6 * e + ax * .1 + V(0, .28, 0)], [.045, .04, .012], 7, 'iron') for e in (-1, 1)]
    c0, c1 = cabin
    if c1 > c0:
        n = max(3, int((c1 - c0) * L / 1.15)); wc = lambda t: w(t) * .80; Q = lambda t, sg, y: o(t) + sd * sg * wc(t) + V(0, dk(t) + y, 0)
        for sg in (1, -1):
            for i in range(n + 1): t = c0 + (c1 - c0) * i / n; m.bar(Q(t, sg, -.02), Q(t, sg, ch), .085, mt='wood', up=ax)
            for i in range(n):
                t0, t1 = c0 + (c1 - c0) * i / n, c0 + (c1 - c0) * (i + 1) / n; p, q = Q(t0, sg, 0), Q(t1, sg, 0); dy = V(0, q[1] - p[1], 0)
                for y in (.05, .46, ch): m.bar(p + V(0, y, 0), q + V(0, y, 0), .07, .06, 'wood')
                d = q - p; nb = 5; [m.bar(p + d * (k + .5) / nb + V(0, .06, 0), p + d * (k + .5) / nb + V(0, .44, 0), .028, np.linalg.norm(d) / nb - .01, 'wood', up=d, ch=0) for k in range(nb)]
                if (i + seed) % 3: nb = max(4, int(np.linalg.norm(d) / .10)); [m.bar(p + d * k / nb + V(0, .48, 0), p + d * k / nb + V(0, ch - .02, 0), .026, mt='pale', up=d, ch=0) for k in range(1, nb)]; m.bar(p + V(0, (ch + .46) / 2, 0), q + V(0, (ch + .46) / 2, 0), .035, .03, 'pale'); (i + seed) % 3 == 2 and m.grid(lambda s, u: p + d * s - sd * sg * .04 + V(0, .48 + (ch - .5) * u, 0), 4, 2, 'paper', (1, 1))
                elif kind == 'house' and awn: a_, b_ = p + V(0, ch - .02, 0), q + V(0, ch - .02, 0); e = sd * sg * .62 - V(0, .12, 0); m.grid(lambda s, u: a_ + (b_ - a_) * s + e * u, 6, 4, 'mat', (1.2, .7), th=.012); [m.cane(a_ + (b_ - a_) * s + e, a_ + (b_ - a_) * s - V(0, .55, 0), .012) for s in (.05, .95)]; m.cane(a_ + e, b_ + e, .014)
        if fore:  # the front of the roof stands on open posts over the foredeck, as painted
            for sg in (1, -1):
                for t in (fore + .01, (fore + c0) / 2): m.log(Q(t, sg, -.02), Q(t, sg, ch), .05, 'wood')
                m.log(Q(fore, sg, ch), Q(c0, sg, ch), .05, 'wood')
            m.log(Q(fore + .01, 1, ch), Q(fore + .01, -1, ch), .06, 'wood')
        arcs = [(fore or c0 - .03, c0 + (c1 - c0) * .34, .0), (c0 + (c1 - c0) * .32, c0 + (c1 - c0) * .72, .14), (c0 + (c1 - c0) * .7, c1 + .03, .05)] if kind == 'house' else [(c0 - .03, c1 + .03, 0)]; bh = .42 if kind == 'house' else .75
        for k, (a0, a1, up_) in enumerate(arcs):
            top = lambda a, b, e=0: (lambda t: o(t) + sd * (1 - 2 * b) * w(t) * .98 + V(0, dk(t) + ch + up_ + bh * max(0, math.sin(b * math.pi)) ** .8 + e, 0))(a0 + (a1 - a0) * a); LL = (a1 - a0) * L; nm = max(1, round(LL / 1.1))
            for i in range(nm): m.grid(lambda s, b: top(max(0, min(1, (i + s * 1.08) / nm)), b, .012 * (i % 2) + .006 * math.sin(b * 40 + i)), 6, 18, ('mat', 'matd')[i % 2] if k != 1 else 'matd', (LL / nm, beam), th=.022)
            for a in np.linspace(.0, 1, max(3, int(LL / .55))): m.tube([top(a, b, .035) for b in np.linspace(0, 1, 13)], .015, 6, 'bamboo'); m.tube([top(a, b, -.05) for b in np.linspace(0, 1, 13)], .02, 6, 'bamboo')
            for b in (.02, .18, .34, .5, .66, .82, .98): m.cane(top(0, b, .058), top(1, b, .058), .014); [lash(top(a, b, .05), ax, .022) for a in (.04, .5, .96)]
            for a in (0, 1) if kind == 'house' else (): m.add([top(a, b, -.03) for b in np.linspace(0, 1, 13)], [tuple(range(13))], 'mat', [(b * beam, math.sin(b * 3.1)) for b in np.linspace(0, 1, 13)])
        for i in range(3): t = c0 + (c1 - c0) * (.2 + .3 * i); p = o(t) + V(0, dk(t), 0); put('table', p, yaw_of(ax), (.65, .62, .85)); put('ewer', p + V(0, .42, 0), uni(0, 6)); [put(random.choice(('bowl', 'cup', 'plate')), p + V(uni(-.25, .25), .42, uni(-.18, .18))) for _ in range(3)]; put('sack', p + ax * .85 + sd * .3, uni(0, 6), .9); put('jar', p + ax * .8 - sd * .4, uni(0, 6), .8)
    elif L > 3: [put(random.choice(('sack', 'basket', 'jar', 'sack')), o(uni(.3, .8)) + sd * uni(-.5, .5) + V(0, dk(.5), 0), uni(0, 6), .85) for _ in range(6)]
    if rudder:
        r = o(1.03); m.log(r + V(0, -.6, 0), r + V(0, sheer(1) + .55, 0), .065, 'wood'); m.log(r + V(0, sheer(1) + .45, 0), r - ax * 1.5 + V(0, sheer(1) + .75, 0), .04, 'wood')
        for k in range(5): y = -.5 + .26 * k; m.bar(r + V(0, y, 0), r + ax * (1.25 - .04 * k) + V(0, y + .03, 0), .05, .25, 'hull')
        for x in (.35, .85): m.bar(r + ax * x + V(0, -.6, 0) + sd * .035, r + ax * x + V(0, .7, 0) + sd * .035, .03, .07, 'wood', up=ax)
    if mast:  # A-frame mast being lowered toward the stern, with its rigging
        for sg in (-1, 1): p = o(.42) + sd * sg * .75 + V(0, dk(.42), 0); m.bar(p, p + V(0, ch + .5, 0), .20, .16, 'wood', up=ax); lash(p + V(0, ch + .35, 0), UP, .13)
        m = G('mainmast'); foot, tip = o(.42), o(.98) + V(0, hh + 5.4, 0); leg = lambda t, sg: (foot + sd * sg * .75 * (1 - t) + V(0, hh + ch, 0) * (1 - t)) * 1 + (tip + sd * sg * .12 * t - foot) * t
        for sg in (-1, 1): m.tube([leg(t, sg) for t in (0, .25, .5, .75, 1)], [.115, .11, .10, .09, .075], 12, 'wood', wob=.08); [lash(leg(t, sg), leg(1, sg) - leg(0, sg), .115) for t in (.06, .3, .54, .78, .95)]
        for i in range(1, 9): t = i / 9; m.log(leg(t, 1) + sd * .08, leg(t, -1) - sd * .08, .035, 'wood', 8, 1, 1)
        m.log(leg(1, 1) + sd * .3, leg(1, -1) - sd * .3, .06, 'dark'); [m.ball(leg(.97, e), (.09, .12, .06), 'dark', 10, 7) for e in (-1, 1)]
        for i in range(18):
            f = uni(.55, 1); a = leg(f, random.choice((-1, 1))); t = uni(.12, .97); e = o(t) + sd * random.choice((-1, 1)) * w(t) * .95 + V(0, sheer(t), 0); sg_ = uni(.25, .9); m.tube([a + (e - a) * q - V(0, sg_ * math.sin(q * math.pi), 0) for q in np.linspace(0, 1, 12)], .014, 5, 'rope', cap=False)
        for i in range(4): a, b = leg(.35 + .12 * i, 1), leg(.5 + .12 * i, -1); m.tube([a + (b - a) * q - V(0, .5 * math.sin(q * math.pi), 0) for q in np.linspace(0, 1, 10)], .013, 5, 'rope', cap=False)
MB = (P(2455, 588, WATER), P(3165, 452, WATER)); boat('mainboat', *MB, 4.0, 1.25, (.36, .9), 1.45, mast=True, local=True, fore=.15); m = G('mainboat')
for i in range(5): x = -6.2 + i * .33; m.tube([V(x, 1.22 + .02 * (i % 2), 1.45 - .1 * i), V(x, 1.24, 0), V(x + .03, 1.22, -1.45 + .1 * i)], .13, 14, 'mat'); [m.tube([V(x + .137 * math.cos(a), 1.23 + .137 * math.sin(a), z) for a in np.linspace(0, tau, 14)], .009, 5, 'rope', cap=False) for z in (-.8, 0, .8)]
boat('boat', P(690, 272, WATER), P(10, 268, WATER), 3.4, .95, (.08, .92), 1.45, seed=1); boat('boat', P(1450, 262, WATER), P(765, 262, WATER), 3.3, .95, (.1, .82), 1.5, seed=2); boat('boat', P(3205, 330, WATER), P(3660, 335, WATER), 2.6, .8, (.02, .3), 1.2, 'mat', seed=1); boat('boat', P(3490, 235, WATER), P(4265, 262, WATER), 3.8, 1.5, (.2, .88), 1.35, seed=0)
boat('boat', P(1290, 722, WATER), P(985, 705, WATER), 2.2, .75, (.0, .0), 1, rudder=False); boat('boat', P(2560, 950, WATER), P(3330, 960, WATER), 3.0, .75, (.12, .9), .95, 'mat', rudder=False); boat('boat', P(3290, 985, WATER), P(3830, 985, WATER), 2.5, .8, (.5, .92), 1.35, 'mat')
boat('boat', P(3590, 590, WATER), P(3920, 750, WATER), 1.9, .7, (.0, .0), 1, rudder=False); boat('boat', P(1945, 790, WATER), P(2240, 790, WATER), 1.2, .4, (0, 0), 1, rudder=False)
m = G('boat'); m.tube([P(3830, 690, WATER + 1.6), P(3560, 640, WATER + 1.4), P(3270, 668, WATER)], [.07, .06, .04], 9, 'wood'); a, b = P(3380, 658, WATER + .35), P(3270, 668, WATER - .1); m.bar(a, b, .22, .03, 'wood')  # long yuloh sweep

# =============================== trees ===============================
def tree(base, h, r, limbs, spread, lean=(0, 0), twigs=9, sub=9, seed=1, green=.5):
    """Pollarded old willow: gnarled trunk, burls, and brooms of upright shoots."""
    R = random.Random(seed); m = G('tree'); m.R = R; th = h * .42; base = np.asarray(base, float); lean = V(lean[0], 0, lean[1]); N = 22; path = [base + lean * (i / N) ** 1.5 + V((noise1(i * .33, seed) - .5) * r * .7, th * i / N - .15, (noise1(i * .37, seed + 3) - .5) * r * .7) for i in range(N + 1)]
    rad = lambda i: r * (1.5 * math.exp(-i / 1.6) + 1.02 - .3 * i / N + .22 * (i / N) ** 6); vs, uv, fs, n = [], [], [], 26
    for i, p in enumerate(path):
        for j in range(n + 1): a = j / n * tau; q = rad(i) * (1 + .16 * math.sin(a * 5 + i * .22 + seed) + .10 * math.sin(a * 9 - i * .4) + .34 * max(0, noise1((j % n) * .42 + i * .5, seed + i // 5) - .55)); vs.append(p + V(math.cos(a) * q, 0, -math.sin(a) * q)); uv.append((j / n * tau * r, th * i / N))
    for i in range(N): fs += [(i * (n + 1) + j, i * (n + 1) + j + 1, (i + 1) * (n + 1) + j + 1, (i + 1) * (n + 1) + j) for j in range(n)]
    m.add(vs, fs, 'bark', uv); m.ball(path[-1], (r * .95, r * .6, r * .95), 'bark', 16, 9, .5)
    for i in range(int(16 * r / .5)): k = R.randint(5, N); p = path[k]; a = R.uniform(0, tau); s = r * R.uniform(.22, .46); c = p + V(math.cos(a), 0, math.sin(a)) * r * .88; m.ball(c, (s, s * .85, s), 'bark', 12, 8, .55); i % 3 == 0 and m.ball(c + V(math.cos(a), 0, math.sin(a)) * s * .85, s * .42, 'bark', 8, 6, .3, col=(.13, .11, .09))
    def curve(p, d, L, bend, n=5):
        out = [p]; d = unit(d)
        for i in range(n): d = unit(d + V(R.uniform(-.16, .16), bend + R.uniform(-.07, .07), R.uniform(-.16, .16))); out.append(out[-1] + d * L / n)
        return out, d
    for i in range(limbs):
        a = i / limbs * tau + R.uniform(-.3, .3); d = V(math.cos(a) * spread, R.uniform(.35, 1.15), math.sin(a) * spread * .8); lp, ld = curve(path[-1 - i % 3] + V(math.cos(a), .1, math.sin(a)) * r * .5, d, (h - th) * R.uniform(.42, .62), .13); m.tube(lp, [r * q for q in (.26, .17, .12, .09, .07, .05)], 9, 'bark', wob=.35)
        for j in range(twigs):
            k = min(5, 2 + j % 4); a2 = R.uniform(0, tau); d2 = ld * .9 + V(math.cos(a2) * .75, R.uniform(.3, 1), math.sin(a2) * .75); tp, td = curve(lp[k], d2, (h - th) * R.uniform(.22, .36), .10, 4); m.tube(tp, [.032, .026, .020, .015, .011], 5, 'bark', cap=False, col=(.36, .31, .24))
            for q in range(sub):
                a3 = R.uniform(0, tau); d3 = unit(td + V(math.cos(a3) * .55, R.uniform(.0, .5), math.sin(a3) * .55)); L = (h - th) * R.uniform(.22, .42); g = R.uniform(.8, 1.15); x = unit(np.cross(d3, V(math.sin(a3), .1, math.cos(a3)))); z = np.cross(x, d3); put('whip', tp[1 + q % 4], R=np.column_stack([x * L, d3 * L, z * L]), s=(1, 1, 1), tint=(g, g * R.uniform(.92, 1.05), g * R.uniform(.7, 1)), j=0)
    for i in range(14): a = R.uniform(0, tau); put('tuft', base + V(math.cos(a), 0, math.sin(a)) * r * R.uniform(1.3, 2.4) - V(0, .03, 0), a, R.uniform(.6, 1.2))
tree(P(3895, 1125), 10.2, .78, 11, 1.0, (.5, -.4), 11, 9, 3); tree(P(3245, 1400), 8.6, .55, 7, .9, (.6, -1.0), 9, 8, 4); tree(P(40, 1000), 5.8, .4, 8, 1.0, (0, 0), 9, 10, 5); tree(P(-30, 1390), 5, .3, 6, .9, seed=6); tree(P(545, 152), 7, .42, 8, 1.1, (-.6, 0), seed=7); tree(P(95, 160), 5, .28, 7, 1, seed=8); tree(P(3275, 190), 7, .45, 8, 1.1, seed=9)
tree(P(3385, 155), 6.4, .35, 7, 1, (.8, 0), seed=10); tree(P(1960, 128), 4.2, .2, 7, 1, seed=11, twigs=7); tree(P(2190, 120), 4.0, .2, 7, 1, seed=12, twigs=7)
for i, (x, z) in enumerate(((-30, 34), (-38, -12), (33, 26), (40, 5), (38, -52), (-40, -52), (14, -64), (-14, -64))): tree((x, 0, z), 7.5, .4, 7, 1, seed=20 + i, twigs=7, sub=7)

for i in range(26):  # beyond the painted edge: a thin ring of willows so the plain does not run bare to the horizon
    a = (i + .5) / 26 * tau; r = 92 + 34 * math.sin(i * 2.4); q = V(r * 1.25 * math.cos(a), 0, r * math.sin(a) - 5)
    if abs(q[2] + 5) > 26: tree(q, 8.5, .42, 6, 1, seed=60 + i, twigs=5, sub=5)

# =============================== ambient occlusion + export ===============================
def main():
    import bpy
    t0 = time.time(); meshes = {n: m.out() for n, m in GROUPS.items() if m.P}; parts = {}
    for n, f in PARTS.items(): q = M(random.Random(3)); f(q); parts[n] = q.out()
    for n, o in list(meshes.items()) + list(parts.items()): assert np.isfinite(o['P']).all() and o['T'].max() < len(o['P']), n
    print('geometry', round(time.time() - t0, 1), 's; merged tris', sum(len(o['T']) for o in meshes.values()), 'verts', sum(len(o['P']) for o in meshes.values()), 'instances', len(INST), 'instanced tris', sum(len(parts[i[1]]['T']) for i in INST), flush=True)
    # Occlusion is read at the centre of every triangle (vertices are often buried in a joint) by tiny probe triangles hovering over it.
    off = {n: V(0, -60 - 40 * i, 0) if n in ('mainboat', 'mainmast') else V(0, 0, 0) for i, n in enumerate(meshes)}; poff = {n: V(-90 + 6 * (i % 30), -300 - 6 * (i // 30), 0) for i, n in enumerate(parts)}
    items = [(o['P'] + off[n], o['T'], o['N']) for n, o in meshes.items()] + [(o['P'] + poff[n], o['T'], o['N']) for n, o in parts.items()]; st = np.cumsum([0] + [len(p) for p, _, _ in items]); RP = np.vstack([p for p, _, _ in items]); RT = np.vstack([t + a for (_, t, _), a in zip(items, st)]); RN = np.vstack([n for _, _, n in items])
    q = RP[RT]; fn = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); area = np.linalg.norm(fn, axis=1); fn /= area[:, None] + 1e-12; probe = q.mean(1) + fn * .006
    ip = np.array([(off[g] + X[:, 3] + X[:, 1] / np.linalg.norm(X[:, 1]) * .06) for g, _, X, _ in INST]); iN = np.array([X[:, 1] / np.linalg.norm(X[:, 1]) for _, _, X, _ in INST]); C_ = np.vstack([probe, ip]); N_ = np.vstack([fn, iN]); u = np.cross(N_, np.where(np.abs(N_[:, :1]) < .8, [[1, 0, 0]], [[0, 1, 0]])); u /= np.linalg.norm(u, axis=1)[:, None] + 1e-12; v = np.cross(N_, u); s = .002
    pv = np.stack([C_ + u * s, C_ - u * s * .5 + v * s, C_ - u * s * .5 - v * s], 1).reshape(-1, 3); P_ = np.vstack([RP, pv]); T_ = np.vstack([RT, np.arange(len(pv)).reshape(-1, 3) + len(RP)])
    bpy.ops.wm.read_factory_settings(use_empty=True); me = bpy.data.meshes.new('all'); me.vertices.add(len(P_)); me.vertices.foreach_set('co', np.column_stack([P_[:, 0], -P_[:, 2], P_[:, 1]]).astype(np.float32).ravel()); me.loops.add(T_.size); me.loops.foreach_set('vertex_index', T_.ravel().astype(np.int32)); me.polygons.add(len(T_)); me.polygons.foreach_set('loop_start', np.arange(0, T_.size, 3, dtype=np.int32)); me.update()
    ca = me.color_attributes.new('AO', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = ca; ob = bpy.data.objects.new('all', me); bpy.context.collection.objects.link(ob); me.materials.append(bpy.data.materials.new('m')); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; pf = bpy.context.preferences.addons['cycles'].preferences; pf.compute_device_type = 'METAL'; pf.get_devices(); [setattr(d, 'use', d.type == 'METAL') for d in pf.devices]; sc.cycles.device = 'GPU'; sc.cycles.samples = 32; w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = 1.6; sc.render.bake.target = 'VERTEX_COLORS'
    bpy.ops.object.bake(type='AO'); raw = np.zeros(len(P_) * 4, np.float32); ca.data.foreach_get('color', raw); raw = raw[::4][len(RP):].reshape(-1, 3).mean(1); tri, iao = raw[:len(RT)], np.clip(raw[len(RT):], .15, 1)
    wt = area * np.where(tri < .03, .02, 1); ao, ws = np.zeros(len(RP)), np.zeros(len(RP)); [np.add.at(ao, RT[:, i], tri * wt) for i in range(3)]; [np.add.at(ws, RT[:, i], wt) for i in range(3)]; ao = np.clip(ao / (ws + 1e-12), .10, 1); print('AO', round(time.time() - t0, 1), 's; mean', ao.mean(), 'dark share', (ao < .12).mean(), flush=True)
    arr, k = {}, 0
    for pre, group in (('g', meshes), ('p', parts)):
        for n, o in group.items():
            for key in 'PUCAN': arr[f'{pre}/{n}/{key}'] = o[key].astype(np.float32)
            arr[f'{pre}/{n}/T'] = o['T'].astype(np.uint32); arr[f'{pre}/{n}/AO'] = ao[st[k]:st[k + 1]].astype(np.float32); k += 1
    gn = list(meshes)
    for n in parts:
        ix = [i for i, q in enumerate(INST) if q[1] == n]
        if ix: arr[f'i/{n}/X'] = np.array([INST[i][2].T.ravel() for i in ix], np.float32); arr[f'i/{n}/C'] = np.array([np.clip(INST[i][3], 0, 1.3) * iao[i] ** .8 for i in ix], np.float32); arr[f'i/{n}/G'] = np.array([gn.index(INST[i][0]) for i in ix], np.uint8)
    qm.save(ROOT / 'data/scene.qm', arr, dict(layers=LAYERS)); c = (MB[0] + MB[1]) / 2; d = MB[1] - MB[0]
    json.dump(dict(signs={k: [float(x) for x in v] for k, v in SIGNS.items()}, boat=dict(pos=[float(c[0]), WATER, float(c[2])], rot=math.atan2(-d[2], d[0]), len=float(np.linalg.norm(d))), near=[P(u, v).tolist() for u, v in near_px], far=[P(u, v).tolist() for u, v in far_px], bridge=dict(a=BA.tolist(), t=BT.tolist(), n=BN.tolist(), span=SPAN, rise=RISE, width=WIDTH)), open(ROOT / 'data/layout.json', 'w'), indent=1)
    print('DONE', round(time.time() - t0, 1), 's')
if __name__ == '__main__': main()
