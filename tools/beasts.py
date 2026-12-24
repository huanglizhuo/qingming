"""Horse, mule, donkey and ox: lofted anatomy fused by voxel remesh, plus mane, tail, eyes, hooves and harness.
Run: tools/bl.sh tools/beasts.py -- [preview.jpg]    writes data/beasts/NAME.npz in the format of data/people (zone coat = hide).
Axes as in human.py: -y forward, z up, metres; feet at z = 0."""
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).parent))
from human import *
ZONE.update(eye=8, hair=9, wrap=10, lacquer=11)
DST = pathlib.Path(__file__).resolve().parent.parent / 'data/beasts'
def loft(ob_v, ob_f, st, n=20, x=0, power=2.3):
    """st: (y, z, half width, half depth); sections stand square to the path, slightly boxy."""
    st = sample_curve([(a, b, c, d) for a, b, c, d in st], len(st) * 4); P = np.column_stack([np.full(len(st), x), st[:, 0], st[:, 1]]); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9; o = len(ob_v)
    for p, t, (_, _, w, d) in zip(P, T, st):
        u = np.array([1.0, 0, 0]); v = np.cross(t, u)
        for j in range(n): a = j / n * math.tau; c, s = math.cos(a), math.sin(a); k = (abs(c) ** power + abs(s) ** power) ** (-1 / power); ob_v.append(p + u * c * k * max(w, .004) + v * s * k * max(d, .004))
    m = len(P); ob_f += [(o + i * n + j, o + i * n + (j + 1) % n, o + (i + 1) * n + (j + 1) % n, o + (i + 1) * n + j) for i in range(m - 1) for j in range(n)] + [tuple(range(o, o + n))[::-1], tuple(range(o + (m - 1) * n, o + m * n))]
EQ = dict(
    body=[(.80, 1.08, .03, .05), (.74, 1.08, .13, .17), (.60, 1.06, .235, .255), (.42, 1.04, .262, .262), (.20, 1.00, .268, .272), (-.04, .97, .272, .292), (-.26, .98, .255, .312), (-.42, 1.01, .215, .29), (-.55, 1.02, .165, .22), (-.64, 1.02, .09, .12), (-.67, 1.02, .02, .03)],
    neck=[(-.30, 1.10, .13, .26), (-.46, 1.20, .105, .235), (-.61, 1.34, .082, .19), (-.74, 1.47, .068, .15), (-.84, 1.57, .060, .115), (-.88, 1.61, .045, .08)],
    head=[(-.80, 1.635, .045, .05), (-.86, 1.585, .078, .115), (-.93, 1.50, .086, .132), (-1.00, 1.405, .073, .112), (-1.07, 1.31, .053, .080), (-1.125, 1.235, .047, .064), (-1.165, 1.18, .047, .056), (-1.19, 1.145, .030, .036)],
    fore=[(-.40, 1.02, .085, .17), (-.42, .88, .080, .125), (-.41, .76, .064, .085), (-.41, .64, .050, .062), (-.42, .53, .041, .048), (-.425, .46, .043, .050), (-.425, .41, .040, .046), (-.415, .35, .028, .034), (-.415, .22, .026, .032), (-.42, .145, .034, .041), (-.445, .09, .030, .035), (-.465, .055, .043, .050), (-.475, .0, .052, .062)],
    hind=[(.52, 1.04, .12, .23), (.50, .90, .115, .20), (.46, .77, .088, .15), (.49, .66, .062, .095), (.555, .56, .046, .066), (.605, .475, .040, .058), (.61, .43, .038, .050), (.59, .36, .031, .038), (.575, .23, .029, .036), (.57, .15, .036, .043), (.545, .09, .031, .036), (.525, .055, .044, .050), (.515, .0, .052, .060)])
