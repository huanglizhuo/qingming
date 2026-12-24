"""Clothed, posed figures for the realistic Rainbow Bridge scene.

Body: MakeHuman base mesh (MPFB extension, CC0 mesh data). Clothes are cut from the mesh's own helper layer, then
draped with Blender's cloth solver while the body moves from its rest pose into the pose the painting shows.
Blender axes: x = figure's left, -y = forward, z = up. Pose specs use (left, forward, up) in metres.

Run:  BLENDER_USER_RESOURCES=$PWD/vendor/blender_user Blender -b -P tools/human.py -- NAME[,NAME...] [preview.jpg]
Writes data/people/NAME.npz
"""
import bpy, math, sys, json, pathlib, random, time
import numpy as np
from mathutils import Vector, Matrix, Quaternion
from mathutils.bvhtree import BVHTree
ROOT = pathlib.Path(__file__).resolve().parent.parent; OUT = ROOT / 'data/people'

# ------------------------------------------------------------------ poses
# p: pelvis shift, pt: pelvis pitch, s: spine bend, tw: twist, hd: head (pitch, yaw), L/R: wrist, eL/eR: elbow direction, c: finger curl L,R
# fL/fR: ankle (left, forward, up, foot pitch), kn: knee direction (left spread, forward)
def pose(**k):
    d = dict(p=(0, 0, 0), pt=0, s=0, tw=0, side=0, hd=(0, 0), L=(.25, .05, .84), R=(-.25, .05, .84), eL=(.5, -.8, -.2), eR=(-.5, -.8, -.2), c=(.35, .35), rl=(0, 0),
             fL=(.12, .02, .0, 0), fR=(-.12, -.04, .0, 0), kn=(.12, 1)); d.update(k); return d
SEATP = dict(p=(0, 0, -.40), fL=(.17, .40, 0, 0), fR=(-.15, .34, 0, 0), kn=(.35, 1))
POSES = {
    'stand': [pose(L=(.27, .06, .85), R=(-.16, .24, 1.0), eR=(-.9, -.5, -.1), hd=(.05, .25), fL=(.13, .06, 0, 0)), dict(hd=(.0, -.15), R=(-.17, .23, .98), tw=.06)],
    'stand2': [pose(L=(.06, .20, 1.0), R=(-.05, .23, .97), eL=(.9, -.3, -.2), eR=(-.9, -.3, -.2), s=.06, hd=(.12, -.2), c=(.6, .6)), dict(hd=(.08, .2), s=.03)],
    'talk': [pose(L=(.20, .34, 1.10), R=(-.22, .26, .98), eL=(.7, -.5, -.6), eR=(-.8, -.6, -.2), s=.05, hd=(.03, .15), rl=(-.9, -.4), c=(.2, .3), fL=(.12, .10, 0, 0)), dict(L=(.27, .37, 1.18), R=(-.2, .3, 1.02), hd=(-.05, -.05))],
    'lean': [pose(p=(0, -.06, -.04), pt=.25, s=.55, L=(.24, .50, .93), R=(-.22, .52, .93), eL=(.9, -.2, -.3), eR=(-.9, -.2, -.3), hd=(-.1, .3), c=(.75, .75), fL=(.13, .16, 0, 0), fR=(-.13, -.10, .02, .2)), dict(hd=(-.2, -.25), s=.6)],
    'lean2': [pose(p=(.03, -.05, -.02), pt=.2, s=.42, tw=.25, L=(.16, .50, .95), R=(-.12, .46, .97), eL=(.9, -.3, -.3), eR=(-.9, -.3, -.3), hd=(-.05, -.3), c=(.6, .6), fL=(.15, -.10, 0, .1), fR=(-.10, .18, 0, 0)), dict(hd=(.1, .1), s=.46)],
    'point': [pose(s=.12, tw=.35, R=(-.24, .55, 1.40), eR=(-.6, -.2, -.8), L=(.24, .02, .86), hd=(-.05, -.15), c=(.4, .12), fL=(.13, -.10, 0, .05), fR=(-.12, .18, 0, 0)), dict(R=(-.30, .54, 1.48), hd=(-.12, .0), s=.16)],
    'shout': [pose(p=(0, .02, -.02), s=-.06, L=(.36, .22, 1.66), R=(-.38, .16, 1.60), eL=(.9, -.1, -.4), eR=(-.9, -.1, -.4), hd=(-.18, 0), c=(.15, .15), fL=(.16, .10, 0, 0), fR=(-.16, -.10, 0, 0)), dict(L=(.30, .34, 1.52), R=(-.42, .10, 1.72), hd=(-.1, .2), s=.02)],
    'offer': [pose(s=.2, pt=.05, L=(.12, .42, 1.06), R=(-.12, .44, 1.08), eL=(.8, -.4, -.5), eR=(-.8, -.4, -.5), rl=(-1.3, -1.3), c=(.35, .35), hd=(.12, 0), fR=(-.13, .10, 0, 0), fL=(.12, -.08, 0, .05)), dict(L=(.13, .47, 1.09), R=(-.12, .48, 1.11), hd=(.02, .1))],
    'sit': [pose(**SEATP, s=.12, L=(.19, .30, .60), R=(-.17, .28, .61), eL=(.8, -.5, -.2), eR=(-.8, -.5, -.2), hd=(.03, .25)), dict(hd=(.05, -.2), s=.17)],
    'sit2': [pose(**{**SEATP, 'fL': (.10, .46, 0, 0), 'fR': (-.22, .20, .02, .2)}, s=.2, tw=.2, L=(.15, .40, .82), R=(-.18, .22, .62), eL=(.8, -.4, -.5), eR=(-.8, -.5, -.2), rl=(-.8, 0), hd=(-.02, -.3)), dict(L=(.2, .42, .92), hd=(-.05, .1))],
    'eat': [pose(**SEATP, s=.3, L=(.10, .36, .86), R=(-.10, .34, .95), eL=(.8, -.3, -.5), eR=(-.8, -.3, -.5), rl=(-1.2, -.5), c=(.55, .8), hd=(.18, 0)), dict(R=(-.03, .27, 1.02), hd=(.1, 0), s=.33)],
    'squat': [pose(p=(0, -.10, -.60), pt=.35, s=.35, fL=(.17, .10, 0, .1), fR=(-.17, .04, .03, .35), kn=(.55, 1), L=(.16, .46, .38), R=(-.12, .50, .36), eL=(.9, -.2, .2), eR=(-.9, -.2, .2), hd=(-.1, .1)), dict(R=(-.05, .48, .45), hd=(-.25, -.2))],
    'ride': [pose(p=(0, 0, 0), fL=(.30, .16, .33, .15), fR=(-.30, .16, .33, .15), kn=(.8, .9), s=.1, L=(.10, .32, 1.02), R=(-.10, .34, 1.02), eL=(.9, -.4, -.3), eR=(-.9, -.4, -.3), c=(.9, .9), hd=(.05, .1)), dict(s=.14, hd=(0, -.15))],
    'push': [pose(p=(0, .02, -.12), pt=.3, s=.45, L=(.16, .56, 1.12), R=(-.16, .52, .98), eL=(.8, -.2, -.6), eR=(-.8, -.2, -.6), c=(.95, .95), hd=(-.1, 0), fL=(.13, .30, 0, 0), fR=(-.13, -.42, .05, .55)), dict(p=(0, -.03, -.10), L=(.16, .50, 1.16), R=(-.16, .47, 1.0), s=.38)],
    'pole': [pose(p=(0, .04, -.10), pt=.2, s=.3, tw=-.2, L=(.18, .60, .92), R=(.02, .46, 1.20), eL=(.8, -.2, -.6), eR=(-.9, .1, -.1), c=(.98, .98), hd=(-.05, .1), fL=(.14, .28, 0, 0), fR=(-.14, -.34, .04, .5)), dict(L=(.18, .62, .84), R=(.02, .50, 1.10), s=.38)],
    'pull': [pose(p=(0, -.12, -.12), pt=-.1, s=-.05, L=(.08, .42, 1.12), R=(-.06, .30, 1.02), eL=(.8, -.3, -.5), eR=(-.8, -.3, -.5), c=(.98, .98), hd=(.02, 0), fL=(.13, .26, 0, -.1), fR=(-.14, -.12, 0, 0), tw=.2), dict(p=(0, -.17, -.12), L=(.08, .38, 1.10), R=(-.06, .25, 1.0), s=-.12)],
    'haul': [pose(p=(0, .05, -.10), pt=.2, s=.35, L=(.12, .18, 1.22), R=(-.18, -.05, 1.10), eL=(.8, -.3, -.6), eR=(-.8, -.5, -.3), c=(.98, .98), hd=(-.15, 0), fL=(.12, .32, 0, 0), fR=(-.13, -.36, .05, .5)), dict(s=.42, p=(0, .08, -.12))],
    'hook': [pose(p=(0, 0, -.03), s=-.12, L=(.20, .36, 1.55), R=(-.06, .30, 1.22), eL=(.9, .2, -.3), eR=(-.9, -.1, -.4), c=(.98, .98), hd=(-.45, 0), fL=(.16, .20, 0, 0), fR=(-.16, -.18, 0, .1)), dict(s=-.05, L=(.20, .42, 1.48), R=(-.06, .36, 1.16))],
}
def cycle(base, arms=.24, stride=.27, n=8):
    out = []
    for i in range(n):
        a = i / n * math.tau; q = dict(base); sw = lambda ph: (math.sin(ph) * stride, max(0, math.cos(ph)) * .09)
        for f, sg, ph in (('fL', 1, a), ('fR', -1, a + math.pi)): y, z = sw(ph); q[f] = (sg * .09, y - .02, z, .5 * max(0, -math.sin(ph - .5)) - .12 * max(0, math.sin(ph)))
        q['p'] = (.012 * math.cos(a), 0, -.03 + .012 * math.cos(2 * a)); q['tw'] = .10 * math.sin(a)
        if arms:
            for h, sg, ph in (('L', 1, a + math.pi), ('R', -1, a)):
                if h not in base.get('keep', ''): q[h] = (sg * .27, .05 + arms * math.sin(ph), .86 + .05 * abs(math.sin(ph)))
        out.append(q)
    return out
