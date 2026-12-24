"""A saddled, walking donkey reshaped from a CC0 horse (source/models/horse_cc0).

build() returns plain arrays in metres, head towards -y, hooves on z = 0.  Preview: tools/bl.sh tools/donkey.py -- OUT.jpg
"""
import math, pathlib, sys
import numpy as np
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); from human import Part, sample_curve
SRC = pathlib.Path(__file__).resolve().parent.parent / 'source/models/horse_cc0'
sm = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1))
def turn(p, c, ax, a):  # rotate points about axis x or z through c by per-point angles
    i, j = ((1, 2), (0, 1))[ax == 'z']; q = p - c; o = p.copy(); o[:, i] = c[i] + q[:, i] * np.cos(a) - q[:, j] * np.sin(a); o[:, j] = c[j] + q[:, i] * np.sin(a) + q[:, j] * np.cos(a); return o
def rot(a, b):  # rotation matrix taking direction a to b
    return np.array(V(a).rotation_difference(V(b)).to_matrix())

def shape(v, look):
    """Horse to donkey, then the walk; v in the source units (about 5.2 to the metre)."""
    r = v.copy()
    for s in (1, -1):  # ears: long, upright, a little apart
        b, tip = np.array((s * .62, -6.80, 3.88)), np.array((s * .95, -7.40, 4.60)); d = tip - b; L = np.linalg.norm(d); d /= L; t = (r - b) @ d; off = r - b - t[:, None] * d; m = (r[:, 0] * s > .44) & (t > 0) & (np.linalg.norm(off, axis=1) < .42) & (r[:, 2] > 3.86); w = sm(t / .22)[:, None]
        nd = np.array((s * .42, .12, 1)); nd /= np.linalg.norm(nd); new = b + (off * 1.18) @ rot(d, nd).T + (np.maximum(t, 0) * 2.05)[:, None] * nd; v = np.where(m[:, None], v * (1 - w) + new * w, v)
    w = sm((-5.2 - r[:, 1]) / 1.1)[:, None]; pv = np.array((0, -6.2, 3.3)); v = v + (v - pv) * .13 * w; v[:, 0] *= 1 + .06 * w[:, 0]  # big head
    v[:, 0] *= np.where(r[:, 1] > -4.5, .88, .88 + .10 * sm((-4.5 - r[:, 1]) / 1.2)); nk = sm((-2.6 - r[:, 1]) / 1.2) * sm((r[:, 1] + 6.2) / 1.2); v[:, 2] -= nk * .28 * sm((r[:, 2] - 2.2) / 1.2)  # narrower, less crest
    # walk: hip or shoulder, knee or hock, fetlock; hooves stay level unless lifted
    for s, front, joints in ((-1, 1, ((-.7, .20), (-4.2, -.20))), (1, 1, ((-.7, -.34), (-2.45, .80), (-4.2, .45))), (1, 0, ((-.3, .24), (-4.15, -.24))), (-1, 0, ((-.3, -.26), (-2.15, .10), (-4.15, .16)))):
        yp = -2.65 if front else 3.05; m = sm(r[:, 0] * s / .25) * np.where(r[:, 2] < -1.0, (r[:, 1] < 0) == bool(front), sm((1.45 - np.abs(r[:, 1] - yp)) / .6)); cs = []
        leg = (r[:, 0] * s > .02) & ((r[:, 1] < 0) == bool(front)) & (r[:, 2] < -1.0)
        for z, a in joints: q = r[leg & (np.abs(r[:, 2] - z) < .3)]; cs.append(np.array((s * .8, (q[:, 1].min() + q[:, 1].max()) / 2 if z < -1.5 else yp, z)))
        for k in range(len(joints)):
            z, a = joints[k]; wd = .9 if k == 0 else .22; w = sm((z + wd * .5 - r[:, 2]) / wd) * m; v = turn(v, cs[k], 'x', a * w)
            for j in range(k + 1, len(cs)): cs[j] = turn(cs[j][None], cs[k], 'x', np.array([a]))[0]
        if not (front and s == 1):  # planted: reach the ground with the whole leg
            low = v[leg & (r[:, 2] < -4)][:, 2].min(); v[:, 2] += (-5.0 - low) * sm((-.6 - r[:, 2]) / 3.2) * m
    # head and neck turn, a little at each vertebra
    ys = np.linspace(-3.2, -6.0, 9); mid = np.stack([0 * ys, ys, 2.4 + 0 * ys], 1); a = look / len(ys)
    for k, y in enumerate(ys): v = turn(v, mid[k], 'z', a * sm((y + .25 - r[:, 1]) / .5)); mid[k + 1:] = turn(mid[k + 1:], mid[k], 'z', np.full(len(ys) - k - 1, a))
    return v

