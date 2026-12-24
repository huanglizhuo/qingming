"""Static hero figures for the Rainbow Bridge: Rocketbox (MIT) heads, arms and hands, motion-captured poses, simulated Song clothing.

Run:  tools/bl.sh tools/hero.py -- NAME
Writes data/hero/NAME.blend; the people are described in cast.py. Axes: x = figure's left, -y = forward, z = up, metres.
"""
import bpy, bmesh, math, os, sys, pathlib, random, time
import numpy as np
from mathutils import Vector, Matrix, Quaternion
from mathutils.bvhtree import BVHTree
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from human import Rig, Bind, Part, ZONE, coords, normals, mesh_ob, weights_from, pin, cloth, collide, relax, sample_curve, make_body, groups, outline, loops
ROOT = pathlib.Path(__file__).resolve().parent.parent; RB = ROOT / 'source/models/rocketbox'; OUT = ROOT / 'data/hero'
V = Vector; B = 'Bip01 '; NAME = sys.argv[-1]; rng = np.random.default_rng(11); random.seed(5)
from cast import CAST
C = CAST[NAME]; KIND, POSE = C['kind'], C['pose']; ROBE = KIND == 'robe'; t0 = time.time(); log = lambda *a: print('HERO', NAME, round(time.time() - t0, 1), *a, flush=True)

# ------------------------------------------------------------------ load
bpy.ops.wm.read_homefile(use_empty=True); sc = bpy.context.scene
def fbx(p):
    old = set(bpy.data.objects); bpy.ops.import_scene.fbx(filepath=str(p)); new = [o for o in bpy.data.objects if o not in old]
    return next(o for o in new if o.type == 'ARMATURE'), next((o for o in new if o.type == 'MESH'), None)
def rest_rot(a): return {b.name: (a.matrix_world @ b.matrix_local).to_quaternion() for b in a.data.bones}
def load_avatar(n):
    a, m = fbx(RB / n / (n + '.fbx')); a.animation_data_clear(); [setattr(b, 'name', b.name.replace('Bip02', 'Bip01')) for b in a.data.bones]; q = rest_rot(a)
    for o in (a, m): o.hide_set(False); o.select_set(True)
    bpy.context.view_layer.objects.active = a; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); return a, m, q
arm, body, Q0 = load_avatar('Male_Adult_09')
def mocap(n, f):
    a, _ = fbx(RB / 'anim' / (n + '.fbx')); sc.frame_set(f); w = {b.name: (a.matrix_world @ b.matrix) for b in a.pose.bones}; q = {k: (w[k].to_quaternion() @ Q0[k].inverted()) for k in Q0 if k in w}; p = w[B + 'Pelvis'].translation.copy(); bpy.data.objects.remove(a); return q, p
R0, pel = mocap(*C['base']); GR, _ = mocap('m_umbrella_idle_01', 600); rig = Rig(arm); h = rig.h; par = {b.name: (b.parent.name if b.parent else None) for b in arm.data.bones}; order = [b.name for b in arm.data.bones]
fwd = R0[B + 'Pelvis'] @ V((0, -1, 0)); yaw = Quaternion((0, 0, 1), -math.atan2(fwd.x, -fwd.y)); R0 = {k: yaw @ q for k, q in R0.items()}
FING = lambda s: [f'{B}{s} Finger{i}{j}' for i in range(5) for j in ('', '1', '2')]
mir = lambda q: Quaternion((q.w, q.x, -q.y, -q.z)); rx = lambda a: Quaternion((1, 0, 0), a); ry = lambda a: Quaternion((0, 1, 0), a); rz = lambda a: Quaternion((0, 0, 1), a)
def relf(R, s): return {n: R[par[n]].inverted() @ R[n] for n in FING(s) if n in R}
curl = lambda s: sum(relf(GR, s)[f'{B}{s} Finger{i}1'].angle for i in range(1, 5)); gs = max('LR', key=curl); FIST = relf(GR, gs); FIST = {k[len(B) + 2:]: (q if gs == 'R' else mir(q)) for k, q in FIST.items()}; log('fist from', gs, round(curl(gs), 2))

# ------------------------------------------------------------------ pose
class Pose:
    def __init__(s, R, shift=(0, 0, 0)): s.R = dict(R); s.shift = V(shift); s.off = {}; s.fk()
    def fk(s):
        s.H = {}
        for n in order:
            p = par[n]; s.R.setdefault(n, s.R[p] if p else Quaternion()); s.H[n] = h[n] + s.shift if p is None or n == B + 'Pelvis' else s.H[p] + s.R[p] @ (h[n] - h[p] + s.off.get(n, V()))
    def add(s, n, q):  # turn a bone and everything below it
        def go(m): s.R[m] = q @ s.R[m]; [go(c.name) for c in arm.data.bones[m].children]
        go(n); s.fk()
    def pt(s, n, p): return s.H[n] + s.R[n] @ (V(p) - h[n])
    def limb(s, a, b, e, tgt, hint, set_=True):
        o = s.H[a]; l1, l2 = (h[b] - h[a]).length, (h[e] - h[b]).length; d = tgt - o; L = min(d.length, (l1 + l2) * .995); over = d.length / (l1 + l2); d.normalize(); ca = max(-1, min(1, (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L)))
        pp = hint - d * hint.dot(d); pp.normalize(); mid = o + d * l1 * ca + pp * l1 * math.sqrt(1 - ca * ca); end = o + d * L; ra = (s.R[a] @ (h[b] - h[a])).rotation_difference(mid - o) @ s.R[a]; rb = (ra @ (h[e] - h[b])).rotation_difference(end - mid) @ ra
        if set_: s.R[a], s.R[b] = ra, rb; s.fk()
        return ra, rb, over
    def D(s): return {n: Matrix.Translation(s.H[n]) @ s.R[n].to_matrix().to_4x4() @ Matrix.Translation(-h[n]) for n in order}
def twist_of(q, ax):
    d = V((q.x, q.y, q.z)).dot(ax); t = Quaternion((q.w, *(ax * d))); t.normalize(); a = 2 * math.atan2(V((t.x, t.y, t.z)).dot(ax), t.w); return (a + math.pi) % math.tau - math.pi
def fist(s, r):
    """Finger rotations closed on a cylinder of radius r: (rotations, axis centre, axis) in the rest frame of hand s."""
    for k in np.linspace(.55, 1.6, 80):
        F = {}; H = {}; hn = f'{B}{s} Hand'
        for n in FING(s):
            q = FIST[n[len(B) + 2:]]; q = q if s == 'R' else mir(q); ax, an = q.to_axis_angle(); F[n] = Quaternion(ax, an * (k if 'Finger0' not in n else min(k, 1.1 if r > .012 else 1.4)))
        W = {hn: Quaternion()}; H = {hn: h[hn]}
        for n in FING(s): W[n] = W[par[n]] @ F[n]; H[n] = H[par[n]] + W[par[n]] @ (h[n] - h[par[n]])
        a = (H[f'{B}{s} Finger1'] - H[f'{B}{s} Finger4']).normalized(); P = []
        for i in (1, 2, 3): e = f'{B}{s} Finger{i}2'; tip = H[e] + W[e] @ (h[e] - h[f'{B}{s} Finger{i}1']) * .8; P += [H[f'{B}{s} Finger{i}'], H[f'{B}{s} Finger{i}1'], H[e], tip]
        P = np.array([p - a * p.dot(a) for p in P]); u = np.array(a.orthogonal().normalized()); w = np.cross(np.array(a), u); X = np.stack([P @ u, P @ w], 1); A = np.column_stack([2 * X, np.ones(len(X))]); sol = np.linalg.lstsq(A, (X ** 2).sum(1), rcond=None)[0]; rad = math.sqrt(sol[2] + sol[0] ** 2 + sol[1] ** 2)
        if rad <= r + .0125: break
    m = H[f'{B}{s} Finger2']; c = V(u * sol[0] + w * sol[1]) + a * m.dot(a); log('fist', s, 'curl', round(k, 2), 'radius', round(rad, 4)); return F, c, a
FC = {}
def solve(P, s, start, axis, r, hint, ts, nph=48, nsw=9):
    """Close hand s round a rod; choose the roll about the rod and the elbow swing that bend the wrist least."""
    F, c, a = FC.setdefault((s, r), None) or FC.__setitem__((s, r), fist(s, r)) or FC[s, r]; hn, fo, up = f'{B}{s} Hand', f'{B}{s} Forearm', f'{B}{s} UpperArm'; fx = (h[hn] - h[fo]).normalized(); best = None
    for t_, sg in [(t_, sg) for t_ in ts for sg in (1, -1)]:
        point = start + axis * t_; q0 = a.rotation_difference(axis * sg)
        for ph in np.linspace(0, math.tau, nph, endpoint=False):
            rh = Quaternion(axis, ph) @ q0; W = point - rh @ (c - h[hn])
            for sw in np.linspace(-.9, .9, nsw):
                d = (W - P.H[up]).normalized(); ra, rb, over = P.limb(up, fo, hn, W, Quaternion(d, sw) @ V(hint), False); rel = rb.inverted() @ rh; tw = twist_of(rel, fx); bend = (rel @ Quaternion(fx, -tw)).angle
                cost = bend ** 2 * 1.4 + max(0, abs(tw) - .6) ** 2 * 1.5 + .25 * sw * sw + 60 * max(0, over - .97) + 12 * max(0, abs((ra @ (h[fo] - h[up]) + P.H[up] - W).normalized().dot(axis)) - .74)
                if best is None or cost < best[0]: best = (cost, rh, W, sw, bend, tw, over, t_)
    return best
def grip(P, s, start, axis, r, hint, ts):
    """Apply the best grip found."""
    best = solve(P, s, start, axis, r, hint, ts); F, c, a = FC[s, r]; hn, fo, up = f'{B}{s} Hand', f'{B}{s} Forearm', f'{B}{s} UpperArm'
    _, rh, W, sw, bend, tw, over, t_ = best; d = (W - P.H[up]).normalized(); P.limb(up, fo, hn, W, Quaternion(d, sw) @ V(hint)); P.R[hn] = rh; P.fk()
    for n in FING(s): P.R[n] = P.R[par[n]] @ F[n]
    P.fk(); log(f'grip {s}: wrist bend {math.degrees(bend):.0f} twist {math.degrees(tw):.0f} deg, reach {over:.2f} at {t_:.2f} m'); GRIPS[s] = t_; assert bend < 1.0 and abs(tw) < 1.6 and over < 1, 'unnatural grip'
P = Pose(R0, (0, 0, 0)); rods = {}; GRIPS = {}
if POSE == 'shoulder':
    P.add(B + 'Spine', rx(.06)); sh = P.pt(B + 'R Clavicle', (-.118, .012, 1.497)); d = V((.10, -1, .05)).normalized(); r = .017; c0 = sh + V((0, 0, r + .012)); rods['pole'] = (c0, d, r); grip(P, 'R', c0, d, r, (-.5, -.1, -1), np.linspace(.22, .40, 7)); P.add(B + 'Neck', rz(.10) @ ry(.05)); P.add(B + 'L UpperArm', ry(-.17))
SLOPE = C.get('slope'); RAIL = C.get('rail'); UP = V((*SLOPE, 1)).normalized() if SLOPE else V((0, 0, 1)); sc.gravity = UP * -9.81  # floor stays z = 0; on the bridge the plumb line tilts instead
def stance(shift, spread, stride, leans):
    """Bend the trunk while both feet stay where they stand."""
    foot = {s: P.H[f'{B}{s} Foot'].copy() for s in 'LR'}; front = min('LR', key=lambda s: foot[s].y); foot[front] += V((0, -stride, 0)); [foot[s].__setitem__(1, foot[s].y + C.get('back', 0)) for s in 'LR']; foot['L'].x += spread; foot['R'].x -= spread; Rf = {s: P.R[f'{B}{s} Foot'].copy() for s in 'LR'}; floor_ = min(foot[s].z - h[f'{B}{s} Foot'].z for s in 'LR')
    P.shift = V(shift) + (UP - V((0, 0, 1))) * .90; P.fk(); [P.add(B + n, q) for n, q in leans]; P.add(B + 'Pelvis', V((0, 0, 1)).rotation_difference(UP))
    for s, sx in (('L', 1), ('R', -1)):  # soles flat; the heel lifts only as far as the leg needs to reach
        th, ca, ft, to = (f'{B}{s} {n}' for n in ('Thigh', 'Calf', 'Foot', 'Toe0')); f_ = Rf[s] @ V((0, -1, 0)); yw = max(-.6, min(.6, math.atan2(f_.x, -f_.y))); R_ = rz(yw); b0 = foot[s] + R_ @ (h[to] - h[ft]); reach = ((h[ca] - h[th]).length + (h[ft] - h[ca]).length) * .985; an = None
        for pull, up in [(k, u) for k in np.linspace(0, .6, 25) for u in np.linspace(0, .06 if s == front else .6, 16)]:  # a stride caught mid-step is shortened until the sole can stand
            Rh = R_ @ rx(up); ball = b0.lerp(P.H[th], pull); ball.z = floor_ + h[to].z; an = ball - Rh @ (h[to] - h[ft])
            if (an - P.H[th]).length < reach: break
        else: raise AssertionError('leg cannot reach the ground')
        P.limb(th, ca, ft, an, V((sx * .22 + math.sin(yw) * .5, -1, .1))); P.R[ft] = Rh; P.R[to] = R_; P.fk(); log('foot', s, 'turned', round(math.degrees(yw)), 'heel up', round(math.degrees(up)), 'stride cut', round(float(pull), 2))
def fr(x, u): x = x.normalized(); u = (u - x * u.dot(x)).normalized(); return Matrix((x, u, x.cross(u))).transposed()
def set_hand(s, along, knuckles, curl):
    """Point hand s: fingers along, little finger to index along knuckles; curl per finger, 0 straight to 1 fist."""
    hn, fo = f'{B}{s} Hand', f'{B}{s} Forearm'; q = (fr(V(along), V(knuckles)) @ fr(h[f'{B}{s} Finger2'] - h[hn], h[f'{B}{s} Finger1'] - h[f'{B}{s} Finger4']).transposed()).to_quaternion(); P.R[hn] = q
    for n in FING(s): f_ = FIST[n[len(B) + 2:]]; f_ = f_ if s == 'R' else mir(f_); P.R[n] = P.R[par[n]] @ Quaternion().slerp(f_, curl[int(n[len(B) + 8])])
    P.fk(); rel = P.R[fo].inverted() @ q; fx = (h[hn] - h[fo]).normalized(); tw = twist_of(rel, fx); bend = (rel @ Quaternion(fx, -tw)).angle; log('hand', s, 'bend', round(math.degrees(bend)), 'twist', round(math.degrees(tw))); assert bend < 1.1 and abs(tw) < 1.9, 'unnatural hand'
