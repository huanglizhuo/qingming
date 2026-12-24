"""Modelling primitives and the kit of small parts (tiles, pottery, food, tools, baskets ...) for the realistic scene.
Axes: x along the scroll, y up, z toward the viewer, metres. uv = (across, along) in metres, wood grain runs along v."""
import math, random
import numpy as np
V = lambda *a: np.array(a, float); tau = math.tau; UP = V(0, 1, 0)
def unit(v): return v / (np.linalg.norm(v) + 1e-12)
LAYERS = ['plain', 'wood', 'plank', 'bamboo', 'mat', 'thatch', 'stone', 'plaster', 'cloth', 'ground', 'grass', 'bark']
# material: texture layer, tint (sRGB), roughness, colour jitter per piece
MT = dict(wood=('wood', (.56, .43, .31), .82, .10), dark=('wood', (.34, .26, .20), .8, .10), pale=('wood', (.72, .60, .45), .85, .08), red=('wood', (.50, .23, .15), .7, .07), cream=('plank', (.76, .66, .50), .85, .05),
    plank=('plank', (.58, .46, .34), .85, .13), deck=('plank', (.62, .52, .40), .9, .14), hull=('plank', (.44, .33, .24), .75, .08), bamboo=('bamboo', (.68, .57, .34), .6, .10), greenb=('bamboo', (.50, .52, .30), .6, .10),
    mat=('mat', (.60, .50, .34), .9, .07), matd=('mat', (.42, .36, .27), .9, .06), thatch=('thatch', (.58, .49, .33), .95, .08), stone=('stone', (.52, .50, .46), .9, .09), brick=('stone', (.40, .41, .41), .9, .10), tile=('stone', (.33, .35, .37), .8, .10),
    plaster=('plaster', (.80, .74, .63), .95, .03), cloth=('cloth', (.75, .68, .55), .9, .05), indigo=('cloth', (.17, .22, .32), .9, .05), orange=('cloth', (.74, .33, .13), .85, .05), crimson=('cloth', (.55, .12, .10), .8, .05), rope=('cloth', (.55, .45, .30), .95, .08),
    clay=('plain', (.45, .32, .23), .7, .08), celadon=('plain', (.55, .64, .54), .22, .05), white=('plain', (.82, .80, .73), .25, .03), black=('plain', (.09, .075, .07), .25, .02), iron=('plain', (.17, .165, .16), .5, .03), brass=('plain', (.62, .46, .20), .4, .03),
    lacq=('plain', (.30, .07, .05), .3, .03), wicker=('plain', (.58, .43, .25), .85, .12), paper=('cloth', (.86, .80, .66), .9, .02), oilp=('cloth', (.56, .42, .24), .55, .04), leather=('plain', (.30, .19, .12), .6, .05), bark=('bark', (.47, .41, .35), .95, .06), leaf=('plain', (.42, .52, .20), .7, .10))
def noise1(x, s=0): i = math.floor(x); f = x - i; f = f * f * (3 - 2 * f); h = lambda n: math.sin(n * 127.1 + s * 311.7) * 43758.5453 % 1; return h(i) * (1 - f) + h(i + 1) * f