OX = dict(
    body=[(.84, 1.12, .04, .05), (.78, 1.10, .17, .18), (.62, 1.06, .27, .27), (.40, 1.02, .30, .29), (.15, .97, .325, .325), (-.10, .95, .325, .345), (-.32, .97, .285, .36), (-.48, 1.00, .22, .34), (-.60, 1.00, .15, .25), (-.66, .99, .05, .10)],
    neck=[(-.32, 1.10, .15, .30), (-.52, 1.12, .125, .28), (-.70, 1.18, .108, .22), (-.85, 1.25, .098, .165), (-.93, 1.29, .08, .12)],
    head=[(-.88, 1.36, .07, .07), (-.94, 1.31, .112, .125), (-1.01, 1.22, .112, .128), (-1.08, 1.12, .088, .105), (-1.15, 1.02, .072, .085), (-1.20, .95, .074, .074), (-1.225, .91, .05, .05)],
    fore=[(-.40, .98, .10, .19), (-.42, .82, .092, .135), (-.41, .68, .072, .09), (-.41, .56, .057, .064), (-.42, .46, .054, .058), (-.42, .39, .050, .053), (-.415, .31, .036, .042), (-.415, .19, .035, .040), (-.42, .125, .046, .050), (-.44, .08, .044, .048), (-.455, .045, .056, .062), (-.465, .0, .062, .072)],
    hind=[(.54, 1.02, .13, .24), (.52, .86, .12, .20), (.49, .72, .092, .145), (.53, .60, .064, .09), (.59, .51, .050, .066), (.63, .43, .048, .060), (.62, .37, .042, .050), (.60, .30, .036, .043), (.59, .19, .035, .042), (.585, .125, .046, .050), (.56, .08, .043, .048), (.545, .045, .055, .062), (.535, .0, .060, .070)])
# hide colour multiplies the per-animal tint; dark points on legs, mane and muzzle
KIND = dict(horse=dict(s=EQ, ear=.13, mane=1, gear='saddle', k=1), mule=dict(s=EQ, ear=.20, mane=.4, gear='harness', k=1), donkey=dict(s=EQ, ear=.235, mane=.35, gear='pack', k=1, pale=1), pony=dict(s=EQ, ear=.225, mane=.35, gear='pad', k=1, pale=1), ox=dict(s=OX, ear=.17, mane=0, gear='yoke', k=1))
def fuse(vs, fs, vox, it):
    ob = mesh_ob('b', np.array(vs), fs); bpy.context.view_layer.objects.active = ob; ob.select_set(True); ob.data.remesh_voxel_size = vox; bpy.ops.object.voxel_remesh(); m = ob.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = it; bpy.ops.object.modifier_apply(modifier='s'); bpy.ops.object.shade_smooth(); return ob