CURL = dict(carry=(.55, .80, .85, .90, .95), over=(.25, .30, .34, .36, .40), flat=(.10, .06, .08, .10, .14), open=(.25, .10, .16, .24, .32), point=(.55, .05, .70, .78, .82), loose=(.35, .30, .36, .42, .48))
if POSE == 'pole':
    R_, L_ = (C.get('hand', 'R'), 'L' if C.get('hand', 'R') == 'R' else 'R'); m = 1 if R_ == 'R' else -1  # upper hand, lower hand; m mirrors the hold
    stance((0, -.03, -.15), .05, .10, (('Pelvis', rx(.30)), ('Spine', rx(.16)), ('Spine1', rx(.18)), ('Spine2', rx(.12)), ('Neck', rx(-.22)), ('Head', rx(-.14) @ rz(.12 * m))))
    r = .017; body_ = [(P.H[B + 'Head'] + P.R[B + 'Head'] @ V((0, 0, .09)), .17), (P.H[B + 'Neck'], .13), (P.H[B + 'Spine2'], .23), (P.H[B + 'Spine1'], .23), (P.H[B + 'Spine'], .23), (P.H[B + 'Pelvis'], .23)] + [(P.H[f'{B}{s} Calf'], .12) for s in 'LR'] + [((P.H[f'{B}{s} Calf'] + P.H[f'{B}{s} Thigh']) / 2, .14) for s in 'LR']; top_ = None; rn = random.Random(C.get('seed', 3))
    for _ in range(320):  # where would this body most comfortably hold a pole that slopes forward and down?
        a = P.pt(B + 'Spine2', (m * rn.uniform(-.34, .02), rn.uniform(-.42, -.14), rn.uniform(1.15, 1.48))); d = V((m * rn.uniform(-.1, .5), -.8, rn.uniform(-1.0, -.55))).normalized(); miss = sum(max(0, g_ - (q - a - d * max(-.18, (q - a).dot(d))).length) for q, g_ in body_)
        if miss > .03: continue
        kr = solve(P, R_, a, d, r, (-m, .3, -.3), (0,), 24, 5); kl = min((solve(P, L_, a, d, r, (m, .1, -.6), (t,), 24, 5) for t in (.32, .42, .52)), key=lambda k: k[0]); cost = kr[0] + kl[0] + 8 * miss
        if top_ is None or cost < top_[0]: top_ = (cost, a, d)
    log('pole search', round(top_[0], 2)); _, a, d = top_; rods['pole'] = (a, d, r); grip(P, R_, a, d, r, (-m, .3, -.3), np.linspace(-.04, .04, 5)); grip(P, L_, a, d, r, (m, .1, -.6), GRIPS[R_] + np.linspace(.30, .54, 9))
def sit_legs():
    """Seated: thighs forward, soles flat; knees = half the gap between the feet, feet = how far they stand before the hips."""
    for s, sx in (('L', 1), ('R', -1)):
        th, ca, ft, to = (f'{B}{s} {n}' for n in ('Thigh', 'Calf', 'Foot', 'Toe0')); w_ = C.get('knees', .16); yw = sx * C.get('toes', .25); an = V((sx * w_, P.H[th].y - C.get('feet', .40) + C.get('split', 0) * sx, h[ft].z)); log('leg', s, 'reach', round((an - P.H[th]).length / ((h[ca] - h[th]).length + (h[ft] - h[ca]).length), 2)); P.limb(th, ca, ft, an, V((sx * C.get('splay', .30), -1, 1))); P.R[ft] = rz(yw); P.R[to] = P.R[ft]
    P.fk()
if POSE == 'sit':  # C['seat'] = height of the seat above the floor, in the figure's own metres
    k = C['lean']; P.shift = V((0, 0, C['seat'] + .11 - h[B + 'L Thigh'].z)); P.fk(); [P.add(B + n, q) for n, q in (('Pelvis', rx(.25 * k - .08)), ('Spine', rx(.25 * k + .06)), ('Spine1', rx(.25 * k + .04)), ('Spine2', rx(.25 * k)), ('Neck', rx(C['look'][0] * .5) @ rz(C['look'][1] * .5)), ('Head', rx(C['look'][0] * .5) @ rz(C['look'][1] * .5)))]; sit_legs()
if POSE == 'reach':  # one arm stretched out, trunk following it
    k = C['lean']; stance((0, C.get('fwd', .02 + .16 * k), -C['drop']), C.get('spread', .05), .06, (('Pelvis', rx(.45 * k)), ('Spine', rx(.20 * k)), ('Spine1', rx(.20 * k)), ('Spine2', rx(.15 * k)), ('Neck', rx(C['look'][0] * .5) @ rz(C['look'][1] * .5)), ('Head', rx(C['look'][0] * .5) @ rz(C['look'][1] * .5))))
if POSE in ('reach', 'sit'):
    for s, a in C['arms'].items():
        sx = 1 if s == 'L' else -1; up, fo, hn = f'{B}{s} UpperArm', f'{B}{s} Forearm', f'{B}{s} Hand'; L = (h[fo] - h[up]).length + (h[hn] - h[fo]).length
        if a == 'mouth': P.limb(up, fo, hn, P.pt(B + 'Head', (sx * .115, -.150, 1.525)), V((sx * .8, -.2, -1))); hd = P.R[B + 'Head']; set_hand(s, hd @ V((-sx * .18, -.15, 1)), hd @ V((0, 1, .1)), (.15, .16, .2, .24, .3)); continue
        if a[0] == 'rest':  # forearm lies along the rail: ('rest', wrist y off the rail, wrist height above it)
            yr, zr = RAIL; S = P.H[up]; l1 = (h[fo] - h[up]).length; E = V((0, yr + a[1] * .3, zr + .058 + a[2] * .6)); d2 = l1 * l1 - (E.y - S.y) ** 2 - (E.z - S.z) ** 2; log('elbow', s, 'to spare', round(d2, 3), 'shoulder', S[:]); assert d2 > 0, 'rail out of reach'
            E.x = S.x + sx * min(math.sqrt(d2), .24); W = V((E.x - sx * (h[hn] - h[fo]).length * .97, yr + a[1], zr + .058 + a[2])); P.limb(up, fo, hn, W, E - (S + W) / 2); al = (P.H[hn] - P.H[fo]).normalized(); set_hand(s, al + V((0, -.12, -.10)), V((0, 1, .1)), CURL['over']); continue
        if a[0] == 'at':  # ('at', wrist, elbow hint, fingers along, little finger to index, curl)
            P.limb(up, fo, hn, V(a[1]), V(a[2])); log('reach', s, round((V(a[1]) - P.H[up]).length / L, 2)); assert (V(a[1]) - P.H[up]).length < L, 'out of reach'; set_hand(s, a[3], a[4], CURL[a[5]]); continue
        dv, ext, cu = a; dv = V(dv).normalized(); P.limb(up, fo, hn, P.H[up] + dv * L * ext, V((sx * .5, .35, -1))); along = P.H[hn] - P.H[fo]
        set_hand(s, along.normalized() + V((0, 0, -.12)), V((-sx * .8, 0, .6)) if cu not in ('loose', 'carry') else V((-sx * .35, -1, 0)), CURL[cu])
if C.get('mouth'): P.add(B + 'MJaw', rx(C['mouth']))
if POSE in ('pole', 'reach', 'ride', 'sit'):  # the scans stare: narrow the eyes, knit the brows a little
    lid = C.get('lid', .0022); P.off = {B + 'LEyeBlinkTop': V((0, 0, -lid)), B + 'REyeBlinkTop': V((0, 0, -lid)), B + 'LEyeBlinkBottom': V((0, 0, lid * .4)), B + 'REyeBlinkBottom': V((0, 0, lid * .4)), B + 'LInnerEyebrow': V((-.001, 0, -.0015)), B + 'RInnerEyebrow': V((.001, 0, -.0015))}; P.fk()
if POSE == 'sleeves':  # hands gathered in front inside the sleeves, right before left
    for s, sg in (('L', 1), ('R', -1)):
        hn, fo, up = f'{B}{s} Hand', f'{B}{s} Forearm', f'{B}{s} UpperArm'; P.limb(up, fo, hn, P.pt(B + 'Spine1', (sg * .128, -.225 - .03 * (sg < 0), 1.10 + .01 * (sg < 0))), V((sg * .7, .5, -1)))
        q = (fr(V((-sg * .95, -.22, -.10)), V((0, -.45, 1))) @ fr(h[f'{B}{s} Finger2'] - h[hn], h[f'{B}{s} Finger1'] - h[f'{B}{s} Finger4']).transposed()).to_quaternion(); P.R[hn] = q
        for n in FING(s): f_ = FIST[n[len(B) + 2:]]; f_ = f_ if s == 'R' else mir(f_); P.R[n] = P.R[par[n]] @ Quaternion().slerp(f_, .70)
        P.fk(); rel = P.R[fo].inverted() @ q; fx = (h[hn] - h[fo]).normalized(); tw = twist_of(rel, fx); log('hand', s, 'bend', round(math.degrees((rel @ Quaternion(fx, -tw)).angle)), 'twist', round(math.degrees(tw)))
if POSE == 'sleeves': P.add(B + 'Neck', rx(.03))

# forearm twist shared along the arm instead of wrung at the wrist
def weights(ob):
    g = groups(ob); W = np.stack([g.get(n, np.zeros(len(ob.data.vertices), np.float32)) for n in order], 1); return W / np.maximum(W.sum(1), 1e-6)[:, None]
def pose_np(co, W, D):
    """Dual-quaternion skinning, with the wrist twist spread over the forearm."""
    out = np.zeros((len(co), 4)); du = np.zeros((len(co), 4)); ref = None
    for k, n in enumerate(order):
        w = W[:, k]; ix = np.where(w > 1e-4)[0]
        if not len(ix): continue
        q = D[n].to_quaternion(); t = D[n].translation; dq = Quaternion((0, *t)) @ q; qa, da = np.array(q), np.array(dq) * .5; s = np.sign((out[ix] * qa).sum(1)); s[s == 0] = 1; out[ix] += (w[ix] * s)[:, None] * qa; du[ix] += (w[ix] * s)[:, None] * da
    L = np.linalg.norm(out, axis=1)[:, None]; q, e = out / L, du / L; v = q[:, 1:]; p = co + 2 * np.cross(v, np.cross(v, co) + q[:, :1] * co); return p + 2 * (q[:, :1] * e[:, 1:] - e[:, :1] * v + np.cross(v, e[:, 1:]))
def pre_twist(co, W, P):
    co = co.copy()
    for s in 'LR':
        fo, hn = h[f'{B}{s} Forearm'], h[f'{B}{s} Hand']; ax = (hn - fo).normalized(); tw = twist_of(P.R[f'{B}{s} Forearm'].inverted() @ P.R[f'{B}{s} Hand'], ax); w = W[:, order.index(f'{B}{s} Forearm')]; t = np.clip(((co - np.array(fo)) @ np.array(ax)) / (hn - fo).length, 0, 1); a = tw * w * t * .92; k = np.array(ax); r = co - np.array(fo)
        co = np.array(fo) + r * np.cos(a)[:, None] + np.cross(k, r) * np.sin(a)[:, None] + k * (r @ k)[:, None] * (1 - np.cos(a))[:, None]
    return co

# ------------------------------------------------------------------ lower legs and feet (MakeHuman base, CC0), whole from the knee down
mh, _ = make_body(muscle=.72, weight=.42); g = groups(mh); mc = coords(mh); isb = g['body'] > .5; low = isb & (mc[:, 2] < .64) & (np.abs(mc[:, 0]) < .4); fs = [tuple(p.vertices) for p in mh.data.polygons if all(low[i] for i in p.vertices)]; use = np.unique(np.concatenate(fs)); ix = {v: i for i, v in enumerate(use)}; lc = mc[use].copy(); lf = [tuple(ix[i] for i in f) for f in fs]; bpy.data.objects.remove(mh)
W_leg = np.zeros((len(lc), len(order)))
for s, sg in (('L', 1), ('R', -1)):
    m = lc[:, 0] * sg > 0; q = lc[m]; kn, an = [q[np.abs(q[:, 2] - z) < .02].mean(0) for z in (.50, .10)]; toe = q[q[:, 1].argmin()]; ft = q[q[:, 2] < .04]
    a, b = np.array(h[f'{B}{s} Calf']), np.array(h[f'{B}{s} Foot']); b[2] = .092; t = (q[:, 2] - an[2]) / (kn[2] - an[2]); src = an + t[:, None] * (kn - an); dst = b + t[:, None] * (a - b); src[q[:, 2] < an[2]] = an; dst[q[:, 2] < an[2]] = b; src[:, 2] = q[:, 2]; dst[:, 2] = np.where(t < 0, q[:, 2] * b[2] / an[2], b[2] + t * (a[2] - b[2])); lc[m] = dst + (q - src) * np.where(t[:, None] > 1, (.98, .98, 1), (1.06, 1.04, 1))
    q = lc[m]; ay = h[f'{B}{s} Foot'].y; ball = h[f'{B}{s} Toe0'].y; wf = np.clip((.125 - q[:, 2]) / .05, 0, 1); wt = np.clip((ball + .012 - q[:, 1]) / .024, 0, 1) * wf; wk = np.clip((q[:, 2] - .455) / .09, 0, 1); W_leg[np.ix_(m, [order.index(f'{B}{s} {n}') for n in ('Thigh', 'Calf', 'Foot', 'Toe0')])] = np.stack([wk, 1 - wf - wk, wf - wt, wt], 1)
def ground():
    z = pose_np(lc, W_leg, P.D())[:, 2]; return z.min()
if POSE == 'ride':  # astride: come down until the seat rests on the saddle cloth, then open the thighs until they clear the flanks
    import donkey; DK = donkey.build(climb=C.get('climb', 0)); dk = 1 / C['scale']; (q, f_) = DK['pad']; n0 = len(DK['v']); SADDLE = (np.vstack([DK['v'], q.reshape(-1, 3)]) * dk, [f for f in DK['f'] if min(DK['v'][i][2] for i in f) > .45 and max(DK['v'][i][1] for i in f) > -.62] + [tuple(i + n0 for i in f) for f in f_]); st_ = BVHTree.FromPolygons([V(p) for p in SADDLE[0]], SADDLE[1])
    [P.add(B + n, q) for n, q in (('Pelvis', rx(-.10)), ('Spine', rx(.08)), ('Spine1', rx(.08)), ('Neck', rx(.02) @ rz(C['look'][1] * .5)), ('Head', rx(C['look'][0]) @ rz(C['look'][1] * .5)))]
    w0 = weights(body); c0 = coords(body); lk = np.array([any(k in n for k in ('Thigh', 'Calf', 'Pelvis', 'Spine')) and 'Finger' not in n for n in order]); pick = (w0[:, lk].sum(1) > .6) & (c0[:, 2] < 1.05) & (c0[:, 2] > .55); seat_ = np.abs(c0[pick][:, 0]) < .13
    def clearance(z, ab):
        P.shift = V((0, .03, z)); P.fk()
        for s, sx in (('L', 1), ('R', -1)):
            th, ca, ft, to = (f'{B}{s} {n}' for n in ('Thigh', 'Calf', 'Foot', 'Toe0')); k = P.H[th] + V((sx * math.sin(ab), -.62 * math.cos(ab), -.78 * math.cos(ab))).normalized() * (h[ca] - h[th]).length; f = k + V((-sx * .05, .22, -1)).normalized() * (h[ft] - h[ca]).length; P.limb(th, ca, ft, f, k - (P.H[th] + f) / 2); P.R[ft] = rz(sx * .22) @ rx(.28); P.R[to] = P.R[ft]
        P.fk(); D_ = P.D(); o = []
        for p in np.vstack([pose_np(c0[pick], w0[pick], D_), pose_np(lc, W_leg, D_)]): a = st_.find_nearest(V(p), .5); o.append(9 if a[0] is None else (V(p) - a[0]).length * (1 if (V(p) - a[0]).dot(a[1]) > 0 else -1))
        o = np.array(o); m = np.r_[seat_, np.zeros(len(lc), bool)]; return o[m].min(), o[~m].min()
    for ab in np.linspace(.40, 1.05, 14):
        lo_, hi_ = -.2, .9
        for _ in range(11): z_ = (lo_ + hi_) / 2; lo_, hi_ = (lo_, z_) if clearance(z_, ab)[0] > .020 else (z_, hi_)
        a_, b_ = clearance(hi_, ab)
        if b_ > .020: break
    log('astride: lifted', round(hi_, 3), 'thighs open', round(math.degrees(ab)), 'clearance seat, legs mm', round(a_ * 1000), round(b_ * 1000)); assert b_ > .012, 'legs cut into the donkey'
    for s, r in (('L', .010), ('R', .010)): p_, d_ = C['arms'][s]; p_ = P.H[f'{B}{s} UpperArm'] + V(p_); d_ = V(d_).normalized(); sx = 1 if s == 'L' else -1; d_ = min((q for q in (V((d_.x + a, d_.y + b, d_.z + c_)).normalized() for a in (-.3, 0, .3) for b in (-.4, 0, .4) for c_ in ((-.3, 0, .3) if s == 'L' else (-.5, -.3, -.1)))), key=lambda q: solve(P, s, p_, q, r, (sx * .6, .5, -1), (0,), 24, 5)[0]); log(s, 'rod', [round(x, 2) for x in d_]); rods['pole' if s == 'L' else 'reins'] = (p_, d_, r); grip(P, s, p_, d_, r, (sx * .6, .5, -1), (0, .02, -.02))