POSES['walk'] = cycle(pose(s=.06, hd=(.03, 0)))
POSES['carry'] = cycle(pose(s=.10, hd=(.02, .1), R=(-.20, .34, 1.32), eR=(-.7, 0, -.7), c=(.35, .9), keep='R'), stride=.22)   # one hand steadies the shoulder pole
POSES['stick'] = cycle(pose(s=.14, hd=(.0, .1), R=(-.24, .38, 1.00), eR=(-.7, -.3, -.6), c=(.35, .95), keep='R'))
POSES['tray'] = cycle(pose(s=.02, hd=(-.05, .1), R=(-.18, .36, 1.12), L=(.14, .38, 1.10), eR=(-.8, -.3, -.6), eL=(.8, -.3, -.6), rl=(-1.3, -1.3), c=(.3, .3), keep='LR'), stride=.22)
POSES['sedan'] = cycle(pose(s=.05, hd=(.0, .0), L=(.26, .06, .74), R=(-.26, .06, .74), eL=(.8, -.6, 0), eR=(-.8, -.6, 0), c=(.98, .98), keep='LR'), stride=.2)

# outfits: len = coat below the hip seam, slv = where the sleeve ends (0 shoulder .. 1 elbow .. 2 wrist), wide = cuff radius, leg: wrap | bare | long
OUTFITS = {
    'w': dict(len=.30, slv=1.72, wide=.066, leg='wrap', shoe='sandal', slit=True, belt='rope'),
    'v': dict(len=.13, slv=1.15, wide=.078, leg='bare', shoe='sandal', slit=True, belt='cloth', open=True),
    'k': dict(len=.44, slv=1.9, wide=.07, leg='wrap', shoe='cloth', slit=True, belt='cloth'),
    'r': dict(len=.70, slv=1.98, wide=.17, leg='long', shoe='boot', belt='leather', robe=True),
    'b': dict(len=.62, slv=1.94, wide=.10, leg='long', shoe='cloth', belt='cloth', robe=True),
}
ZONE = dict(coat=0, trouser=1, skin=2, trim=3, belt=4, shoe=5, straw=6, under=7)
FV = lambda p: Vector((p[0], -p[1], p[2]))

# ------------------------------------------------------------------ body
def mpfb():
    import addon_utils; addon_utils.enable('bl_ext.user_default.mpfb')
    from bl_ext.user_default.mpfb.services.humanservice import HumanService as H
    from bl_ext.user_default.mpfb.services.targetservice import TargetService as T
    return H, T
def make_body(gender=1, age=.5, muscle=.65, weight=.4, face=(), helpers=True, height=.5):
    H, T = mpfb(); d = T.get_default_macro_info_dict(); d.update(gender=gender, age=age, muscle=muscle, weight=weight, height=height, proportions=.55); d['race'] = dict(asian=1.0, caucasian=0.0, african=0.0)
    b = H.create_human(mask_helpers=False, macro_detail_dict=d); td = pathlib.Path(sys.modules[H.__module__].__file__).parents[1] / 'data/targets'
    for name, w in face:
        for f in ([name] if (td / (name + '.target.gz')).exists() else [name.replace('/', '/l-', 1), name.replace('/', '/r-', 1)]):
            T.load_target(b, str(td / (f + '.target.gz')), weight=w)
    bpy.context.view_layer.update(); me = b.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; co = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', co)
    b.shape_key_clear(); b.data.vertices.foreach_set('co', co); b.data.update()
    return b, H
def groups(b):
    n = len(b.data.vertices); g = {x.name: np.zeros(n, np.float32) for x in b.vertex_groups}; nm = [x.name for x in b.vertex_groups]
    for v in b.data.vertices:
        for q in v.groups: g[nm[q.group]][v.index] = q.weight
    return g
