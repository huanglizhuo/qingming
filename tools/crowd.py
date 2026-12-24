"""Everybody who is not one of the first finished figures, and the animals.  Called by tools/scene.py once those stand.

Each person gets a figure from the cast that does what the painting shows; neighbours never share one, clothes take the
person's own colours, legs follow the slope of the bridge, sitters find their bench or are given a stool."""
import bpy, math, collections
import numpy as np
from mathutils import Vector as V, Matrix
from mathutils.kdtree import KDTree
FIRST = 'caller pointer leaner poler boatman watcher waver skirted shouter railer armout three father child rider porter scholar waiter vest'.split()
RAILS = ['railer', 'rail1', 'rail2', 'rail3', 'rail4', 'rail5', 'rail6', 'rail7']
POOL = dict(stand=['onhip', 'talk2', 'walker', 'hatman', 'father', 'greyback', 'point2'], walk=['walker', 'walk2'], talk=['talk2', 'onhip', 'point2', 'father'], point=['point2', 'father'], shout=['point2'], offer=['waiter', 'talk2'], carry=['porter'],
    lean=['bower', 'hatman', 'loader', 'greyback'], sit=['sit1', 'sit2', 'offersit', 'vestsit', 'backsit'], eat=['eater', 'sit2'], squat=['sit1', 'sit2'], push=['pusher'], pull=['hauler', 'pusher'], sedan=['bearer'], hook=['ropeman'], rope=['ropeman'], robe=['gownstand', 'talker', 'scholar'], robesit=['gownsit'])
HIDE = dict(l=(.23, .155, .09), g=(.15, .13, .11), d=(.060, .036, .024), r=(.13, .062, .035)); TONE = dict(a0='r', a1='d', a2='g', a3='l', a5='g', a6='d', a7='d', a8='r', a9='r', a10='g')
NUDGE = dict(p88=(-.028, .028), p19=(-.07, .78), p91=(-.06, .06), p85=(-.07, -.07), p173=(.12, 0), p172=(-.12, 0))  # metres, by eye after tools/touch.py: thin things the sampled search steps over
CREW = [(.40, .36, .29), (.27, .31, .32), (.24, .20, .15), (.47, .45, .40), (.33, .27, .19)]  # undyed, pale blue-green, grey-brown: the scan leaves them all bare silk
sm = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1))