elif POSE == 'sit':
    w0 = weights(body); c0 = coords(body); lk = np.array([any(k in n for k in ('Thigh', 'Pelvis')) for n in order]); pick = (w0[:, lk].sum(1) > .6) & (c0[:, 2] < 1.05) & (np.abs(c0[:, 0]) < .25)
    for _ in range(4): q = pose_np(c0[pick], w0[pick], P.D()); q = q[q[:, 1] > P.H[B + 'L Thigh'].y - .10]; d_ = C['seat'] + .016 - q[:, 2].min(); P.shift.z += d_; P.fk(); sit_legs()
    log('seated: last shift mm', round(d_ * 1000, 1), 'hips y', round(P.H[B + 'L Thigh'].y, 3), 'soles z mm', round(ground() * 1000)); assert abs(d_) < .004 and abs(ground()) < .012, 'not settled on the seat'
    x_, y0_, y1_, z1_ = .27, P.H[B + 'L Thigh'].y - .20, P.H[B + 'L Thigh'].y + .20, C['seat']; SADDLE = ([(x, y, z) for x in (-x_, x_) for y in (y0_, y1_) for z in (z1_ - .05, z1_)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])
else:
    P.shift.z -= ground(); P.fk(); z = pose_np(lc, W_leg, P.D()); lowest = {s: z[lc[:, 0] * sg > 0][:, 2].min() for s, sg in (('L', 1), ('R', -1))}; log('sole heights', {k: round(float(v), 3) for k, v in lowest.items()})
    for s in 'LR':  # both feet on the ground: reach the higher one down with the leg, keep the foot angle
        if lowest[s] > .004:
            q = P.R[f'{B}{s} Foot'].copy(); qt = P.R[f'{B}{s} Toe0'].copy(); P.limb(f'{B}{s} Thigh', f'{B}{s} Calf', f'{B}{s} Foot', P.H[f'{B}{s} Foot'] - V((0, 0, lowest[s])), P.H[f'{B}{s} Calf'] - (P.H[f'{B}{s} Thigh'] + P.H[f'{B}{s} Foot']) / 2 + V((0, -.02, 0))); P.R[f'{B}{s} Foot'] = q; P.R[f'{B}{s} Toe0'] = qt; P.fk()
D = P.D(); legs = pose_np(lc, W_leg, D); L_, R_ = (legs[lc[:, 0] * k > 0] for k in (1, -1)); com = P.H[B + 'Spine1']; log('balance: feet y', round(float(L_[:, 1].mean()), 2), round(float(R_[:, 1].mean()), 2), 'z', round(float(L_[:, 2].min()), 3), round(float(R_[:, 2].min()), 3), 'chest y', round(com.y, 2))

if os.environ.get('POSE_ONLY'): sys.exit()  # quick look at reach, wrists and balance before the slow cloth

# ------------------------------------------------------------------ collider and cloth surfaces
bw = weights(body); bc = coords(body); bfaces = [tuple(p.vertices) for p in body.data.polygons]; mats = [p.material_index for p in body.data.polygons]; TW = 24; END = 24 + (52 if ROBE else 60 if POSE in ('ride', 'sit') else 40)

rig.key({n: Matrix() for n in order}, 1)
# half-way key keeps limbs from cutting through the trunk on the way to the pose
mid = Pose({n: Quaternion().slerp(P.R[n], .5) for n in order}, P.shift * .5); rig.key(mid.D(), 12); rig.key(D, TW)
import openvdb as vdb
VOX = .0135
bvh = BVHTree.FromPolygons([V(p) for p in bc], [f for f, m in zip(bfaces, mats) if m < 2])
def grid_pts(lo, hi): ax = [np.arange(a, b, VOX) for a, b in zip(lo, hi)]; return ax, np.stack(np.meshgrid(*ax, indexing='ij'), -1)
def dist(X):
    f = np.empty(X.shape[:3]); 
    for i in np.ndindex(f.shape):
        r = bvh.find_nearest(V(X[i]), .16); f[i] = .16 if r[0] is None else r[3]
    # inside/outside by flooding from a corner: the base model's shirt hem is an open pocket that fools surface normals
    free = f > .0122; out = np.zeros(f.shape, bool); out[0, 0, 0] = True; n = 0
    while out.sum() != n:
        n = out.sum()
        for _ in range(12):
            for k in range(3):
                for d in (1, -1): q = np.roll(out, d, k); q[tuple(slice(None) if a != k else (0 if d == 1 else -1) for a in range(3))] = False; out |= q & free
    assert not out[tuple(np.round((np.array((0, 0, 1.10)) - lo) / VOX).astype(int))], 'body shell leaks'
    return np.where(out, f, -f)
def smin(a, b, k): t = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - t) + a * t - k * t * (1 - t)
def cone(X, p, q, r0, r1, sq=(1, 1)):
    p, q = np.array(p), np.array(q); d = q - p; L = np.linalg.norm(d); d = d / L; t = (X - p) @ d; tt = np.clip(t / L, 0, 1); r = X - (p + tt[..., None] * L * d); return np.linalg.norm(r / np.array([sq[0], sq[1], 1]), axis=-1) - (r0 + (r1 - r0) * tt)
def surface(f, lo):
    grid = vdb.FloatGrid(); grid.copyFromArray(np.clip(f, -.05, .05).astype(np.float32)); grid.background = .05; p, q = grid.convertToQuads(0.0); return np.array(p) * VOX + np.array(lo), [tuple(int(i) for i in x) for x in q]
def cut(ob, co, no, geom=lambda v: True):
    """Bisect the faces that satisfy geom and drop what lies on the positive side."""
    bm = bmesh.new(); bm.from_mesh(ob.data); fs = [f for f in bm.faces if any(geom(v.co) for v in f.verts)]; gm = fs + list({e for f in fs for e in f.edges}) + list({v for f in fs for v in f.verts}); bmesh.ops.bisect_plane(bm, geom=gm, plane_co=co, plane_no=no, dist=1e-4); n = V(no); bmesh.ops.delete(bm, geom=[f for f in bm.faces if (f.calc_center_median() - V(co)).dot(n) > 0 and geom(f.calc_center_median())], context='FACES')
    parts = []; seen = set()  # keep the main sheet only
    for v in bm.verts:
        if v in seen: continue
        st = [v]; isl = []; seen.add(v)
        while st: x = st.pop(); isl.append(x); [(seen.add(y), st.append(y)) for e in x.link_edges for y in [e.other_vert(x)] if y not in seen]
        parts.append(isl)
    parts.sort(key=len); [bmesh.ops.delete(bm, geom=p, context='VERTS') for p in parts[:-1]]; bm.normal_update(); bm.to_mesh(ob.data); bm.free(); ob.data.polygons.foreach_set('use_smooth', [True] * len(ob.data.polygons))
J = {(n, s): np.array(h[f'{B}{s} {n}']) for n in ('UpperArm', 'Forearm', 'Hand', 'Thigh', 'Calf', 'Foot') for s in 'LR'}; wz = 1.045; NK = np.array(h[B + 'Neck'])
gx = .96 if C['sleeve'] > 1.5 else .80; lo, hi = (-gx, -.36, .05), (gx, .36, 1.60); _, X = grid_pts(lo, hi)
F0 = dist(X); log('sdf', F0.shape)
sk = mesh_ob('skin', *surface(F0 - .013, lo)); cut(sk, (.27, 0, 0), (1, 0, 0)); cut(sk, (-.27, 0, 0), (-1, 0, 0)); cut(sk, (0, 0, .62), (0, 0, -1)); sc_ = coords(sk); sc_ -= normals(sk) * .010; sf_ = [tuple(p.vertices) for p in sk.data.polygons]; n0 = len(sc_)
col = mesh_ob('col', np.vstack([sc_, bc]), sf_ + [tuple(i + n0 for i in f) for f, m in zip(bfaces, mats) if m == 1 or (m == 0 and (max(abs(bc[i][0]) for i in f) > .25 or max(bc[i][2] for i in f) < .68))]); weights_from(body, col, arm, order); collide(col, .003); bpy.data.objects.remove(sk)
arm_t = lambda c, s: ((c - J['Forearm', s]) @ ((J['Hand', s] - J['Forearm', s]) / np.linalg.norm(J['Hand', s] - J['Forearm', s]))) / np.linalg.norm(J['Hand', s] - J['Forearm', s])
def coat(off, hem, sleeve, wide, skirt, vz, name):
    f = F0 - off - .012 * np.exp(-((X[..., 2] - wz - .13) / .10) ** 2)
    for s, sg in (('L', 1), ('R', -1)):
        u, e, w = J['UpperArm', s], J['Forearm', s], J['Hand', s]; tip = w + (w - e) * max(.35, sleeve - 1.8); f = smin(f, cone(X, u, e, .068, .068 + (wide - .068) * .45), .03); f = smin(f, cone(X, e, tip, .068 + (wide - .068) * .45, wide * 1.12), .02)
    if skirt: f = smin(f, np.where(X[..., 2] < 1.30, cone(X, (0, .012, 1.30), (0, .012, .02), .115, skirt[1], (1.12, .92)), .2), .03)
    ob = mesh_ob(name, *surface(f, lo)); cut(ob, (0, 0, hem), (0, 0, -1), lambda v: v.z < hem + .08)
    for s, sg in (('L', 1), ('R', -1)):
        e, w = J['Forearm', s], J['Hand', s]; u = J['UpperArm', s]; ax = w - e if sleeve > 1 else e - u; o = e + (w - e) * (sleeve - 1) if sleeve > 1 else u + (e - u) * sleeve; cut(ob, o, V(ax).normalized(), lambda v, sg=sg: v.x * sg > .27 and v.z > .74)
    cut(ob, NK + (0, .0, -.007), V((0, -.25, 1)).normalized(), lambda v: abs(v.x) < .195 and v.z > 1.44)
    if vz: neck_v(ob, vz)
    return ob
def neck_v(ob, vz):  # crossed front: two straight edges meeting at vz
    n1, n2 = (V((-(1.50 - vz), 0, .078)).normalized() * 1, V(((1.50 - vz), 0, .078)).normalized()); bm = bmesh.new(); bm.from_mesh(ob.data); reg = lambda v: v.y < NK[1] + .015 and v.z > vz - .03 and abs(v.x) < .13
    for n in (n1, n2): fs = [f for f in bm.faces if any(reg(v.co) for v in f.verts)]; bmesh.ops.bisect_plane(bm, geom=fs + list({e for f in fs for e in f.edges}) + list({v for f in fs for v in f.verts}), plane_co=(0, 0, vz), plane_no=n, dist=1e-4)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if reg(f.calc_center_median()) and all((f.calc_center_median() - V((0, 0, vz))).dot(n) > 0 for n in (n1, n2))], context='FACES'); bm.normal_update(); bm.to_mesh(ob.data); bm.free()
top = coat(.020, C['hem'], C['sleeve'], C['wide'], (.165, .33) if ROBE else (.165, .30), C['V'], 'coat')
f = np.maximum(F0 - .016, X[..., 2] - wz - .05)
for s, sg in (('L', 1), ('R', -1)): f = np.minimum(f, cone(X, J['Thigh', s] - (0, 0, .06), (J['Calf', s][0] + sg * .012, .0, C['leg'] - .12), .094, .098 if C['leg'] > .2 else .085))
f = np.maximum(f, np.where(X[..., 2] < .84, .006 - np.abs(X[..., 0]), -1)); f = np.where(np.abs(X[..., 0]) > .27, .05, f); trou = mesh_ob('trousers', *surface(f, lo)); cut(trou, (0, 0, wz + .035), (0, 0, 1)); cut(trou, (0, 0, C['leg']), (0, 0, -1)); garments = [trou, top]; extra = None
if KIND in ('wrap', 'skirt'):  # dark jacket taken off and tied round the hips, or a pleated skirt
    whem, wrad, _ = C.get('wrap', (.70, .34, None)); f = smin(np.maximum(F0 - .036, np.abs(X[..., 0]) - .25), np.where(X[..., 2] < wz + .06, cone(X, (0, .012, wz + .03), (0, .012, .30), .185, wrad, (1.10, .88)), .2), .03); extra = mesh_ob('wrap', *surface(f, lo)); cut(extra, (0, 0, wz + .035), (0, 0, 1), lambda v: True); cut(extra, (0, 0, whem), V((.28, .10, -1) if KIND == 'wrap' else (0, 0, -1)).normalized()); garments.append(extra)
for ob in garments: weights_from(body, ob, arm, order); log(ob.name, len(ob.data.vertices), 'verts')
# gather at the waist: pinned ring is drawn in to the body while the figure moves into its pose
def gather(ob, gap, belt, band):
    co = coords(ob); sk = ob.shape_key_add(name='Basis'); k = ob.shape_key_add(name='tie'); b = np.exp(-((co[:, 2] - wz) / band) ** 2) * (np.abs(co[:, 0]) < .3) if belt else np.zeros(len(co)); n = co.copy()
    for i in np.where(b > .02)[0]:
        r = bvh.find_nearest(V(co[i]) * 1.0); d = V(co[i]) - r[0]; n[i] = co[i] * (1 - b[i]) + np.array(r[0] + d.normalized() * gap) * b[i]
    k.data.foreach_set('co', n.ravel()); k.value = 0; k.keyframe_insert('value', frame=1); k.value = 1; k.keyframe_insert('value', frame=TW - 4); return np.where(b > .45, 1, b * .4)