def coords(ob, ev=False):
    me = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).data if ev else ob.data; a = np.zeros(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', a); return a.reshape(-1, 3).astype(float)

# ------------------------------------------------------------------ posing: analytic two-bone IK, written as pose-bone matrices
class Rig:
    def __init__(s, ob): s.ob = ob; s.b = {b.name: b for b in ob.data.bones}; s.h = {n: b.head_local.copy() for n, b in s.b.items()}; s.t = {n: b.tail_local.copy() for n, b in s.b.items()}
    def solve(s, P):
        R, H, h = {}, {}, s.h; I = Quaternion()
        rx = lambda a: Quaternion((1, 0, 0), a); rz = lambda a: Quaternion((0, 0, 1), a); ry = lambda a: Quaternion((0, 1, 0), a)
        def put(n, q, par): R[n] = q; H[n] = H[par] + R[par] @ (h[n] - h[par]) if par else h[n] + FV(P['p'])
        put('Root', I, None); H['Root'] = h['Root'].copy(); R['pelvis'] = rx(P['pt']) ; H['pelvis'] = h['pelvis'] + FV(P['p'])
        q = R['pelvis']; par = 'pelvis'
        for n, k in (('spine_01', .3), ('spine_02', .35), ('spine_03', .35)): q = q @ rz(P['tw'] * k) @ rx(P['s'] * k) @ ry(P['side'] * k); put(n, q, par); par = n
        lift = P['pt'] + P['s']; hp, hy = P['hd']; q = rz(P['tw'] * .5 + hy * .4) @ rx(lift * .45 + hp * .4); put('neck_01', q, 'spine_03'); put('head', rz(P['tw'] * .3 + hy) @ rx(lift * .12 + hp), 'neck_01')
        def limb(a, b, end, tgt, pole, par, stretch=.995):
            put(a, R[par], par); o = H[a]; l1, l2 = (h[b] - h[a]).length, (h[end] - h[b]).length; d = tgt - o; L = min(d.length, (l1 + l2) * stretch); d.normalize()
            ca = max(-1, min(1, (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L))); pp = pole - d * pole.dot(d); pp.normalize(); mid = o + d * l1 * ca + pp * l1 * math.sqrt(1 - ca * ca); e = o + d * L
            for n, x, y, nx in ((a, o, mid, b), (b, mid, e, end)):
                base = R[par] if n == a else R[a]; r0 = base @ (h[nx] - h[n]).normalized(); R[n] = r0.rotation_difference((y - x).normalized()) @ base; H[n] = x
            H[end] = e; R[end] = R[b]
        for c, sg in (('l', 1), ('r', -1)):
            t = FV(P[c.upper()]); cl = 'clavicle_' + c; put(cl, R['spine_03'], 'spine_03'); raise_ = max(0, t.z - 1.3) * 1.1; R[cl] = ry(-sg * min(.5, raise_)) @ R[cl]
            limb('upperarm_' + c, 'lowerarm_' + c, 'hand_' + c, t, FV(P['e' + c.upper()]), cl)
            i = 'LR'.index(c.upper()); ax = (h['hand_' + c] - h['lowerarm_' + c]).normalized(); q0 = R['lowerarm_' + c]; q = q0 @ Quaternion(ax, sg * P['rl'][i]); R['hand_' + c] = q
            pn = (h['index_01_' + c] - h['hand_' + c]).cross(h['pinky_01_' + c] - h['hand_' + c]).normalized() * sg
            for f in ('index', 'middle', 'ring', 'pinky', 'thumb'):
                pr = 'hand_' + c; dr = (s.t[f'{f}_03_{c}'] - h[f'{f}_01_{c}']).normalized(); fx = dr.cross(-pn).normalized() * (1 if f != 'thumb' else .6)
                for j in (1, 2, 3): n = f'{f}_0{j}_{c}'; put(n, R[pr] @ Quaternion(fx, P['c'][i] * (1.25 if f != 'thumb' else .55)), pr); pr = n
            f = P['f' + c.upper()]; ank = FV((f[0], f[1], f[2])) + Vector((0, 0, h['foot_' + c].z + .035 * abs(f[3])))
            limb('thigh_' + c, 'calf_' + c, 'foot_' + c, ank, FV((sg * P['kn'][0], P['kn'][1], .2)), 'pelvis'); R['foot_' + c] = rz(sg * min(.5, P['kn'][0] * .8)) @ rx(f[3]); put('ball_' + c, rz(sg * min(.5, P['kn'][0] * .8)) @ rx(max(0, f[3] * .3)), 'foot_' + c)
        return {n: Matrix.Translation(H[n]) @ R[n].to_matrix().to_4x4() @ Matrix.Translation(-h[n]) for n in R}
    def key(s, D, frame):
        for pb in s.ob.pose.bones:
            r = pb.bone.matrix_local
            if pb.parent: pr = pb.parent.bone.matrix_local; m = (D[pb.parent.name] @ pr @ (pr.inverted() @ r)).inverted() @ (D[pb.name] @ r)
            else: m = r.inverted() @ (D[pb.name] @ r)
            pb.rotation_mode = 'QUATERNION'; pb.matrix_basis = m
            pb.keyframe_insert('location', frame=frame); pb.keyframe_insert('rotation_quaternion', frame=frame)

# ------------------------------------------------------------------ tailoring
def submesh(co, faces, keep):
    fs = [f for f in faces if all(keep[i] for i in f)]; used = sorted({i for f in fs for i in f}); m = {v: k for k, v in enumerate(used)}
    return co[used].copy(), [tuple(m[i] for i in f) for f in fs], np.array(used)
def loops(faces):
    e = {}
    for f in faces:
        for a, b in zip(f, f[1:] + f[:1]): e[(a, b)] = 1
    nx = {b: a for a, b in e if (b, a) not in e}; out = []
    while nx:
        s0 = next(iter(nx)); l = [s0]; c = nx.pop(s0)
        while c != s0 and c in nx: l.append(c); c = nx.pop(c)
        out.append(l)
    return out
def smooth(co, faces, it, fix=None):
    nb = [set() for _ in co]
    for f in faces:
        for a, b in zip(f, f[1:] + f[:1]): nb[a].add(b); nb[b].add(a)
    nb = [list(x) for x in nb]; free = np.ones(len(co), bool) if fix is None else ~fix
    for _ in range(it): av = np.array([co[x].mean(0) if x else co[i] for i, x in enumerate(nb)]); co[free] += (av - co)[free] * .5
    return co
def mesh_ob(name, co, faces):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in co], [], faces); me.polygons.foreach_set('use_smooth', [True] * len(faces)); me.update(); ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob); return ob
def normals(ob, ev=False):
    me = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).data if ev else ob.data; a = np.zeros(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('normal', a); return a.reshape(-1, 3).astype(float)
def arm_param(co, h, c):
    """0 shoulder, 1 elbow, 2 wrist; plus the closest point on the arm axis and distance."""
    a, b, d = (np.array(h[n + c]) for n in ('upperarm_', 'lowerarm_', 'hand_')); best = None
    for k, (p, q) in enumerate(((a, b), (b, d))):
        t = ((co - p) @ (q - p)) / ((q - p) @ (q - p)); tc = np.clip(t, 0 if k else -.5, 1.4 if k else 1); ax = p + tc[:, None] * (q - p); ds = np.linalg.norm(co - ax, axis=1)
        best = (k + tc, ax, ds) if best is None else tuple(np.where((ds < best[2])[:, None] if x.ndim > 1 else ds < best[2], x, y) for x, y in zip((k + tc, ax, ds), best))
    return best
def tailor(b, g, h, o):
    """Coat (torso + sleeves + skirt in one surface) and trousers, in the rest pose."""
    co = coords(b); faces = [tuple(p.vertices) for p in b.data.polygons]; tg = g['helper-tights'] > 0; hz = h['thigh_l'].z
    neck = np.array(h['neck_01']); wl, wr = arm_param(co, h, 'l'), arm_param(co, h, 'r'); ap = np.where(co[:, 0] > 0, wl[0], wr[0]); isarm = (np.abs(co[:, 0]) > h['upperarm_l'].x + .01) & (np.where(co[:, 0] > 0, wl[2], wr[2]) < .13) & (co[:, 2] > .8)
    keep = tg & (co[:, 2] > hz - .02) & ~(isarm & (ap > o['slv'])) & (np.linalg.norm((co - neck) * (1, 1, 1.15), axis=1) > .082) & (co[:, 2] < neck[2] + .06)
    c, f, src = submesh(co, faces, keep); ob = mesh_ob('tmp', c, f); n = normals(ob); bpy.data.objects.remove(ob)
    A = ap[src]; arm = isarm[src]; ax = np.where((c[:, 0] > 0)[:, None], wl[1][src], wr[1][src]); z = c[:, 2]; waist = h['spine_01'].z + .03
    d = np.where(arm, .012, .012 + .022 * np.exp(-((z - waist - .11) / .09) ** 2) + .012 * (z < waist)); c = c + n * d[:, None]
    t = np.clip((A - .25) / (o['slv'] - .25), 0, 1); r = c - ax; L = np.linalg.norm(r, axis=1) + 1e-6; want = .058 + (o['wide'] - .058) * t ** 1.6; k = np.where(arm & (A > .25), np.maximum(want / L, 1), 1)
    c = np.where((arm & (A > .25))[:, None], ax + r * k[:, None], c)
    if o['wide'] > .12: c[:, 2] -= np.where(arm, .5 * o['wide'] * t ** 2, 0)
    c = smooth(c, f, 2); ls = loops(f); bot = min(ls, key=lambda l: c[l][:, 2].mean() + (0 if len(l) > 20 else 9)); cen = c[bot].mean(0); cen[0] = 0
    ang = np.arctan2(-(c[bot][:, 1] - cen[1]), c[bot][:, 0]); k0 = int(np.argmin(np.abs(ang))); bot = bot[k0:] + bot[:k0]; ang = np.unwrap(np.roll(ang, -k0)); ang = np.linspace(ang[0], ang[0] + math.copysign(math.tau, ang[-1] - ang[0]), len(bot), endpoint=False) * .6 + ang * .4; c = list(c); prev = bot; steps = max(3, round(o['len'] / .035)); top = np.array([c[i] for i in bot]); z0 = top[:, 2].min()
    have = {(a, b_) for q in f for a, b_ in zip(q, q[1:] + q[:1])}; flip = (bot[0], bot[1]) in have
    sl = {int(np.argmin(np.abs(np.angle(np.exp(1j * (ang - q)))))) for q in (0, math.pi)} if o.get('slit') else set(); dup = {}
    for s in range(1, steps + 1):
        q = s / steps; dn = q * o['len']; e = np.stack([np.cos(ang) * (.185 + .24 * dn), cen[1] - np.sin(ang) * (.145 + .20 * dn), np.full(len(ang), z0 - dn)], 1); w = min(1, q * 2.2); xy = top * (1 - w) + e * w; xy[:, 2] = e[:, 2]
        row = list(range(len(c), len(c) + len(bot))); c += list(xy); drow = {}
        if s > 1:
            for i in sl: drow[i] = len(c); c.append(xy[i] + (0, .012, 0))
        for i in range(len(bot)):
            j = (i + 1) % len(bot); a0 = dup.get(i, prev[i]); a1 = drow.get(i, row[i]); f.append((a0, a1, row[j], prev[j]) if flip else (prev[j], row[j], a1, a0))
        prev, dup = row, drow
    c = np.array(c); fn = f
    ob = mesh_ob('coat', c, fn); e2 = [e for q in fn for e in zip(q, q[1:] + q[:1])]; assert len(set(e2)) == len(e2), 'coat winding is inconsistent'
    # trousers
    lo = {'wrap': .11, 'long': .10, 'bare': .36}[o['leg']]; keep = tg & (co[:, 2] < waist + .05) & (co[:, 2] > lo) & ~isarm; c2, f2, s2 = submesh(co, faces, keep); tb = mesh_ob('trouser', c2, f2); n2 = normals(tb); z = c2[:, 2]
    if o['leg'] == 'wrap': d = np.where(z < .36, .010, .020 + .042 * np.exp(-((z - .48) / .10) ** 2) + .022 * (z < .8))
    elif o['leg'] == 'bare': d = .016 + .03 * np.clip((.7 - z) / .3, 0, 1)
    else: d = .014 + .022 * np.clip((.75 - z) / .3, 0, 1)
    side = np.abs(c2[:, 0]); d = d * np.clip((side - .015) / .04, .15, 1); c2 = smooth(c2 + n2 * d[:, None], f2, 1); tb.data.vertices.foreach_set('co', c2.ravel()); tb.data.update()
    for x in (ob, tb):
        m = x.modifiers.new('s', 'SUBSURF'); m.levels = 1; m.subdivision_type = 'CATMULL_CLARK'; bpy.context.view_layer.objects.active = x; bpy.ops.object.modifier_apply(modifier='s')
    return ob, tb, waist
def weights_from(b, ob, arm, bones):
    """Skin weights from the nearest body vertices."""
    from mathutils.kdtree import KDTree
    co = coords(b); g = groups(b); W = np.stack([g[n] if n in g else np.zeros(len(co), np.float32) for n in bones], 1); ok = np.where(W.sum(1) > .5)[0]; kd = KDTree(len(ok))
    for i in ok: kd.insert(co[i], int(i))
    kd.balance(); out = np.zeros((len(ob.data.vertices), len(bones)), np.float32)
    for v in ob.data.vertices:
        r = kd.find_n(v.co, 6); w = np.array([1 / (x[2] + .004) ** 2 for x in r]); out[v.index] = (W[[x[1] for x in r]] * w[:, None]).sum(0) / w.sum()
    for k, n in enumerate(bones):
        idx = np.where(out[:, k] > .01)[0]
        if len(idx):
            vg = ob.vertex_groups.new(name=n)
            for i in idx: vg.add([int(i)], float(out[i, k]), 'REPLACE')
    m = ob.modifiers.new('arm', 'ARMATURE'); m.object = arm; m.use_deform_preserve_volume = True
def relax(ob, it=3, c=None):
    """Draped positions with solver jitter ironed out (edge-average, keeps folds wider than a few cm)."""
    c = coords(ob, True) if c is None else c; e = np.array([x.vertices[:] for x in ob.data.edges]); n = np.zeros(len(c)); np.add.at(n, e.ravel(), 1)
    for k in range(it * 2): a = np.zeros_like(c); np.add.at(a, e[:, 0], c[e[:, 1]]); np.add.at(a, e[:, 1], c[e[:, 0]]); c = c + (a / n[:, None] - c) * (.55 if k % 2 == 0 else -.42)
    return c
def pin(ob, w):
    vg = ob.vertex_groups.new(name='pin')
    for i in np.where(w > .001)[0]: vg.add([int(i)], float(min(1, w[i])), 'REPLACE')
def cloth(ob, end, bend=.4, mass=.25, selfc=False):
    m = ob.modifiers.new('cloth', 'CLOTH'); s = m.settings; s.quality = 7; s.mass = mass; s.tension_stiffness = s.compression_stiffness = 18; s.shear_stiffness = 6; s.bending_stiffness = bend; s.tension_damping = s.compression_damping = 8; s.air_damping = 1.5; s.vertex_group_mass = 'pin'; s.pin_stiffness = 1
    c = m.collision_settings; c.collision_quality = 3; c.distance_min = .005; c.use_self_collision = selfc; c.self_distance_min = .004; m.point_cache.frame_start = 1; m.point_cache.frame_end = end
def collide(ob, th=.004):
    m = ob.modifiers.new('col', 'COLLISION'); ob.collision.thickness_outer = th; ob.collision.thickness_inner = .02; ob.collision.cloth_friction = 8

# ------------------------------------------------------------------ pieces attached to the draped cloth
def outline(q, n, grow):
    from mathutils.geometry import convex_hull_2d
    H = q[convex_hull_2d([Vector(x) for x in q])]; H = np.vstack([H, H[:1]]); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(H, axis=0), axis=1))]; t = np.linspace(0, L[-1], n, endpoint=False); o = np.stack([np.interp(t, L, H[:, k]) for k in (0, 1)], 1)
    if np.cross(np.r_[o[1] - o[0], 0], np.r_[o[2] - o[1], 0])[2] < 0: o = o[::-1]
    c = o.mean(0); return o + (o - c) / np.linalg.norm(o - c, axis=1)[:, None] * grow