def figure(s, n):
    """One mesh per cast figure, in metres, feet on z = 0, clothes tinted by each user's own 'coat' and 'legs'."""
    if n in s.HERO: e = bpy.data.objects[s.HERO[n][0]]; src = [(o, e.matrix_world.inverted() @ o.matrix_world) for o in e.children_recursive if o.type == 'MESH' and not o.name.startswith('donkey')]; own = False
    else:
        with bpy.data.libraries.load(str(s.R / f'data/hero/{n}.blend')) as (a, b): b.objects = [o for o in a.objects if o.startswith(n + '_') and not o.endswith('_deck')]
        src = [(o, o.matrix_world.copy()) for o in b.objects if o.type == 'MESH']; own = True
    assert len(src) > 5, n; k = s.CAST[n]['scale']; tmp = []
    for o, M in src: q = bpy.data.objects.new('tmp', o.data.copy()); q.data.transform(Matrix.Scale(k, 4) @ M); s.sc.collection.objects.link(q); tmp.append(q)
    parts = [(o.name.split('.')[0].split('_')[-1], len(o.data.vertices)) for o, _ in src]
    with bpy.context.temp_override(active_object=tmp[0], object=tmp[0], selected_objects=tmp, selected_editable_objects=tmp): bpy.ops.object.join()
    me = tmp[0].data; bpy.data.objects.remove(tmp[0]); me.name = n
    if own: [bpy.data.objects.remove(o) for o, _ in src]
    co = np.zeros(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3).astype(float); lab = np.repeat([p for p, _ in parts], [c for _, c in parts]); assert len(lab) == len(co)
    top = {}
    for i, m in enumerate(me.materials):
        base = m.name.split('.')[0].split('_')[-1]; key = {'coat': 'coat', 'trim': 'trim', 'trousers': 'legs'}.get(base)
        if not key: continue
        m = m.copy(); m.name = f'{n}_{base}'; me.materials[i] = m; t = m.node_tree; hit = [x for x in t.nodes if x.type == 'MIX' and x.blend_type == 'MULTIPLY' and not x.inputs[7].is_linked]
        if hit: x = t.nodes.new('ShaderNodeAttribute'); x.attribute_type = 'OBJECT'; x.attribute_name = key; top[key] = list(hit[0].inputs[7].default_value[:3]); t.links.new(x.outputs[0], hit[0].inputs[7])
    foot = co[np.isin(lab, ('legs', 'shoes', 'sole', 'straw'))]; low = foot[foot[:, 2] < foot[:, 2].min() + .012]; feet = np.array([q[f(q[:, 1])] for k_ in (1, -1) for q in [low[low[:, 0] * k_ > 0]] for f in (np.argmin, np.argmax)])
    al = co[(co[:, 2] > .10)]; body = al[np.random.default_rng(1).choice(len(al), 900, False)]
    z0 = float(low[:, 2].mean())
    if n in RAILS:  # built on a level floor under a tilted plumb line: tilt back, so the floor slopes and the body stands upright
        g = s.CAST[n]['slope'][0]; R_ = np.array(V((g, 0, 1)).rotation_difference(V((0, 0, 1))).to_matrix()); co, feet, body = ((q - (0, 0, z0)) @ R_.T for q in (co, feet, body)); z0 = 0.
        me.vertices.foreach_set('co', co.astype(np.float32).ravel()); me.update()
    print('FIGURE', n, len(me.polygons), 'faces', top, flush=True); return dict(me=me, co=co, feet=feet, body=body, top=top, z0=z0)

