"""Heads for the figures: varied faces on the base mesh, eyes, brows, beards, combed hair and Song headgear.
Run: tools/bl.sh tools/heads.py -- [preview.jpg]     writes data/heads/NAME.npz (origin = head joint)"""
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent))
from human import *
ZONE.update(eye=8, hair=9, wrap=10, lacquer=11)
SRC = pathlib.Path(__file__).resolve().parent.parent / 'data/heads'
U = 'expression/units/asian/'
# gear: scarf | knot | hat | futou | cap | child ; beard: stubble 0..1, mo = moustache length, go = goatee length, full = side beard
HEADS = {
    'scarf_a': dict(gear='scarf', age=.42, w=.45, f=[('head/head-oval', .5), ('nose/nose-scale-horiz-incr', .3), ('mouth/mouth-lowerlip-volume-incr', .3)], st=.25),
    'scarf_b': dict(gear='scarf', age=.60, w=.40, f=[('head/head-square', .6), ('cheek/cheek-bones-incr', .7), ('nose/nose-width2-incr', .5), ('eyes/eye-bag-incr', .5), ('mouth/mouth-laugh-lines-in', .6)], st=.7, mo=.030, go=.045),
    'scarf_c': dict(gear='scarf', age=.52, w=.65, f=[('head/head-round', .7), ('nose/nose-volume-incr', .6), ('chin/chin-width-incr', .4), ('eyebrows/eyebrows-trans-down', .5)], st=.6, mo=.022),
    'scarf_s': dict(gear='scarf', age=.50, w=.42, f=[('head/head-rectangular', .5), ('cheek/cheek-bones-incr', .5), (U + 'mouth-open', .9), (U + 'eyebrows-left-up', .5), (U + 'eyebrows-right-up', .5)], st=.5, mo=.02),
    'knot_a': dict(gear='knot', age=.36, w=.5, f=[('head/head-oval', .7), ('nose/nose-scale-vert-decr', .4), ('chin/chin-prominent-decr', .3)], st=.1),
    'knot_b': dict(gear='knot', age=.55, w=.35, f=[('head/head-diamond', .6), ('cheek/cheek-volume-decr', .7), ('nose/nose-hump-incr', .4), ('mouth/mouth-angles-down', .5)], st=.85, mo=.02, go=.02),
    'knot_o': dict(gear='knot', age=.86, w=.35, f=[('head/head-age-incr', .8), ('cheek/cheek-volume-decr', .6), ('eyes/eye-bag-incr', .9), ('mouth/mouth-laugh-lines-in', .9), ('nose/nose-scale-vert-incr', .3)], st=.3, mo=.04, go=.085, grey=.75),
    'knot_s': dict(gear='knot', age=.45, w=.45, f=[('head/head-square', .5), ('nose/nose-flaring-incr', .5), (U + 'mouth-open', .75), (U + 'eyebrows-left-inner-up', .6), (U + 'eyebrows-right-inner-up', .6)], st=.55),
    'hat_a': dict(gear='hat', age=.55, w=.42, f=[('head/head-triangular', .4), ('cheek/cheek-bones-incr', .5), ('eyes/eye-bag-incr', .4)], st=.7, mo=.025, go=.03),
    'futou_a': dict(gear='futou', age=.58, w=.5, f=[('head/head-oval', .8), ('nose/nose-scale-vert-incr', .3), ('eyebrows/eyebrows-angle-up', .3)], st=.15, mo=.045, go=.11, fair=1),
    'futou_b': dict(gear='futou', age=.46, w=.7, f=[('head/head-round', .8), ('head/head-fat-incr', .5), ('neck/neck-double-incr', .5), ('nose/nose-volume-incr', .3)], st=.15, mo=.025, fair=1),
    'cap_a': dict(gear='cap', age=.62, w=.5, f=[('head/head-rectangular', .7), ('mouth/mouth-laugh-lines-in', .5), ('nose/nose-greek-incr', .3)], st=.35, mo=.035, go=.075, full=1, fair=1),
    'cap_b': dict(gear='cap', age=.48, w=.55, f=[('head/head-oval', .4), ('chin/chin-width-incr', .4), ('nose/nose-width3-incr', .4)], st=.35, mo=.02, fair=.5),
    'child': dict(gear='child', age=.19, w=.55, f=[('head/head-round', .5), ('cheek/cheek-volume-incr', .5)], st=0, fair=.7),
}
def noise(p, f, seed=0):
    from mathutils import noise as N; return np.array([N.noise(Vector(x) * f + Vector((seed, 0, 0))) for x in p])