for ob, gap in zip(garments, (.010, .019, .031)):
    co = coords(ob); belt = gather(ob, gap, not ROBE or ob is trou, .022); up = np.clip((co[:, 2] - 1.455) / .04, 0, 1) * (np.abs(co[:, 0]) < .19) if ob is top else 0; w = np.clip(np.maximum(belt, up), 0, 1)
    if ob is top: e = np.abs(np.abs(co[:, 0]) - (co[:, 2] - C['V']) * .078 / (1.50 - C['V'])); w = np.maximum(w, .55 * np.exp(-(e / .02) ** 2) * (co[:, 2] > C['V'] - .01) * (co[:, 1] < NK[1] + .02))
    if C.get('lunge'): w = np.maximum(w, .45 * C.get('sleeve_pin', 1) * np.clip((np.abs(co[:, 0]) - .20) / .08, 0, 1) if ob is top else .35 * np.clip((.90 - co[:, 2]) / .10, 0, 1))  # wide lunge: sleeves and legs must follow the limbs
    pin(ob, w)
for ob in garments: cloth(ob, END, .9 if ROBE else .25, .28, ob is top and ROBE)
sc.frame_start = 1; sc.frame_end = END
if RAIL:  # the rail comes up from below once the pose is reached, so sleeves end up lying on it
    ro = mesh_ob('rail', [(x, RAIL[0] + y, RAIL[1] + z) for x in (-1.4, 1.4) for y in (-.04, .04) for z in (-.07, 0)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]); collide(ro, .003)
    for fr_, z in ((1, -.6), (TW, -.45), (TW + 14, 0)): ro.location.z = z; ro.keyframe_insert('location', frame=fr_)
if POSE in ('ride', 'sit'):  # the donkey (or the bench) comes up between the legs in the same way
    ro = mesh_ob('saddle', *SADDLE); collide(ro, .003)
    for fr_, z in ((1, -1.7), (TW, -.85), (TW + 26, 0)): ro.location.z = z; ro.keyframe_insert('location', frame=fr_)
rest = {ob.name: coords(ob) for ob in garments}
import hashlib, tempfile  # solved cloth is kept until something that shapes it changes
src = open(__file__).read().split('# solved cloth')[0]; key = pathlib.Path(tempfile.gettempdir()) / f"hero_{C.get('like', NAME)}_{hashlib.md5((src + repr({k: v for k, v in C.items() if k not in ('zh', 'pid', 'yaw', 'top', 'trou', 'scarf', 'belt', 'beard', 'skin', 'face', 'head', 'scale', 'like')}) + open(ROOT / 'tools/human.py').read()).encode()).hexdigest()[:12]}.npz"
if key.exists(): drape = dict(np.load(key))
else:
    for f in range(1, END + 1): sc.frame_set(f)
    drape = {ob.name: coords(ob, True) for ob in garments}; np.savez(key, **drape)
for ob in garments: ob.modifiers.clear()
drape = {ob.name: relax(ob, C.get('relax', dict(robe=4, short=4, wrap=1, skirt=2)[KIND]), drape[ob.name]) for ob in garments}
def hems(ob, c):
    """Straighten the frayed free edges: smooth each edge loop, then let the next rings follow."""
    e = np.array([x.vertices[:] for x in ob.data.edges]); n = np.zeros(len(c)); np.add.at(n, e.ravel(), 1); w = np.zeros(len(c))
    for l in loops([tuple(p.vertices) for p in ob.data.polygons]):
        if len(l) > 15:
            q = c[l]
            for _ in range(30): q = (np.roll(q, 1, 0) + 2 * q + np.roll(q, -1, 0)) / 4
            c[l] = q; w[l] = 1
    f = w.copy()
    for _ in range(6): a = f.copy(); np.maximum.at(a, e[:, 0], f[e[:, 1]] - .16); np.maximum.at(a, e[:, 1], f[e[:, 0]] - .16); f = a
    f[w > 0] = 0
    for _ in range(14): a = np.zeros_like(c); np.add.at(a, e[:, 0], c[e[:, 1]]); np.add.at(a, e[:, 1], c[e[:, 0]]); c = c + (a / n[:, None] - c) * (f * .6)[:, None]
    return c
drape = {ob.name: hems(ob, drape[ob.name]) for ob in garments}
if POSE == 'shoulder':  # the pole presses the cloth down
    c, d, r_ = rods['pole']; q = drape['coat'] - np.array(c); t = q @ np.array(d); q -= t[:, None] * np.array(d); l_ = np.linalg.norm(q, axis=1); drape['coat'] += q / l_[:, None] * np.clip(r_ + .003 - l_, 0, 1)[:, None]
ha, hm = (arm, body)
if C['head'] != 'Male_Adult_09': ha, hm, _ = load_avatar(C['head'])
def reshape(c, jaw, cheek, length, nose, nwide):  # another man's features on the same scan
    c = c.copy(); g = lambda v, m, s: np.exp(-((v - m) / s) ** 2); x, y, z = c.T.copy(); front = np.clip((.02 - y) / .06, 0, 1); c[:, 0] = x * (1 + jaw * g(z, 1.595, .032) + cheek * g(z, 1.655, .026)) + nwide * x * g(x, 0, .022) * g(z, 1.645, .014) * front; c[:, 1] = y - nose * g(x, 0, .012) * g(z, 1.650, .016) * front; c[:, 2] = z - length * g(z, 1.590, .030) * front; return c
hw = weights(hm); hc = coords(hm); hc = (hc - np.array(ha.data.bones[B + 'Head'].head_local)) * C['bighead'] + np.array(h[B + 'Head']) if C.get('bighead') else hc; hc = reshape(hc, *C['face']) if C.get('face') else hc; hf = [(tuple(p.vertices), tuple(p.loop_indices), p.material_index) for p in hm.data.polygons]; huv = np.zeros(len(hm.data.loops) * 2, np.float32); hm.data.uv_layers[0].data.foreach_get('uv', huv); huv = huv.reshape(-1, 2)
cb = pose_np(pre_twist(bc, bw, P), bw, D); bodyf = [f for f, m in zip(bfaces, mats) if m == 0]
skin_ = BVHTree.FromPolygons([V(p) for p in cb], bodyf)
def clear(ob, c, gap):
    """Lift cloth that sank into the body back over the skin, easing the lift into its surroundings."""
    e = np.array([x.vertices[:] for x in ob.data.edges]); n = np.zeros(len(c)); np.add.at(n, e.ravel(), 1)
    F3 = np.array([t.vertices[:] for t in (ob.data.calc_loop_triangles(), ob.data.loop_triangles)[1]])
    for k in range(7):
        if k in (0, 2, 4):  # iron crumples: places where the cloth folds back on itself within a stitch or two (armpits)
            fn_ = np.cross(c[F3[:, 1]] - c[F3[:, 0]], c[F3[:, 2]] - c[F3[:, 0]]); fn_ /= np.linalg.norm(fn_, axis=1)[:, None] + 1e-12; vn = np.zeros_like(c); [np.add.at(vn, F3[:, q], fn_) for q in range(3)]
            w = np.linalg.norm(vn, axis=1) / np.maximum(np.bincount(F3.ravel(), minlength=len(c)), 1) < .75; w = w.astype(float)
            for _ in range(5): a = np.zeros(len(c)); np.add.at(a, e[:, 0], w[e[:, 1]]); np.add.at(a, e[:, 1], w[e[:, 0]]); w = np.maximum(w, np.minimum(1, 1.6 * a / n))
            if k == 0: log(ob.name, 'crumpled points ironed', int((w > .3).sum()), 'of', len(c))
            c = c + (relax(ob, 10, c) - c) * w[:, None]
        d = np.zeros_like(c)
        for i, p in enumerate(c):
            q = skin_.find_nearest(V(p), .06)
            if q[0] is not None and (h_ := (V(p) - q[0]).dot(q[1])) < gap and abs(h_) > .8 * q[3]: d[i] = np.array(q[1]) * (gap - h_)
        for _ in range(3): a = np.zeros_like(c); np.add.at(a, e[:, 0], d[e[:, 1]]); np.add.at(a, e[:, 1], d[e[:, 0]]); a /= n[:, None]; d = np.where((np.linalg.norm(a, axis=1) > np.linalg.norm(d, axis=1))[:, None], a, d)
        c = c + d
    return c
drape = {ob.name: clear(ob, drape[ob.name], g) if ob is not extra else drape[ob.name] for ob, g in zip(garments, (.004, .008, .012))}
hb = pose_np(pre_twist(hc, hw, P), hw, D); n0 = len(bc); full = mesh_ob('full', np.vstack([bc, hc]), bodyf + [tuple(i + n0 for i in f) for f, _, m in hf if m == 1 and max(hc[i][2] for i in f) < 1.62 and max(hc[i][1] for i in f) < .105]); FB = Bind(full); fp = np.vstack([cb, hb]); fpb = BVHTree.FromPolygons([V(p) for p in fp], [tuple(map(int, t)) for t in FB.tri])  # trunk and neck as one surface
q, c = rest['coat'], drape['coat']; w = np.clip((q[:, 2] - 1.42) / .05, 0, 1) * np.clip((.19 - np.abs(q[:, 0])) / .06, 0, 1)  # the collar lies against the neck instead of standing off like a hood
for i in np.where(w > .01)[0]:
    r = fpb.find_nearest(V(c[i])); d = V(c[i]) - r[0]
    if d.length > .013: c[i] -= np.array(d) * (w[i] * (1 - .013 / d.length))
if KIND == 'skirt':  # knife pleats, deepest at the hem
    q, c = rest['wrap'], drape['wrap']; a = np.arctan2(q[:, 0], q[:, 1] - .012); n = c - c.mean(0); n[:, 2] = 0; n /= np.linalg.norm(n, axis=1)[:, None]; PLEAT = np.abs((a * 30 / math.tau) % 1 * 2 - 1); drape['wrap'] = c + n * ((PLEAT - .3) * .020 * np.clip((wz - .03 - q[:, 2]) / .25, 0, 1))[:, None]
if C.get('pleat'):  # long coat gathered under the belt
    q, c = rest['coat'], drape['coat']; a = np.arctan2(q[:, 0], q[:, 1] - .012); n = c - c.mean(0); n[:, 2] = 0; n /= np.linalg.norm(n, axis=1)[:, None]; tri_ = np.abs((a * 22 / math.tau + .25 * np.sin(a * 5)) % 1 * 2 - 1); drape['coat'] = c + n * ((tri_ - .4) * C['pleat'] * np.clip((wz - .03 - q[:, 2]) / .15, 0, 1) * (np.abs(q[:, 0]) < .42))[:, None]
FC_ = {ob.name: [tuple(p.vertices) for p in ob.data.polygons] for ob in garments}; KEEP = {}
def tuck(inner, outer, gap=.007):
    """Push the inner layer under the outer one and mark what is well covered."""
    co = drape[inner]; me = bpy.data.objects[inner].data; n = np.zeros_like(co); me.calc_loop_triangles(); q = np.array([x.vertices[:] for x in me.loop_triangles]); k = np.cross(co[q[:, 1]] - co[q[:, 0]], co[q[:, 2]] - co[q[:, 0]]); [np.add.at(n, q[:, i], k) for i in range(3)]; n /= np.linalg.norm(n, axis=1)[:, None] + 1e-12; t = BVHTree.FromPolygons([V(p) for p in drape[outer]], FC_[outer]); hid = np.zeros(len(co)); mv_ = np.zeros(len(co)); e = np.array([x.vertices[:] for x in me.edges])
    for i, (p, m) in enumerate(zip(co, n)):
        r_ = t.ray_cast(V(p - m * .055), V(m), .20)
        if r_[0] is not None and r_[1].dot(V(m)) > .1: hid[i] = 1; mv_[i] = min(0, r_[3] - .055 - gap)
    for _ in range(3): a = mv_.copy(); np.minimum.at(a, e[:, 0], mv_[e[:, 1]] * .8); np.minimum.at(a, e[:, 1], mv_[e[:, 0]] * .8); mv_ = a
    drape[inner] = co + n * mv_[:, None]; near = hid.copy()
    for _ in range(4): a = near.copy(); np.minimum.at(a, e[:, 0], near[e[:, 1]]); np.minimum.at(a, e[:, 1], near[e[:, 0]]); near = a
    KEEP[inner] = np.minimum(KEEP.get(inner, 1), 1 - near)
KEEP['trousers'] = (rest['trousers'][:, 2] < dict(wrap=.80, short=C['hem'] + .11, robe=.80 if POSE == 'sit' else .32, skirt=C.get('wrap', (0,))[0] + .07)[KIND]).astype(float)
if extra: KEEP['coat'] = (rest['coat'][:, 2] > wz - .03).astype(float)
for i, a in enumerate(garments):
    for b in garments[i + 1:]: tuck(a.name, b.name)
def under(outer, hem):  # folds tuck() misses because their own normals point sideways: the nearest outer point decides
    t = BVHTree.FromPolygons([V(p) for p in drape[outer]], FC_[outer]); co = drape['trousers']; n = 0
    for i, p in enumerate(co):
        if rest['trousers'][i, 2] < hem - .10: continue
        q, m, *_ = t.find_nearest(V(p), .08)
        if q is not None and (d := V(p) - q).dot(m) > -.006 and abs(d.dot(m)) >= .8 * d.length: co[i] = q - m * .009; n += 1
    rim = np.concatenate([drape[outer][l] for l in loops(FC_[outer]) if len(l) > 15 and rest[outer][l][:, 2].mean() < hem + .12 and np.abs(rest[outer][l][:, 0]).max() < .45]); g = 0
    for i, p in enumerate(co):  # well above the hem nobody sees them: gone, so they cannot poke out
        if rest['trousers'][i, 2] > .60 and t.find_nearest(V(p), .10)[0] is not None and np.linalg.norm(rim - p, axis=1).min() > .10 and (p - rim.mean(0)) @ np.array(UP) > -.02: KEEP['trousers'][i] = 0; g += 1
    log('trouser points put back under the', outer, n, 'dropped', g)
if KIND == 'short': under('coat', C['hem'])
if KIND == 'wrap': under('wrap', .70)
if KIND == 'wrap': under('wrap', .78)
log('draped', {k: tuple(np.ptp(v, 0).round(2)) for k, v in drape.items()})