def sedan(s):
    """The chair stands along the bridge, not across it; the poles follow the slope and pass through both bearers' fists."""
    br = s.br; T, N = (V((br[k][0], -br[k][2], 0)) for k in 'tn'); o = bpy.data.objects['轿子']; me = o.data; q = np.zeros(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', q); q = q.reshape(-1, 3) + np.array(o.location); C = (q.min(0) + q.max(0)) / 2; C[2] = 0; l = q - C; a, b = l @ np.array(N), -(l @ np.array(T))  # a along the poles, b across: a quarter turn
    key = np.unique(q.round(3), axis=0, return_inverse=True)[1].ravel(); e = np.zeros(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', e); t = key[e.reshape(-1, 3)]
    lab = np.arange(key.max() + 1)
    while True:  # smallest number wins across each triangle until nothing changes: the separate parts of the chair
        m = lab[t].min(1); old = lab.copy(); [np.minimum.at(lab, t[:, i], m) for i in range(3)]
        if (old == lab).all(): break
    lab = lab[key]
    pole = np.zeros(len(q), bool)
    for c in np.unique(lab): m = lab == c; pole |= m * (np.abs(a[m]).max() > 1.0 and np.ptp(q[m, 2]) < .3)
    side = np.abs(b[pole]).max(); axis = float(np.median(np.abs(b[pole]))); mid = float((q[pole, 2].min() + q[pole, 2].max()) / 2); k = s.CAST['bearer']['scale']; at = lambda x, y: V(C) + T * x + N * y; z = lambda v: s.floor(v.x, -v.y)
    bodies = [at(x, -axis + .24 * k) for x in (-1.32, 1.50)]; g = [z(v) + 1.461 * k for v in bodies]; xs = [-1.32 - .30 * k, 1.50 - .30 * k]; slope = (g[1] - g[0]) / (xs[1] - xs[0]); z0 = g[0] - slope * xs[0]
    new = np.array(C) + np.outer(a, T) + np.outer(b, N); new[:, 2] = np.where(pole, z0 + slope * a + (q[:, 2] - mid), q[:, 2] + z0 - mid - .30)
    me.vertices.foreach_set('co', (new - np.array(o.location)).astype(np.float32).ravel()); nn = np.zeros(len(q) * 3, np.float32); d = me.attributes['custom_normal'].data; d.foreach_get('vector', nn); nn = nn.reshape(-1, 3); h = np.outer(nn @ np.array(N), T) - np.outer(nn @ np.array(T), N); h[:, 2] = nn[:, 2]; d.foreach_set('vector', h.astype(np.float32).ravel()); me.update()
    for pid, v in zip(('p41', 'p42'), bodies): f = s.who[pid]; f['pos'] = [v.x, z(v), -v.y]; f['yaw'] = math.atan2(-T.x, T.y)
    for f in s.people:  # nobody walks between the poles
        if f['crew'] or f['id'] in ('p41', 'p42'): continue
        d = V((f['pos'][0], -f['pos'][2], 0)) - V(C); x, y = d.dot(T), d.dot(N)
        if abs(x) < 2.2 and abs(y) < .95: v = V(C) + T * x + N * math.copysign(1.0, y); f['pos'] = [v.x, z(v), -v.y]; print('ASIDE', f['id'], f['act'])
    f = s.who['a3']; f['pos'][0] -= .35 * T.x; f['pos'][2] += .35 * T.y; f['pos'][1] = z(V((f['pos'][0], -f['pos'][2], 0)))  # the ox stood in the horse's forelegs
    print('SEDAN pole verts', int(pole.sum()), 'of', len(q), 'axis', round(axis, 2), 'side', round(float(side), 2), 'slope', round(slope, 2), 'floor above deck', round(float(new[~pole, 2].min()) - z(V(C)), 2), flush=True)

def run(s):
    figs, used, log, stools, hands = {}, collections.defaultdict(list), [], 0, {}; br = s.br; have = lambda n: n in s.HERO or (s.R / f'data/hero/{n}.blend').exists(); get = lambda n: figs.get(n) or figs.setdefault(n, figure(s, n))
    missing = {n for l in POOL.values() for n in l if not have(n)} | {n for n in RAILS if not have(n)}; print('MISSING', sorted(missing)); own = {c['pid']: n for n, c in s.CAST.items() if 'pid' in c and n not in s.HERO and have(n)}
    own.update(p126='sit1', p127='point2'); s.who['p126']['yaw'], s.who['p127']['yaw'] = 1.45, 4.9  # face to face over the table; the long bare arm in the painting is p127's
    T, Nn = (V((br[k][0], -br[k][2], 0)) for k in 'tn'); A0 = V((br['a'][0], -br['a'][2], 0)); W = br['width']; height = lambda sl: s.floor((A0 + T * sl + Nn * W / 2).x, -(A0 + T * sl + Nn * W / 2).y)
    tip = None
    for o in bpy.data.objects:
        if o.type == 'MESH' and o.name.startswith('人字桅'): q = np.array([v.co[:] for v in o.data.vertices]); t_ = q[q[:, 2].argmax()]; tip = t_ if tip is None or t_[2] > tip[2] else tip
    todo = [f for f in s.people if f['id'] not in {p for _, p in s.HERO.values()} and f['act'] != 'beast']; rng = np.random.default_rng(4); c_ = bpy.data.collections.new('人群'); s.col['人物'].children.link(c_)
    a1, a2 = (s.who[k]['pos'] for k in ('a1', 'a2')); y_ = s.who['a1']['yaw']; u = np.array([math.cos(y_), 0, -math.sin(y_)]); d = float((np.array(a2) - a1) @ u); s.who['a2']['pos'] = list(np.array(a2) + u * math.copysign(max(0, .95 - abs(d)), d)); print('HORSES', round(d, 2))
    for i in ('p90', 'p91'):  # the rail is full where they are painted: second row, looking over the others' shoulders
        f = s.who[i]; f['act'] = 'stand'; v = V(s.up(np.array(f['pos']))) + Nn * .75; f['pos'] = [v.x, s.floor(v.x, -v.y), -v.y]; f['yaw'] = math.atan2(-Nn.x, Nn.y)
    beasts(s, c_)
    todo.sort(key=lambda f: (f['act'] not in ('lean', 'sedan'), f['id'] not in own))  # the rail is the tightest place, then the figures made for one spot
    for f in todo:
        c, act = int(f['crew']), f['act']; p0 = V(s.up(np.array(f['pos']))); d = p0 - A0; sl, w = d.dot(T), d.dot(Nn); on = not c and -.5 < sl < br['span'] + .5 and -.3 < w < W + .3 and p0.z > height(sl) - 1.2; rail = on and act == 'lean' and (w < .9 or w > W - .9); robe = f['body'][:4] in ('p/r_', 'p/b_'); fit = 0
        if rail:
            far = w > W / 2; f['yaw'] = math.atan2(-Nn.x, Nn.y) + math.pi * far; X = V((math.cos(f['yaw']), math.sin(f['yaw']), 0)); g = (height(sl + .3) - height(sl - .3)) / .6 * X.dot(T)
            l = [n for n in RAILS if n not in missing]; l.sort(key=lambda n: abs(s.CAST[n]['slope'][0] - g) + .35 * sum((p0 - q).length < 2.5 for q in used[n])); n = l[0]; fit = g - s.CAST[n]['slope'][0]; k_rail = .968 / (.945 * s.CAST[n]['scale'] * math.hypot(1, s.CAST[n]['slope'][0]))  # the rail stands .97 m above the planks everywhere
            p0 = A0 + T * sl + Nn * ((lambda b: W - b if far else b)(.06 - s.CAST[n]['rail'][0] * s.CAST[n]['scale'] * k_rail)); p0.z = s.floor(p0.x, -p0.y)
        elif f['id'] in own: n = own[f['id']]
        elif f['scale'] < .8 and act == 'stand': n = 'child'
        else:
            l = POOL['rope' if c and act == 'pull' else 'robesit' if robe and act == 'sit' else 'robe' if robe else 'porter' if 0 else 'carry' if f.get('prop') in ('baskets', 'kegs') else act]; l = [n for n in l if n not in missing] or ['walker']
            n = max(l, key=lambda n: min([(p0 - q).length for q in used[n]] + [40]) + rng.random() * 3)
        F = get(n); sit = s.CAST[n]['pose'] == 'sit'; k = k_rail if rail else 1. if sit or act == 'sedan' else float(rng.uniform(.965, 1.03)); feet, body = F['feet'] * k, F['body'] * k; seat = s.CAST[n].get('seat', 0) * s.CAST[n]['scale']
        if act in ('pull', 'hook') and c and tip is not None: f['yaw'] = math.atan2(tip[0] - p0.x, -(tip[1] - p0.y))
        near = [q for q in s.placed[c] if (q[0] - p0).length < (5.6 if rail else 7.5 if f['id'] in ('p183', 'p184', 'p185', 'p186', 'p187') else 3.6)]; kd = KDTree(max(1, sum(map(len, near)))); i = 0
        for q in near:
            for x in q: kd.insert(x, i); i += 1
        kd.balance(); best = None; w_ = .4 if rail or f['id'] in ('p88', 'p19', 'p172', 'p173') else .12; solid, ground = s.WALL[c], s.WALL_ALL[c]
        if rail: cand = [(abs(a), T * a, 0, .004) for a in sorted(np.arange(-3, 3.01, .06), key=abs)]; lie = ((np.abs(body[:, 1] - s.CAST[n]['rail'][0] * s.CAST[n]['scale'] * k) < .10) & (np.abs(body[:, 2] - s.CAST[n]['slope'][0] * body[:, 0] - .95) < .14 + abs(fit * body[:, 0])))  # sleeves lie on the rail, but not in the neighbour's
        else: r = 1.4 if not on or f['id'] in ('p88', 'p19') else .9; cand = sorted(((math.hypot(x, y) + .25 * abs(t), V((x, y, 0)), t, .02) for x in np.arange(-r, r + .01, .1) for y in np.arange(-r, r + .01, .1) for t in ((0, .5, -.5) if not on else (0,)) if math.hypot(x, y) < r), key=lambda q: q[0]); cand += [] if on or c else [(math.hypot(x, y), V((x, y, 0)), 0, .02) for x, y in sorted(((x, y) for x in np.arange(-5, 5.1, .25) for y in np.arange(-5, 5.1, .25) if math.hypot(x, y) > r), key=lambda q: math.hypot(*q))]  # nothing underfoot (boats lie a little off the painted place): the nearest deck
        if act == 'sedan': cand = [(0, V((0, 0, 0)), 0, .02)]
        if sit: body = body[(body[:, 2] > seat + .10) | (body[:, 1] < -.30)]
        if not rail: lie = np.zeros(len(body), bool)
        for cost, off, turn, tol in cand:
            if best and cost >= best[0]: break
            M = Matrix.Translation(p0 + off) @ Matrix.Rotation(f['yaw'] + turn, 4, 'Z'); hz = [ground.ray_cast(M @ V((q[0], q[1], .55)), V((0, 0, -1)), 1.6)[0] for q in feet]
            if any(h is None for h in hz): continue
            z = np.array([h.z for h in hz]) - p0.z; (gx, gy, z0), *_ = np.linalg.lstsq(np.column_stack([feet[:, :2], np.ones(4)]), z, rcond=None); err = np.abs(feet[:, :2] @ (gx, gy) + z0 - z).max()
            if err > .04 or math.hypot(gx, gy) > .75 or abs(z0) > (.4 if on else 1.): continue
            stool = 0; dz = 0; cost += .5 * abs(z0)
            if sit:
                h = ground.ray_cast(M @ V((0, .02, z0 + .62)), V((0, 0, -1)), .5)[0]; hh = h.z - p0.z - z0 if h is not None else 0
                if .34 < hh < .54: dz = hh - seat
                elif hh < .03: stool = 1; cost += .30
                else: continue
            hit = 0; lim = best[0] if best else 1e9
            for q, l_ in zip(body, lie):
                x = M @ V((q[0], q[1], q[2] + z0 + dz)); hit += not l_ and solid.find_nearest(x, tol)[0] is not None or i and kd.find(x)[2] < .06
                if cost + hit * w_ >= lim: break
            else: best = (cost + hit * w_, M, gx, gy, z0, dz, hit, stool, err)
            if best and not best[6] and not sit: break
        if not best: log.append((f['id'], act, n)); continue
        if f['id'] in NUDGE: best = (best[0], Matrix.Translation(V((*NUDGE[f['id']], 0))) @ best[1], *best[2:])
        _, M, gx, gy, z0, dz, hit, stool, err = best; me = F['me']
        if rail: gx, gy = fit, 0
        if abs(gx) + abs(gy) > .03 or abs(dz) > .004:  # own legs: the soles take the slope, the shear fades out up the leg; at the rail all of the body is matched
            me = me.copy(); q = F['co'].copy(); z_ = q[:, 2].copy(); q[:, 2] += (q[:, 0] * gx + q[:, 1] * gy) * (1 if rail else 1 - sm((z_ - .12) / .68)) + dz * np.clip(z_ / max(seat, .1), 0, 1); me.vertices.foreach_set('co', q.astype(np.float32).ravel()); me.update()
        if rail:
            y = s.CAST[n]['rail'][0] * s.CAST[n]['scale'] * k; sl_ = s.CAST[n]['slope'][0]; hs = [(x, h.z) for x in (-.24, -.12, 0, .12, .24) for h in [max((s.WALL[0].ray_cast(M @ V((x, y + d, 2.2)), V((0, 0, -1)), 2.2)[0] for d in (-.03, 0, .03)), key=lambda h: h.z if h else -9)] if h]; print('RAIL', f['id'], n, 'g', round(g, 2), 'own', sl_, 'rail above plan mm', [round(1000 * (z - M.translation.z - z0 - (sl_ + fit) * x - k * .945 * s.CAST[n]['scale'] * math.hypot(1, sl_))) for x, z in hs], 'z0', round(z0, 3))
        M = M.copy(); M.translation.z += z0 - F['z0'] * k; o = bpy.data.objects.new(f"{f['id']} {f['title']}", me); c_.objects.link(o); o.parent = s.ship if c else None; o.matrix_local = M @ Matrix.Scale(k, 4)
        tint = lambda a, t: [float(x) for x in (np.array(a) ** 1.9 * t).clip(.02, .62)]; o['coat'] = F['top'].get('coat', [.4] * 3) if f['id'] in own else CREW[int(rng.integers(len(CREW)))] if c else tint(f['coat'], .95); o['trim'] = [x * .82 for x in o['coat']]; o['legs'] = F['top'].get('legs', [.4] * 3) if f['id'] in own else tint(f['legs'], 1.1)
        if stool:
            stools += 1; wood = bpy.data.materials['plank']; h = seat - .004; me_ = bpy.data.meshes.new('凳子_推测'); vs, fs = [], []
            for x0, x1, y0, y1, a, b in ((-.23, .23, -.14, .16, h - .035, h), *((sx * .18 - .02, sx * .18 + .02, y - .02, y + .02, 0, h - .03) for sx in (-1, 1) for y in (-.09, .11))): j = len(vs); vs += [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (a, b)]; fs += [tuple(j + i_ for i_ in t) for t in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3))]
            me_.from_pydata(vs, [], fs); me_.uv_layers.new(name='uv'); me_.materials.append(wood); a = me_.attributes.new('tint', 'BYTE_COLOR', 'POINT'); a.data.foreach_set('color_srgb', [.42, .33, .24, 1] * len(vs)); me_.attributes.new('rough', 'FLOAT', 'POINT').data.foreach_set('value', [.85] * len(vs)); q = bpy.data.objects.new('凳子_推测', me_); c_.objects.link(q); q.parent = o.parent; q.matrix_local = M
        used[n].append(M.translation.copy()); s.placed[c].append([M @ V(q) for q in body]); log.append((f['id'], n, hit, round(M.translation.x - p0.x, 1), round(M.translation.y - p0.y, 1), 'stool' if stool else '')); hands[f['id']] = (n, M, k)
    # ropes from the crew's fists to the mast
    if tip is not None:
        cu = bpy.data.curves.new('放桅绳', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .011; m = bpy.data.materials.new('麻绳'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.33, .25, .15, 1); m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .95; cu.materials.append(m)
        for pid, (n, M, k) in hands.items():
            if n != 'ropeman': continue
            a, b = (M @ (V(q) * s.CAST[n]['scale'] * k) for q in ((.01, -.365, 1.19), (-.03, -.385, 1.37))); e = V(tip); tail = a + (a - b).normalized() * .12; L = (e - b).length; pts = [M @ V((-.10, -.42, .02)), M @ V((.05, -.36, .55)), tail, a, b] + [b.lerp(e, t) - V((0, 0, .05 * L * t * (1 - t) * 4 * .4)) for t in np.linspace(.04, 1, 14)]
            sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1); [setattr(sp.points[i], 'co', (*p, 1)) for i, p in enumerate(pts)]
        o = bpy.data.objects.new('放桅绳', cu); c_.objects.link(o); o.parent = s.ship
    bad = [x for x in log if len(x) > 3 and x[2] > 6]; out = [x for x in log if len(x) == 3]; print('CROWD', len(hands), 'placed', stools, 'stools; not placed', out, '; touching', len(bad), bad); print('CROWD moved far', [x for x in log if len(x) > 3 and math.hypot(x[3], x[4]) > .7]); print('CROWD use', {k: len(v) for k, v in used.items()}, flush=True)