class M:
    """Mesh accumulator."""
    def __init__(s, rng=None): s.P, s.U, s.C, s.A, s.T, s.nv, s.R = [], [], [], [], [], 0, rng or random.Random(5)
    def add(s, vs, fs, mt='wood', uv=None, col=None, jit=None):
        L, tint, rough, j = MT[mt]; vs = np.asarray(vs, float); n = len(vs); k = 1 + (s.R.uniform(-j, j) if jit is None else jit); c = np.tile(np.clip(np.array(tint) * k, 0, 1), (n, 1)) if col is None else np.asarray(col, float) * np.ones((n, 3))
        s.P.append(vs); s.U.append(np.zeros((n, 2)) if uv is None else np.asarray(uv, float) + s.R.uniform(0, 7)); s.C.append(c); s.A.append(np.tile((LAYERS.index(L), rough), (n, 1)))
        s.T.append(np.array([(f[0], f[i], f[i + 1]) for f in fs for i in range(1, len(f) - 1)], int).reshape(-1, 3) + s.nv); s.nv += n
    def bar(s, a, b, w=.1, h=None, mt='wood', ch=None, up=UP, **k):
        """Squared timber with chamfered arrises."""
        a, b = np.asarray(a, float), np.asarray(b, float); h = h or w; d = b - a; L = np.linalg.norm(d)
        if L < 1e-6: return
        d /= L; r = np.cross(d, up)
        if np.linalg.norm(r) < 1e-3: r = np.cross(d, V(0, 0, 1))
        r = unit(r); t = np.cross(r, d); c = min(w, h) * .14 if ch is None else ch; x, y = w / 2, h / 2
        q = [(-x + c, -y), (x - c, -y), (x, -y + c), (x, y - c), (x - c, y), (-x + c, y), (-x, y - c), (-x, -y + c)] if c > .0015 else [(-x, -y), (x, -y), (x, y), (-x, y)]; n = len(q); vs, uv, fs = [], [], []; g = 0
        for i in range(n):
            p0, p1 = q[i], q[(i + 1) % n]; e = math.dist(p0, p1); o = len(vs)
            for z, l in ((a, 0), (b, L)): vs += [z + r * p0[0] + t * p0[1], z + r * p1[0] + t * p1[1]]; uv += [(g, l), (g + e, l)]
            fs.append((o, o + 1, o + 3, o + 2)); g += e
        for z, rev in ((a, 1), (b, 0)): o = len(vs); vs += [z + r * i + t * j for i, j in q]; uv += list(q); fs.append(tuple(range(o, o + n))[::-1] if rev else tuple(range(o, o + n)))
        s.add(vs, [f[::-1] for f in fs], mt, uv, **k)
    def box(s, c, size, rot=0, mt='wood', **k):
        """c = centre of the bottom face"""
        ax = V(math.cos(rot), 0, -math.sin(rot)); m = np.asarray(c, float) + V(0, size[1] / 2, 0); z = size[0] >= size[2]; q = ax if z else V(math.sin(rot), 0, math.cos(rot)); l = max(size[0], size[2]); s.bar(m - q * l / 2, m + q * l / 2, min(size[0], size[2]), size[1], mt, **k)
    def tube(s, path, rad, n=8, mt='wood', cap=True, wob=0, col=None, shape=None, **k):
        P = np.array(path, float); m = len(P); R = np.broadcast_to(np.asarray(rad, float), (m,)); T = np.gradient(P, axis=0) if m > 2 else np.tile(P[-1] - P[0], (m, 1)); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9
        ref = V(0, 0, 1) if abs(T[0][1]) > .8 else UP; vs, uv, l = [], [], 0; r = unit(np.cross(T[0], ref))
        for i in range(m):
            r = unit(r - T[i] * (r @ T[i])); t = np.cross(r, T[i]); l += np.linalg.norm(P[i] - P[i - 1]) if i else 0
            for j in range(n + 1): a = j / n * tau; q = R[i] * (1 + (wob * (noise1(j % n * 1.7 + i * .9, i % 7) - .5) if wob else 0)); vs.append(P[i] + (r * math.cos(a) * (shape[0] if shape else 1) + t * math.sin(a) * (shape[1] if shape else 1)) * q); uv.append((j / n * max(tau * R.max(), .03), l))
        fs = [(i * (n + 1) + j, i * (n + 1) + j + 1, (i + 1) * (n + 1) + j + 1, (i + 1) * (n + 1) + j) for i in range(m - 1) for j in range(n)]; jj = s.R.uniform(-MT[mt][3], MT[mt][3])
        if col is not None and np.ndim(col) == 2 and len(col) == m: col = np.repeat(np.asarray(col), n + 1, 0)
        s.add(vs, [f[::-1] for f in fs], mt, uv, col, jj, **k)
        if cap:
            for e, z in ((0, -1), (m - 1, 1)):
                if R[e] > .004: q = np.array(vs[e * (n + 1):e * (n + 1) + n]); s.add(q, [tuple(range(n))[::-z]], mt, [((x - P[e]) @ r, (x - P[e]) @ UP) for x in q], None if col is None or np.ndim(col) == 2 else col, jj + .10)
    def log(s, a, b, r, mt='wood', n=9, taper=.92, seg=3, sag=0): a, b = np.asarray(a, float), np.asarray(b, float); s.tube([a + (b - a) * i / seg - V(0, sag * math.sin(i / seg * math.pi), 0) for i in range(seg + 1)], [r * (1 - (1 - taper) * i / seg) for i in range(seg + 1)], n, mt, wob=.14)
    def cane(s, a, b, r, mt='bamboo', n=7):
        """Bamboo pole with nodes."""
        a, b = np.asarray(a, float), np.asarray(b, float); L = np.linalg.norm(b - a); k = max(1, round(L / .32)); P, R = [a], [r]
        for i in range(1, k): 
            for o, q in ((-.012, 1), (0, 1.16), (.012, 1)): P.append(a + (b - a) * (i / k + o / L)); R.append(r * q)
        s.tube(P + [b], R + [r * .9], n, mt)
    def grid(s, fn, nu, nv, mt, size=(1, 1), th=0, under=None, col=None, **k):
        """Surface fn(a,b), a,b in 0..1; th > 0 gives it a real edge and an underside."""
        G = np.array([[fn(i / nu, j / nv) for i in range(nu + 1)] for j in range(nv + 1)], float); uv = [(i / nu * size[0], j / nv * size[1]) for j in range(nv + 1) for i in range(nu + 1)]; w = nu + 1; f = [(j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i) for j in range(nv) for i in range(nu)]
        if th and np.cross(G[:-1, 1:] - G[:-1, :-1], G[1:, :-1] - G[:-1, :-1])[..., 1].mean() < 0: f = [q[::-1] for q in f]
        s.add(G.reshape(-1, 3), f, mt, uv, col, **k)
        if th:
            B = G - V(0, th, 0); s.add(B.reshape(-1, 3), [q[::-1] for q in f], under or mt, uv, None if under else col, **k)
            for e in (G[0] , G[-1], G[:, 0], G[:, -1]): m = len(e); s.add(np.vstack([e, e - V(0, th, 0)]), [(i, i + 1, m + i + 1, m + i) for i in range(m - 1)], mt, [(0, i * .1) for i in range(m)] + [(th, i * .1) for i in range(m)], **k)
    def lathe(s, c, prof, n=20, mt='clay', col=None, ribs=0, sq=1, **k):
        """prof: (radius, height) points, turned about y."""
        c = np.asarray(c, float); vs = [c + V(r * math.cos(j / n * tau) * (1 + ribs * math.cos(j * math.pi)), y, -r * math.sin(j / n * tau) * sq * (1 + ribs * math.cos(j * math.pi))) for r, y in prof for j in range(n + 1)]; w = n + 1; uv = [(j / n * tau * max(p[0] for p in prof), sum(math.dist(prof[q], prof[q + 1]) for q in range(i))) for i in range(len(prof)) for j in range(w)]
        if col is not None and len(np.shape(col)) == 2: col = np.repeat(np.asarray(col), w, 0)
        s.add(vs, [(i * w + j, i * w + j + 1, (i + 1) * w + j + 1, (i + 1) * w + j) for i in range(len(prof) - 1) for j in range(n)], mt, uv, col, **k)
    def ball(s, c, r, mt='clay', n=10, m=7, bump=0, col=None, **k):
        r = np.ones(3) * r; seed = s.R.random() * 9; vs = []
        for i in range(m + 1):
            for j in range(n + 1): a, b = j / n * tau, i / m * math.pi; q = 1 + bump * (noise1((j % n) * .9 + i * 1.3, seed) - .5); vs.append(np.asarray(c) + r * q * V(math.sin(b) * math.cos(a), -math.cos(b), -math.sin(b) * math.sin(a)))
        s.add(vs, [(i * (n + 1) + j, i * (n + 1) + j + 1, (i + 1) * (n + 1) + j + 1, (i + 1) * (n + 1) + j) for i in range(m) for j in range(n)], mt, [(j / n * r[0] * 6, i / m * r[1] * 3) for i in range(m + 1) for j in range(n + 1)], col, **k)
    def weave(s, c, prof, n=40, mt='wicker', sub=3, sq=1):
        """Basketwork: horizontal strands passing over and under uprights."""
        pr = []
        for (r0, y0), (r1, y1) in zip(prof, prof[1:]): k = max(1, round(math.dist((r0, y0), (r1, y1)) / .016)); pr += [(r0 + (r1 - r0) * i / k, y0 + (y1 - y0) * i / k) for i in range(k)]
        pr.append(prof[-1]); vs, col, w = [], [], n + 1; base = np.array(MT[mt][1]); c = np.asarray(c, float)
        for i, (r, y) in enumerate(pr):
            for j in range(w): o = .0045 * (1 if (j + i) % 2 else -1); a = j / n * tau; vs.append(c + V((r + o) * math.cos(a), y, -(r + o) * math.sin(a) * sq)); col.append(base * (1.12 if o > 0 else .62) * (.9 + .2 * noise1(i * 3.3 + j % n * .37)))
        s.add(vs, [(i * w + j, i * w + j + 1, (i + 1) * w + j + 1, (i + 1) * w + j) for i in range(len(pr) - 1) for j in range(n)], mt, None, col); r, y = pr[-1]
        s.tube([c + V(r * math.cos(a), y + .004 * math.sin(a * 14), -r * math.sin(a) * sq) for a in np.linspace(0, tau, 31)], .011, 6, mt, cap=False)
    def out(s):
        P, U, C, A, T = np.vstack(s.P), np.vstack(s.U), np.vstack(s.C), np.vstack(s.A), np.vstack(s.T); fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); T = T[np.linalg.norm(fn, axis=1) > 1e-10]; fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); N = np.zeros_like(P)
        for k in range(3): np.add.at(N, T[:, k], fn)
        # weld normals across seams of smooth surfaces: same place and nearly the same direction
        N /= np.linalg.norm(N, axis=1)[:, None] + 1e-15; return dict(P=P, U=U, C=C, A=A, T=T, N=N)