# ------------------------------------------------------------------ materials (base colour, normal, roughness only)
TX = RB / 'tex'
def mat(name, base=None, nor=None, tint=(1, 1, 1), rough=.8, strength=1, vcol=False, alpha=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = rough; b.inputs['Specular IOR Level'].default_value = .35; out = None
    def mul(a, c): x = nt.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; nt.links.new(a, x.inputs[6]); (nt.links.new(c, x.inputs[7]) if hasattr(c, 'links') else setattr(x.inputs[7], 'default_value', (*c, 1))); return x.outputs[2]
    if base: t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(str(base), check_existing=True); out = mul(t.outputs[0], tint) if tint != (1, 1, 1) else t.outputs[0]
    if vcol: a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'c'; out = mul(out, a.outputs[0]) if out else a.outputs[0]
    if out: nt.links.new(out, b.inputs['Base Color'])
    else: b.inputs['Base Color'].default_value = (*tint, 1)
    if alpha: nt.links.new(t.outputs[1], b.inputs['Alpha'])
    if nor: t2 = nt.nodes.new('ShaderNodeTexImage'); t2.image = bpy.data.images.load(str(nor), check_existing=True); t2.image.colorspace_settings.name = 'Non-Color'; n = nt.nodes.new('ShaderNodeNormalMap'); n.inputs[0].default_value = strength; nt.links.new(t2.outputs[0], n.inputs[1]); nt.links.new(n.outputs[0], b.inputs['Normal'])
    return m
linen = lambda n, c, s=1: mat(n, TX / 'linen_diff.jpg', TX / 'linen_nor.jpg', c, .9, s, True)
final = bpy.data.collections.new(NAME); sc.collection.children.link(final)
def paint(ob, c): a = ob.data.color_attributes.get('c') or ob.data.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.column_stack([c, np.ones(len(c))]).ravel().astype(np.float32))
def box_uv(ob, co, scale):
    """Box projection of the rest pattern, so the weave follows the cloth."""
    me = ob.data; uv = me.uv_layers.new(name='uv') if not me.uv_layers else me.uv_layers[0]; o = np.zeros((len(me.loops), 2), np.float32)
    for p in me.polygons:
        q = co[list(p.vertices)]; n = np.abs(np.cross(q[1] - q[0], q[2] - q[0])); k = int(n.argmax()) if n.max() > 0 else 0; a = [(1, 2), (0, 2), (0, 1)][k]; o[list(p.loop_indices)] = q[:, a] * scale
    uv.data.foreach_set('uv', o.ravel())
def thin(ob, ratio):
    m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = ratio; me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); ob.modifiers.clear(); ob.data = me
def emit(name, co, faces, m, rest_co=None, uvs=6, c=None):
    ob = mesh_ob(f'{NAME}_{name}', co, faces); bpy.context.collection.objects.unlink(ob); final.objects.link(ob); ob.data.materials.append(m); box_uv(ob, co if rest_co is None else rest_co, uvs); paint(ob, np.ones((len(co), 3)) if c is None else c); return ob
def noise(p, f, seed=0):
    from mathutils import noise as N; return np.array([N.noise(V(x) * f + V((seed, 0, 0))) for x in p])
def big_parts(fs, least=250):  # scraps left over by the masks go
    up = {}
    def root(i):
        while up.setdefault(i, i) != i: up[i] = up[up[i]]; i = up[i]
        return i
    for f in fs:
        for i in f[1:]: up[root(i)] = root(f[0])
    n = {}
    for f in fs: n[root(f[0])] = n.get(root(f[0]), 0) + 1
    return [f for f in fs if n[root(f[0])] >= least]
assert big_parts([(0, 1, 2), (2, 3, 4), (7, 8, 9)], 2) == [(0, 1, 2), (2, 3, 4)]
def cloth_colour(co, d, dirt):  # wear: seams of folds darker, hems dusty, slow fading
    n = noise(co, 3.1) * .10 + noise(co, 14, 5) * .05; lowz = np.clip((co[:, 2].min() + .14 - co[:, 2]) / .14, 0, 1) * dirt; return np.clip(1 + n - lowz * .28, .4, 1.3)[:, None] * (1 - lowz[:, None] * np.array([0, .04, .10]))
faces_of = lambda ob: [tuple(p.vertices) for p in ob.data.polygons]

# ------------------------------------------------------------------ garments with their edges, collars, belts
part = {}
def pt(k): return part.setdefault(k, Part())
mT, mC = linen('trousers', C['trou']), linen('coat', C['top']); trimc = tuple(np.array(C['top']) * (.80 if not ROBE else .75)); mTrim = linen('trim', C.get('trim', trimc)); mUnder = linen('under', (.62, .54, .40) if ROBE else (.36, .27, .17)); mWrap = linen('dark cloth', C['wrap'][2] if KIND == 'skirt' else (.060, .062, .072))
bt = Bind(top); bt.co = rest['coat']; bt.bvh = BVHTree.FromPolygons([V(p) for p in bt.co], [tuple(map(int, t)) for t in bt.tri])
def ray(bv, x, z): r = bv.ray_cast(V((x, -.7, z)), V((0, 1, 0)), .75); return np.array(r[0]) if r[0] is not None else None
sl = .078 / (1.50 - C['V'])
D2 = D[B + 'Spine2']; fn = normals(mesh_ob('fullp', fp, [tuple(map(int, t)) for t in FB.tri])); at_ = lambda q, lift: (lambda b: (np.array([fp[FB.tri[i]].T @ (u, v, w) for i, u, v, w, _ in b]), np.array([fn[FB.tri[i]].T @ (u, v, w) for i, u, v, w, _ in b])))(FB.bind(q))
def collar(sg, z_end):  # from the nape over the shoulder and down across the chest
    p = []
    for a in np.linspace(0, 1.9, 6): r = FB.bvh.ray_cast(V((0, NK[1] + .008, 1.508 - .004 * a)), V((sg * math.sin(a), math.cos(a), 0)), .2); p += [np.array(r[0])] if r[0] is not None else []
    for z in np.linspace(1.455, z_end, 16):
        q = ray(bt.bvh, sg * (z - C['V']) * sl, z)
        if q is not None: p.append(q)
    return sample_curve(p, 54)
smooth1 = lambda x, n=2: x if n == 0 else smooth1(np.vstack([x[:1], (x[:-2] + 2 * x[1:-1] + x[2:]) / 4, x[-1:]]), n - 1)
zend = .92 if ROBE else C['V'] - .03 if C.get('apron') else wz + .01
for k, (sg, ze) in enumerate(((-1, C['V'] - .006), (1, zend))):
    q = collar(sg, ze); Q, N = bt.at(bt.bind([np.array(bt.bvh.find_nearest(V(x))[0]) for x in q]), drape['coat'], .002); Qb, Nb = at_(q, 0); w = np.clip((17 - np.arange(54)) / 8, 0, 1)[:, None]; Q, N = Q * (1 - w) + (Qb + Nb * .016) * w, N * (1 - w) + Nb * w  # behind and beside the neck the band follows the neck, not the crumpled cloth edge
    Q, N = smooth1(Q, 4), smooth1(N, 6); N /= np.linalg.norm(N, axis=1)[:, None]; Q = Q + N * (.005 * k * np.clip(np.arange(len(Q)) / 14, 0, 1))[:, None]; pt('trim').ribbon(Q, N, .044 if not ROBE else .05, .0055, 'trim', (1, 1, 1))
_ct = BVHTree.FromPolygons([V(p) for p in drape['coat']], FC_['coat']); tv = np.array(part['trim'].v).reshape(2, -1, 6, 3)
for k, R_ in enumerate(tv):  # lift whole rows, evenly along the band, until no edge is below the cloth
    n = np.cross(R_[:, 5] - R_[:, 0], np.gradient(R_[:, 0], axis=0)); n *= np.sign((n * (R_[:, 2] - R_[:, 0])).sum(1))[:, None]; n /= np.linalg.norm(n, axis=1)[:, None]; up = np.zeros(len(R_))
    for i, row in enumerate(R_):
        for x in row[[0, 5]]:
            for y in (x, (x + row[[0, 5]].mean(0)) / 2): c_ = _ct.ray_cast(V(y + n[i] * .04), V(-n[i]), .08); up[i] = max(up[i], .04 - c_[3] + .001 + .004 * k * min(1, i / 14)) if c_[0] is not None else up[i]
    up = np.max([np.roll(np.pad(up, 3, 'edge'), q)[3:-3] for q in (-2, -1, 0, 1, 2)], 0)
    for _ in range(4): up = np.convolve(np.pad(up, 1, 'edge'), (.25, .5, .25), 'valid')
    R_ += (n * up[:, None])[:, None]
o_ = slice(None, None, -1) if np.linalg.norm(tv[0, 0, 0] - tv[1, 0, 5]) < np.linalg.norm(tv[0, 0, 0] - tv[1, 0, 0]) else slice(None)
gap = tv[1, 0, o_] - tv[0, 0]  # both bands meet at the nape: weld them there
for i, w in enumerate((.5, .35, .2, .07)): tv[0, i] += gap * w; tv[1, i] -= gap[o_] * w
part['trim'].v = list(tv.reshape(-1, 3))
# the cloth's neck edge is wider than the band over the shoulders: draw it in under the band
c = drape['coat']; lp = [i for l in loops(FC_['coat']) if rest['coat'][l][:, 2].mean() > 1.3 and np.abs(rest['coat'][l][:, 0]).max() < .2 for i in l]; mid = tv[:, :, [0, 5]].mean(2).reshape(-1, 3); mv_ = np.zeros_like(c)
for i in lp: mv_[i] = mid[np.linalg.norm(mid - c[i], axis=1).argmin()] - c[i]
fix = mv_[lp].copy(); e_ = np.array([x.vertices[:] for x in top.data.edges]); deg = np.zeros(len(c)); np.add.at(deg, e_.ravel(), 1)
for _ in range(30): a = np.zeros_like(c); np.add.at(a, e_[:, 0], mv_[e_[:, 1]]); np.add.at(a, e_[:, 1], mv_[e_[:, 0]]); mv_ = a / deg[:, None] * .97; mv_[lp] = fix
c += mv_
for i in np.where((rest['coat'][:, 2] > 1.25) & (np.abs(rest['coat'][:, 0]) < .2))[0]:  # and keep it clear of the shirt
    r = fpb.find_nearest(V(c[i])); h_ = (V(c[i]) - r[0]).dot(r[1])
    if h_ < .009 and (V(c[i]) - r[0]).length < .05: c[i] += np.array(r[1]) * (.009 - h_)
log('neck edge drawn in by up to', round(float(np.linalg.norm(fix, axis=1).max()), 3))
for ob, m, dirt in zip(garments, (mT, mC, mWrap), (1, .6, .5)):
    d = drape[ob.name]; fs = faces_of(ob); kp = KEEP.get(ob.name, np.ones(len(d))); thin(emit(ob.name, d, big_parts([f for f in fs if any(kp[i] > 0 for i in f)]), m, rest[ob.name], 7, cloth_colour(rest[ob.name], d, dirt) * (1 if KIND != 'skirt' or ob is not extra else (.62 + .45 * PLEAT)[:, None])), .38)
    for l in loops(fs):
        if len(l) < 16 or kp[l].mean() < .5 or (ob is top and rest['coat'][l][:, 2].mean() > 1.3 and np.abs(rest['coat'][l][:, 0]).max() < .2): continue
        P_ = d[l]; P_ = (np.roll(P_, 1, 0) + P_ * 2 + np.roll(P_, -1, 0)) / 4; pt({'trousers': 'T', 'coat': 'C', 'wrap': 'W'}[ob.name]).tube(np.vstack([P_, P_[:1]]), .0036, 'coat', (.85, .85, .85), 5)
# inner collar: closes the neck so nothing modern shows
sh = [f for f in bodyf if all(bc[i][2] > 1.20 and abs(bc[i][0]) < .17 and (bc[i][1] < .02 or bc[i][2] > 1.48) for i in f)]; pt('under').add(fp + fn * .0015, sh, 'under', (.95, .95, .95))  # shirt: the body's own surface, so it bends with it and stays under the coat
for k, sg in enumerate((-1, 1)):  # crossed bands, laid point by point on neck and chest
    p = []
    for a in np.linspace(-.3, 2.1, 22): o = np.array((0, NK[1] + .008, 1.536 - .014 * max(0, a - .6))); e = np.array((sg * math.sin(a), math.cos(a), 0)); r = FB.bvh.ray_cast(V(o), V(e), .16); p.append(np.array(r[0]))
    for z in np.linspace(1.488, 1.275, 20): r = FB.bvh.ray_cast(V((sg * (z - 1.445) * .95, -.7, z)), V((0, 1, 0)), .8); p.append(np.array(r[0]))
    p = [x for x in p if x.shape == (3,)]; assert len(p) > 36, 'inner collar lost its surface'  # a few rays slip through the head/body seam
    p = smooth1(np.array(p), 6); n = np.array([FB.bvh.find_nearest(V(x))[1] for x in p]); n = smooth1(n, 6); n /= np.linalg.norm(n, axis=1)[:, None]; S_ = np.cross(n, np.gradient(p, axis=0)); S_ /= np.linalg.norm(S_, axis=1)[:, None]; G = []
    across = np.linspace(-.025, .025, 9); G = np.stack([p + S_ * t for t in across], 1); Q, N = at_(G.reshape(-1, 3), 0); Q, N = Q.reshape(-1, 9, 3), N.reshape(-1, 9, 3)
    for _ in range(5): Q, N = smooth1(Q, 1), smooth1(N, 1); Q[:, 1:-1] = (Q[:, :-2] + 2 * Q[:, 1:-1] + Q[:, 2:]) / 4
    N /= np.linalg.norm(N, axis=2)[..., None]; Q = Q + N * (np.array([.0005, .0040, .0050, .0052, .0052, .0052, .0050, .0040, .0005]) + .0016 * k)[None, :, None]; m = len(Q)
    pt('under').add(Q.reshape(-1, 3), [(i * 9 + j, (i + 1) * 9 + j, (i + 1) * 9 + j + 1, i * 9 + j + 1) for i in range(m - 1) for j in range(8)], 'under', (1, 1, 1))
if not ROBE:  # belt: twisted cloth sash, tied in front
    o_, dk = (extra or top), drape[(extra or top).name]; bo = Bind(o_); bo.co = rest[o_.name]; bo.bvh = BVHTree.FromPolygons([V(p) for p in bo.co], [tuple(map(int, t)) for t in bo.tri]); ang = np.linspace(0, math.tau, 72, endpoint=False); hits = []
    for a in ang: r = bo.bvh.ray_cast(V((0, .012, wz)), V((math.cos(a), math.sin(a), 0)), 1.2); hits.append(np.array(r[0]))
    Q, N = bo.at(bo.bind(hits), dk, 0); cen = Q.mean(0); rad = (Q - cen); 
    for _ in range(6): Q = (np.roll(Q, 1, 0) + 2 * Q + np.roll(Q, -1, 0)) / 4; N = (np.roll(N, 1, 0) + 2 * N + np.roll(N, -1, 0)) / 4
    N /= np.linalg.norm(N, axis=1)[:, None]; T = np.roll(Q, -1, 0) - np.roll(Q, 1, 0); T /= np.linalg.norm(T, axis=1)[:, None]; U = np.cross(N, T); bp = pt('belt')
    for j in range(4): a = ang * 11 + j * math.tau / 4; cc = Q + N * .010 + U * (np.cos(a) * .013)[:, None] + N * (np.sin(a) * .007)[:, None]; bp.tube(np.vstack([cc, cc[:1]]), .0095, 'belt', (1 - .06 * j,) * 3, 7)
    i0 = int(np.argmin(Q[:, 1] + .35 * np.abs(Q[:, 0] - .07))); k0 = Q[i0] + N[i0] * .024; bp.ball(k0, (.021, .015, .024), 'belt', (.9, .9, .9), 14, 10)
    for sg in (-1, 1):
        n0 = N[i0]; lp = [k0, k0 + T[i0] * sg * .03 + U[i0] * .018 + n0 * .006, k0 + T[i0] * sg * .055 - n0 * .002, k0 + T[i0] * sg * .032 - U[i0] * .016, k0]; bp.ribbon(sample_curve(lp, 22), np.tile(n0, (22, 1)), .016, .005, 'belt', (.95,) * 3); down = V((0, 0, -1)); tail = [k0 + T[i0] * sg * (.006 + .05 * t) + np.array(down) * (.02 + .20 * t) * (1 if sg > 0 else .8) + n0 * (.004 + .016 * t) for t in np.linspace(0, 1, 7)]; bw_ = BVHTree.FromPolygons([V(p) for p in dk], faces_of(o_)); fix = []
        for x in tail: r = bw_.find_nearest(V(x)); d_ = V(x) - r[0]; fix.append(np.array(r[0] + r[1] * .008) if d_.dot(r[1]) < .008 else x)
        bp.ribbon(smooth1(sample_curve(fix, 20), 3), np.tile(n0, (20, 1)), np.linspace(.02, .034, 20), .003, 'belt', (.95,) * 3)