def beasts(s, c_):
    mats = {}
    for f in s.people:
        if f['act'] != 'beast' or f['id'] == 'a4': continue  # a4 carries the rider
        kind = f['body'][2:]; d = np.load(s.R / f'data/beasts/{kind}.npz'); z = d['zone']; c = d['col'].astype(float) ** 1.6; c = np.where((z == 0)[:, None], c * HIDE[TONE[f['id']]], c * .75 * (1, .93, .80)); q = d['pos'][0] * f['scale']; p0 = V(s.up(np.array(f['pos']))); R_ = Matrix.Translation(p0) @ Matrix.Rotation(f['yaw'], 4, 'Z')
        low = q[(z == 0) | (z == 8)]; low = q[q[:, 2] < .05 * f['scale']]; feet = [low[(low[:, 0] * a > 0) & (low[:, 1] * b > 0)].mean(0) for a in (1, -1) for b in (1, -1)]; hz = []
        for x in feet: h = s.WALL_ALL[0].ray_cast(R_ @ V((x[0], x[1], .7)), V((0, 0, -1)), 2)[0]; hz.append(h.z - p0.z if h else 0)
        g = np.linalg.lstsq(np.column_stack([np.array(feet)[:, :2], np.ones(4)]), hz, rcond=None)[0]; q = q.copy(); q[:, 2] += q[:, :2] @ g[:2] + g[2] + .008
        me = bpy.data.meshes.new(kind); me.vertices.add(len(q)); me.vertices.foreach_set('co', q.astype(np.float32).ravel()); t = d['tri'].astype(np.int32); me.loops.add(t.size); me.loops.foreach_set('vertex_index', t.ravel()); me.polygons.add(len(t)); me.polygons.foreach_set('loop_start', np.arange(0, t.size, 3, dtype=np.int32)); me.update(); me.validate(); me.shade_smooth()
        me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.column_stack([c, np.ones(len(c))]).astype(np.float32).ravel())
        if not mats:
            m = mats['m'] = bpy.data.materials.new('牲口'); m.use_nodes = True; t_ = m.node_tree; b = t_.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .75; b.inputs['Specular IOR Level'].default_value = .3; a = t_.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'c'
            co = t_.nodes.new('ShaderNodeTexCoord'); mp = t_.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (90, 90, 14); ns = t_.nodes.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 1; ns.inputs['Detail'].default_value = 6; rg = t_.nodes.new('ShaderNodeMapRange'); rg.inputs[3].default_value = .62; rg.inputs[4].default_value = 1.35; mx = t_.nodes.new('ShaderNodeVectorMath'); mx.operation = 'SCALE'; bp = t_.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .25; bp.inputs['Distance'].default_value = .004
            for x, y in ((co.outputs['Object'], mp.inputs[0]), (mp.outputs[0], ns.inputs['Vector']), (ns.outputs[0], rg.inputs[0]), (a.outputs[0], mx.inputs[0]), (rg.outputs[0], mx.inputs[3]), (mx.outputs[0], b.inputs['Base Color']), (ns.outputs[0], bp.inputs['Height']), (bp.outputs[0], b.inputs['Normal'])): t_.links.new(x, y)
        me.materials.append(mats['m']); o = bpy.data.objects.new(f"{f['id']} {f['title']}", me); c_.objects.link(o); o.matrix_world = R_; s.placed[0].append([R_ @ V(x) for x in q[np.random.default_rng(2).choice(len(q), 3000, False)] if x[2] > .1]); b_ = q[np.random.default_rng(1).choice(len(q), 500, False)]
        hit = sum(s.WALL[0].find_nearest(R_ @ V(x), .01)[0] is not None for x in b_ if x[2] > .15); print('BEAST', f['id'], kind, 'slope', np.round(g[:2], 2), 'touching', hit, 'at', np.round(R_.translation, 1), flush=True)