PARTS = {}
def part(f): PARTS[f.__name__] = f; return f
# ---------------- building parts ----------------
@part
def tile(m):  # overlapping grey plate tile, curved across; origin at the upper edge, runs along +z
    n = 5; w, L, th = .25, .30, .016; X = [(i / n - .5) * w for i in range(n + 1)]; y = lambda x: .030 * (1 - (2 * x / w) ** 2)
    top = [V(x, y(x) - .004, 0) for x in X] + [V(x, y(x) + .018, L) for x in X]; m.add(top, [(i, i + n + 1, i + n + 2, i + 1) for i in range(n)], 'tile', [(x, z) for z in (0, L) for x in X], jit=0)
    lip = [V(x, y(x) + .018, L) for x in X] + [V(x, y(x) + .018 - th, L) for x in X]; m.add(lip, [(i, i + n + 1, i + n + 2, i + 1) for i in range(n)], 'tile', [(x, z) for z in (0, th) for x in X], jit=.12)
@part
def cap(m):  # half-round cover tile along z, for ridges and verges
    m.tube([V(0, 0, 0), V(0, 0, .015), V(0, .0, .03), V(0, 0, .31)], [.062, .072, .066, .062], 10, 'tile', shape=(1, .85))
@part
def disc(m):  # round eave tile end with lotus relief
    m.lathe((0, 0, 0), [(0, .02), (.018, .024), (.022, .014), (.05, .014), (.054, .022), (.064, .022), (.066, 0)], 18, 'tile', ribs=.05)
@part
def nail(m): m.lathe((0, 0, 0), [(.013, 0), (.011, .006), (.005, .009), (0, .0095)], 7, 'iron')
@part
def lash(m):  # rope binding around a crossing, axis y, radius ~ .05
    for i in range(5): m.tube([V(.05 * math.cos(a), (i - 2) * .013 + .005 * math.sin(a), .05 * math.sin(a)) for a in np.linspace(0, tau, 11)], .0075, 4, 'rope', cap=False)
    m.tube([V(.05, .02, 0), V(.07, .0, .02), V(.065, -.05, .03), V(.06, -.09, .02)], .006, 4, 'rope'); m.ball((.056, .005, .012), .014, 'rope', 6, 4)