class Bind:
    """Remembers points relative to a rest surface so they can follow the draped one."""
    def __init__(s, ob): me = ob.data; me.calc_loop_triangles(); s.tri = np.array([t.vertices[:] for t in me.loop_triangles]); s.co = coords(ob); s.bvh = BVHTree.FromPolygons([Vector(p) for p in s.co], [tuple(map(int, t)) for t in s.tri])
    def bind(s, pts):
        out = []
        for p in pts:
            loc, n, i, _ = s.bvh.find_nearest(Vector(p)); a, b, c = s.co[s.tri[i]]; v0, v1, v2 = b - a, c - a, np.array(loc) - a; d00, d01, d11, d20, d21 = v0 @ v0, v0 @ v1, v1 @ v1, v2 @ v0, v2 @ v1; D = d00 * d11 - d01 * d01 + 1e-14
            v, w = (d11 * d20 - d01 * d21) / D, (d00 * d21 - d01 * d20) / D; out.append((i, 1 - v - w, v, w, (np.array(p) - np.array(loc)) @ np.array(n)))
        return out
    def at(s, bound, co, lift=0):
        out, ns = [], []
        for i, u, v, w, d in bound: a, b, c = co[s.tri[i]]; n = np.cross(b - a, c - a); n /= np.linalg.norm(n) + 1e-9; out.append(a * u + b * v + c * w + n * (d + lift)); ns.append(n)
        return np.array(out), np.array(ns)