def beast(name):
    q = KIND[name]; S = q['s']; ox = S is OX; rng = np.random.default_rng(len(name) * 7); bpy.ops.wm.read_homefile(use_empty=True); vs, fs = [], []; eq = not ox
    loft(vs, fs, S['body'], 28); loft(vs, fs, S['neck'], 20, power=2.0); loft(vs, fs, S['head'], 20, power=2.6)
    step = dict(fl=-.10, fr=.07, hl=.09, hr=-.08)  # a relaxed, slightly staggered stance
    for key, x in (('fl', 1), ('fr', -1), ('hl', 1), ('hr', -1)):
        st = S['fore' if key[0] == 'f' else 'hind']; z0 = st[0][1]; loft(vs, fs, [(y + step[key] * max(0, 1 - z / (z0 * .8)), z, w, d) for y, z, w, d in st], 16, x * (.135 if eq else .165) * 1.0, 2.1)
    for x in (-1, 1):  # shoulder, buttock and jaw muscle masses
        for c, r in (((.115 * x, -.36, .98), (.10, .13, .25)), ((.14 * x, .56, .98), (.105, .17, .24)), ((.05 * x, -.885 if eq else -.96, 1.485 if eq else 1.20), (.034, .075, .09)), ((.055 * x, -.905 if eq else -.965, 1.565 if eq else 1.30), (.030, .030, .028))):
            o = len(vs); n, m = 14, 9; vs += [np.array(c) + np.array(r) * (math.sin(i / m * math.pi) * math.cos(j / n * math.tau), math.sin(i / m * math.pi) * math.sin(j / n * math.tau), math.cos(i / m * math.pi)) for i in range(m + 1) for j in range(n)]; fs += [(o + i * n + j, o + (i + 1) * n + j, o + (i + 1) * n + (j + 1) % n, o + i * n + (j + 1) % n) for i in range(m) for j in range(n)]
    if ox:  # dewlap and withers hump
        loft(vs, fs, [(-.92, 1.10, .02, .05), (-.78, 1.00, .03, .10), (-.62, .84, .035, .14), (-.50, .72, .03, .10), (-.40, .66, .02, .04)], 12)
        loft(vs, fs, [(-.02, 1.28, .03, .04), (-.20, 1.31, .08, .07), (-.36, 1.32, .09, .08), (-.52, 1.28, .05, .06)], 12)
    ob = fuse(vs, fs, .0125, 7); c = coords(ob); nrm = normals(ob); f = [tuple(p.vertices) for p in ob.data.polygons]; bv = BVHTree.FromPolygons([Vector(x) for x in c], f)
    ec = np.array([.078 if eq else .108, -.925 if eq else -.99, 1.535 if eq else 1.255]); tip = np.array([0, -1.18, 1.16]) if eq else np.array([0, -1.215, .93])
    for sg in (-1, 1):  # nostrils, mouth line, eye sockets pressed into the head
        no = tip + (sg * .032, .012, .022); w = np.exp(-(((c - no) / (.012, .012, .018)) ** 2).sum(1)); c -= nrm * (w * .014)[:, None]
    lat = np.abs(c[:, 0]); hd = (c[:, 1] < (-.80 if eq else -.86)); mouth = np.exp(-(((c[:, 2] - (tip[2] - .012 - .35 * (c[:, 1] - tip[1]) * -1 * 0)) / .006) ** 2)) * (c[:, 1] < tip[1] + .06) * hd; c -= nrm * (mouth * .006)[:, None]
    from mathutils import noise as N; ns = np.array([N.noise(Vector(x) * 5) * .6 + N.noise(Vector(x) * 23) * .4 for x in c]); fur = np.array([N.noise(Vector((x[0] * 160, x[1] * 160, x[2] * 42))) for x in c]); col = np.ones((len(c), 3)) * (1 + .10 * ns + .16 * fur)[:, None]; S_ = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1)
    dark = np.maximum(.55 * (1 - S_(c[:, 2], .30, .62)) * (0 if q.get('pale') else 1), .5 * np.exp(-(((c - tip) / (.09, .075, .075)) ** 2).sum(1)) * (0 if q.get('pale') else 1)); col *= (1 - dark)[:, None]
    if q.get('pale'):  # donkey: pale muzzle, belly and eye rings, dark back stripe
        pal = np.maximum.reduce([np.exp(-(((c - tip) / (.10, .085, .085)) ** 2).sum(1)), .7 * (1 - S_(c[:, 2], .70, .82)) * S_(c[:, 2], .42, .70), *[np.exp(-(((c - ec * (s, 1, 1)) / .035) ** 2).sum(1)) for s in (-1, 1)]]); col = col * (1 + .5 * pal[:, None]); col *= (1 - .55 * np.exp(-(c[:, 0] / .018) ** 2) * (nrm[:, 2] > .5))[:, None]
    zone = np.full(len(c), ZONE['coat']); hoof = c[:, 2] < .058; zone[hoof] = ZONE['lacquer']; col[hoof] = (.17, .145, .12); P = Part(); on = lambda p, d: bv.ray_cast(Vector(p), Vector(d))
    def surf(p, d):
        r = on(p, d); return (np.array(r[0]), np.array(r[1])) if r[0] is not None else (np.array(p, float), -np.array(d, float))
    for s in (-1, 1):  # eyes with lids; ears; horns
        e = ec * (s, 1, 1) - (s * .010, 0, 0); P.ball(e, .0215 if eq else .024, 'eye', (.035, .025, .02), 14, 10); arc = [e + np.array([s * .0165, .023 * math.cos(a), .0175 * math.sin(a) + .001]) for a in np.linspace(-.3, math.pi + .3, 12)]; P.tube(arc, .0048, 'coat', (.55, .52, .5), 6); arc = [e + np.array([s * .0165, .023 * math.cos(a), -.016 * math.sin(a)]) for a in np.linspace(-.2, math.pi + .2, 10)]; P.tube(arc, .0036, 'coat', (.5, .47, .45), 6)
        L = q['ear']; b = np.array([s * .048, -.835, 1.665]) if eq else np.array([s * .115, -.915, 1.345]); ax = np.array([s * .22, -.05, 1.0]) if eq else np.array([s * 1.0, .12, -.10]); ax /= np.linalg.norm(ax); wd = np.array([s * .75, -.65, 0]) if eq else np.array([0, -.35, 1.0]); wd -= ax * (wd @ ax); wd /= np.linalg.norm(wd); op = np.cross(ax, wd); v, cc = [], []; n = 12
        for i in range(n + 1):
            t = i / n; w = L * (.21 if L < .2 else .155) * (math.sin(math.pi * min(1, t * .80 + .22)) ** .8) * (1 - t ** 5) + .001
            for j in range(9): a = (j / 8 - .5) * 2.5; v.append(b - ax * .02 + ax * L * t + wd * math.sin(a) * w - op * s * (math.cos(a) - .4) * w * .8); cc.append((.45, .40, .37) if t > .82 else (.92, .88, .85))
        g = [(i * 9 + j, i * 9 + j + 1, (i + 1) * 9 + j + 1, (i + 1) * 9 + j) for i in range(n) for j in range(8)]; P.add(v, g, 'coat', cc); P.add([p * 1.0 + op * s * .004 for p in np.array(v)], [x[::-1] for x in g], 'coat', [tuple(np.array(x) * .75) for x in cc])
        if ox: pts = sample_curve([(s * .07, -.93, 1.385), (s * .17, -.95, 1.41), (s * .27, -.99, 1.48), (s * .31, -1.02, 1.60), (s * .27, -1.03, 1.70)], 18); P.tube(pts, np.linspace(.034, .005, 18), 'lacquer', (.30, .27, .22), 10)
    H = lambda k=.4: tuple(np.array((.10, .08, .07) if not q.get('pale') else (.17, .14, .12)) * rng.uniform(1 - k, 1 + k))
    top = [np.array([0, a, b + d]) for a, b, _, d in sample_curve([tuple(x) for x in S['neck']], 40)]
    if q['mane']:
        for i in range(620 if q['mane'] == 1 else 420):
            t = rng.random(); p, nn = surf((rng.normal(0, .008), -.36 - .50 * t, 2.0), (0, 0, -1)); L = (.15 + .05 * math.sin(t * 9)) if q['mane'] == 1 else .055; sd = 1 if q['mane'] == 1 else 0; k = np.linspace(0, 1, 6)[:, None]; d = np.array([sd * rng.uniform(.7, 1.1), rng.uniform(-.1, .35), .55 if sd else 1.0]); up = p - nn * .006 + d * (.4 * L * k) * (1 if sd else 2.2) + np.array([sd * .012, .1 * L, -L * (1.0 if sd else 0)]) * k ** 2; P.tube(up, .0036 * (1 - .8 * k[:, 0]), 'hair', H(), 3)
        if q['mane'] == 1:
            for i in range(90): x = rng.normal(0, .016); k = np.linspace(0, 1, 5)[:, None]; P.tube(np.array([x, -.845, 1.665]) + np.array([x * .8, -.055, .03]) * k + np.array([0, -.045, -.17 * rng.uniform(.6, 1)]) * k ** 2, .0032 * (1 - .8 * k[:, 0]), 'hair', H(), 3)
    tb = np.array([0, .79, 1.17 if eq else 1.20]); full = eq and name in ('horse', 'mule'); dock = sample_curve([tb + (0, -.05, 0), tb + (0, .035, -.02), tb + (0, .07, -.16), tb + (.01, .065, -.34), tb + (.02, .05, -.56)][:(4 if full else 5)], 14); P.tube(dock, np.linspace(.030, .012, 14), 'coat', (.8, .78, .75), 9)
    for i in range(700 if full else 170):
        t = rng.random() if full else .72 + .28 * rng.random(); p = dock[int(t * 13)]; L = rng.uniform(.45, .66) * (1 - .35 * t) if full else rng.uniform(.10, .17); a = rng.uniform(0, math.tau); k = np.linspace(0, 1, 7)[:, None]; P.tube(p + np.array([math.cos(a) * .030, .012 + math.sin(a) * .032, 0]) * np.sin(k * 2.2) * (1 if full else .7) + np.array([0, .01, -L]) * k, .0040 * (1 - .75 * k[:, 0]), 'hair', H(), 3)
    # ---- tack: straps laid on the skin ----
    LE = (.42, .30, .21)
    def strap(ring, w=.024, th=.004, zone='belt', col=LE, closed=True): p = np.array([x for x, _ in ring]); n = np.array([y for _, y in ring]); P.ribbon(p, n, w, th, zone, col, closed)
    def girth(o, d1, d2, n=40, a0=0, a1=math.tau, closed=True, far=1.2, **k):
        d1, d2 = np.array(d1, float), np.array(d2, float); d1 /= np.linalg.norm(d1); d2 /= np.linalg.norm(d2); out = []
        for i in range(n): a = a0 + (a1 - a0) * i / (n if closed else n - 1); d = d1 * math.cos(a) + d2 * math.sin(a); r = surf(np.array(o) + d * far, -d); out.append((r[0] + r[1] * .002, r[1]))
        strap(out, closed=closed, **k)
    hc = (np.array([0, -.95, 1.47]), np.array([0, -1.06, 1.32])) if eq else (np.array([0, -1.0, 1.23]), np.array([0, -1.13, 1.04])); hdv = np.array([0, -.62, -.78]) if eq else np.array([0, -.62, -.78]); hn = np.array([0, -.78, .62])
    girth(hc[1], (1, 0, 0), hn, 28, w=.020, far=.4); girth(np.array([0, -.875, 1.545]) if eq else np.array([0, -.965, 1.27]), (1, 0, 0), (0, -.50, .86), 28, w=.020, far=.3)
    for s in (-1, 1): a, b = (hc[1], np.array([0, -.875, 1.545])) if eq else (hc[1], np.array([0, -.965, 1.27])); r = [surf(a + (b - a) * t + np.array([s * .4, 0, 0]), (-s, 0, 0)) for t in np.linspace(0, 1, 12)]; strap([(p + n * .002, n) for p, n in r], .018, closed=False); r = surf(hc[1] + np.array([s * .4, 0, 0]), (-s, 0, 0)); P.ball(r[0] + r[1] * .006, (.007, .015, .015), 'belt', (.62, .5, .28), 10, 6)
    rope = lambda pts, r=.007: P.tube(sample_curve(pts, 26), r, 'straw', (.72, .62, .45), 5)
    if ox: P.tube([hc[1] + (x, -.10 + .1 * abs(x) / .03 * .3, -.045 - .025 * (1 - (x / .035) ** 2)) for x in np.linspace(-.035, .035, 10)], .005, 'belt', (.62, .5, .28), 6)
    if q['gear'] in ('saddle', 'pack', 'pad'):
        y0, y1, dz = (-.17, .24, .34) if q['gear'] == 'saddle' else (-.18, .30, .30) ; na = 40; v = []; nu = 14
        for th in (.030, .010):
            for i in range(nu + 1):
                y = y0 + (y1 - y0) * i / nu
                for j in range(na + 1): a = (j / na - .5) * 2 * (1.72 + .10 * math.sin(i * 1.3)) ; o = np.array([0, y, .97]); d = np.array([math.sin(a), 0, math.cos(a)]); r = surf(o + d * .8, -d); v.append(r[0] + r[1] * (th + .003 * math.sin(i * 2.1 + j * .7)))
        m = (nu + 1) * (na + 1); g = [(i * (na + 1) + j, i * (na + 1) + j + 1, (i + 1) * (na + 1) + j + 1, (i + 1) * (na + 1) + j) for i in range(nu) for j in range(na)]; rim = [i * (na + 1) for i in range(nu + 1)] + [nu * (na + 1) + j for j in range(1, na + 1)] + [i * (na + 1) + na for i in range(nu - 1, -1, -1)] + list(range(na - 1, 0, -1)); cl = [(.42, .30, .24) if (i in (0, nu) or j in (0, 1, na, na - 1)) else (.62, .52, .40) for i in range(nu + 1) for j in range(na + 1)] * 2
        P.add(v, [x[::-1] for x in g] + [tuple(b + m for b in x) for x in g] + [(rim[i], rim[(i + 1) % len(rim)], rim[(i + 1) % len(rim)] + m, rim[i] + m) for i in range(len(rim))], 'wrap', cl); girth((0, .02, .97), (1, 0, 0), (0, 0, 1), 44, w=.045)
    if q['gear'] == 'saddle':
        seat = []; 
        for i in range(15):
            t = i / 14; y = -.15 + .34 * t; w = .13 + .05 * math.sin(math.pi * min(1, t * 1.1)); z = 1.315 + .115 * (2 * t - 1) ** 4 + .02 * (1 - t)
            for j in range(13): a = (j / 12 - .5) * 2; seat.append((w * math.sin(a * 1.35), y, z - .16 * (1 - math.cos(a * 1.35)) + .012))
        g = [(i * 13 + j, i * 13 + j + 1, (i + 1) * 13 + j + 1, (i + 1) * 13 + j) for i in range(14) for j in range(12)]; P.add(seat, [x[::-1] for x in g], 'belt', (.40, .24, .16)); P.add([(x * .97, y, z - .022) for x, y, z in seat], g, 'belt', (.25, .17, .12))
        for y, h in ((-.155, .095), (.195, .075)): P.tube([(.15 * math.sin(a), y, 1.33 + h * math.cos(a)) for a in np.linspace(-1.5, 1.5, 15)], .016, 'lacquer', (.42, .13, .09), 8)
        for s in (-1, 1):  # stirrups, breast and tail straps
            P.tube([(s * .20, -.03, 1.24), (s * .305, -.04, 1.02), (s * .315, -.04, .80)], .008, 'belt', LE, 5); P.tube([(s * .315 + .0, -.04 + .055 * math.sin(a), .745 + .055 * math.cos(a)) for a in np.linspace(0, math.tau, 18)], .007, 'lacquer', (.30, .29, .27), 6)
    if q['gear'] in ('saddle', 'harness', 'pad', 'pack'):
        girth((0, -.22, 1.02), (1, 0, 0), (0, -1, .10), 30, a0=-.25, a1=math.pi + .25, closed=False, w=.034); girth((0, .30, .98), (1, 0, 0), (0, 1, .12), 34, a0=-.3, a1=math.pi + .3, closed=False, w=.030)
        r = [surf((0.0, y, 2), (0, 0, -1)) for y in np.linspace(.28, .74, 14)]; strap([(p + n * .003, n) for p, n in r], .026, closed=False)
        for x in np.linspace(-.9, .9, 7): d = np.array([math.sin(x), -math.cos(x), .05]); r = surf(np.array([0, -.22, 1.02]) + d * 1.0, -d); P.tube([r[0] + r[1] * .010, r[0] + r[1] * .022 - (0, 0, .04), r[0] + r[1] * .020 - (0, 0, .085)], [.004, .011, .003], 'wrap', (.75, .22, .15), 6)
    if q['gear'] == 'harness':  # stuffed collar, traces to the cart, back pad
        P.tube([(.205 * math.sin(a), -.47 - .075 * math.cos(a), 1.10 + .30 * math.cos(a)) for a in np.linspace(0, math.tau, 30)], .036, 'belt', (.45, .33, .23), 10); girth((0, -.05, .97), (1, 0, 0), (0, 0, 1), 44, w=.06)
        for s in (-1, 1): rope([(s * .20, -.44, 1.02), (s * .30, -.1, .98), (s * .31, .4, .96), (s * .34, 1.05, .93)], .011)
    if q['gear'] == 'yoke': P.tube(sample_curve([(-.42, -.50, 1.30), (-.24, -.52, 1.36), (0, -.53, 1.415), (.24, -.52, 1.36), (.42, -.50, 1.30)], 24), .040, 'lacquer', (.42, .30, .20), 10); [rope([(s * .24, -.52, 1.34), (s * .235, -.52, 1.0), (s * .06, -.60, .70), (0, -.60, .69)], .012) for s in (-1, 1)]; [rope([(s * .38, -.48, 1.30), (s * .37, .1, 1.10), (s * .36, 1.0, .85)], .012) for s in (-1, 1)]
    if q['gear'] == 'pack':  # two full grain sacks roped over the pad
        for s in (-1, 1):
            for z, y in ((1.13, .07),): v = []; n, m = 20, 12; [v.append(np.array([s * (.40 - (.14 if z > 1.2 else 0)), y, z]) + np.array([.155 * abs(math.sin(i / m * math.pi)) ** .55 * math.cos(j / n * math.tau) * (1 + .06 * math.sin(j * 1.9 + i)), -.44 * math.cos(i / m * math.pi), .27 * abs(math.sin(i / m * math.pi)) ** .55 * math.sin(j / n * math.tau) * (1 + .05 * math.sin(j * 2.3 - i))])) for i in range(m + 1) for j in range(n)]; P.add(v, [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(m) for j in range(n)], 'wrap', (.80, .80, .72)); 
        for y in (-.12, .22): k = math.sqrt(1 - ((y - .07) / .44) ** 2) ** .55 * 1.07; arc = [(.40 + (.155 * k + .004) * math.cos(t), y, 1.13 + (.27 * k + .004) * math.sin(t)) for t in np.linspace(-2.6, 1.9, 16)]; rope(arc + [(0, y, 1.335)] + [(-x, y, z) for x, y, z in arc[::-1]], .010)
    a = hc[1] + (0.05, 0, -.03); rope([a, a + (.03, .16, -.10), a + (.04, .42, .02), (.10, -.34, 1.18 if eq else 1.15)], .007)
    # ---- frames: the neck lowers and turns a little ----
    v0 = np.vstack([c, np.array(P.v)]); piv = np.array([0, -.42, 1.12]); w = np.clip((-.42 - v0[:, 1]) / .42, 0, 1); w = w * w * (3 - 2 * w); w[v0[:, 2] < .72] = 0; pos = []
    for ang, yaw in ((0, .03), (.20 if eq else .13, -.10)):
        a, b = w * ang, w * yaw; d = v0 - piv; y, z = d[:, 1] * np.cos(a) - d[:, 2] * np.sin(a) * 1, d[:, 1] * np.sin(a) + d[:, 2] * np.cos(a); x = d[:, 0] * np.cos(b) - y * np.sin(b); y = d[:, 0] * np.sin(b) + y * np.cos(b); pos.append(np.column_stack([x, y, z]) + piv)
    tri = np.array([(g[0], g[i], g[i + 1]) for g in f + [tuple(k + len(c) for k in g) for g in P.f] for i in range(1, len(g) - 1)], np.int32); z = np.concatenate([zone, P.z]); col = np.vstack([np.clip(col, 0, 1.5), np.array(P.c)])
    assert np.isfinite(pos).all(); DST.mkdir(parents=True, exist_ok=True); np.savez_compressed(DST / (name + '.npz'), pos=np.array(pos, np.float32), rest=v0.astype(np.float32), tri=tri, zone=z.astype(np.uint8), col=col.astype(np.float32)); print('BEAST', name, 'tris', len(tri), flush=True)