def build(back=1.09, look=-.55, stripe=True, climb=0):
    """back: height of the bare back under the rider."""
    d = np.load(SRC / 'horse.npz'); v0 = d['v']; F = [tuple(int(i) for i in f if i >= 0) for f in d['f']]; LI = [tuple(int(i) for i in f if i >= 0) for f in d['l']]; n = len(v0)
    p = shape(np.vstack([v0, d['eyes']]), look); K = back / (2.84 + 5.0); S = np.array((K, K * .93, K)); p = (p + (0, 0, 5.0)) * S; v, eyes = p[:n], p[n:]; r = v0
    # coat: grey-brown, pale muzzle, eye rings, belly and inner legs, dark cross on back and shoulders
    g_ = lambda x, m, s: np.exp(-((x - m) / s) ** 2); col = np.tile((.205, .165, .130), (n, 1)); mix = lambda c, w: col * (1 - w[:, None]) + np.array(c) * w[:, None]
    noise = np.sin(r[:, 0] * 3.1 + r[:, 1] * 1.7) * np.sin(r[:, 2] * 2.3 + 1) * .5; col *= (1 + .10 * noise)[:, None]; pale = (.52, .46, .37)
    legs_ = sm((-1.2 - r[:, 2]) / 1.5); col = mix((.27, .225, .18), legs_ * .7); col = mix(pale, sm((-.35 - r[:, 2]) / .6) * (np.abs(r[:, 1]) < 1.6) * (r[:, 2] > -1.3) * .85)
    muz = sm((2.35 - r[:, 2] - (r[:, 1] + 7.5) * .5) / .5) * (r[:, 1] < -6.6); col = mix(pale, muz * .95); [col := mix(pale, .85 * np.exp(-(np.linalg.norm(r - e, axis=1) / .42) ** 2)) for e in d['eyes']]; col = mix((.06, .05, .05), sm((1.35 - r[:, 2] - (r[:, 1] + 8) * .3) / .3) * (r[:, 1] < -7.6) * .8)
    ear = sm((r[:, 2] - 4.35) / .2) * (np.abs(r[:, 0]) > .6); col = mix((.05, .042, .038), ear * .85); col = mix((.075, .06, .05), g_(r[:, 0], 0, .12) * (r[:, 2] > 2.4) * (r[:, 1] > -5) * .85 + (0 if not stripe else g_(r[:, 1], -2.0, .16) * sm((r[:, 2] - .7) / .8) * .7 * (np.abs(r[:, 0]) >= .12)))
    hoof = sm((-4.45 - r[:, 2]) / .08); col = mix((.085, .075, .065), hoof)
    B = BVHTree.FromPolygons([V(q) for q in v], F); hit = lambda o, dr, far=2.: (lambda h: (np.array(h[0]), np.array(h[1])) if h[0] is not None else None)(B.ray_cast(V(o), V(dr).normalized(), far))
    U = lambda *q: (shape(np.vstack([v0, [q]]), look)[-1] + (0, 0, 5.0)) * S  # source position to finished donkey
    rng = np.random.default_rng(7); part = {}; pt = lambda k: part.setdefault(k, Part())
    def ring(c, u, w, n=48, lift=.004, a0=0, a1=math.tau, far=.45):  # points on the skin all round c in the plane u, w
        P, N = [], []
        for a in np.linspace(a0, a1, n, endpoint=a1 - a0 < 6):
            e = np.array(u) * math.cos(a) + np.array(w) * math.sin(a); h = hit(np.array(c) + e * far, -e, far)
            if h: P.append(h[0]); N.append(e)
        P, N = np.array(P), np.array(N); P = P + N * lift
        for _ in range(3): Q = P.copy(); Q[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4; P = Q
        return P, N
    # saddle blanket: thick folded cloth bent over the back
    y0, y1 = -1.05 * S[1], 2.75 * S[1]; ny, na = 42, 61; G = np.zeros((ny, na, 3)); ctr = (2.84 + 5.0 - 1.45) * K
    for i, y in enumerate(np.linspace(y0, y1, ny)):
        for j, a in enumerate(np.linspace(-1, 1, na)): a *= 1.72 * (1 - .20 * abs(i / (ny - 1) * 2 - 1) ** 7); e = np.array((math.sin(a), 0, math.cos(a))); h = hit(np.array((0, y, ctr)) + e * .6, -e); G[i, j] = h[0]
    for _ in range(6): G[1:-1] = (G[:-2] + 2 * G[1:-1] + G[2:]) / 4; G[:, 1:-1] = (G[:, :-2] + 2 * G[:, 1:-1] + G[:, 2:]) / 4
    N = np.cross(np.gradient(G, axis=1), np.gradient(G, axis=0)); N /= np.linalg.norm(N, axis=2)[..., None]; N *= np.sign((N * (G - (0, 0, ctr))).sum(2))[..., None]
    edge = np.minimum(np.minimum(np.arange(ny), np.arange(ny)[::-1])[:, None] / 2, np.minimum(np.arange(na), np.arange(na)[::-1])[None] / 2); th = .010 + .020 * sm(edge) + .003 * np.sin(np.arange(na) * .9 + np.arange(ny)[:, None] * .35); topg = G + N * th[..., None]; botg = G - N * .004
    ix = lambda i, j, o=0: o + i * na + j; o = ny * na; f = [(ix(i, j), ix(i, j + 1), ix(i + 1, j + 1), ix(i + 1, j)) for i in range(ny - 1) for j in range(na - 1)]; rim = [ix(0, j) for j in range(na)] + [ix(i, na - 1) for i in range(1, ny)] + [ix(ny - 1, j) for j in range(na - 2, -1, -1)] + [ix(i, 0) for i in range(ny - 2, 0, -1)]
    pt('pad').add(np.vstack([topg.reshape(-1, 3), botg.reshape(-1, 3)]), f + [(a, b, b + o, a + o) for a, b in zip(rim, rim[1:] + rim[:1])], 'coat', (1, 1, 1)); stripe_ = np.array([topg[k].tolist() for k in (3, ny - 4)])
    for q in stripe_: pt('tack').tube(q, .004, 'coat', (.55, .30, .22), 6)
    # girth, crupper cords and the stick that hangs behind the thighs
    P, N = ring((0, -.55 * S[1], (1.0 + 5) * K), (1, 0, 0), (0, 0, 1), 60, .004, math.pi * .93, math.pi * 2.07, .6); pt('strap').ribbon(P, N, .030, .004, 'coat', (1, 1, 1))
    rump = hit((0, 2, U(0, 4.6, 0)[2]), (0, -1, 0), 3)[0]; zs = (.55 + 5) * K; ends = []
    ys_ = max(h[0][1] for x in np.linspace(-.24, .24, 13) if (h := hit((x, 2, zs), (0, -1, 0), 3))) + .024
    pt('stick').tube(np.stack([np.linspace(-.34, .34, 14), np.full(14, ys_), zs + .004 * np.sin(np.arange(14))], 1), np.interp(np.arange(14), (0, 6, 13), (.013, .015, .0125)), 'coat', (1, 1, 1), 12)
    for s in (1, -1):
        for x_, ja in ((.20, 17), (.24, 5)):  # two cords a side, over the haunch to the blanket's edge
            a_ = np.array((s * x_, ys_ + .0, zs)); b_ = topg[ny - 3, na - 1 - ja if s > 0 else ja]; L = []
            for t in np.linspace(0, 1, 26):
                q = a_ * (1 - t) + b_ * t; e = np.array((q[0], max(0, q[1] - .25) * 1.2, (q[2] - .85) * .3)); e /= np.linalg.norm(e); h = B.ray_cast(V(q + e * .35), V(-e), .6); L.append(max(q, np.array(h[0]) + e * .009, key=lambda w: (w - q) @ e) if h[0] is not None else q)
            L = np.array(L)
            for _ in range(3): L[1:-1] = (L[:-2] + 2 * L[1:-1] + L[2:]) / 4
            pt('cord').tube(L, .0055, 'coat', (1, 1, 1), 7)
        c = np.array((s * .22, ys_, zs)); [pt('cord').tube([c + (dx, .019 * math.cos(a), .019 * math.sin(a)) for a in np.linspace(0, math.tau, 14)], .005, 'coat', (1, 1, 1), 6) for dx in (-.009, 0, .009)]
    # halter: noseband, cheeks, poll; reins start at its rings
    fw = U(0, -7.8, 1.6) - U(0, -6.4, 3.4); fw /= np.linalg.norm(fw); sd = U(1, -6.6, 3) - U(-1, -6.6, 3); sd -= fw * (sd @ fw); sd /= np.linalg.norm(sd); up = np.cross(sd, fw); up *= np.sign(up[2] + 1e-9); nose = (U(.4, -7.55, 1.9) + U(-.4, -7.55, 1.9)) / 2; poll = (U(.6, -6.35, 3.5) + U(-.6, -6.35, 3.5)) / 2
    P, N = ring(nose, sd, up, 44, .004, far=.30); pt('strap').ribbon(P, N, .016, .003, 'coat', (1, 1, 1), closed=True); rings = [P[np.argmax((P - nose) @ (sd * s))] for s in (1, -1)]
    P2, N2 = ring(poll, sd, up, 60, .005, -.45, math.pi + .45, far=.40); pt('strap').ribbon(P2, N2, .016, .003, 'coat', (1, 1, 1))
    for a_, b_, s in ((P2[0], rings[0], 1), (P2[-1], rings[1], -1)):
        L, M = [], []
        for t in np.linspace(0, 1, 14): q = a_ * (1 - t) + b_ * t; e = sd * s; h = B.ray_cast(V(q + e * .2), V(-e), .4); L.append(np.array(h[0]) + e * .004 if h[0] is not None else q); M.append(e)
        L[0], L[-1] = a_, b_; pt('strap').ribbon(np.array(L), np.array(M), .014, .003, 'coat', (1, 1, 1))
    # short upright mane, forelock and tail with a tuft
    for _ in range(620):
        y = rng.uniform(-6.75, -2.9); h = hit(U(0, y, 6), (0, 0, -1), 1.2)
        if h is None: continue
        q = h[0] + ((rng.random() - .5) * .022, 0, -.012); L = rng.uniform(.050, .080) * (1 - .65 * sm((y + 4.4) / 1.5)); d_ = np.array((rng.normal(0, .16), .18 + rng.normal(0, .12), 1)); d_ /= np.linalg.norm(d_); pt('mane').tube([q, q + d_ * L * .55, q + d_ * L + (0, .012, -.004)], [.0030, .0022, .0004], 'coat', (.055 + rng.random() * .03,) * 3, 3)
    td = hit((0, 2, (2.55 + 5) * K), (0, -1, 0), 3)[0]; T = [td + (0, -.03, .0), td + (0, .028, -.02), td + (0, .050, -.10), td + (.006, .046, -.22), td + (.014, .040, -.34)]; T = sample_curve(T, 20); T[:, 1] = np.maximum(T[:, 1], ys_ + .036 - .4 * np.maximum(0, T[:, 2] - zs - .05)); pt('tail').tube(T, np.linspace(.024, .011, 20), 'coat', tuple(col[np.abs(r[:, 1] - 2.5) < .3].mean(0) * .66), 10)
    for _ in range(170):
        i = rng.integers(11, 20); q = T[i]; a = rng.uniform(0, math.tau); L = rng.uniform(.16, .27); e = np.array((math.cos(a), math.sin(a), 0)) * .010; o_ = e * rng.uniform(1, 3.2); pt('mane').tube([q + e * .8, q + e + o_ * .7 - (0, 0, L * .3), q + o_ - (0, 0, L * .75), q + o_ * .6 - (0, 0, L)], [.0022, .0026, .0018, .0003], 'coat', (.045 + rng.random() * .03,) * 3, 3)
    seat = hit((0, -.05, 3), (0, 0, -1), 4)[0] + (0, 0, .034)
    if climb:  # going uphill: every leg stays upright, the back follows the slope, head and rump keep their shape
        sp = lambda x: .05 * np.logaddexp(0, x / .05); up_ = lambda q: np.asarray(q, float) + np.multiply.outer(climb * (sp(.80 - np.asarray(q, float)[..., 1] - .05) - sp(-np.asarray(q, float)[..., 1] - .75) - .75), (0, 0, 1))
        v, eyes, rings, seat, topg = up_(v), up_(eyes), list(up_(rings)), up_(seat), up_(topg)
        for p in part.values(): p.v = [np.array(x) for x in up_(np.array(p.v))]
    return dict(v=v, f=F, uv=d['uv'], li=LI, col=np.clip(col, 0, 1), eyes=eyes, eye_r=float(d['eye_r']) * 1.13 * K, part=part, rings=rings, seat=seat, pad=(topg, f), fwd=fw)
def emit_all(D, link, mats, k=1.):
    """Blender objects from build(); mats: name -> material, link(ob) puts each into a collection."""
    import bpy
    def ob(n, v, f, m, col=None, uv=None, smooth=True):
        me = bpy.data.meshes.new(n); me.from_pydata([tuple(np.array(p) * k) for p in v], [], f); me.polygons.foreach_set('use_smooth', [smooth] * len(f)); L = np.array([l.vertex_index for l in me.loops])
        u = me.uv_layers.new(name='UVMap'); u.data.foreach_set('uv', (uv if uv is not None else np.array(v)[L][:, (0, 2)] * 7 + np.array(v)[L][:, 1:2] * 5).astype(np.float32).ravel())
        if col is not None: a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[col, np.ones(len(col))].astype(np.float32).ravel())
        me.materials.append(m); me.validate(); o = bpy.data.objects.new(n, me); link(o); return o
    o = ob('donkey', D['v'], D['f'], mats['hide'], D['col'], np.concatenate([D['uv'][list(l)] for l in D['li']])); m = o.modifiers.new('s', 'SUBSURF'); m.levels = 1; m.uv_smooth = 'NONE'; q = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = q
    e = Part(); [e.ball(c, D['eye_r'], 'coat', (1, 1, 1), 20, 14) for c in D['eyes']]; ob('donkey_eyes', e.v, e.f, mats['eye'])
    for n_, p in D['part'].items(): ob('donkey_' + n_, p.v, p.f, mats[n_], np.array(p.c))