class Part:
    """Extra geometry that is rebuilt for every sampled frame with identical topology."""
    def __init__(s): s.v, s.f, s.z, s.c = [], [], [], []
    def add(s, v, f, zone, col):
        o = len(s.v); s.v += [tuple(p) for p in v]; s.f += [tuple(i + o for i in q) for q in f]; s.z += [ZONE[zone]] * len(v); s.c += [col] * len(v) if not isinstance(col, list) else col
    def ribbon(s, P, N, w, th, zone, col, closed=False, seg=2):
        """Flat band along P lying on a surface with normals N."""
        P, N = np.array(P), np.array(N); n = len(P); T = np.roll(P, -1, 0) - np.roll(P, 1, 0)
        if not closed: T[0] = P[1] - P[0]; T[-1] = P[-1] - P[-2]
        S = np.cross(N, T); S /= np.linalg.norm(S, axis=1)[:, None] + 1e-9; w = np.broadcast_to(np.asarray(w, float), (n,))[:, None]; prof = [(-.5, 0), (-.5, .8), (-.2, 1), (.2, 1), (.5, .8), (.5, 0)]; k = len(prof)
        v = np.stack([P + S * w * a + N * th * b for a, b in prof], 1).reshape(-1, 3); f = [(i * k + j, ((i + 1) % n) * k + j, ((i + 1) % n) * k + j + 1, i * k + j + 1) for i in range(n if closed else n - 1) for j in range(k - 1)]
        if not closed: f += [tuple(range(k))[::-1], tuple(range((n - 1) * k, n * k))]
        s.add(v, f, zone, col)
    def tube(s, P, r, zone, col, n=6):
        P = np.array(P, float); r = np.broadcast_to(np.asarray(r, float), (len(P),)); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9; ref = np.array([0, 0, 1.0]) if abs(T[0][2]) < .8 else np.array([1.0, 0, 0]); v = []
        for p, t, q in zip(P, T, r): a = np.cross(t, ref); a /= np.linalg.norm(a) + 1e-9; c = np.cross(t, a); v += [p + (a * math.cos(j / n * math.tau) + c * math.sin(j / n * math.tau)) * q for j in range(n)]
        s.add(v, [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(P) - 1) for j in range(n)] + [tuple(range(n))[::-1], tuple(range((len(P) - 1) * n, len(P) * n))], zone, col)
    def ball(s, c, r, zone, col, n=8, m=6):
        c = np.array(c); r = np.array(r) * np.ones(3); v = [c + r * (math.sin(i / m * math.pi) * math.cos(j / n * math.tau), math.sin(i / m * math.pi) * math.sin(j / n * math.tau), math.cos(i / m * math.pi)) for i in range(m + 1) for j in range(n)]
        s.add(v, [(i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n) for i in range(m) for j in range(n)], zone, col)