@part
def plinth(m): m.lathe((0, 0, 0), [(.27, 0), (.27, .05), (.20, .08), (.19, .13), (.15, .15), (0, .15)], 20, 'stone')
@part
def block(m): m.bar(V(-.5, .5, 0), V(.5, .5, 0), 1, 1, 'stone', ch=.03)
# ---------------- crockery ----------------
def bowl_(m, c, r, mt, inner=None, h=.5): H = r * h * 1.3; m.lathe(c, [(r * .42, 0), (r * .44, H * .12), (r * .75, H * .42), (r * .95, H * .8), (r, H), (r * .95, H * .99), (r * .72, H * .5), (r * .35, H * .22), (0, H * .2)], 22, mt)
@part
def bowl(m): bowl_(m, (0, 0, 0), .078, 'white')
@part
def bowlg(m): bowl_(m, (0, 0, 0), .085, 'celadon'); m.lathe((0, .036, 0), [(0, .004), (.05, .003), (.066, 0)], 14, 'plain' if 'plain' in MT else 'clay', col=(.50, .36, .20))
@part
def rice(m): bowl_(m, (0, 0, 0), .08, 'black'); m.ball((0, .035, 0), (.066, .036, .066), 'white', 12, 7, bump=.18); [m.tube([V(.02 + q, .06, .02), V(.10 + q, .085, -.10)], .0028, 4, 'bamboo') for q in (0, .012)]
@part
def cup(m): m.lathe((0, 0, 0), [(.05, 0), (.052, .008), (.02, .014), (.02, .022), (.034, .036), (.040, .062), (.037, .061), (.02, .03), (0, .028)], 18, 'celadon')
@part
def plate(m):
    m.lathe((0, 0, 0), [(.06, 0), (.065, .008), (.10, .016), (.125, .024), (.118, .024), (.07, .013), (0, .012)], 24, 'celadon')
    for i in range(9): a = i * 2.4; r = .018 * math.sqrt(i) * 1.3; m.ball((r * math.cos(a) * 1.2, .022 + .012 * (i < 3), r * math.sin(a) * 1.2), (.024, .015, .019), 'clay', 8, 5, .3, col=[(.52, .27, .12), (.62, .40, .18), (.40, .43, .16)][i % 3])
@part
def ewer(m):  # Song wine ewer with spout and strap handle
    m.lathe((0, 0, 0), [(.05, 0), (.052, .012), (.085, .05), (.095, .10), (.075, .15), (.034, .18), (.026, .22), (.034, .26), (.028, .262), (0, .262)], 24, 'celadon', ribs=.012); m.tube([V(.085, .09, 0), V(.125, .13, 0), V(.145, .18, 0), V(.165, .225, 0)], [.018, .013, .009, .007], 8, 'celadon')
    m.tube([V(-.03, .235, 0), V(-.085, .25, 0), V(-.115, .2, 0), V(-.095, .12, 0)], .008, 6, 'celadon', shape=(1.6, .7)); m.lathe((0, .262, 0), [(.036, 0), (.034, .012), (.012, .02), (.012, .034), (0, .038)], 16, 'celadon')
@part
def jar(m):  # tall storage jar with a cloth-tied lid
    m.lathe((0, 0, 0), [(.12, 0), (.125, .02), (.19, .16), (.21, .30), (.17, .41), (.105, .46), (.10, .49), (.12, .50)], 26, 'clay', ribs=.006); m.lathe((0, .485, 0), [(.135, -.035), (.128, .0), (.13, .02), (.09, .04), (0, .045)], 26, 'cloth', ribs=.03); m.tube([V(.124 * math.cos(a), .478, .124 * math.sin(a)) for a in np.linspace(0, tau, 20)], .007, 5, 'rope', cap=False)
@part
def pot(m): m.lathe((0, 0, 0), [(.09, 0), (.15, .05), (.17, .12), (.14, .19), (.12, .2), (.135, .215), (.115, .215), (.10, .19), (.12, .1), (0, .06)], 24, 'black'); [m.tube([V(s * .145, .15, -.03), V(s * .19, .18, 0), V(s * .145, .15, .03)], .010, 6, 'black') for s in (-1, 1)]
@part
def vase(m): m.lathe((0, 0, 0), [(.05, 0), (.055, .01), (.09, .10), (.10, .17), (.06, .23), (.024, .26), (.022, .31), (.045, .33), (.038, .33), (.015, .3), (0, .3)], 22, 'white')
@part
def stackb(m): [bowl_(m, (.004 * (-1) ** i, i * .021, .003 * (i % 3)), .078, 'white') for i in range(7)]
@part
def barrel(m):  # coopered tub
    n = 18
    for j in range(n):
        a0, a1 = (j + .04) / n * tau, (j + .96) / n * tau; pr = [(.20, 0), (.225, .2), (.235, .36), (.225, .5)]; q = 1 + .0
        vs = [V(r * math.cos(a), y, r * math.sin(a)) for r, y in pr for a in (a0, a1)]; m.add(vs, [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(3)], 'pale', [(k * .08, y) for r, y in pr for k in (0, 1)])
    for y, r in ((.07, .214), (.25, .234), (.43, .236)): m.tube([V(r * math.cos(a), y, r * math.sin(a)) for a in np.linspace(0, tau, 26)], .009, 5, 'bamboo', cap=False)
    m.lathe((0, .455, 0), [(.225, 0), (0, .001)], 18, 'plank')