# ------------------------------------------------------------------ head, hands, feet
buv = np.zeros(len(body.data.loops) * 2, np.float32); body.data.uv_layers[0].data.foreach_get('uv', buv); buv = buv.reshape(-1, 2); bl = [tuple(p.loop_indices) for p in body.data.polygons]
def skinned(name, co, W, F, L, uv, m):
    used = sorted({i for f in F for i in f}); k = {v: i for i, v in enumerate(used)}; p = pose_np(pre_twist(co, W, P), W, D)[used]; ob = mesh_ob(f'{NAME}_{name}', p, [tuple(k[i] for i in f) for f in F]); bpy.context.collection.objects.unlink(ob); final.objects.link(ob); ob.data.materials.append(m); ly = ob.data.uv_layers.new(name='uv'); ly.data.foreach_set('uv', uv[[i for l in L for i in l]].ravel()); return ob
sel = [(f, l) for f, l, m in hf if m == 1]; HEAD = skinned('head', hc, hw, [f for f, _ in sel], [l for _, l in sel], huv, mat('head', TX / f'{NAME}_head.jpg', TX / f'{NAME}_head_n.jpg', rough=.52, strength=.9))
sel = [(f, l) for f, l, m in hf if m == 2 and all(1.66 < hc[i][2] < 1.705 and hc[i][1] < -.075 and abs(hc[i][0]) < .06 for i in f)]
if sel and C['head'] in ('Male_Adult_09', 'Male_Adult_10', 'Business_Male_02'): im = next((RB / C['head']).glob('*opacity_color.tga')); skinned('lashes', hc, hw, [f for f, _ in sel], [l for _, l in sel], huv, mat('lashes', im, alpha=True))
isarm = [m == 0 and all(abs(bc[i][0]) > .24 and bc[i][2] > .80 for i in f) for f, m in zip(bfaces, mats)]
if ROBE and POSE == 'sleeves': isarm = [k and all(abs(bc[i][0]) < abs(J['Hand', 'L'][0]) - .02 for i in f) for f, k in zip(bfaces, isarm)]  # hands stay inside the sleeves: nothing to draw
if C['sleeve'] > 1.5: isarm = [k and any(arm_t(bc[i], 'L' if bc[i][0] > 0 else 'R') > min(.95, C['sleeve'] - 1.45) for i in f) for f, k in zip(bfaces, isarm)]  # deep inside a long sleeve: nothing to see
HAND = skinned('arms', bc, bw, [f for f, k in zip(bfaces, isarm) if k], [l for l, k in zip(bl, isarm) if k], buv, mat('arms', TX / f'{NAME}_body.jpg', TX / 'body_n.jpg', rough=.55))
sm = HAND.modifiers.new('s', 'SUBSURF'); sm.levels = 1; me_ = bpy.data.meshes.new_from_object(HAND.evaluated_get(bpy.context.evaluated_depsgraph_get())); HAND.modifiers.clear(); HAND.data = me_; me_.polygons.foreach_set('use_smooth', [True] * len(me_.polygons))  # round elbows and fingertips
if POSE != 'sleeves':
    red = np.clip((.10 - lc[:, 2]) / .10, 0, 1)[:, None] * np.array([.02, .10, .13]); n_ = (1 + .10 * noise(lc, 9) + .06 * noise(lc, 40, 3))[:, None]; emit('legs', legs, lf, mat('legs', TX / f'{NAME}_skin.jpg', None, rough=.6, vcol=True), lc, 5, n_ * (1 - red))

# ------------------------------------------------------------------ headwear
skull = BVHTree.FromPolygons([V(p) for p in hc], [f for f, _, m in hf if m == 1]); HD = D[B + 'Head']; c0 = V((0, .004, 1.685))
def lathe(c, prof, n=96):  # returns verts, faces, uv-rest (cylinder unrolled)
    v = [(c[0] + r * math.cos(a), c[1] + r * math.sin(a), c[2] + z) for z, r in prof for a in np.linspace(0, math.tau, n, endpoint=False)]; return v, [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(prof) - 1) for j in range(n)]
def scalp(dv, c=c0): r = skull.ray_cast(c + dv * .3, -dv, .3); return (r[0] - c).length if r[0] else .1
def brim(phi, f, s, b): cf = math.cos(phi); return s + (f - s) * max(0, cf) ** 1.5 + (b - s) * max(0, -cf) ** 1.2
def headscarf(col, knot=1):
    nu, nv = 112, 40; Kd = V((.10, .80, .62)).normalized(); e1 = Kd.orthogonal().normalized(); e2 = Kd.cross(e1); pts, cs = [], []; Lr = np.array([[0.] * nu] * (nv + 1))
    dirs = []
    for j in range(nv + 1):
        for i in range(nu):
            ph = i / nu * math.tau; zb = brim(ph, 1.748, 1.712, 1.628) + .004 * math.sin(ph * 2 + 1); q = V((math.sin(ph), -math.cos(ph), 0)); r = .095; el0 = math.atan2(zb - c0.z, r); el = el0 + (math.pi / 2 - el0) * (j / nv) ** .95; dv = V((q.x * math.cos(el), q.y * math.cos(el), math.sin(el))).normalized(); dirs.append(dv); Lr[j, i] = scalp(dv)
    for _ in range(3): Lr[1:-1] = (np.roll(Lr, 1, 1)[1:-1] + np.roll(Lr, -1, 1)[1:-1] + Lr[:-2] + Lr[2:] + 2 * Lr[1:-1]) / 6
    for k, dv in enumerate(dirs):
        j, i = divmod(k, nu); ph = i / nu * math.tau; s = math.acos(max(-1, min(1, dv.dot(Kd)))); psi = math.atan2(dv.dot(e2), dv.dot(e1)); w = .35 * math.sin(psi * 3 + 1.3) + .22 * math.sin(s * 5 + psi); f = abs(math.sin((psi + w * .5) * 4.5)) ** .55; f2 = abs(math.sin((psi - w * .4) * 9 + s * 2.2)) ** .7
        a = .0115 * math.exp(-((s - .55) / .55) ** 2); bun = knot * .036 * math.exp(-(s / .40) ** 4); band = .0045 * (1 / (1 + math.exp((j - 9) * 1.6))); roll = .003 * math.sin(min(1, j / 9) * math.pi) ; pinch = -.012 * math.exp(-((s - .47) / .09) ** 2) * knot
        r = Lr[j, i] + .0055 + a * f + .0022 * f2 * min(1, j / 10) + bun + band + roll + pinch - (.004 if j == 0 else 0); pts.append(c0 + dv * r); cs.append((.82 + .22 * f,) * 3)
    F = [(j * nu + i, j * nu + (i + 1) % nu, (j + 1) * nu + (i + 1) % nu, (j + 1) * nu + i) for j in range(nv) for i in range(nu)]
    emit('scarf', np.array([HD @ p for p in pts]), F, linen('scarf', col), np.array(pts), 7, np.array(cs)); p = pt('scarf'); b = c0 + Kd * .145; kn = V((.012, .101, 1.672)); 
    for sg in (-1, 1):
        q = [kn + V((0, 0, .004)), kn + V((sg * .016, .012, -.012)), kn + V((sg * .024, .016, -.05)), kn + V((sg * .020, .010, -.09)), kn + V((sg * .032, .012, -.118))]; Q = sample_curve([HD @ x for x in q], 16); p.ribbon(Q, np.tile(np.array(HD.to_3x3() @ V((0, 1, .1))), (16, 1)), np.linspace(.012, .030, 16), .0025, 'coat', (.95,) * 3)
    p.ball(HD @ kn, (.014, .011, .012), 'coat', (.9,) * 3, 12, 8); return linen('scarf tie', col)
def scholar_cap(col):  # soft black cap: close band below, raised folded crown behind
    nu, nv = 112, 44; pts, cs, dirs = [], [], []; Lr = np.zeros((nv + 1, nu))
    for j in range(nv + 1):
        for i in range(nu): ph = i / nu * math.tau; zb = brim(ph, 1.752, 1.716, 1.660); q = V((math.sin(ph), -math.cos(ph), 0)); el0 = math.atan2(zb - c0.z, .095); el = el0 + (math.pi / 2 - el0) * (j / nv); dv = V((q.x * math.cos(el), q.y * math.cos(el), math.sin(el))).normalized(); dirs.append(dv); Lr[j, i] = scalp(dv)
    for _ in range(4): Lr[1:-1] = (np.roll(Lr, 1, 1)[1:-1] + np.roll(Lr, -1, 1)[1:-1] + Lr[:-2] + Lr[2:] + 2 * Lr[1:-1]) / 6
    bc_, bh = V((0, .030, 1.800)), (.074, .062, .066)
    for k, dv in enumerate(dirs):
        j, i = divmod(k, nu); r0 = Lr[j, i] + .007 + .0045 / (1 + math.exp((j - 9) * 1.5)) - (.004 if j == 0 else 0); lo_, hi_ = 0, .3
        def inside(t): x = c0 + dv * t - bc_; return (abs(x.x) / bh[0]) ** 3.2 + (abs(x.y + .10 * x.z) / bh[1]) ** 3.2 + (abs(x.z) / bh[2]) ** 3.2 < 1
        ts = [t for t in np.linspace(.05, .24, 96) if inside(t)]; rb = max(ts) if ts else 0; t = np.clip(.5 + .5 * (rb - r0) / .012, 0, 1); r = r0 * (1 - t) + rb * t + .012 * t * (1 - t) if rb else r0; x = c0 + dv * r; f = .0016 * math.sin(x.x * 95 + math.sin(x.z * 40) * 1.5) + .0022 * math.sin(x.z * 120 + x.x * 30) * (1 if j > 9 else .2); pts.append(c0 + dv * (r + f)); cs.append((.9 + 40 * f,) * 3)
    G = np.array([p[:] for p in pts]).reshape(nv + 1, nu, 3); 
    for _ in range(2): G[1:-1] = (np.roll(G, 1, 1)[1:-1] + np.roll(G, -1, 1)[1:-1] + G[:-2] + G[2:] + 2 * G[1:-1]) / 6
    F = [(j * nu + i, j * nu + (i + 1) % nu, (j + 1) * nu + (i + 1) % nu, (j + 1) * nu + i) for j in range(nv) for i in range(nu)]; G = G.reshape(-1, 3); emit('cap', np.array([HD @ V(p) for p in G]), F, linen('cap', col), G, 9, np.array(cs)); p = pt('scarf')
    for sg in (-1, 1): q = [V((sg * .018, .104, 1.700)), V((sg * .026, .118, 1.680)), V((sg * .030, .118, 1.62)), V((sg * .036, .108, 1.555)), V((sg * .040, .112, 1.50))]; Q = sample_curve([HD @ x for x in q], 18); p.ribbon(Q, np.tile(np.array(HD.to_3x3() @ V((0, 1, .1))), (18, 1)), .018, .002, 'coat', (.95,) * 3)
    p.ball(HD @ V((0, .102, 1.700)), (.020, .010, .012), 'coat', (.9,) * 3, 12, 8); return linen('cap tie', col)
def tufts():  # a child's hair gathered in two buns with red cord
    p = pt('hair'); dk = lambda k: tuple(np.array((.020, .016, .014)) * k); k = C['bighead'] * .79
    for sg in (-1, 1):
        dv = V((sg * .62, .30, .78)).normalized(); c_ = V((0, 0, .098 * k)) + h[B + 'Head']; o = c_ + dv * (scalp(dv, c_) + .010); u = dv.orthogonal().normalized(); w = dv.cross(u); bun = lambda a, b, r: HD @ (o + (u * math.cos(a) * math.cos(b) + w * math.sin(a) * math.cos(b) + dv * (math.sin(b) + .55)) * r)
        nu, nv = 28, 16; v = [bun(i / nu * math.tau, (j / nv - .5) * math.pi, .034 * (1 + .05 * math.sin(i * 3 + j * 1.7))) for j in range(nv + 1) for i in range(nu)]; p.add(v, [(j * nu + i, j * nu + (i + 1) % nu, (j + 1) * nu + (i + 1) % nu, (j + 1) * nu + i) for j in range(nv) for i in range(nu)], 'coat', [dk(.8 + .5 * (i % 3)) for j in range(nv + 1) for i in range(nu)])
        for i in range(90): a = rng.uniform(0, math.tau); b0 = rng.uniform(-1, .4); tw = rng.uniform(.6, 1.6); p.tube([bun(a + tw * t, b0 + (1.3 - b0) * t, .0348 + .0016 * math.sin(t * 9 + i)) for t in np.linspace(0, 1, 9)], [.0006, .0009, .0009, .0009, .0009, .0009, .0008, .0006, .0002], 'coat', dk(rng.uniform(.8, 2.2)), 4)
        for q in (-.5, .5): pt('cord').tube([HD @ (o + (u * math.cos(a) + w * math.sin(a)) * .026 + dv * (.002 + q * .006)) for a in np.linspace(0, math.tau, 24)], .0032, 'belt', (1, 1, 1), 6)
        for q in (-1, 1): e = o + u * .027; pt('cord').ribbon([HD @ (e + u * (.004 + .012 * t) + w * q * .014 * t - V((0, 0, 1)) * .034 * t * t * 1.3) for t in np.linspace(0, 1, 8)], np.tile(np.array(HD.to_3x3() @ u), (8, 1)), .007, .0015, 'belt', (1, 1, 1))
    return linen('cord', (.42, .05, .04))
tie = tufts() if C.get('bighead') else scholar_cap((.020, .019, .021)) if ROBE and not C.get('scarf') else headscarf(C['scarf'], 0 if C.get('hat') else C.get('knot', 1))
if C.get('hat'):  # wide plaited straw hat over the scarf
    prof = sample_curve([(-.030, .245), (-.018, .24), (.010, .18), (.022, .135), (.045, .118), (.085, .108), (.120, .088), (.140, .050), (.146, .002)], 40); v, F = lathe(np.array((0, .018, 1.756)), [tuple(q) for q in prof] ); v2, F2 = lathe(np.array((0, .018, 1.752)), [tuple(q * (1, .985)) for q in prof]); n_ = len(v); q = np.vstack([v, v2]); emit('hat', np.array([HD @ V(p) for p in q]), list(F) + [tuple(i + n_ for i in f)[::-1] for f in F2], mat('hat', TX / 'weave.jpg', TX / 'weave_n.jpg', (1.25, 1.12, .85), .9), q, 9)
    for sg in (-1, 1): Q = sample_curve([HD @ V(p) for p in ((sg * .105, -.01, 1.75), (sg * .082, -.035, 1.66), (sg * .050, -.058, 1.605), (0, -.062, 1.585))], 24); pt('scarf').tube(Q, .003, 'coat', (.8,) * 3, 6)