def sample_curve(pts, n):
    pts = np.array(pts, float); t = np.linspace(0, len(pts) - 1, n); out = []
    for x in t:
        i = min(int(x), len(pts) - 2); f = x - i; p = [pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(len(pts) - 1, i + 2)]]
        out.append(.5 * (2 * p[1] + (p[2] - p[0]) * f + (2 * p[0] - 5 * p[1] + 4 * p[2] - p[3]) * f * f + (3 * p[1] - 3 * p[2] + p[0] - p[3] * -1) * 0 * f ** 3 + (-p[0] + 3 * p[1] - 3 * p[2] + p[3]) * f ** 3))
    return np.array(out)

def dress(name):
    """Build, pose and drape one figure. name = outfit + '_' + pose."""
    t0 = time.time(); kit, pn = name.split('_'); o = OUTFITS[kit]; keys = POSES[pn]; random.seed(name); np.random.seed(abs(hash(name)) % 999)
    bpy.ops.wm.read_homefile(use_empty=True); sc = bpy.context.scene
    build = dict(w=(.72, .38), v=(.8, .33), k=(.6, .5), r=(.45, .62), b=(.45, .52))[kit]; b, H = make_body(muscle=build[0], weight=build[1], age=.55)
    arm = H.add_builtin_rig(b, 'game_engine'); arm.matrix_world = Matrix(); bpy.context.view_layer.update(); g = groups(b); rig = Rig(arm); h = rig.h; bones = [x.name for x in arm.data.bones]
    for m in b.modifiers: m.use_deform_preserve_volume = True if m.type == 'ARMATURE' else None
    coat, trou, waist = tailor(b, g, h, o); weights_from(b, trou, arm, bones); weights_from(b, coat, arm, bones)
    cyc = len(keys) > 2; rest = pose(L=tuple(h['hand_l'] * Vector((1, -1, 1))), R=tuple(h['hand_r'] * Vector((1, -1, 1))), c=(0, 0), fL=(h['foot_l'].x, -h['foot_l'].y, 0, 0), fR=(h['foot_r'].x, -h['foot_r'].y, 0, 0))
    full = [keys[0]] + ([{**keys[0], **k} for k in keys[1:]] if not cyc else keys[1:]); D = [rig.solve(k) for k in full]
    ident = {n: Matrix() for n in bones}; rig.key(ident, 1); T0 = 22; samples = []
    if cyc:
        st = 4; n = len(D); rig.key(D[0], T0)
        for i in range(1, 2 * n + 1): rig.key(D[i % n], T0 + i * st)
        samples = [T0 + (n + i) * st for i in range(n)]; end = samples[-1]
    else:
        rig.key(D[0], T0); rig.key(D[0], T0 + 26); rig.key(D[1], T0 + 40); samples = [T0 + 26, T0 + 60]; end = samples[-1]
    # collider: the body without helper geometry
    body = b.copy(); body.data = b.data.copy(); bpy.context.collection.objects.link(body); vg = body.vertex_groups['body']; mm = body.modifiers.new('m', 'MASK'); mm.vertex_group = 'body'; collide(body)
    cz, tz = coords(coat), coords(trou); neck = np.array(h['neck_01']); top = np.clip((cz[:, 2] - (h['clavicle_l'].z - .035)) / .05, 0, 1) * (np.abs(cz[:, 0]) < .17); belt = np.exp(-((cz[:, 2] - waist) / .022) ** 2) * (np.abs(cz[:, 0]) < .3)
    pin(coat, np.clip(np.maximum(top, np.where(belt > .3, 1, belt)), 0, 1)); low = {'wrap': np.clip((.40 - tz[:, 2]) / .05, 0, 1), 'long': 0 * tz[:, 2], 'bare': 0 * tz[:, 2]}[o['leg']]; pin(trou, np.maximum(np.clip((tz[:, 2] - waist + .05) / .04, 0, 1), low))
    cloth(trou, end); collide(trou, .003); cloth(coat, end, .25 if o.get('robe') else .35)
    S = []
    for f in range(1, end + 1):
        sc.frame_set(f)
        if f in samples: S.append(dict(coat=relax(coat), trou=relax(trou), body=skin(b, arm, D, samples.index(f)), D=D[samples.index(f) % len(D)]))
    data = finish(name, o, b, g, h, coat, trou, waist, S); OUT.mkdir(parents=True, exist_ok=True); np.savez_compressed(OUT / (name + '.npz'), **data)
    print('FIG', name, 'tris', len(data['tri']), 'verts', data['pos'].shape, round(time.time() - t0, 1), 's', flush=True)
    return data
def skin(b, arm, D, i):
    ob = [m for m in b.modifiers if m.type == 'ARMATURE']; return coords(b, True)

def even(x):
    x = np.array(x, float)
    for _ in range(3): x[1:-1] = (x[:-2] + 2 * x[1:-1] + x[2:]) / 4
    return x