@part
def bucket(m): PARTS['barrel'](m); m.tube([V(-.22, .48, 0), V(-.2, .66, 0), V(0, .74, 0), V(.2, .66, 0), V(.22, .48, 0)], .014, 6, 'bamboo')
@part
def steamer(m):
    for k in range(3): y = k * .085; m.lathe((0, y, 0), [(.19, 0), (.195, .004), (.195, .076), (.19, .08), (.18, .08), (.18, .05), (0, .05)], 30, 'bamboo'); m.tube([V(.197 * math.cos(a), y + .066, .197 * math.sin(a)) for a in np.linspace(0, tau, 30)], .007, 5, 'bamboo', cap=False)
    for i in range(7): a = i * tau / 6; r = 0 if i == 6 else .105; m.lathe((r * math.cos(a), .222, r * math.sin(a)), [(.044, 0), (.052, .014), (.046, .034), (.024, .048), (.008, .052), (0, .047)], 14, 'white', ribs=.045, col=(.90, .85, .74))
# ---------------- food ----------------
@part
def bun(m): m.lathe((0, 0, 0), [(.040, 0), (.049, .013), (.044, .034), (.022, .048), (.007, .052), (0, .048)], 14, 'white', ribs=.045, col=(.90, .85, .74))
@part
def cakes(m):  # stack of sesame flatbreads
    for i in range(6):
        c = V(.006 * math.sin(i * 2.1), i * .017, .006 * math.cos(i * 3.1)); m.lathe(c, [(.0, 0), (.062, .0), (.07, .007), (.064, .015), (.03, .018), (0, .0175)], 18, 'clay', col=(.70 - .03 * (i % 3), .48, .24))
    for i in range(24): a, r = i * 2.4, .011 * math.sqrt(i); m.ball((r * math.cos(a), .103, r * math.sin(a)), (.0035, .0015, .0022), 'white', 4, 3, col=(.9, .82, .62))
@part
def fish(m):
    P = [(-.16, .006, .012), (-.13, .018, .03), (-.07, .026, .048), (0, .026, .05), (.07, .017, .034), (.12, .008, .016), (.135, .006, .014)]; n = 12; vs = [V(x, .028 + ry * math.sin(a) * 1.0, rz * math.cos(a)) for x, ry, rz in P for a in np.linspace(0, tau, n + 1)]; col = [np.array((.34, .36, .34)) * (1 - max(0, math.sin(a)) * .15) + np.array((.42, .40, .36)) * (.5 + .5 * math.cos(a)) * .75 for x, ry, rz in P for a in np.linspace(0, tau, n + 1)]
    m.add(vs, [(i * (n + 1) + j, i * (n + 1) + j + 1, (i + 1) * (n + 1) + j + 1, (i + 1) * (n + 1) + j) for i in range(6) for j in range(n)], 'celadon', None, col); fin = lambda q: m.add(q, [tuple(range(len(q)))], 'celadon', None, (.30, .28, .26))
    fin([V(.13, .03, .0), V(.20, .032, .05), V(.18, .03, 0), V(.20, .028, -.05)]); fin([V(-.03, .03, -.048), V(.03, .032, -.078), V(.06, .03, -.04)]); fin([V(-.05, .03, .046), V(-.01, .028, .07), V(.0, .03, .046)]); m.ball((-.135, .046, .008), .0055, 'black', 6, 4)
@part
def pear(m): m.lathe((0, 0, 0), [(0, .003), (.022, .001), (.036, .02), (.034, .042), (.018, .066), (.007, .078), (0, .077)], 14, 'celadon', col=(.74, .62, .26)); m.tube([V(0, .075, 0), V(.006, .1, .003)], .002, 4, 'bark')
@part
def peach(m): m.ball((0, .032, 0), (.034, .032, .034), 'celadon', 14, 9, col=(.80, .45, .27)); m.tube([V(0, .06, 0), V(.004, .075, 0)], .002, 4, 'bark')
@part
def cabbage(m):
    for k in range(11):
        a = k * 2.4; r = .02 + .004 * k; h = .20 - .006 * k; o = V(math.cos(a), 0, math.sin(a)); t = V(-math.sin(a), 0, math.cos(a)); vs, col = [], []
        for i in range(6):
            q = i / 5; w = .024 + .05 * math.sin(q * 2.6)
            for j in range(5): x = j / 4 - .5; vs.append(o * (r + .05 * q ** 2 - .10 * x * x * q) + t * x * 2 * w + V(0, h * q + .006 * math.sin(j * 3 + i), 0)); col.append(np.array((.80, .82, .66)) * (1 - q) + np.array((.40, .52, .20)) * q if abs(x) > .2 else np.array((.84, .85, .72)) * (1 - .35 * q))
        m.add(vs, [(i * 5 + j, i * 5 + j + 1, i * 5 + j + 6, i * 5 + j + 5) for i in range(5) for j in range(4)], 'leaf', None, col)