# ------------------------------------------------------------------ beard: tapered strands rooted in the skin
def strands(spec):
    p = pt('hair'); face = BVHTree.FromPolygons([V(q) for q in hc], [f for f, _, m in hf if m == 1])
    for (cx, z, sx, sz), n, L, dr, w in spec:
        for _ in range(n):
            x = cx + rng.normal(0, sx) if sx < .02 or abs(cx) > .001 else rng.uniform(-sx, sx); x = min(max(x, cx - 2 * sx), cx + 2 * sx); zz = z + rng.normal(0, sz); r = face.ray_cast(V((x, -.3, zz)), V((0, 1, 0)), .3)
            if r[0] is None: continue
            l = L * rng.uniform(.55, 1.05); dv = V(dr(x)).normalized(); o = r[0] - r[1] * .001; q = [o, o + (r[1] * .30 + dv).normalized() * l * .22]; bend = V((rng.normal(0, .10), rng.normal(-.02, .07), 0))
            wv = V((math.sin(o.x * 900 + 1) * .13, math.sin(o.x * 620) * .10, 0))
            for t in (.5, .78, 1): q.append(o + r[1] * (.003 + l * .05) + dv * l * t + (bend + wv * math.sin(t * 4)) * l * t * t + V((-x * .55 * t * (L > .06), 0, 0)))
            Q = [np.array(HD @ s) for s in q]; Q = sample_curve(Q, 8); wd = w * np.array([.8, 1, 1, .95, .85, .65, .4, .12]); g_ = rng.uniform(.7, 1.5) * (1 + (rng.random() < .12) * 2.2); sd = np.array(HD.to_3x3() @ V((math.cos(a_ := rng.uniform(-.7, .7)), math.sin(a_), 0))); v = np.stack([Q - sd * wd[:, None] / 2, Q + np.array(HD.to_3x3() @ V((0, -.0004, 0))), Q + sd * wd[:, None] / 2], 1).reshape(-1, 3); p.add(v, [(i * 3 + j, i * 3 + j + 1, i * 3 + j + 4, i * 3 + j + 3) for i in range(7) for j in (0, 1)], 'coat', (.23 * min(g_, 2), .22 * min(g_, 2), .20 * min(g_, 2)) if C.get('grey') else (.016 * g_, .013 * g_, .012 * g_))
BEARD = C.get('beard')
if BEARD == 'long': strands([((0, 1.573, .012, .005), 420, .185, lambda x: (x * 2, -.14, -1), .0011), ((0, 1.592, .009, .003), 80, .045, lambda x: (x * 3, -.2, -1), .0009), ((.014, 1.6315, .009, .0013), 150, .027, lambda x: (.42 + 14 * abs(x), -.12, -1), .0008), ((-.014, 1.6315, .009, .0013), 150, .027, lambda x: (-.42 - 14 * abs(x), -.12, -1), .0008)])
if BEARD == 'light': strands([((.014, 1.6315, .009, .0014), 110, .020, lambda x: (.6, -.12, -.9), .0008), ((-.014, 1.6315, .009, .0014), 110, .020, lambda x: (-.6, -.12, -.9), .0008), ((0, 1.576, .010, .004), 80, .024, lambda x: (x * 6, -.3, -1), .0012)])
if BEARD == 'chin': strands([((.014, 1.6315, .009, .0013), 130, .022, lambda x: (.5, -.12, -1), .0008), ((-.014, 1.6315, .009, .0013), 130, .022, lambda x: (-.5, -.12, -1), .0008), ((0, 1.575, .011, .005), 260, .055, lambda x: (x * 4, -.2, -1), .0010)])
if BEARD == 'full': strands([((.014, 1.6315, .009, .0014), 100, .030, lambda x: (.55 + 12 * abs(x), -.12, -1), .0010), ((-.014, 1.6315, .009, .0014), 100, .030, lambda x: (-.55 - 12 * abs(x), -.12, -1), .0010), ((0, 1.578, .030, .009), 400, .065, lambda x: (x * 5, -.25, -1), .0015)] + [((sg * .050, 1.596, .009, .010), 130, .034, lambda x: (x * 4, -.15, -1), .0014) for sg in (1, -1)] + [((sg * .066, 1.628, .004, .016), 50, .018, lambda x: (x * 2, -.1, -1), .0011) for sg in (1, -1)])

# ------------------------------------------------------------------ footwear
fb = BVHTree.FromPolygons([V(p) for p in lc], lf)
for s, sg in (('L', 1), ('R', -1)):
    ft, to = f'{B}{s} Foot', f'{B}{s} Toe0'; ty = h[to].y; q = lc[(lc[:, 0] * sg > 0) & (lc[:, 2] < .045)]; cx = q[:, 0].mean(); ol = outline(q[:, :2], 48, .0035)
    def bend(p):  # follow foot and toe bones like the skin does
        w = min(1, max(0, (ty + .012 - p[1]) / .024)); return np.array((D[ft] @ V(p)) * (1 - w) + (D[to] @ V(p)) * w)
    zb = float(q[:, 2].min())
    if C.get('sandal'):
        p = pt('straw'); vv = [bend((x[0], x[1], zb + z)) for z, g_ in ((-.012, .97), (-.008, 1.0), (.001, 1.0), (.004, .97)) for x in ol.mean(0) + (ol - ol.mean(0)) * g_]; n = 48; p.add(vv, [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(3) for j in range(n)] + [tuple(range(n))[::-1], tuple(range(3 * n, 4 * n))], 'straw', (1, 1, 1))
        def over(y0, y1, r=.0032, lift=.003):  # strap hugging the instep from one side of the sole to the other
            Q = []
            for a in np.linspace(0, math.pi, 22): y = y0 + (y1 - y0) * a / math.pi; o = V((cx + sg * .004, y, zb + .012)); dv = V((math.cos(a), 0, math.sin(a))); r_ = fb.ray_cast(o + dv * .16, -dv, .16); Q.append(bend(np.array(r_[0]) + np.array(dv) * (lift + r)) if r_[0] else None)
            Q = [x for x in Q if x is not None]; p.tube(smooth1(np.array(Q), 1), r, 'straw', (.9, .9, .9), 7)
        for y0, y1 in ((ty + .012, ty + .012), (ty + .004, ty + .050), (ty + .050, ty + .004), (ty + .055, ty + .055), (ty + .085, ty + .085)): over(y0, y1)
        Q = []
        for a in np.linspace(0, math.tau, 40): dv = V((math.cos(a), math.sin(a), 0)); o = V((h[ft].x, h[ft].y + .006, .088 + .012 * math.sin(a))); r_ = fb.ray_cast(o + dv * .16, -dv, .16); Q.append(bend(np.array(r_[0]) + np.array(dv) * .005))
        p.tube(Q, .0032, 'straw', (.9, .9, .9), 7); [p.tube([bend((cx + k * .031, h[ft].y + .012, zb + .004)), bend((h[ft].x + k * .036, h[ft].y + .008, .05)), bend((h[ft].x + k * .036, h[ft].y + .002, .088))], .003, 'straw', (.9, .9, .9), 6) for k in (-1, 1)]
if ROBE or C.get('shoes'):  # black cloth shoes: blurred distance field round the foot, so no toes show
    from mathutils.kdtree import KDTree
    kd = KDTree(len(lc)); [kd.insert(V(p), i) for i, p in enumerate(lc)]; kd.balance(); sv, sf = [], []
    for s, sg in (('L', 1), ('R', -1)):
        q = lc[(lc[:, 0] * sg > 0) & (lc[:, 2] < .16)]; l0 = q.min(0) - .035; ax = [np.arange(a, b, .005) for a, b in zip(l0, q.max(0) + .035)]; Y = np.stack(np.meshgrid(*ax, indexing='ij'), -1); f = np.empty(Y.shape[:3])
        for i in np.ndindex(f.shape): r = fb.find_nearest(V(Y[i])); f[i] = r[3] if (V(Y[i]) - r[0]).dot(r[1]) > 0 else -r[3]
        f[..., -8:] = .03  # np.roll wraps round: keep the shin at the top from reappearing under the sole
        for _ in range(7):
            for k in range(3): f = np.roll(f, 1, k) / 4 + f / 2 + np.roll(f, -1, k) / 4
        f = np.maximum(f - .010, Y[..., 2] - .125); g_ = vdb.FloatGrid(); g_.copyFromArray(np.clip(f, -.02, .02).astype(np.float32)); g_.background = .02; a, b = g_.convertToQuads(0.0); n0 = len(sv); sv += list(np.array(a) * .005 + l0); sf += [tuple(int(i) + n0 for i in x) for x in b]
    sh = np.array(sv); ws = np.array([W_leg[kd.find(V(p))[1]] for p in sh]); thin(emit('shoes', pose_np(sh, ws, D), sf, linen('shoes', (.022, .020, .022)), sh, 9), .3)
    for s, sg in (('L', 1), ('R', -1)):
        q = sh[(sh[:, 0] * sg > 0) & (sh[:, 2] < .05)]; ol = outline(q[:, :2], 48, .002); zb = q[:, 2].min(); n = 48; vv = [np.array(D[f'{B}{s} Foot'] @ V((x[0], x[1], zb + z))) for z in (-.002, .004, .010) for x in ol]; pt('sole').add(vv, [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(2) for j in range(n)] + [tuple(range(n))[::-1], tuple(range(2 * n, 3 * n))], 'trim', (1, 1, 1))

# ------------------------------------------------------------------ props
def rope(p, a, b, r=.004, twist=60, col=(1, 1, 1)):
    a, b = np.array(a), np.array(b); d = b - a; L = np.linalg.norm(d); d /= L; u = np.cross(d, (.3, 1, .2)); u /= np.linalg.norm(u); w = np.cross(d, u); t = np.linspace(0, 1, max(4, int(L / .018)))
    for k in (0, math.pi): a_ = t * L * twist * 3 + k; p.tube(a + d * (t * L)[:, None] + (u * np.cos(a_)[:, None] + w * np.sin(a_)[:, None]) * r * .55, r * .62, 'belt', col, 4)
def uv_cyl(ob, prof, n, ku, kv):
    s = np.r_[0, np.cumsum(np.hypot(np.diff([p[0] for p in prof]), np.diff([p[1] for p in prof])))]; uv = []
    for i in range(len(prof) - 1):
        for j in range(n): uv += [(j / n * ku, s[i] * kv), ((j + 1) / n * ku, s[i] * kv), ((j + 1) / n * ku, s[i + 1] * kv), (j / n * ku, s[i + 1] * kv)]
    ob.data.uv_layers[0].data.foreach_set('uv', np.array(uv, np.float32).ravel())
if POSE == 'shoulder':
    c, d, r = rods['pole']; d = np.array(d); c = np.array(c); p = pt('pole'); t = np.linspace(-.92, .92, 41); p.tube([c + d * x + np.array((0, 0, -.045 * (x / .92) ** 2)) for x in t], .0175 - .006 * np.abs(t / .92) ** 2, 'belt', (1, 1, 1), 14); mW = mat('weave', TX / 'weave.jpg', TX / 'weave_n.jpg', (.95, .86, .72), .8, 1, True)
    for sg in (-1, 1):
        e = c + d * sg * .84 + np.array((0, 0, -.045 * .83)); z0 = .20; H = .40; b = np.array((e[0], e[1], z0)); prof = [(.0, .03), (0, .125), (.012, .150), (.10, .172), (.22, .184), (.34, .178), (H, .170), (H + .008, .176), (H + .012, .168), (H - .01, .160), (H - .06, .160)]; v, F = lathe(b, prof); ob = emit(f'basket{sg}', np.array(v), F, mW); uv_cyl(ob, prof, 96, 8, 5.5)
        lid = [(H - .035, .160), (H + .0, .150), (H + .035, .115), (H + .058, .06), (H + .064, .002)]; v, F = lathe(b, lid); ob = emit(f'lid{sg}', np.array(v), F, linen(f'load{sg}', (.30, .24, .15) if sg > 0 else (.17, .15, .12)), None, 7, None); q = coords(ob); n_ = noise(q, 16, sg * 3); ob.data.vertices.foreach_set('co', (q + np.array((0, 0, 1)) * (n_ * .020 * np.clip((.165 - np.hypot(*(q - b)[:, :2].T)) / .05, 0, 1))[:, None]).ravel()); rp = pt('rope')
        for z, rr in ((.055, .163), (H - .02, .1755)): a = np.linspace(0, math.tau, 48); [rp.tube([b + (math.cos(x) * (rr + .004), math.sin(x) * (rr + .004), z + k * .008) for x in a], .005, 'belt', (.9, .9, .9), 6) for k in (-1, 0, 1)]
        top_ = e + np.array((0, 0, -.018)); hook = top_ + (0, 0, -.05); rope(rp, top_ + (0, 0, .03), hook, .005)
        for a in np.arange(4) * math.pi / 2 + .5: q = b + (math.cos(a) * .184, math.sin(a) * .184, H - .02); rope(rp, hook, q, .0045); rope(rp, q, b + (math.cos(a) * .190, math.sin(a) * .190, .20), .0045); rope(rp, b + (math.cos(a) * .190, math.sin(a) * .190, .20), b + (math.cos(a) * .160, math.sin(a) * .160, .03), .0045)
        rp.ball(hook, (.012, .012, .016), 'belt', (.9, .9, .9), 10, 8); a = np.linspace(0, math.tau, 16); [rp.tube([e + d * k * .008 + (math.cos(x) * .0165 * d[1] * -1, 0, math.sin(x) * .0165) for x in a], .004, 'belt', (.9, .9, .9), 6) for k in (-1, 0, 1)]
if POSE == 'pole':
    c, d, r = rods['pole']; d, c = np.array(d), np.array(c); p = pt('pole'); t = [-.09]
    while t[-1] < 4.2: t += [t[-1] + .004, t[-1] + .010, t[-1] + .016, t[-1] + .30]
    k = len(t); rr = np.array([r * (1 + (.10 if i % 4 in (1, 2) else 0)) for i in range(k)]); p.tube([c + d * x for x in t], rr, 'belt', (1, 1, 1), 14)
    y0 = float(legs[:, 1].min()) - .10; y1 = float(legs[:, 1].max()) + .22; w = (y1 - y0) / 4; bx = []  # strip of deck under the feet
    for i in range(4): bx.append(((-.75, y0 + i * w + .004, -.045), (.75, y0 + (i + 1) * w - .004, 0)))
    bx.append(((-.75, y0 + .02, -.62), (.75, y0 + .07, -.045))); bx.append(((-.75, y1 - .07, -.62), (.75, y1 - .02, -.045)))
    for a_, b_ in bx: pt('deck').add([(x, y, z) for x in (a_[0], b_[0]) for y in (a_[1], b_[1]) for z in (a_[2], b_[2])], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], 'belt', (1, 1, 1))