def finish(name, o, b, g, h, coat, trou, waist, S):
    """Join cloth, visible skin and accessories into one mesh with N position frames."""
    faces = [tuple(p.vertices) for p in b.data.polygons]; rest = coords(b); isb = g['body'] > 0; wl, wr = arm_param(rest, h, 'l'), arm_param(rest, h, 'r'); ap = np.where(rest[:, 0] > 0, wl[0], wr[0]); isarm = (np.abs(rest[:, 0]) > h['upperarm_l'].x + .01) & (np.where(rest[:, 0] > 0, wl[2], wr[2]) < .2) & (rest[:, 2] > .75)
    lo = {'wrap': .0, 'long': .0, 'bare': .42}[o['leg']]; keep = isb & ((isarm & (ap > max(.12, o['slv'] - 1.05))) | ((rest[:, 2] < (.42 if o['leg'] == 'bare' else .14)) & ~isarm)) & ~(g['helper-genital'] > 0)
    chest = isb & (rest[:, 2] > h['spine_03'].z + (-.05 if o.get('open') else .06)) & (rest[:, 2] < h['neck_01'].z + .045) & (np.abs(rest[:, 0]) < .12) & (rest[:, 1] < h['neck_01'].y + .09); keep |= chest
    sock = np.zeros(len(rest), bool)
    if o['shoe'] in ('cloth', 'boot'): keep &= ~((rest[:, 2] < .20) & ~isarm); sock = isb & (rest[:, 2] < .22) & (rest[:, 2] > .055) & ~isarm; keep |= sock
    _, bf, bs = submesh(rest, faces, keep)
    # shoes grow from the foot itself
    foot = isb & (rest[:, 2] < (.30 if o['shoe'] == 'boot' else .085)) & ~isarm; tg = (g['helper-tights'] > 0) & (rest[:, 2] < (.33 if o['shoe'] == 'boot' else .10)) & ~isarm; fc, ff, fs = submesh(rest, faces, tg); shoe = mesh_ob('shoe', fc, ff); fn = normals(shoe)
    cb, tb = Bind(coat), Bind(trou); cr, tr = cb.co, tb.co; front = lambda x, z: (x, -.6, z)
    def on(bvh, x, z, back=False):  # ray onto the garment from the front (or back)
        r = bvh.ray_cast(Vector((x, .8 if back else -.8, z)), Vector((0, -1 if back else 1, 0)), 1.6); return np.array(r[0]) if r[0] is not None else np.array(bvh.find_nearest(Vector((x, .2 if back else -.2, z)))[0])
    nz = h['neck_01'].z; op = .045 if o.get('open') else .0
    nl = max((cr[l] for l in loops([tuple(p.vertices) for p in coat.data.polygons]) if len(l) > 12), key=lambda q: q[:, 2].mean() - 3 * abs(q[:, 0].mean())); nc = nl.mean(0)
    def band(sg, full):  # crossed collar: from the nape over the shoulder down to the opposite side of the belt
        P = []
        for a in (-.12, .3, .7, 1.1, 1.5, 1.95, 2.35):  # follow the neckline itself, a finger's width below its edge
            d = np.array([sg * math.sin(a), math.cos(a)]); e = nl[np.argmax((nl[:, :2] - nc[:2]) @ d / np.linalg.norm(nl[:, :2] - nc[:2], axis=1))]; P.append(np.array(cb.bvh.find_nearest(Vector((e[0] + d[0] * .014, e[1] + d[1] * .014, e[2] - .008)))[0]))
        for x, z in ((.036, -.10), (.0, -.17), (-.05, -.26), (-.105, waist - nz + .004))[:4 if full or o.get('open') else 3]: P.append(on(cb.bvh, sg * (x + op * (1 - abs(z + .12) * 3)), nz + z))
        q = sample_curve(P, 40); return cb.bind([np.array(cb.bvh.find_nearest(Vector(p))[0]) for p in q])
    bands = [band(-1, False), band(1, True)] if not (o.get('robe') and name[0] == 'r') else []
    if not bands:  # round collar of the scholar's robe
        q = [np.array(cb.bvh.find_nearest(Vector((.078 * math.cos(a), h['neck_01'].y + .004 - .078 * math.sin(a) * -1, nz + .015 + .028 * math.sin(a))))[0]) for a in np.linspace(0, math.tau, 40, endpoint=False)]; ring = cb.bind(q)
    ang = np.linspace(0, math.tau, 56, endpoint=False); belt = cb.bind([np.array(cb.bvh.ray_cast(Vector((0, .02, waist)), Vector((math.cos(a), -math.sin(a), 0)))[0] or (0, 0, waist)) for a in ang])
    cl = [[i for i in l] for l in loops([tuple(p.vertices) for p in coat.data.polygons])]; hems = [l for l in cl if len(l) > 24]
    wraps = {}
    if o['leg'] == 'wrap':
        for sg in (1, -1):
            kx = np.array(h['calf_l' if sg > 0 else 'calf_r']); an = np.array(h['foot_l' if sg > 0 else 'foot_r']); P = []
            for t in np.linspace(0, 1, 190): c = kx + (an - kx) * (.27 + .69 * t); a = t * math.tau * 8.5; r = tb.bvh.ray_cast(Vector(c) + Vector((math.cos(a), math.sin(a), 0)) * .16, Vector((-math.cos(a), -math.sin(a), 0)), .2); P.append(np.array(r[0]) if r[0] is not None else c)
            wraps[sg] = tb.bind(P)
    frames = []
    for s in S:
        c, t, bd = s['coat'], s['trou'], s['body']; p = Part(); D = s['D']; mv = lambda n, x: np.array(D[n] @ Vector(x))
        for k, bb in enumerate(bands): P, N = cb.at(bb, c, .004 + .004 * k); P, N = even(P), even(N); N = N / np.linalg.norm(N, axis=1)[:, None]; p.ribbon(P, N, .042, .006, 'trim', (.8, .8, .8)); 
        if not bands: P, N = cb.at(ring, c, .001); p.ribbon(P, N, .02, .008, 'coat', (1, 1, 1), closed=True)
        P, N = cb.at(belt, c, .001); P[:, 2] = P[:, 2] * .6 + np.roll(P[:, 2], 1) * .2 + np.roll(P[:, 2], -1) * .2; dn = np.array([0, 0, -1.0]); fr = 14  # index of the front
        if o['belt'] == 'rope':
            for q in (-.009, .009): p.tube(np.vstack([P, P[:1]]) + N[[*range(len(N)), 0]] * .006 + (0, 0, q), .0075, 'belt', (.52, .42, .28), 6)
        else: p.ribbon(P, N, .05 if o['belt'] == 'cloth' else .032, .007, 'belt', (.35, .3, .28) if o['belt'] == 'cloth' else (.12, .08, .06), closed=True)
        k0 = P[fr] + N[fr] * .016
        if o['belt'] != 'leather':  # knot and hanging ends
            p.ball(k0, (.022, .015, .02), 'belt', (.42, .35, .28)); 
            for q in (-1, 1): lp = [k0, k0 + (q * .035, -.012, .012), k0 + (q * .05, -.008, -.012), k0 + (q * .02, -.004, -.008)]; p.tube(sample_curve(lp, 10), .008, 'belt', (.42, .35, .28)); base = P[(fr - q) % 56]; e = [k0 + N[fr] * .002, *[cb.bvh and k0 + N[fr] * (.012 + .02 * j / 5) + dn * .045 * j + np.array([q * .010 * j, 0, 0]) for j in range(1, 6)]]; p.ribbon(sample_curve(e, 12), np.tile(N[fr], (12, 1)), .022 if o['belt'] == 'cloth' else .01, .004, 'belt', (.4, .33, .27))
        else: p.ball(k0, (.02, .006, .018), 'belt', (.75, .62, .35)); [p.ball(P[i] + N[i] * .008, (.008, .008, .009), 'belt', (.75, .62, .35), 6, 4) for i in range(2, 56, 6) if abs(i - fr) > 3]
        for l in hems:  # turned hem, a thin roll along every open edge
            e = c[l]; p.tube(np.vstack([e, e[:1]]), .0035, 'coat', (.8, .8, .8), 4)
        for sg, bb in wraps.items(): P, N = tb.at(bb, t, .003); p.ribbon(P, N, .042, .004, 'under', (.72, .66, .55))
        # feet
        for sg, c_ in ((1, 'l'), (-1, 'r')):
            sel = np.where(fc[:, 0] * sg > 0)[0]
        w_ = o['shoe']; body_shoe = bd[fs]; ob = shoe; ob.data.vertices.foreach_set('co', body_shoe.ravel()); ob.data.update(); nn = normals(ob)
        if w_ != 'sandal':
            th = .005 + .006 * (w_ == 'boot') * np.clip((fc[:, 2] - .08) / .1, 0, 1); p.add(body_shoe + nn * np.reshape(th, (-1, 1)), ff, 'shoe', (.1, .09, .085) if w_ == 'boot' else (.2, .18, .17))
        for sg, c_ in ((1, 'l'), (-1, 'r')):  # sole outline from the rest foot, moved with the foot bones
            sel = isb & (rest[:, 2] < .05) & (rest[:, 0] * sg > 0); q = rest[sel][:, :2]; ce = q.mean(0); ol = outline(q, 28, .004); toe = h['ball_' + c_].y; vv = []
            for zz, gr in ((-.012, .97), (.002, 1.02), (.008, 1.0)):
                for x in ol.mean(0) + (ol - ol.mean(0)) * gr: bn = 'ball_' if x[1] < toe else 'foot_'; vv.append(mv(bn + c_, (x[0], x[1], zz)))
            n = 28; p.add(vv, [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(2) for j in range(n)] + [tuple(range(n))[::-1], tuple(range(2 * n, 3 * n))], 'straw' if w_ == 'sandal' else 'trim', (.62, .5, .3) if w_ == 'sandal' else (.75, .72, .66))
            if w_ == 'sandal':
                an = h['foot_' + c_]; bl = h['ball_' + c_]
                def arch(y, zt, wd): return [mv(('ball_' if y < toe else 'foot_') + c_, (bl.x * .5 + an.x * .5 + math.cos(a) * wd, y, .0 + math.sin(a) * zt)) for a in np.linspace(0, math.pi, 13)]
                for y, zt, wd in ((toe + .012, .043, .05), (toe + .045, .056, .045), (toe + .080, .076, .041)): p.tube(arch(y, zt, wd), .0045, 'straw', (.66, .54, .33), 5)
                p.tube([mv('foot_' + c_, (an.x + math.cos(a) * .042, an.y + .012 + math.sin(a) * .052, .085)) for a in np.linspace(0, math.tau, 16)], .0045, 'straw', (.66, .54, .33), 5)
        frames.append((c, t, bd[bs], p))
    c, t, _, p = frames[0]; pos = np.stack([np.vstack([a, d, e, np.array(q.v)]) for a, d, e, q in frames]); nC, nT, nB = len(c), len(t), len(bs); zone = np.concatenate([np.full(nC, 0), np.full(nT, 1), np.where(sock[bs], 7, 2), np.array(p.z)])
    col = np.ones((pos.shape[1], 3)); col[nC + nT:nC + nT + nB] = (1, 1, 1); col[nC + nT + nB:] = np.array(p.c); f = [tuple(q.vertices) for q in coat.data.polygons] + [tuple(i + nC for i in q.vertices) for q in trou.data.polygons] + [tuple(i + nC + nT for i in q) for q in bf] + [tuple(i + nC + nT + nB for i in q) for q in p.f]
    tri = np.array([(q[0], q[i], q[i + 1]) for q in f for i in range(1, len(q) - 1)], np.int32); restp = np.vstack([cr, tr, rest[bs], np.array(p.v)])
    hd = [np.array(s['D']['head'] @ Matrix.Translation(h['head'])) for s in S]
    tips = [np.array([s['D']['hand_l'] @ (h['middle_01_l']), s['D']['hand_r'] @ (h['middle_01_r'])]) for s in S]
    return dict(pos=pos.astype(np.float32), rest=restp.astype(np.float32), tri=tri, zone=zone.astype(np.uint8), col=col.astype(np.float32), head=np.array(hd, np.float32), grip=np.array(tips, np.float32), neck=np.array(h['head'], np.float32))