def materials():
    import bpy; TX = SRC.parent / 'rocketbox/tex'
    def m(n, base, rough, img=None, nrm=None, vcol=False, ns=.6):
        q = bpy.data.materials.new('donkey_' + n); q.use_nodes = True; t = q.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = rough; b.inputs['Base Color'].default_value = (*base, 1); src = None
        if img: i = t.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(str(img), check_existing=True); src = i.outputs[0]
        if vcol or img:
            x = t.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs['Factor'].default_value = 1; x.inputs['A'].default_value = (*base, 1); x.inputs['B'].default_value = (1, 1, 1, 1)
            if src: t.links.new(src, x.inputs['B'])
            if vcol: a = t.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; t.links.new(a.outputs[0], x.inputs['A'])
            t.links.new(x.outputs['Result'], b.inputs['Base Color'])
        if nrm: i = t.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(str(nrm), check_existing=True); i.image.colorspace_settings.name = 'Non-Color'; nm = t.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = ns; t.links.new(i.outputs[0], nm.inputs['Color']); t.links.new(nm.outputs[0], b.inputs['Normal'])
        return q
    return dict(hide=m('hide', (1, 1, 1), .85, SRC / 'hair.jpg', SRC / 'HorseMain4k00Norm00.jpg', True), eye=m('eye', (.012, .008, .006), .12), pad=m('pad', (.25, .165, .095), .95, TX / 'linen_diff.jpg'), tack=m('tack', (1, 1, 1), .9, vcol=True), strap=m('strap', (.10, .055, .032), .7), stick=m('stick', (.20, .12, .07), .6), cord=m('cord', (.36, .27, .16), .95), mane=m('mane', (1, 1, 1), .8, vcol=True), tail=m('tail', (1, 1, 1), .9, vcol=True))