@part
def radish(m):
    m.tube([V(-.13, .02, 0), V(-.09, .024, 0), V(-.02, .03, 0), V(.05, .032, 0), V(.075, .032, 0)], [.002, .013, .027, .030, .018], 10, 'celadon', col=(.86, .84, .76))
    for i in range(7): a = i / 6 * 2.4 - 1.2; m.tube([V(.07, .035, 0), V(.13, .06 + .01 * (i % 2), .035 * a), V(.2, .035, .07 * a)], [.004, .008, .002], 4, 'leaf', shape=(2, .5))
@part
def meat(m): m.tube([V(0, 0, 0), V(0, -.06, .01), V(.01, -.22, .015), V(0, -.40, .0), V(0, -.46, 0)], [.01, .05, .075, .06, .02], 10, 'leather', wob=.3, col=[(.75, .62, .5), (.72, .42, .32), (.60, .24, .18), (.74, .50, .40), (.6, .3, .22)], shape=(1, .5)); m.tube([V(0, .1, 0), V(0, .02, 0), V(.015, -.02, .02)], .005, 5, 'iron')
# ---------------- wares and tools ----------------
@part
def shears(m):
    for s in (-1, 1): m.tube([V(-.02, .006, 0), V(-.06, .006, s * .03), V(-.11, .006, s * .028), V(-.10, .006, s * .008), V(-.03, .007, s * .004)], .0045, 5, 'iron'); m.add([V(-.02, .006, s * .002), V(.12, .007, -s * .012), V(.02, .009, -s * .02), V(-.02, .009, -s * .008)], [(0, 1, 2, 3)], 'iron', None, (.42, .42, .41))
@part
def knife(m): m.tube([V(-.11, .012, 0), V(-.02, .012, 0)], .010, 7, 'dark'); m.add([V(-.02, .012, -.012), V(.14, .012, -.016), V(.155, .012, .022), V(-.015, .012, .03)] , [(0, 1, 2, 3)], 'iron', None, (.45, .45, .44)); m.add([V(-.02, .016, -.012), V(.14, .016, -.016), V(.14, .012, -.018), V(-.02, .012, -.014)], [(0, 1, 2, 3)], 'iron')
@part
def tongs(m): [m.tube([V(-.16, .01, s * .035), V(-.05, .01, s * .014), V(0, .014, 0), V(.05, .01, -s * .02), V(.09, .01, -s * .004)], [.006, .006, .008, .006, .004], 6, 'iron') for s in (-1, 1)]; m.ball((0, .016, 0), (.012, .008, .012), 'iron', 7, 5)
@part
def axe(m): m.tube([V(-.24, .016, 0), V(.10, .018, 0)], [.013, .015], 7, 'wood'); m.add([V(.05, .03, -.03), V(.11, .03, -.03), V(.05, .002, -.03), V(.11, .002, -.03), V(.03, .017, .12), V(.13, .017, .12)], [(0, 1, 5, 4), (3, 2, 4, 5), (1, 3, 5), (2, 0, 4), (1, 0, 2, 3)], 'iron', None, (.30, .30, .30))
@part
def saw(m):  # frame saw
    m.bar(V(-.3, .02, -.09), V(.3, .02, -.09), .016, .022, 'wood'); [m.bar(V(x, .02, -.15), V(x, .02, .07), .022, .024, 'wood') for x in (-.3, .3)]; m.tube([V(-.3, .02, -.14), V(.3, .02, -.14)], .005, 5, 'rope'); vs = [V(-.3 + .012 * i, .02, .06 + (.018 if i % 2 else .008)) for i in range(51)] + [V(.3, .02, .04), V(-.3, .02, .04)]; m.add(vs, [tuple(range(53))], 'iron')
@part
def coil(m): m.tube([V((.13 + .012 * math.sin(a * .37)) * math.cos(a), .015 + a / tau * .017 + .004 * math.sin(a * 3), (.13 + .012 * math.sin(a * .37)) * math.sin(a)) for a in np.linspace(0, tau * 6, 120)], .012, 6, 'rope')
@part
def bolt(m):  # roll of cloth; tint decided per instance (white base)
    m.tube([V(-.24, .055, 0), V(-.235, .055, 0), V(.235, .055, 0), V(.24, .055, 0)], [.05, .055, .055, .05], 18, 'cloth', col=(.95, .95, .95)); m.tube([V(-.26, .055, 0), V(.26, .055, 0)], .014, 8, 'pale'); m.grid(lambda a, b: V(-.235 + .47 * a, .11 - .095 * b ** 2.2, .0 + .075 * b), 4, 6, 'cloth', (.47, .12), col=(.95, .95, .95))
@part
def folded(m): [m.box((.003 * (-1) ** i, i * .028, .004 * (i % 2)), (.30, .026, .22), .02 * (-1) ** i, 'cloth', ch=.010, col=(.95 - .05 * (i % 2),) * 3) for i in range(4)]
@part
def books(m): [m.box((.006 * (-1) ** i, i * .022, .003 * i), (.24, .020, .16), .05 * math.sin(i * 2.2), 'paper', col=((.80, .75, .62), (.25, .30, .38), (.60, .46, .28))[i % 3]) for i in range(5)]
@part
def scrolls(m):
    for i, (z, y) in enumerate(((-.05, .025), (0, .025), (.05, .025), (-.025, .068), (.025, .068))): m.tube([V(-.17, y, z), V(.17, y, z)], .022, 12, 'paper'); m.tube([V(-.20, y, z), V(.20, y, z)], .009, 8, 'lacq'); m.tube([V(-.01, y, z), V(.01, y, z)], .0235, 12, 'crimson', cap=False)