def preview(names, path):
    bpy.ops.wm.read_homefile(use_empty=True); sc = bpy.context.scene; C = [(.62, .52, .38), (.75, .7, .6), (.55, .33, .22), (.45, .36, .3), (1, 1, 1), (1, 1, 1), (1, 1, 1), (.8, .76, .68)]
    for k, n in enumerate(names):
        d = np.load(OUT / (n + '.npz')); 
        for j, fr in enumerate((0, len(d['pos']) // 2)):
            ob = mesh_ob(n, d['pos'][fr] + (k * 1.15 - (len(names) - 1) * .575, 0, -j * 0), [tuple(map(int, t)) for t in d['tri']]) if j == 0 else mesh_ob(n + 'b', (d['pos'][fr] * (-1, -1, 1) if 0 else d['pos'][fr] @ np.array([[-.5, .866, 0], [-.866, -.5, 0], [0, 0, 1]])) + (k * 1.15 - (len(names) - 1) * .575, 0, -2.1), [tuple(map(int, t)) for t in d['tri']])
            a = ob.data.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); q = np.array(C)[d['zone']] * d['col']; a.data.foreach_set('color', np.column_stack([q, np.ones(len(q))]).ravel().astype(np.float32)); m = bpy.data.materials.new('m'); m.use_nodes = True; nt = m.node_tree; x = nt.nodes.new('ShaderNodeVertexColor'); x.layer_name = 'c'; bs = nt.nodes.get('Principled BSDF') or nt.nodes.new('ShaderNodeBsdfPrincipled'); nt.links.new(x.outputs[0], bs.inputs['Base Color']); bs.inputs['Roughness'].default_value = .85
            if not any(l.to_node.type == 'OUTPUT_MATERIAL' for l in nt.links): out = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(bs.outputs[0], out.inputs[0])
            ob.data.materials.append(m)
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); co.location = (0, -12, -.2); co.rotation_euler = (math.pi / 2, 0, 0); cam.type = 'ORTHO'; cam.ortho_scale = max(4.3, len(names) * 1.2); sc.camera = co
    s = bpy.data.lights.new('s', 'SUN'); s.energy = 3.5; s.angle = .05; so = bpy.data.objects.new('s', s); so.rotation_euler = (.85, .1, -.7); sc.collection.objects.link(so); w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value = (.6, .7, .85, 1); bg.inputs[1].default_value = .7
    if not any(l.to_node.type == 'OUTPUT_WORLD' for l in w.node_tree.links): out = w.node_tree.nodes.new('ShaderNodeOutputWorld'); w.node_tree.links.new(bg.outputs[0], out.inputs[0])
    gpu(); sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'Standard'
    sc.render.resolution_x = min(2400, 420 * max(4, len(names))); sc.render.resolution_y = int(sc.render.resolution_x * 4.2 / cam.ortho_scale); sc.render.image_settings.file_format = 'JPEG'; sc.render.filepath = path; bpy.ops.render.render(write_still=True)
def gpu():
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices(); [setattr(d, 'use', True) for d in p.devices]; bpy.context.scene.cycles.device = 'GPU'
if __name__ == '__main__' and '--' in sys.argv:
    a = sys.argv[sys.argv.index('--') + 1:]; names = a[0].split(',')
    if len(a) < 3: [dress(n) for n in names]
    if len(a) > 1: preview(names, a[1])