if __name__ == '__main__' and '--' in sys.argv:
    import bpy; bpy.ops.wm.read_homefile(use_empty=True); sc = bpy.context.scene; D = build(); emit_all(D, sc.collection.objects.link, materials()); v = D['v']
    for s in (-1, 1):
        for a, b in ((-1, 0), (0, 2)): q = v[(v[:, 0] * s > .03) & (v[:, 1] > a) & (v[:, 1] < b)]; print('CHECK donkey hoof', 'LR'[s < 0], 'front' if a < 0 else 'hind', 'lowest', round(float(q[:, 2].min()), 3))
    print('CHECK donkey size', v.min(0).round(2), v.max(0).round(2), 'seat', D['seat'].round(3), 'triangles', sum(len(p.vertices) - 2 for o in sc.objects for p in o.data.polygons))
    bpy.ops.mesh.primitive_plane_add(size=30); g = bpy.data.materials.new('g'); g.use_nodes = True; g.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.36, .31, .25, 1); bpy.context.object.data.materials.append(g)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.82, .82, .82, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .62
    l = bpy.data.lights.new('s', 'SUN'); l.energy = 3; o = bpy.data.objects.new('s', l); o.rotation_euler = (.8, 0, -.65); sc.collection.objects.link(o); cam = bpy.data.cameras.new('c'); c = bpy.data.objects.new('c', cam); sc.collection.objects.link(c); sc.camera = c; cam.lens = 70; sc.render.engine = 'BLENDER_EEVEE'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .7; sc.render.image_settings.file_format = 'JPEG'; sc.render.resolution_x, sc.render.resolution_y = 1000, 900; out = sys.argv[-1][:-4]
    hd = tuple(D['eyes'].mean(0))
    for k, t, az, el, ds in (('side', (0, -.1, .75), -math.pi / 2, .05, 4.6), ('q', (0, -.1, .75), .7, .15, 4.6), ('back', (0, 0, .75), 2.36, .25, 4.6), ('head', hd, .6, .1, 1.7)): d = V((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))); c.location = V(t) + d * ds; c.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = f'{out}_{k}.jpg'; bpy.ops.render.render(write_still=True)