@part
def fan(m): m.tube([V(0, .01, 0), V(0, .012, .17)], .006, 6, 'bamboo'); vs = [V(0, .012, -.10)] + [V(.10 * math.cos(a), .012 + .006 * math.cos(a * 2), -.10 + .115 * math.sin(a)) for a in np.linspace(0, tau, 25)]; m.add(vs, [(0, i, i + 1) for i in range(1, 25)], 'paper'); m.tube(vs[1:], .004, 5, 'bamboo', cap=False)
@part
def broom(m): m.tube([V(0, .05, 0), V(0, 1.25, .1)], .013, 7, 'bamboo'); [m.tube([V(.02 * math.cos(i), .34, .02 * math.sin(i)), V(.06 * math.cos(i * 1.7), .15, .06 * math.sin(i * 1.7)), V(.13 * math.cos(i * 1.7), 0, .11 * math.sin(i * 1.7))], [.006, .006, .003], 3, 'thatch') for i in range(26)]; m.tube([V(.028 * math.cos(a), .31, .028 * math.sin(a)) for a in np.linspace(0, tau * 3, 30)], .006, 4, 'rope')
@part
def shoes(m): 
    for s in (-1, 1): m.tube([V(s * .05, .012, -.12), V(s * .05, .012, 0), V(s * .05, .012, .11), V(s * .05, .02, .13)], [.030, .034, .038, .02], 9, 'thatch', shape=(1, .35)); [m.tube([V(s * .05 - .036, .014, z), V(s * .05, .05 + .01 * k, z), V(s * .05 + .036, .014, z)], .004, 5, 'rope') for k, z in enumerate((.02, .05, .08))]
@part
def straw_hat(m):
    n = 40; vs, col = [], []
    for j in range(16):
        for i in range(n + 1): r = .02 + .98 * j / 15; a = i / n * tau; w = .0018 * (1 if (i % n + j) % 2 else -1); vs.append(V(math.cos(a) * .22 * r, .11 * (1 - r) * (1 + .35 * r) + w + .004, math.sin(a) * .22 * r)); k = .85 + .25 * noise1(i % n * .7 + j * 1.3); col.append((.70 * k, .55 * k, .32 * k))
    m.add(vs, [(j * (n + 1) + i, (j + 1) * (n + 1) + i, (j + 1) * (n + 1) + i + 1, j * (n + 1) + i + 1) for j in range(15) for i in range(n)], 'wicker', None, col); m.tube([V(.22 * math.cos(a), .004, .22 * math.sin(a)) for a in np.linspace(0, tau, 36)], .005, 5, 'wicker', cap=False)
@part
def basket(m): m.weave((0, 0, 0), [(0, .01), (.15, .0), (.19, .10), (.215, .24)], 40)
@part
def deepb(m):  # tall carrying basket with a cross handle
    m.weave((0, 0, 0), [(0, .01), (.17, 0), (.215, .14), (.225, .30), (.205, .36)], 44); [m.tube([V(c * .20, .34, s * .20), V(c * .17, .52, s * .17), V(0, .62, 0), V(-c * .17, .52, -s * .17), V(-c * .2, .34, -s * .2)], .009, 6, 'bamboo') for c, s in ((.7, .7), (.7, -.7))]
@part
def flatb(m): m.weave((0, 0, 0), [(0, .008), (.24, .0), (.27, .055)], 48)
@part
def sack(m):
    n = 16; P = [(.12, 0), (.20, .02), (.235, .12), (.22, .26), (.16, .38), (.06, .46), (.05, .49), (.10, .56)]; vs = [V(r * math.cos(a) * (1 + .10 * noise1(j % n * .8 + i * .7, 3)), y, r * math.sin(a) * .8 * (1 + .08 * noise1(j % n * 1.1 + i, 5))) for i, (r, y) in enumerate(P) for j, a in enumerate(np.linspace(0, tau, n + 1))]
    m.add(vs, [(i * (n + 1) + j, i * (n + 1) + j + 1, (i + 1) * (n + 1) + j + 1, (i + 1) * (n + 1) + j) for i in range(7) for j in range(n)], 'cloth', [(j / n * 1.2, y) for r, y in P for j in range(n + 1)], (.66, .57, .42)); m.tube([V(.057 * math.cos(a), .475, .047 * math.sin(a)) for a in np.linspace(0, tau * 2, 22)], .007, 5, 'rope')
@part
def faggot(m):  # bundle of firewood
    R = random.Random(3)
    for i in range(26): r = .012 * math.sqrt(i) * 1.75; a = i * 2.4; y, x = .11 + r * math.sin(a), r * math.cos(a); L = R.uniform(.34, .42); m.tube([V(-L, y + R.uniform(-.01, .01), x), V(0, y, x + R.uniform(-.008, .008)), V(L, y + R.uniform(-.01, .01), x)], [R.uniform(.010, .017)] * 3, 6, 'bark')
    for x in (-.2, .2): m.tube([V(x + .004 * a, .11 + .112 * math.sin(a), .112 * math.cos(a)) for a in np.linspace(0, tau * 2, 26)], .007, 5, 'rope')
@part
def stove(m):
    m.lathe((0, 0, 0), [(.22, 0), (.23, .03), (.21, .06), (.20, .34), (.225, .38), (.215, .40), (.16, .40), (.15, .3), (0, .28)], 20, 'clay'); m.box((0, .10, .19), (.13, .12, .05), 0, 'black'); PARTS_AT(m, 'pot', V(0, .38, 0)); [m.ball((.05 * math.cos(i * 2.1), .12, .19 + .02 * math.sin(i)), .018, 'plain' if 'plain' in MT else 'clay', 6, 4, .3, col=(.75, .22, .06)) for i in range(5)]