palm = {}
for s, sx in (('L', 1), ('R', -1)):  # centre of each palm and the direction it faces
    k = [P.H[f'{B}{s} Finger{i}'] for i in (1, 2, 3, 4)]; w_ = P.H[f'{B}{s} Hand']; f_ = sum(k, V()) / 4 - w_; n_ = f_.cross(k[0] - k[3]).normalized() * sx; palm[s] = (w_ + f_ * .62, n_)
if C.get('apron'):  # square bib laid on the coat, two straps, tied at the hips with a cord
    ax_ = np.linspace(-.165, .165, 34); az = np.linspace(.86, 1.285, 44); G, NN = [], []
    for z in az:
        for x in ax_: r = bt.bvh.ray_cast(V((x * (1 if z < 1.2 else 1), -.7, z)), V((0, 1, 0)), .75); G.append(r[0] if r[0] is not None else bt.bvh.find_nearest(V((x, -.15, z)))[0])
    Q, N = bt.at(bt.bind([np.array(g) for g in G]), drape['coat'], .008); Q, N = Q.reshape(44, 34, 3), N.reshape(44, 34, 3)
    for _ in range(10):  # bridges the small folds instead of copying them
        E_ = np.pad(Q, ((1, 1), (1, 1), (0, 0)), 'reflect', reflect_type='odd'); S_ = (E_[:-2, 1:-1] + E_[2:, 1:-1] + E_[1:-1, :-2] + E_[1:-1, 2:] + 4 * Q) / 8; Q = S_
    nc = len(drape['coat']); t_ = BVHTree.FromPolygons([V(p) for p in drape['coat']] + [V(p) for p in part['trim'].v], FC_['coat'] + [tuple(i + nc for i in f) for f in part['trim'].f]); q = Q.reshape(-1, 3); fw_ = np.array(D[B + 'Spine'].to_3x3() @ V((0, -1, 0)))
    li = np.array([(.10 - r[3]) if (r := t_.ray_cast(V(x + fw_ * .10), V(-fw_), .2))[0] is not None else -9 for x in q]).reshape(44, 34); li = np.clip(li + .007, 0, .08)
    for _ in range(3): li = np.maximum(li, (np.roll(li, 1, 0) + np.roll(li, -1, 0) + np.roll(li, 1, 1) + np.roll(li, -1, 1)) / 4)
    Q = Q + fw_ * li[..., None]; ap = pt('apron'); q = Q.reshape(-1, 3); k_ = len(q); F = [(j * 34 + i, j * 34 + i + 1, (j + 1) * 34 + i + 1, (j + 1) * 34 + i) for j in range(43) for i in range(33)]; ap.add(np.vstack([q, q - fw_ * .003]), F + [tuple(i + k_ for i in f[::-1]) for f in F], 'coat', (1, 1, 1))
    ed = np.vstack([Q[0], Q[1:, -1], Q[-1, ::-1][1:], Q[::-1, 0][1:]]); ap.tube(ed + fw_ * .001, .0032, 'coat', (.85,) * 3, 5)
    for sg, i in ((-1, 1), (1, 32)):
        ln = [np.array(bt.bvh.ray_cast(V((sg * x, -.7, z)), V((0, 1, 0)), .75)[0]) for x, z in zip(np.linspace(.155, .150, 10), np.linspace(1.27, 1.44, 10))] + [np.array(bt.bvh.find_nearest(V((sg * .150, y, z)))[0]) for y, z in ((-.03, 1.50), (.02, 1.51), (.06, 1.49), (.10, 1.45))] + [np.array(bt.bvh.ray_cast(V((sg * x, .7, z)), V((0, -1, 0)), .75)[0]) for x, z in zip(np.linspace(.140, .05, 14), np.linspace(1.40, wz - .072, 14))]
        a_, n_ = bt.at(bt.bind(ln), drape['coat'], .009); a_, n_ = smooth1(sample_curve(a_, 70), 3), smooth1(sample_curve(n_, 70), 3); ap.ribbon(a_ + n_ * .002, n_, .022, .003, 'coat', (.92,) * 3)
    hip = [bt.bvh.ray_cast(V((0, .012, wz - .075)), V((math.cos(a), math.sin(a), 0)), 1.2)[0] for a in np.linspace(0, math.tau, 72, endpoint=False)]; a_, n_ = bt.at(bt.bind([np.array(x) for x in hip]), drape['coat'], .012)
    for _ in range(6): a_, n_ = [(np.roll(x, 1, 0) + 2 * x + np.roll(x, -1, 0)) / 4 for x in (a_, n_)]
    ta = BVHTree.FromPolygons([V(p) for p in ap.v], ap.f); a_ = np.array([max((np.array(r[0]) + d_ * .006 if (r := ta.ray_cast(V(x + d_ * .08), V(-d_), .10))[0] is not None else x, x), key=lambda y: (y - x) @ d_) for x, d_ in zip(a_, n_ / np.linalg.norm(n_, axis=1)[:, None])]); a_ = (np.roll(a_, 1, 0) + 2 * a_ + np.roll(a_, -1, 0)) / 4; ap.tube(np.vstack([a_, a_[:1]]), .0055, 'coat', (.55, .5, .45), 7)
for s, what in C.get('hold', {}).items():
    c_, n_ = palm[s]; c_ = np.array(c_)
    if what == 'bowls':  # two bowls of food on a small wooden tray (the tray is a guess; the painting shows two bowls over the hand)
        assert n_.z > .8, 'palm must face up'; base = c_ + (0, 0, .024); base = base + np.array((0, 0, max(0, float(coords(HAND)[np.linalg.norm(coords(HAND)[:, :2] - base[:2], axis=1) < .16][:, 2].max()) - base[2] + .001) if (np.linalg.norm(coords(HAND)[:, :2] - base[:2], axis=1) < .16).any() else 0)); log('tray lifted to', base.round(3), 'palm', c_.round(3))
        tr = [(0, .001), (0, .150), (.004, .156), (.020, .160), (.021, .154), (.008, .149), (.007, .001)]; v, F = lathe(base, tr); emit('tray', np.array(v), F, mat('lacquer', TX / 'wood.jpg', None, (.30, .12, .07), .45), None, 4)
        for i, a in enumerate((.35, .35 + math.pi)):
            b = base + (math.cos(a) * .072, math.sin(a) * .072, .008); bowl = [(0, .001), (0, .026), (.010, .027), (.014, .034), (.030, .054), (.052, .066), (.054, .0665), (.053, .064), (.034, .054), (.020, .036), (.016, .001)]; v, F = lathe(b, bowl); emit(f'bowl{i}', np.array(v), F, mat('celadon', None, None, (.36, .42, .34), .22), None, 4)
            v, F = lathe(b, [(.040, .0575), (.046, .045), (.052, .022), (.054, .001)], 64); v = np.array(v); v[:, 2] += noise(v, 60, i) * .008; emit(f'food{i}', v, F, mat(f'food{i}', TX / 'linen_diff.jpg', None, ((.62, .52, .34), (.40, .26, .13))[i], .7), None, 20)
            for j in range(26): a2, r2 = rng.uniform(0, math.tau), .046 * math.sqrt(rng.random()); pt(f'bits{i}').ball(b + (math.cos(a2) * r2, math.sin(a2) * r2, .056 - .10 * r2), rng.uniform(.005, .010, 3) * (1, 1, .7), 'coat', tuple(np.array(((.70, .58, .36), (.45, .25, .10))[i]) * rng.uniform(.7, 1.3)), 8, 6)
    if what == 'bowl':  # one bowl of rice on the open palm
        assert n_.z > .7, 'palm must face up'; b = c_ + (0, 0, .020); v, F = lathe(b, [(0, .001), (0, .026), (.010, .027), (.014, .034), (.030, .054), (.052, .066), (.054, .0665), (.053, .064), (.034, .054), (.020, .036), (.016, .001)]); emit('bowl0', np.array(v), F, mat('celadon', None, None, (.36, .42, .34), .22), None, 4)
        v, F = lathe(b, [(.040, .0575), (.046, .045), (.052, .022), (.054, .001)], 64); v = np.array(v); v[:, 2] += noise(v, 60, 0) * .008; emit('food0', v, F, mat('food0', TX / 'linen_diff.jpg', None, (.75, .70, .58), .7), None, 20)
    if what == 'pouch':  # cloth bundle hanging from the closed hand
        kn = np.array(c_ + np.array(n_) * .022); u_ = np.array(UP); p = pt('pouch'); prof = [(-.030, .013), (0, .010), (.025, .014), (.050, .034), (.100, .056), (.160, .066), (.205, .058), (.232, .034), (.240, .001)]; prof = sample_curve(prof, 36); nu = 48; v = []
        for z, r in prof:
            for a in np.linspace(0, math.tau, nu, endpoint=False): f_ = 1 + .16 * math.sin(a * 7 + z * 9) * max(0, 1 - z / .2); v.append(kn - u_ * z + np.array((math.cos(a) * r * f_, math.sin(a) * r * .72 * f_, 0)))
        p.add(v, [(i * nu + j, (i + 1) * nu + j, (i + 1) * nu + (j + 1) % nu, i * nu + (j + 1) % nu) for i in range(len(prof) - 1) for j in range(nu)], 'coat', (1, 1, 1))
if POSE == 'ride':
    dk = 1 / C['scale']; donkey.emit_all(DK, final.objects.link, donkey.materials(), dk); c, d, r = (np.array(q) if k < 2 else q for k, q in enumerate(rods['pole'])); t = np.linspace(-.13, .66, 24); pt('stick').tube([c + d * x + np.array((0, 0, -.035 * max(0, x) ** 2)) for x in t], np.linspace(r, .0035, 24), 'belt', (1, 1, 1), 9)
    c, d, r = (np.array(q) if k < 2 else q for k, q in enumerate(rods['reins'])); db = BVHTree.FromPolygons([V(p) for p in DK['v'] * dk], DK['f'])  # both reins run beside the neck into the closed right hand
    for sx, q in zip((1, -1), DK['rings']):
        q = q * dk; m = db.find_nearest(V((sx * .30, -.62 * dk, (1.16 + .62 * C.get('climb', 0)) * dk)))[0]; L = sample_curve([q, q * .5 + np.array(m) * .5 + np.array((sx * .05, .0, -.02)), np.array(m) + (sx * .03, 0, 0), (c + d * .07) * .55 + np.array(m) * .45 + (sx * .012, 0, .0), c + d * .07 + (sx * .004, 0, -.012), c + d * .035 + (0, 0, sx * .002), c - d * .05, c - d * .12 - (0, 0, .05), c - d * .13 - (sx * .02, 0, .16)], 70)
        for i, p in enumerate(L):
            a = db.find_nearest(V(p), .3)
            if a[0] is not None and (V(p) - a[0]).dot(a[1]) < .008 and np.linalg.norm(p - c) > .16: L[i] = np.array(a[0] + a[1] * .008)
        for _ in range(4): L[1:-1] = (L[:-2] + 2 * L[1:-1] + L[2:]) / 4
        pt('reins').tube(L, .0042, 'coat', (1, 1, 1), 7)
MAT = dict(stick=mat('stick', None, None, (.20, .12, .07), .6), reins=mat('reins', None, None, (.10, .055, .032), .7), apron=linen('apron', C.get('apron', (1, 1, 1))), cord=tie, pouch=linen('pouch', (.30, .24, .16)), bits0=mat('bits', vcol=True, rough=.7), bits1=mat('bits', vcol=True, rough=.7), T=mT, C=mC, W=mWrap, trim=mTrim, under=mUnder, belt=linen('belt', C.get('belt', (.11, .115, .12))), scarf=tie, hair=mat('beard', vcol=True, rough=.6), straw=mat('straw', TX / 'weave.jpg', TX / 'weave_n.jpg', (1.3, 1.25, 1.1), .85, .8, True), sole=linen('sole', (.72, .68, .60)), pole=mat('pole', TX / 'wood.jpg', None, (.42, .30, .18) if POSE == 'shoulder' else (.50, .42, .22), .55, vcol=True), deck=mat('deck', TX / 'wood.jpg', None, (.20, .175, .145), .85, vcol=True), rope=mat('rope', None, None, (.30, .21, .11), .9))
for k, p in part.items():
    o_ = emit(k, np.array(p.v), p.f, MAT[k], None, dict(straw=9, pole=2, deck=.8).get(k, 7), np.array(p.c))
    if k == 'deck': o_.data.shade_flat()

# ------------------------------------------------------------------ checks: cloth against skin and rods against hands
tris = 0
for ob in final.objects: tris += sum(len(p.vertices) - 2 for p in ob.data.polygons)
def inside(a, b, tol):  # verts of a deeper than tol under the closed-ish surface b
    t = BVHTree.FromPolygons([V(p) for p in b[0]], b[1]); return sum(1 for p in a if (r := t.find_nearest(V(p), .05))[0] is not None and (V(p) - r[0]).dot(r[1]) < -tol)
for ob in garments: print('CHECK', NAME, ob.name, 'visible verts inside body >6mm', inside(drape[ob.name][KEEP.get(ob.name, np.ones(len(drape[ob.name]))) > 0], (cb, bodyf), .006), 'of', len(drape[ob.name]))
if rods:
    c, d, r = rods['pole']; hv = coords(HAND); t = (hv - np.array(c)) @ np.array(d); q = np.linalg.norm(hv - np.array(c) - t[:, None] * np.array(d), axis=1); near = (q < .06); print('CHECK', NAME, 'hand verts inside pole >3mm', int((q < r - .003).sum()), 'deepest mm', round(float((r - q.min()) * 1000), 1), 'touching', int((np.abs(q - r) < .006).sum())); hv = coords(HEAD); t = (hv - np.array(c)) @ np.array(d); q = np.linalg.norm(hv - np.array(c) - t[:, None] * np.array(d), axis=1); q_ = np.vstack([drape[g.name][KEEP.get(g.name, np.ones(len(drape[g.name]))) > 0] for g in garments]); t = (q_ - np.array(c)) @ np.array(d); k_ = np.linalg.norm(q_ - np.array(c) - t[:, None] * np.array(d), axis=1); print('CHECK', NAME, 'cloth verts inside pole', int(((k_ < r) & (t > (-.09 if POSE == 'pole' else -.9))).sum())); print('CHECK', NAME, 'pole to head/neck gap mm', round(float((q.min() - r) * 1000), 1))
hv = pose_np(pre_twist(bc, bw, P), bw, D); two = [[i for i in range(len(bc)) if bc[i][0] * k > .56 and bc[i][2] > .6] for k in (1, -1)]; hf_ = [f for f, k in zip(bfaces, isarm) if k and all(bc[i][0] > .30 for i in f)]; print('CHECK', NAME, 'right-hand verts inside left hand >2mm', inside(hv[two[1]], (hv, hf_), .002)); print('CHECK', NAME, 'triangles', tris)
for ob in list(bpy.data.objects):
    if ob.name not in final.objects: bpy.data.objects.remove(ob)
root = bpy.data.objects.new(NAME, None); final.objects.link(root)
for ob in final.objects:
    if ob is not root: ob.parent = root
root.scale = (C['scale'],) * 3; OUT.mkdir(parents=True, exist_ok=True); bpy.ops.outliner.orphans_purge(do_recursive=True); bpy.ops.wm.save_as_mainfile(filepath=str(OUT / f'{NAME}.blend')); log('saved')