def look(names, path):
    bpy.ops.wm.read_homefile(use_empty=True); HIDE = dict(horse=(.42, .24, .14), mule=(.25, .16, .11), donkey=(.40, .36, .32), pony=(.36, .28, .22), ox=(.45, .30, .17))
    for i, n in enumerate(names):
        d = np.load(DST / (n + '.npz')); ob = mesh_ob(n, d['pos'][0], [tuple(t) for t in d['tri']]); C = {0: HIDE[n], 4: (.5, .4, .3), 6: (.7, .6, .45), 8: (.05, .04, .04), 9: (1, 1, 1), 10: (.62, .5, .38), 11: (1, 1, 1)}
        lin = lambda x: np.clip(x, 0, 1) ** 2.2; z = d['zone']; k = np.array([C.get(int(a), (1, 1, 1)) for a in range(12)])[z] * d['col']; ca = ob.data.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', np.column_stack([lin(k), np.ones(len(k))]).astype(np.float32).ravel()); bpy.context.view_layer.objects.active = ob; [p.__setattr__('use_smooth', True) for p in ob.data.polygons]
        m = bpy.data.materials.new('m'); m.use_nodes = True; nt = m.node_tree; a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'c'; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .65; nt.links.new(a.outputs[0], b.inputs[0]); ob.data.materials.append(m); ob.location = ((i % 3) * 1.55, 0 + (i // 3) * 2.6, 0); ob.rotation_euler[2] = math.radians(-62)
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; gpu(); sc.cycles.samples = 48; sc.cycles.use_denoising = True; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.6, .66, .75, 1); s = bpy.data.lights.new('s', 'SUN'); s.energy = 3.2; so = bpy.data.objects.new('s', s); so.rotation_euler = (.75, .3, .5); bpy.context.collection.objects.link(so)
    cam = bpy.data.cameras.new('c'); cam.lens = 55; co = bpy.data.objects.new('c', cam); co.location = (1.2, -7.6, 2.4); co.rotation_euler = (math.radians(81), 0, 0); bpy.context.collection.objects.link(co); sc.camera = co; sc.render.resolution_x, sc.render.resolution_y = 1700, 1000; sc.render.image_settings.file_format = 'JPEG'; sc.render.filepath = str(path); bpy.ops.render.render(write_still=True)
if __name__ == '__main__' and '--' in sys.argv:
    a = sys.argv[sys.argv.index('--') + 1:]; names = a[1].split(',') if len(a) > 1 else list(KIND); [beast(n) for n in names]
    if a: look(names, a[0])