def head(name):
    q = HEADS[name]; rng = np.random.default_rng(sum(map(ord, name))); bpy.ops.wm.read_homefile(use_empty=True)
    b, H = make_body(age=q['age'], muscle=.55, weight=q['w'], face=[(a, min(1, w * (1.5 if a[0] != 'e' else 1))) for a, w in q['f']], gender=1); arm = H.add_builtin_rig(b, 'game_engine'); bpy.context.view_layer.update(); h = {x.name: np.array(x.head_local) for x in arm.data.bones}
    co = coords(b); g = groups(b); faces = [tuple(p.vertices) for p in b.data.polygons]; hd, nk = h['head'], h['neck_01']
    keep = (g['body'] > 0) & (co[:, 2] > nk[2] + .028 + .25 * np.clip(co[:, 1] - nk[1], -.05, .06)) & (np.abs(co[:, 0]) < .13); c, f, src = submesh(co, faces, keep); ob = mesh_ob('h', c, f)
    names = ['lips', 'ears', 'scalp']; at = {n: ob.data.attributes.new(n, 'FLOAT', 'POINT') for n in names}
    for n in names: at[n].data.foreach_set('value', (g[n][src] > 0).astype(np.float32))
    bpy.context.view_layer.objects.active = ob; m = ob.modifiers.new('s', 'SUBSURF'); m.levels = 1; bpy.ops.object.modifier_apply(modifier='s')
    c = coords(ob); n = normals(ob); f = [tuple(p.vertices) for p in ob.data.polygons]; A = {}
    for k in names: v = np.zeros(len(c), np.float32); ob.data.attributes[k].data.foreach_get('value', v); A[k] = v
    eyes = [co[g[k] > 0] for k in ('helper-l-eye', 'helper-r-eye')]; ec = [(e.max(0) + e.min(0)) / 2 for e in eyes]; er = [(e[:, 2].max() - e[:, 2].min()) / 2 for e in eyes]
    lip = co[g['lips'] > 0]; lc = np.array([0, lip[:, 1].min(), lip[:, 2].mean()]); lt, lb = lip[:, 2].max(), lip[:, 2].min(); mid = np.abs(c[:, 0]) < .012; band = mid & (c[:, 2] > lt) & (c[:, 2] < ec[0][2]); tip = c[band][np.argmin(c[band][:, 1])]; chin = c[mid & (c[:, 1] < lc[1] + .03) & (c[:, 2] > nk[2])]; cz = chin[chin[:, 1] < lc[1] + .025][:, 2].min()
    # skin tone: tanned, redder on cheeks/nose/ears, darker sockets and folds, beard shadow
    fair = q.get('fair', 0); base = np.array([.70, .49, .35]) * (1 - fair) + np.array([.80, .61, .47]) * fair; S = lambda x, a, b_: np.clip((x - a) / (b_ - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b_ - a), 0, 1)); gs = lambda p, r: np.exp(-(((c - p) / r) ** 2).sum(1))
    mott = noise(c, 45) * .5 + noise(c, 140, 3) * .35 + noise(c, 14, 9) * .6; col = np.tile(base, (len(c), 1)) * (1 + mott[:, None] * .11); red = np.clip(.8 * gs(tip, (.022, .02, .02)) + sum(.75 * gs((s * .045, tip[1] + .03, tip[2] - .002), (.024, .04, .022)) for s in (-1, 1)) + .7 * A['ears'], 0, 1); col = col * (1 - red[:, None] * np.array([.02, .20, .24]))
    sock = np.clip(sum(gs(e + (0, -er[0], .004), (.026, .03, .013)) for e in ec), 0, 1); col *= 1 - sock[:, None] * np.array([.20, .26, .26])
    nb = np.zeros_like(c); e_ = np.array([x.vertices[:] for x in ob.data.edges]); cn = np.zeros(len(c)); np.add.at(nb, e_[:, 0], c[e_[:, 1]]); np.add.at(nb, e_[:, 1], c[e_[:, 0]]); np.add.at(cn, e_.ravel(), 1); cur = (((nb / cn[:, None]) - c) * n).sum(1); col *= 1 - np.clip(cur * 900, -.12, .5)[:, None] * np.array([.75, .95, 1])
    jaw = S(-c[:, 1], -(lc[1] + .085), -(lc[1] + .045)) * S(-c[:, 2], -(lt + .016), -(lt + .004)) * (1 - S(np.abs(c[:, 0]), .058, .075)) * S(c[:, 2], cz - .03, cz - .01); st = jaw * q['st'] * (.75 + .5 * noise(c, 400)); col = col * (1 - .55 * st[:, None]) + np.array([.16, .15, .15]) * .28 * st[:, None]
    L = np.clip(A['lips'], 0, 1)[:, None]; col = col * (1 - L) + L * (base * np.array([.86, .68, .68])) * (1 + mott[:, None] * .15); hairc = np.array([.07, .055, .05]) * (1 - q.get('grey', 0)) + np.array([.55, .53, .50]) * q.get('grey', 0)
    P = Part(); bv = BVHTree.FromPolygons([Vector(x) for x in c], f); C0 = np.array([0, (c[A['scalp'] > .5][:, 1].min() + c[A['scalp'] > .5][:, 1].max()) / 2, ec[0][2] + .012]); shade = lambda s=.35: tuple(np.clip(hairc * (1 + rng.uniform(-s, s * 1.6)), 0, 1))
    def face(x, z): r = bv.ray_cast(Vector((x, -.6, z)), Vector((0, 1, 0))); return (np.array(r[0]), np.array(r[1])) if r[0] is not None else (np.array([x, lc[1], z]), np.array([0, -1.0, 0]))
    def strand(p, nrm, d, length, r, bow=.3, k=5):
        d = np.array(d, float); d /= np.linalg.norm(d); nrm = nrm / np.linalg.norm(nrm); t = np.linspace(0, 1, k)[:, None]; P.tube(p - nrm * .001 + d * length * t + nrm * bow * length * (t - t * t) + (0, 0, 0) + np.array([0, 0, -.25]) * length * t * t, r * (1 - .85 * t[:, 0]), 'hair', shade(), 3)
    for e, r, s in zip(ec, er, (1, -1)):  # eyeballs: rings about the gaze axis so iris and pupil have crisp rims
        A_ = np.array([-s * .03, -1, -.06]); A_ /= np.linalg.norm(A_); u = np.cross(A_, (0, 0, 1)); u /= np.linalg.norm(u); w = np.cross(A_, u); rings = [0, .13, .20, .22, .33, .44, .47, .60, .85, 1.2, 1.6]; cols = [(.015,) * 3, (.015,) * 3, (.02, .015, .01), (.20, .11, .06), (.26, .15, .08), (.10, .06, .04), (.62, .58, .54), (.74, .70, .66), (.72, .66, .62), (.66, .55, .50), (.6, .45, .4)]; v, cc = [], []
        for a, k in zip(rings, cols): bul = r * (1.0 + .035 * max(0, 1 - a / .5)); v += [e + (A_ * math.cos(a) + (u * math.cos(j / 20 * math.tau) + w * math.sin(j / 20 * math.tau)) * math.sin(a)) * bul for j in range(20)]; cc += [k] * 20
        P.add(v, [(i * 20 + j, i * 20 + (j + 1) % 20, (i + 1) * 20 + (j + 1) % 20, (i + 1) * 20 + j) for i in range(10) for j in range(20)], 'eye', cc)
        for i in range(170 if name != 'child' else 60):  # brows
            t = rng.random(); x = s * (.011 + .036 * t); z = e[2] + .0175 + .006 * math.sin(t * 2.4) - .004 * t + rng.normal(0, .0016) * (1.2 - t); p, nn = face(x, z); strand(p, nn, (s * 1, -.05, .55 - 1.1 * t), rng.uniform(.008, .013), .0006, .15, 4)
        for i in range(26):  # upper lashes
            t = (i + .5) / 26; x = e[0] + (t - .5) * .028; z = e[2] + .0045 - .010 * (t - .5) ** 2 * 4; p, nn = face(x, z); strand(p + (0, -.0005, 0), nn, (.6 * (t - .5), -1, -.25), .0045, .0004, .1, 3)
    if q.get('mo'):
        for i in range(130): s = rng.choice((-1, 1)); t = rng.random() ** 1.1; p, nn = face(s * (.0035 + .024 * t), lt + .0065 - .006 * t + rng.normal(0, .0022)); strand(p, nn, (s * (.5 + .5 * t), -.25, -.75), q['mo'] * rng.uniform(.4, 1) * (.5 + .6 * t), .0007, .25)
    if q.get('go'):
        for i in range(230): x = rng.normal(0, .0105); z = rng.uniform(cz + .002, lb - .008); p, nn = face(x, z); strand(p, nn, (-x * 8, -.35, -1), q['go'] * rng.uniform(.45, 1) * math.exp(-(x / .022) ** 2), .0008, .22, 6)
    if q.get('full'):
        for i in range(260): s = rng.choice((-1, 1)); t = rng.random(); p, nn, *_ = bv.find_nearest(Vector((s * (.02 + .045 * t), lc[1] + .015 + .055 * t, cz + .008 + .05 * t * t + rng.uniform(-.006, .012)))); strand(np.array(p), np.array(nn), (0, -.3, -1), rng.uniform(.018, .042) * (1.1 - .5 * t), .0007, .25)
    # smooth skull radius around C0 used by hair and headgear
    def rad(d):
        r = bv.ray_cast(Vector(C0 + np.array(d) * .3), Vector(-np.array(d))); return np.linalg.norm(np.array(r[0]) - C0) if r[0] is not None else .09
    na, ne = 48, 14; az = np.linspace(0, math.tau, na, endpoint=False); el = np.linspace(-.9, math.pi / 2, 24); D = lambda a, e: np.array([math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)]); G = np.array([[rad(D(a, e)) for a in az] for e in el])
    earm = [i for i, a in enumerate(az) if .9 < abs(math.sin(a))]; 
    for _ in range(3): G = (np.roll(G, 1, 1) + np.roll(G, -1, 1) + 2 * G) / 4
    def R(a, e): x = (a % math.tau) / math.tau * na; i = int(x); y = np.clip((e + .9) / (math.pi / 2 + .9) * 23, 0, 22.999); j = int(y); u, v = x - i, y - j; return (G[j, i % na] * (1 - u) + G[j, (i + 1) % na] * u) * (1 - v) + (G[j + 1, i % na] * (1 - u) + G[j + 1, (i + 1) % na] * u) * v
    front = lambda a: math.cos(a)  # 1 face, -1 nape
    def line(a, brow, ear, nape): f_ = front(a); return brow * max(0, f_) ** .7 + nape * max(0, -f_) ** .7 + ear * (1 - abs(f_)) ** 1.0
    def shell(lo, d, zone, col, m=16, wr=None, to=math.pi / 2, n_=na * 2):
        v, cc = [], []
        for j in range(m + 1):
            for i in range(n_): a = i / n_ * math.tau; e0 = lo(a); e = e0 + (to - e0) * j / m; dd = d(a, j / m) if callable(d) else d; v.append(C0 + D(a, e) * (R(a, e) + dd + (wr(a, e) if wr else 0))); cc.append(tuple(np.array(col(a, j / m) if callable(col) else col)))
        P.add(v, [(j * n_ + i, j * n_ + (i + 1) % n_, (j + 1) * n_ + (i + 1) % n_, (j + 1) * n_ + i) for j in range(m) for i in range(n_)], zone, cc)
    hl = lambda a: line(a, .62, .02, -.72) - .25 * math.exp(-((abs(math.remainder(a, math.tau)) - 1.12) / .16) ** 2)   # hairline with sideburns
    gear = q['gear']; top = C0 + D(math.pi, 1.15) * (R(math.pi, 1.15) + .004)
    def combed(k, target, lift=.006):
        for i in range(k):
            a = rng.uniform(0, math.tau); e0 = hl(a) + rng.uniform(-.03, .10); d0 = D(a, e0); d1 = (target - C0) / np.linalg.norm(target - C0); pts, nr = [], []
            for t in np.linspace(0, 1, 9): d_ = d0 * (1 - t) + d1 * t; d_ /= np.linalg.norm(d_); ee = math.asin(d_[2]); aa = math.atan2(d_[0], -d_[1]); pts.append(C0 + d_ * (R(aa, ee) + lift * (.35 + .65 * min(1, t * 4)) + rng.uniform(0, .0016))); nr.append(d_)
            P.ribbon(pts, nr, np.array([.0012, .003, .0042, .0045, .0045, .004, .0035, .003, .0025]), .0009, 'hair', shade())
    if gear in ('knot', 'child', 'hat', 'scarf', 'futou', 'cap'):
        shell(hl, lambda a, t: .001 + .004 * min(1, t * 6), 'hair', lambda a, t: hairc * (1 + .5 * math.sin(a * 61) * (1 - t)), 12)
        combed({'knot': 520, 'child': 260}.get(gear, 260), top if gear != 'child' else C0 + D(0, 1.4) * .1)
    W = (.92, .90, .86)  # cloth is tinted per person at run time
    def tails(o, dirs, w, ln, zone, col):
        for d in dirs: t = np.linspace(0, 1, 9)[:, None]; d = np.array(d, float); P.ribbon(o + d * ln * t + np.array([0, .02, -.9 * ln]) * t * t, np.tile((d[0] * .4, 1, .15), (9, 1)), w * (.6 + .55 * t[:, 0]), .0015, zone, col)
    def bun(o, r, zone=None):
        up = o - C0; up /= np.linalg.norm(up)
        P.ball(o + up * r * .7, (r, r, r * 1.05), 'hair', shade(.1), 14, 10)
        for k in range(46): a0 = rng.uniform(0, math.tau); tt = np.linspace(.15, 2.6, 9); s1 = np.cross(up, (1, 0, 0)); s1 /= np.linalg.norm(s1); s2 = np.cross(up, s1); nn = np.array([(s1 * math.cos(a0 + t * 1.1) + s2 * math.sin(a0 + t * 1.1)) * math.sin(t) + up * math.cos(t) for t in tt]); P.ribbon(o + up * r * .7 + nn * r * 1.05, nn, .0045, .001, 'hair', shade())
        ring = lambda q_, rr: [o + up * q_ + (s1 * math.cos(a) + s2 * math.sin(a)) * rr for a in np.linspace(0, math.tau, 18)]; [P.tube(ring(.001 + j * .0045, r * .74 + .001), .0033, 'wrap', (.8, .78, .74), 6) for j in range(3)]; return up
    if gear == 'knot': up = bun(top, .024); P.tube([top + up * .018 + (x, 0, 0) for x in (-.055, -.02, .02, .055)], (.0022, .0028, .0028, .0018), 'straw', (.45, .32, .18), 6); tails(top + (0, .012, .006), [(.5, .5, 0), (-.4, .6, 0)], .010, .05, 'wrap', W)
    if gear == 'child': [bun(C0 + D(a, .85) * (R(a, .85) + .002), .015) for a in (1.5, -1.5)]
    if gear == 'scarf':
        lo = lambda a: line(a, .50, .30, -.30); wr = lambda a, e: .0022 * math.sin(a * 5 + e * 9) + .0018 * math.sin(a * 13 - e * 14 + 1) + .0014 * math.sin(a * 23 + e * 6)
        shell(lo, lambda a, t: .009 + .006 * math.sin(t * 3.1) + .012 * max(0, -front(a)) * t, 'wrap', W, 18, wr)
        for k in range(3): P.ribbon([C0 + D(a, lo(a) + .03 + k * .075 + .02 * math.sin(a * 2 + k)) * (R(a, lo(a) + .05) + .013 + .001 * k) for a in np.linspace(0, math.tau, 48, endpoint=False)], [D(a, .1) for a in np.linspace(0, math.tau, 48, endpoint=False)], .017, .004, 'wrap', W, closed=True)
        kn = C0 + D(math.pi, -.15) * (R(math.pi, -.15) + .017); P.ball(kn, (.015, .011, .011), 'wrap', W, 10, 8); tails(kn, [(.35, .5, .1), (-.45, .45, 0)], .024, .095, 'wrap', W); up = bun(top + (top - C0) * .10, .019)
    if gear in ('futou', 'cap'):
        lo = lambda a: line(a, .46, .24, -.34); K = (.055, .05, .055)
        if gear == 'futou':
            shell(lo, lambda a, t: .008 + .010 * math.sin(t * 2.6), 'lacquer', K, 16, lambda a, e: .0012 * math.sin(a * 9 + e * 7))
            v = []; n_ = 40  # raised crown, two lobes leaning back
            for j in range(13): t = j / 12; z = .075 * math.sin(t * 1.57); rr = (1 - t ** 3.2) ** .5; v += [C0 + (0, .034 + z * .28, .062) + np.array([math.cos(a) * .070 * rr * (1 + .05 * math.cos(2 * a)), math.sin(a) * .058 * rr, z - .010 * t * math.exp(-(math.cos(a) / .3) ** 2)]) for a in np.linspace(0, math.tau, n_, endpoint=False)]
            P.add(v, [(j * n_ + i, j * n_ + (i + 1) % n_, (j + 1) * n_ + (i + 1) % n_, (j + 1) * n_ + i) for j in range(12) for i in range(n_)], 'lacquer', K)
            kn = C0 + D(math.pi, .02) * (R(math.pi, .02) + .016)
            for s in (-1, 1): t = np.linspace(0, 1, 12)[:, None]; P.ribbon(kn + np.array([s * .14, .035, .012]) * t + np.array([0, .01, -.085]) * t ** 2.2, np.tile((s * .1, 1, .25), (12, 1)), .012 + .022 * np.sin(t[:, 0] * 2.6), .002, 'lacquer', K)
        else:  # tall square cloth cap with outer flap
            for h_, g_, z0, zn in ((.105, 0, .066, K), (.062, .0055, .062, (.075, .068, .07))):
                v = []; n_ = 48
                for j in range(9): t = j / 8; rr = 1 + .10 * t; v += [C0 + (0, .006 + t * .014, z0 + h_ * t - .03) + np.array([math.copysign(abs(math.cos(a)) ** .5, math.cos(a)) * (.074 + g_) * rr, math.copysign(abs(math.sin(a)) ** .5, math.sin(a)) * (.090 + g_) * (rr if t < .9 or g_ else rr * .98), .010 * math.sin(a) * (1 - t)]) for a in np.linspace(0, math.tau, n_, endpoint=False)]
                o_ = len(v); v += [C0 + (0, .02, z0 + h_ - .036)] if not g_ else []; P.add(v, [(j * n_ + i, j * n_ + (i + 1) % n_, (j + 1) * n_ + (i + 1) % n_, (j + 1) * n_ + i) for j in range(8) for i in range(n_)] + ([(8 * n_ + i, 8 * n_ + (i + 1) % n_, o_) for i in range(n_)] if not g_ else []), 'lacquer', zn)
            shell(lambda a: line(a, .50, .30, -.30), .006, 'lacquer', K, 8, None, 1.1); tails(C0 + (0, .100, .03), [(.25, .3, 0), (-.25, .3, 0)], .024, .13, 'lacquer', K)
    if gear == 'hat':
        Hc = C0 + (0, .008, .052); RR, HH = .245, .125; pr = lambda r: HH * (1 - r) ** 1.0 * (1 + .35 * r) + (.012 * math.exp(-(r / .12) ** 2)); n_ = 72; v = []; cc = []
        for j in range(26):
            for i in range(n_): r = .02 + .98 * j / 25; a = i / n_ * math.tau; wv = .0016 * (1 if (i + j) % 2 else -1); v.append(Hc + (math.cos(a) * RR * r, math.sin(a) * RR * r, pr(r) + wv)); k = .9 + .2 * ((i * 7 + j * 3) % 5) / 5; cc.append((.70 * k, .55 * k, .32 * k))
        P.add(v, [(j * n_ + i, (j + 1) * n_ + i, (j + 1) * n_ + (i + 1) % n_, j * n_ + (i + 1) % n_) for j in range(25) for i in range(n_)], 'straw', cc)
        for r in (.30, .62, .99): P.tube([Hc + (math.cos(a) * RR * r, math.sin(a) * RR * r, pr(r) + .001) for a in np.linspace(0, math.tau, 60)], .0035 if r > .9 else .002, 'straw', (.50, .37, .20), 6)
        for i in range(18): a = i / 18 * math.tau; P.tube([Hc + (math.cos(a) * RR * r, math.sin(a) * RR * r, pr(r) - .004) for r in (.03, .35, .7, .99)], .002, 'straw', (.55, .42, .24), 5)
        P.tube([C0 + D(a, .55) * (R(a, .55) + .008) for a in np.linspace(0, math.tau, 40)], .006, 'straw', (.6, .46, .27), 6)
        for s in (-1, 1): e = np.array([s * .078, C0[1] - .012, C0[2] + .06]); lowp = np.array([0, lc[1] + .035, cz - .008]); P.tube(sample_curve([e, (s * .080, C0[1] - .022, lc[2] + .02), (s * .052, lc[1] + .045, cz + .012), lowp], 16), .0016, 'belt', (.35, .28, .22), 5)
    neck = np.clip((nk[2] + .05 - c[:, 2]) / .025, 0, 1); ax = np.array([0, nk[1] - .004, 0]); c[:, :2] = np.where((neck > 0)[:, None], ax[:2] + (c[:, :2] - ax[:2]) * (1 - .06 * neck[:, None]), c[:, :2])
    pos = np.vstack([c, np.array(P.v)]) - hd; zone = np.concatenate([np.full(len(c), 2), np.array(P.z)]); ff = f + [tuple(i + len(c) for i in x) for x in P.f]; tri = np.array([(x[0], x[i], x[i + 1]) for x in ff for i in range(1, len(x) - 1)], np.int32)
    SRC.mkdir(parents=True, exist_ok=True); np.savez_compressed(SRC / (name + '.npz'), pos=pos[None].astype(np.float32), rest=pos.astype(np.float32), tri=tri, zone=zone.astype(np.uint8), col=np.vstack([np.clip(col, 0, 1), np.array(P.c)]).astype(np.float32), base=base)
    print('HEAD', name, len(tri), flush=True)