def PARTS_AT(m, n, o): q = M(); PARTS[n](q); m.P += [p + o for p in q.P]; m.U += q.U; m.C += q.C; m.A += q.A; m.T += [t + m.nv for t in q.T]; m.nv += q.nv
@part
def lantern(m):  # paper box lantern on a frame
    for x in (-.11, .11):
        for z in (-.11, .11): m.bar(V(x, -.02, z), V(x, .38, z), .016, mt='red')
    for y in (0, .36):
        for e in (-.11, .11): m.bar(V(-.12, y, e), V(.12, y, e), .016, mt='red'); m.bar(V(e, y, -.12), V(e, y, .12), .016, mt='red')
    m.box((0, .01, 0), (.20, .34, .20), 0, 'paper', ch=0); m.tube([V(0, .36, 0), V(0, .50, 0)], .005, 5, 'rope'); [m.tube([V(x, -.02, .11), V(x, -.12, .112)], [.008, .004], 5, 'crimson') for x in (-.11, 0, .11)]
@part
def stool(m): m.lathe((0, .36, 0), [(0, 0), (.15, 0), (.16, .012), (.16, .035), (.15, .045), (0, .046)], 20, 'wood'); [m.bar(V(x * .10, .37, z * .10), V(x * .14, 0, z * .14), .032, mt='wood') for x in (-1, 1) for z in (-1, 1)]; [m.bar(V(-.125, .12, z * .125), V(.125, .12, z * .125), .018, mt='wood') for z in (-1, 1)]
@part
def table(m):  # 1.3 x .65 x .66 with aprons and stretchers
    [m.bar(V(-.66, .66, z), V(.66, .66, z), .163, .034, 'plank', ch=.004) for z in (-.246, -.082, .082, .246)]; [m.bar(V(x, .625, -.31), V(x, .625, .31), .05, .035, 'wood') for x in (-.55, .55)]
    for x in (-1, 1):
        for z in (-1, 1): m.bar(V(x * .55, .64, z * .25), V(x * .585, 0, z * .27), .052, mt='wood'); m.bar(V(x * .54, .60, z * .255), V(x * .40, .635, z * .255), .02, .03, 'wood')
        m.bar(V(x * .575, .18, -.26), V(x * .575, .18, .26), .03, mt='wood')
    [m.bar(V(-.55, .595, z * .262), V(.55, .595, z * .262), .022, .06, 'wood') for z in (-1, 1)]
@part
def bench(m): m.bar(V(-.62, .40, 0), V(.62, .40, 0), .20, .04, 'plank'); [m.bar(V(x * .48, .39, z * .05), V(x * .55, 0, z * .13), .038, mt='wood') for x in (-1, 1) for z in (-1, 1)]; [m.bar(V(x * .52, .17, -.09), V(x * .52, .17, .09), .024, mt='wood') for x in (-1, 1)]; m.bar(V(-.52, .17, 0), V(.52, .17, 0), .022, mt='wood')
@part
def rod(m):  # unit pole along y for hand-held things, radius .02
    m.tube([V(0, y, 0) for y in (0, .24, .25, .26, .49, .5, .51, .74, .75, .76, 1)], [.02, .02, .023, .02, .02, .023, .02, .02, .023, .02, .019], 9, 'bamboo')
@part
def tuft(m):  # grass
    R = random.Random(8)
    for i in range(22): a, r, h = R.uniform(0, tau), R.uniform(0, .10), R.uniform(.10, .26); b = V(r * math.cos(a), 0, r * math.sin(a)); o = V(math.cos(a), 0, math.sin(a)) * R.uniform(.03, .13); t = V(-math.sin(a), 0, math.cos(a)) * .005; m.add([b - t, b + t, b + o * .4 + UP * h * .6 + t * .8, b + o * .4 + UP * h * .6 - t * .8, b + o + UP * h], [(0, 1, 2, 3), (3, 2, 4)], 'leaf', None, (.42, .47, .20) if i % 3 else (.60, .53, .31))
@part
def pebble(m): m.ball((0, .02, 0), (.06, .032, .045), 'stone', 8, 6, .4)
@part
def whip(m):  # one willow shoot, unit length along y, sprouting young leaves
    R = random.Random(12); P = [V(.05 * t * t + .012 * math.sin(t * 7), t, .015 * math.sin(t * 5)) for t in np.linspace(0, 1, 6)]; m.tube(P, [.0065, .0055, .0046, .0036, .0026, .0014], 3, 'bark', cap=False, col=(.40, .37, .20))
    for i in range(20):
        t = .22 + .78 * i / 19; p = V(.05 * t * t + .012 * math.sin(t * 7), t, .015 * math.sin(t * 5)); a = i * 2.4; o = V(math.cos(a) * .75, .8, math.sin(a) * .75); L = R.uniform(.030, .052); q = unit(np.cross(o, V(math.sin(a), .2, math.cos(a)))) * L * .13; m.add([p, p + o * L * .45 + q, p + o * L, p + o * L * .45 - q], [(0, 1, 2, 3)], 'leaf', None, np.array((.46, .55, .20)) * R.uniform(.75, 1.15))