def look(names, path, back=False):
    bpy.ops.wm.read_homefile(use_empty=True); sc = bpy.context.scene; C = {10: (.60, .57, .52)}
    for k, n in enumerate(names):
        d = np.load(SRC / (n + '.npz')); x, y = k % 7, k // 7; a = .45 if y % 2 == 0 else -.5; M = np.array([[math.cos(a), math.sin(a), 0], [-math.sin(a), math.cos(a), 0], [0, 0, 1]])
        ob = mesh_ob(n, d['pos'][0] @ M + ((x - 3) * .36, 0, -(y - .5) * .46 - .08), [tuple(map(int, t)) for t in d['tri']]); at = ob.data.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); q = (d['col'] * np.array([C.get(z, (1, 1, 1)) for z in d['zone']])) ** 2.2; at.data.foreach_set('color', np.column_stack([q, np.ones(len(q))]).ravel().astype(np.float32))
        ra = ob.data.attributes.new('r', 'FLOAT', 'POINT'); ra.data.foreach_set('value', np.array([{2: .5, 8: .08, 9: .42, 11: .55}.get(int(z), .85) for z in d['zone']], np.float32))
        m = bpy.data.materials.new('m'); m.use_nodes = True; nt = m.node_tree; bs = nt.nodes.get('Principled BSDF') or nt.nodes.new('ShaderNodeBsdfPrincipled'); v = nt.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'c'; nt.links.new(v.outputs[0], bs.inputs['Base Color']); r = nt.nodes.new('ShaderNodeAttribute'); r.attribute_name = 'r'; nt.links.new(r.outputs['Fac'], bs.inputs['Roughness'])
        if not any(l.to_node.type == 'OUTPUT_MATERIAL' for l in nt.links): o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(bs.outputs[0], o.inputs[0])
        ob.data.materials.append(m)
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); co.location = (0, -6, 0); co.rotation_euler = (math.pi / 2, 0, 0); cam.type = 'ORTHO'; cam.ortho_scale = 2.55; sc.camera = co
    s = bpy.data.lights.new('s', 'SUN'); s.energy = 3.2; s.angle = .05; so = bpy.data.objects.new('s', s); so.rotation_euler = (.8, .1, -.6); sc.collection.objects.link(so); w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value = (.6, .7, .85, 1); bg.inputs[1].default_value = .6
    if not any(l.to_node.type == 'OUTPUT_WORLD' for l in w.node_tree.links): o = w.node_tree.nodes.new('ShaderNodeOutputWorld'); w.node_tree.links.new(bg.outputs[0], o.inputs[0])
    gpu(); sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'Standard'; sc.render.resolution_x = 2400; sc.render.resolution_y = 920; sc.render.image_settings.file_format = 'JPEG'; sc.render.filepath = path; bpy.ops.render.render(write_still=True)
if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    [head(n) for n in (a[1].split(',') if len(a) > 1 else HEADS)]
    if a: look(list(HEADS), a[0])
