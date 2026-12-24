"""Whole scene in one Blender file: data/scene.qm (approved buildings, boats, props) + the finished figures -> data/qingming.blend.
Run:  python3 tools/scene.py                       textures and signs (data/scene_tex)
      node tools/people.mjs                        where everybody stands (data/people.json)
      tools/bl.sh tools/scene.py -- OUTDIR [view..]  build, save, photograph
Scene axes are the site's (y up, z to the viewer); Blender gets (x, -z, y), so a yaw about y is the same yaw about Z."""
import sys, json, struct, math, pathlib, time
import numpy as np
R = pathlib.Path(__file__).resolve().parent.parent; TEX = R / 'data/scene_tex'
LAYERS = ['plain', 'wood', 'plank', 'bamboo', 'mat', 'thatch', 'stone', 'plaster', 'cloth', 'ground', 'grass', 'bark']
SC = np.array([1, .9, .62, 1, 1.1, .55, .5, .4, 1.7, .33, .33, .7])  # texture repeats per metre, as SC() in src/assets.ts
KAI = next(pathlib.Path('/System/Library/AssetsV2/com_apple_MobileAsset_Font8').glob('*/AssetData/Kaiti.ttc'), '/System/Library/Fonts/Supplemental/Songti.ttc')
SIGNS = dict(sign=(.56, 1.05, '十千脚店', .42, 0), door=(.34, 1.5, '天之', .7, .12), door0=(.34, 1.5, '美禄', .7, .12), banner=(1.5, 2.1, '新酒', .3, 0))

def textures():
    from PIL import Image, ImageDraw, ImageFont
    TEX.mkdir(exist_ok=True); c, n = (np.asarray(Image.open(R / f'public/tex_{k}.jpg'), np.float32) / 255 for k in ('color', 'normal'))
    save = lambda a, f: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(TEX / f, quality=93, subsampling=0)
    for i, l in enumerate(LAYERS):
        if not i: continue
        s = slice(i * 1024, i * 1024 + 1024); xy = n[s][..., :2] * 2 - 1; z = np.sqrt(np.clip(1 - (xy ** 2).sum(-1), .01, 1)); save(c[s], f'{l}_c.jpg'); save(np.dstack([xy, z]) * .5 + .5, f'{l}_n.jpg'); save(n[s][..., 2], f'{l}_r.jpg')
    for k, (w, h, t, size, _) in SIGNS.items():
        W, H = int(1024 * w / max(w, h)), int(1024 * h / max(w, h)); im = Image.new('RGB', (W, H), '#f3e6cc' if k == 'sign' else '#ead8b6'); g = ImageDraw.Draw(im); f = ImageFont.truetype(str(KAI), int(size * W))
        if k == 'banner': [g.rectangle((i * W / 5, 0, (i + 1) * W / 5, H), fill='#f0e2c6' if i % 2 else '#6f6a66') for i in range(5)]
        for i, ch in enumerate(t): g.text((W / 2, H * (i + .5) / len(t)), ch, '#2b211c', f, 'mm', stroke_width=int(size * W * .012), stroke_fill='#2b211c')
        im.save(TEX / f'sign_{k}.png')
    print(len(list(TEX.iterdir())), 'files in', TEX)
try: import bpy
except ImportError: textures(); sys.exit()
from mathutils import Vector as V, Matrix

# ---------------------------------------------------------------- data
t0 = time.time(); raw = np.memmap(R / 'data/scene.qm', np.uint8, 'r'); n_ = struct.unpack('<I', raw[:4].tobytes())[0]; hd = json.loads(raw[4:4 + n_].tobytes())['arrays']
def at(k): t, s, o = hd[k]; c = int(np.prod(s)); return np.frombuffer(raw, t, c, 4 + n_ + o).reshape(s)
names = [k[2:-2] for k in hd if k.startswith('g/') and k.endswith('/P')]; parts = [k[2:-2] for k in hd if k.startswith('i/') and k.endswith('/X')]
layout = json.load(open(R / 'data/layout.json')); people = json.load(open(R / 'data/people.json'))
up = lambda a: np.stack([a[..., 0], -a[..., 2], a[..., 1]], -1)

bpy.ops.wm.read_factory_settings(); sc = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
for c in list(bpy.data.collections): bpy.data.collections.remove(c)
ZONES = dict(桥=['bridge'], 地面河岸=['land', 'quay'], 街边=['huabiao', 'house_gable', 'tavern', 'house_right', 'house_front', 'inn', 'gate', 'stall', 'umbrella', 'cart', 'sedan'], 对岸=['far_hut', 'far_shops', 'far_pavilion', 'far_tavern', 'far_market'], 大船=['mainboat', 'mainmast'], 小船=['boat'], 树木=['tree'], 画外补建_推测=['inferred'], 人物=[], 人物站位=[])
ZH = dict(bridge='虹桥', land='地面', quay='石岸', huabiao='华表', house_gable='临街瓦屋', tavern='临河食铺', house_right='河岸房屋', house_front='近景瓦屋', inn='脚店店堂', gate='彩楼欢门', stall='桥头摊铺', umbrella='大伞', cart='双轮大车', sedan='轿子', far_hut='对岸茅棚', far_shops='对岸店铺', far_pavilion='对岸棚屋', far_tavern='对岸酒肆', far_market='对岸摊铺', mainboat='过桥大船', mainmast='人字桅', boat='小船', tree='柳树', inferred='画外补建')
assert set(sum(ZONES.values(), [])) == set(names) == set(ZH), 'group without a zone'
col = {}
for z in ZONES: col[z] = bpy.data.collections.new(z); sc.collection.children.link(col[z])
zone = {g: z for z, l in ZONES.items() for g in l}

# ---------------------------------------------------------------- materials
class N:
    """Tiny shader-node helper: every method returns an output socket."""
    def __init__(s, name): s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.b = s.t.nodes['Principled BSDF']
    def n(s, kind, *a, out=0, **k):
        x = s.t.nodes.new('ShaderNode' + kind); [setattr(x, p, v) for p, v in k.items()]
        for i, v in enumerate(a):
            if v is not None: s.t.links.new(v, x.inputs[i]) if isinstance(v, bpy.types.NodeSocket) else setattr(x.inputs[i], 'default_value', v)
        return x.outputs[out]
    def math(s, op, *a): return s.n('Math', *a, operation=op)
    def vec(s, op, *a): return s.n('VectorMath', *a, operation=op)
    def scale(s, a, k): x = s.t.nodes.new('ShaderNodeVectorMath'); x.operation = 'SCALE'; s.t.links.new(a, x.inputs[0]); s.t.links.new(k, x.inputs[3]) if isinstance(k, bpy.types.NodeSocket) else setattr(x.inputs[3], 'default_value', k); return x.outputs[0]
    def mix(s, a, b, k): x = s.t.nodes.new('ShaderNodeMix'); x.data_type = 'VECTOR'; [s.t.links.new(v, x.inputs[i]) if isinstance(v, bpy.types.NodeSocket) else setattr(x.inputs[i], 'default_value', v) for i, v in ((0, k), (4, a), (5, b))]; return x.outputs[1]
    def step(s, a, lo, hi): return s.n('MapRange', a, lo, hi, 0., 1., interpolation_type='SMOOTHSTEP')
    def img(s, f, uv=None, data=True):
        i = bpy.data.images.load(str(f), check_existing=True); i.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; return s.n('TexImage', uv, image=i)
    def rel(s, l, uv): c = s.img(TEX / f'{l}_c.jpg', uv); return s.scale(s.vec('MULTIPLY', c, c), 4.)
    def set(s, k, v): s.t.links.new(v, s.b.inputs[k]) if isinstance(v, bpy.types.NodeSocket) else setattr(s.b.inputs[k], 'default_value', v)
def layer(l):
    s = N(l); ro = s.n('Attribute', attribute_name='rough', out=2); a = s.t.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'tint'; tint, ao = a.outputs[0], a.outputs[3]; uv = s.n('UVMap', uv_map='uv'); one = (1., 1., 1.)
    if l == 'ground':  # as in src/assets.ts: wear patches, second octave to hide the tiling, grass where the mask says so
        sw = s.t.nodes.new('ShaderNodeSeparateXYZ'); s.t.links.new(uv, sw.inputs[0]); yx = s.n('CombineXYZ', sw.outputs[1], sw.outputs[0]); g = lambda v: (lambda q: (s.t.links.new(v, q.inputs[0]), q.outputs[1])[1])(s.t.nodes.new('ShaderNodeSeparateXYZ'))
        lo = s.rel(l, s.scale(uv, .13)); peb = s.step(g(s.rel(l, s.vec('ADD', s.scale(uv, .047), (.2, .2, 0)))), .75, 1.15); d = s.mix(s.rel(l, uv), s.rel(l, s.vec('ADD', s.scale(yx, .41), (.3, .3, 0))), .5)
        d = s.vec('MULTIPLY', s.mix(one, d, s.math('MULTIPLY_ADD', peb, .42, .16)), s.mix(one, lo, .6)); gm = s.math('MULTIPLY', s.step(s.math('MULTIPLY_ADD', s.math('SUBTRACT', g(lo), 1.), .35, ro), .35, .8), .85)
        gr = s.rel('grass', s.scale(uv, 1.1)); gr = s.vec('MULTIPLY', s.mix(s.n('CombineXYZ', *[s.vec('DOT_PRODUCT', gr, (.3, .6, .1)).node.outputs[1]] * 3), gr, .55), (.80, .92, .60)); d = s.mix(d, gr, gm); ro = .95
    elif l != 'plain': d = s.mix(one, s.rel(l, uv), .8 if l == 'cloth' else .95)
    c = s.vec('MULTIPLY', tint, d) if l != 'plain' else tint; s.set('Base Color', s.scale(c, s.math('MULTIPLY_ADD', ao, .55, .45)))  # Eevee adds its own contact shade; the baked one only helps
    if l != 'plain':
        ro = s.math('ADD', ro, s.math('MULTIPLY_ADD', s.img(TEX / f'{l}_r.jpg', uv), .5, -.25)); x = s.t.nodes.new('ShaderNodeNormalMap'); x.uv_map = 'uv'; s.t.links.new(s.img(TEX / f'{l}_n.jpg', uv), x.inputs[1]); s.set('Normal', x.outputs[0])
    s.set('Roughness', ro); s.set('Specular IOR Level', .35); return s.m
MAT = [layer(l) for l in LAYERS]

# ---------------------------------------------------------------- buildings, boats, props
def gather(g):
    """Group g with all its placed parts, in one list of arrays (thin swaying things apart)."""
    out = {'': [[at(f'g/{g}/{k}') for k in ('P', 'N', 'U', 'C', 'A', 'AO', 'T')]], '枝草': []}; gi = names.index(g)
    for p in parts:
        ix = np.where(at(f'i/{p}/G') == gi)[0]
        if not len(ix): continue
        P, Nn, U, C, A, AO, T = (at(f'p/{p}/{k}') for k in ('P', 'N', 'U', 'C', 'A', 'AO', 'T')); X = at(f'i/{p}/X')[ix].reshape(-1, 4, 3); m, k = len(ix), len(P)  # rows: x axis, y axis, z axis, origin
        s2 = (X[:, :3] ** 2).sum(2)[:, None]; nn = (Nn[None] / np.maximum(s2, 1e-12)) @ X[:, :3]; nn /= np.linalg.norm(nn, axis=2)[..., None] + 1e-12; off = np.stack([ix * .3819 % 1, ix * .7237 % 1], 1)[:, None] * 3
        out['枝草' if p in ('whip', 'tuft') else ''].append([(P[None] @ X[:, :3] + X[:, 3:]).reshape(-1, 3), nn.reshape(-1, 3), (U[None] + off).reshape(-1, 2), (C[None] * at(f'i/{p}/C')[ix][:, None]).reshape(-1, 3), np.tile(A, (m, 1)), np.tile(AO, m), (T[None] + (np.arange(m) * k)[:, None, None]).reshape(-1, 3)])
    return {k: v for k, v in out.items() if v}
def mesh(name, chunks):
    st = np.cumsum([0] + [len(c[0]) for c in chunks]); P, Nn, U, C, A, AO = (np.concatenate([c[i] for c in chunks]).astype(np.float32) for i in range(6)); T = np.concatenate([c[6] + s for c, s in zip(chunks, st)]).astype(np.int32)
    lay = A[:, 0].astype(int); U = np.where((lay == 9)[:, None], P[:, [0, 2]], U) * SC[lay][:, None] * (1, -1)
    me = bpy.data.meshes.new(name); me.vertices.add(len(P)); me.vertices.foreach_set('co', up(P).astype(np.float32).ravel()); me.loops.add(T.size); me.loops.foreach_set('vertex_index', T.ravel()); me.polygons.add(len(T)); me.polygons.foreach_set('loop_start', np.arange(0, T.size, 3, dtype=np.int32))
    used = np.unique(lay[T[:, 0]]); slot = np.zeros(12, np.int32); slot[used] = np.arange(len(used)); [me.materials.append(MAT[i]) for i in used]; me.polygons.foreach_set('material_index', slot[lay[T[:, 0]]])
    me.uv_layers.new(name='uv').data.foreach_set('uv', U[T.ravel()].astype(np.float32).ravel()); me.attributes.new('tint', 'BYTE_COLOR', 'POINT').data.foreach_set('color_srgb', np.column_stack([np.clip(C, 0, 1), AO]).astype(np.float32).ravel()); me.attributes.new('rough', 'FLOAT', 'POINT').data.foreach_set('value', A[:, 1])
    me.update(); me.attributes.new('custom_normal', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', up(Nn).astype(np.float32).ravel()); return me
def add(name, data, c, parent=None): o = bpy.data.objects.new(name, data); col[c].objects.link(o); o.parent = parent; return o
ship = add('大船_位置', None, '大船'); ship.location = up(np.array(layout['boat']['pos'])); ship.rotation_euler.z = layout['boat']['rot']; ship.empty_display_size = .3; tris = 0
for g in names:
    for k, ch in gather(g).items(): me = mesh(ZH[g] + k, ch); tris += len(me.polygons); add(ZH[g] + k, me, zone[g], ship if g.startswith('main') else None)
print('SCENE', tris, 'triangles', len(bpy.data.meshes), 'meshes', round(time.time() - t0, 1), 's', flush=True)
for k, (w, h, *_, dz) in SIGNS.items():
    x, y, z = layout['signs'][k]; me = bpy.data.meshes.new('招牌_' + k); me.from_pydata([(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], [], [(0, 1, 2, 3)]); me.uv_layers.new(name='uv').data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1]); s = N('招牌_' + k); s.set('Base Color', s.img(TEX / f'sign_{k}.png', data=False)); s.set('Roughness', .9); me.materials.append(s.m); add('招牌_' + k, me, '街边').location = (x, -z - dz, y)

# ---------------------------------------------------------------- river, light, sky
me = bpy.data.meshes.new('河水'); me.from_pydata([(-130, -15, 0), (130, -15, 0), (130, 25, 0), (-130, 25, 0)], [], [(0, 1, 2, 3)]); add('河水', me, '地面河岸').location.z = layout['boat']['pos'][1]
s = N('河水'); p = s.n('NewGeometry'); w1, w2 = (s.n('TexNoise', None, s.vec('MULTIPLY', p, k), None, f, 4., .55) for k, f in (((.45, 1.2, 1), 1.), ((1.6, 3.2, 1), 2.)))
hgt = s.math('ADD', w1, s.math('MULTIPLY', w2, .35)); s.set('Base Color', s.mix((.070, .080, .046), (.150, .140, .082), s.step(w1, .3, .7))); s.set('Roughness', .07); s.set('IOR', 1.33); b = s.t.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .35; b.inputs['Distance'].default_value = .12; s.t.links.new(hgt, b.inputs['Height']); s.set('Normal', b.outputs[0]); me.materials.append(s.m)
w = bpy.data.worlds.new('天空'); sc.world = w; w.use_nodes = True; t = w.node_tree; e = t.nodes.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(str(R / 'public/sky.hdr')); mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0, 0, math.pi); tc = t.nodes.new('ShaderNodeTexCoord'); t.links.new(tc.outputs['Generated'], mp.inputs[0]); t.links.new(mp.outputs[0], e.inputs[0]); t.links.new(e.outputs[0], t.nodes['Background'].inputs[0]); t.nodes['Background'].inputs[1].default_value = .8
l = bpy.data.lights.new('太阳', 'SUN'); l.energy = 3.6; l.color = (1, .82, .59); l.angle = .02; o = bpy.data.objects.new('太阳', l); o.rotation_euler = V((.557, -.376, .741)).to_track_quat('Z', 'Y').to_euler(); sc.collection.objects.link(o)

# ---------------------------------------------------------------- people: finished figures at their painted places, everyone else as a mark
sys.path.insert(0, str(R / 'tools')); from cast import CAST
import crowd; from types import SimpleNamespace; HERO = {n: (c['zh'], c['pid']) for n, c in CAST.items() if n in crowd.FIRST}; who = {f['id']: f for f in people}; [who[c['pid']].update(yaw=c['yaw']) for c in CAST.values() if 'yaw' in c and 'pid' in c]; assert len(people) > 200
br = layout['bridge']
def floor(x, z):  # bridge deck or ground, as groundY() in src/space.ts
    d = (x - br['a'][0], z - br['a'][2]); s_, w_ = d[0] * br['t'][0] + d[1] * br['t'][2], d[0] * br['n'][0] + d[1] * br['n'][2]; y = br['rise'] * (1 - ((s_ - br['span'] / 2) / (br['span'] / 2 * 1.014)) ** 2)
    return max(0, .5 * (y + math.sqrt(y * y + .35))) if -2.5 < s_ < br['span'] + 2.5 and 0 <= w_ <= br['width'] else 0
crowd.sedan(SimpleNamespace(**globals()))
from mathutils.bvhtree import BVHTree
dg = bpy.context.evaluated_depsgraph_get(); bpy.context.view_layer.update(); WALL, WALL_ALL = {}, {}
for c in (0, 1):  # solid things people must not stand in, in street and in boat coordinates
  for ground, W_ in ((False, WALL), (True, WALL_ALL)):
    vs, fs, k = [], [], 0
    for o in bpy.data.objects:
        if o.type != 'MESH' or (o.parent == ship) != bool(c) or not ground and any(t in o.name for t in ('枝草', '地面', '河水', '石岸')): continue
        m = o.data; q = np.zeros(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('co', q); q = q.reshape(-1, 3) + np.array(o.location if not c else (0, 0, 0)); t = np.zeros(len(m.loops), np.int32); m.loops.foreach_get('vertex_index', t)
        if len(t) == 3 * len(m.polygons): vs.append(q); fs.append(t.reshape(-1, 3) + k); k += len(q)
    W_[c] = BVHTree.FromPolygons(np.concatenate(vs).tolist(), np.concatenate(fs).tolist())
def free(f, x, y, z):
    w = WALL[f['crew']]; a = f['yaw']; pts = [((x, y, z + h), .24) for h in (.45, .7, .95, 1.2, 1.45)]
    if f.get('prop') in ('baskets', 'kegs'): pts += [((x + math.sin(a) * s, y - math.cos(a) * s, z + h), .24) for s in (-.8, .8) for h in (.4, .9)]
    return all(w.find_nearest(V(p), r)[0] is None for p, r in pts)
moved, stuck = [], []
for f in people:  # smallest step sideways out of a table, post or wall; those who lean, sit or work on something keep their contact
    if f['act'] not in ('stand', 'talk', 'walk', 'carry', 'point'): continue
    p = f['pos']; tries = [(r, a) for r in np.arange(0, 1.3, .1) for a in (np.linspace(0, math.tau, 16, endpoint=False) if r else (0,))]
    ok = next(((r, a) for r, a in tries if free(f, p[0] + r * math.cos(a), -p[2] - r * math.sin(a), p[1] + (0 if f['crew'] else floor(p[0] + r * math.cos(a), p[2] + r * math.sin(a)) - floor(p[0], p[2])))), None)
    if ok is None: stuck.append(f['id'])
    elif ok[0]:
        g0 = floor(p[0], p[2]); p[0] += ok[0] * math.cos(ok[1]); p[2] += ok[0] * math.sin(ok[1]); p[1] += 0 if f['crew'] else floor(p[0], p[2]) - g0; moved.append((f['id'], round(float(ok[0]), 1)))
print('PLACE moved', len(moved), moved, 'no room', stuck, round(time.time() - t0, 1), 's', flush=True)
def spot(ob, f): ob.location = up(np.array(f['pos'])); ob.rotation_euler.z = f['yaw']; ob.parent = ship if f['crew'] else None
for n, (zh, pid) in HERO.items():
    with bpy.data.libraries.load(str(R / f'data/hero/{n}.blend')) as (src, dst): dst.objects = src.objects
    c = bpy.data.collections.new(zh); col['人物'].children.link(c); e = bpy.data.objects.new(zh, None); c.objects.link(e); spot(e, who[pid]); e.scale = (CAST[n]['scale'],) * 3; e.empty_display_size = .2; obs = [o for o in dst.objects if o and o.type == 'MESH' and o.name.startswith((n, 'donkey')) and not o.name.endswith('_deck')]; assert len(obs) > 5, n  # the boatman's file has its own strip of deck, for display only
    for o in obs:
        c.objects.link(o)
        if o.parent not in obs: o.parent = e
bpy.context.view_layer.update()
from mathutils.kdtree import KDTree
from mathutils import Euler
# boat-local x, y where the bow crew stand: the painted order left to right, spread over the clear parts of the deck
AT = dict(caller=(-6.1, 1.15), pointer=(-6.0, -1.1), leaner=(-4.4, .3), poler=(-5.0, -1.15), boatman=(-3.9, -1.2), watcher=(-3.0, -.6))
FEET = ('legs', 'shoes', 'sole', 'straw'); BESIDE = dict(child='father'); placed = {0: [], 1: []}
for n, (zh, pid) in HERO.items():  # nearest spot to the painted one where both soles stand and nothing cuts through the figure or its pole
    f = who[pid]; c = f['crew']; e = bpy.data.objects[zh]; base = (e.matrix_world @ Matrix.Scale(1 / CAST[n]['scale'], 4)).inverted(); get = lambda ks, no=(): np.concatenate([[(base @ o.matrix_world @ v.co)[:] for v in o.data.vertices] for o in e.children_recursive if o.type == 'MESH' and (k := o.name.split('_')[-1]) not in no and (not ks or k in ks)])
    climb = CAST[n].get('climb', 0); q = get(() if climb else FEET); lz = q[:, 2] + climb * q[:, 1]; low = q[lz < lz.min() + .012]; soles = [low[low[:, 0] * k > 0] for k in (1, -1)]; feet = [V(x) for s_ in soles for x in (s_[s_[:, 1].argmin()], s_[s_[:, 1].argmax()])]; bot = float(q[:, 2].min()); al = get((), ('pole',)); al = al[al[:, 2] > bot + .10]; rn = np.random.default_rng(1); body = al[rn.choice(len(al), 900, False)]; pole = get(('pole',)) if CAST[n]['pose'] == 'pole' else None
    if pole is not None: mid = pole.mean(0); ax = np.linalg.svd(pole - mid, full_matrices=False)[2][0]; tt = (pole - mid) @ ax; axis = [mid + ax * k for k in np.arange(tt.min(), tt.max(), .02)]; body = np.vstack(axis + [body])  # its axis, closely spaced, so no plank slips between samples
    p0 = V(up(np.array(f['pos']))); p0 = WALL_ALL[c].ray_cast(V((*AT[n], 2.35)), V((0, 0, -1)), 2)[0] if n in AT else p0; kd = KDTree(max(1, sum(map(len, placed[c])))); k = 0
    for x in placed[c]:
        for y in x: kd.insert(y, k); k += 1
    kd.balance(); top_ = None; step = .05 if pole is not None or climb else .1; span = 1. if pole is not None else .7 if c else .5
    cand = sorted(((math.hypot(x, y) + .8 * abs(t), x, y, t) for x in np.arange(-span, span + .01, step) for y in np.arange(-span, span + .01, step) for t in (np.arange(-5, 6) / 10 if pole is not None else (0, -.2, .2, -.4, .4) if c else (0,))), key=lambda k: k[0])
    tilt = c or CAST[n].get('slope'); tol = .010 if climb else .025
    if 'rail' in CAST[n]:  # elbows on the bridge rail: square to it at the distance the figure was built for, free only to slide along it
        t_, n_ = (V((br[k][0], -br[k][2], 0)) for k in 'tn'); f['yaw'] = math.atan2(-n_.x, n_.y); d_ = p0 - V((br['a'][0], -br['a'][2], p0.z)); s0, w0 = d_.dot(t_), .06 - CAST[n]['rail'][0] * CAST[n]['scale']; tol = .004
        p0 = V((br['a'][0], -br['a'][2], 0)) + t_ * s0 + n_ * w0; p0.z = floor(p0.x, -p0.y); cand = [(abs(k), t_.x * k, t_.y * k, 0) for k in sorted(np.arange(-.5, .51, .05), key=abs)]
        lie = np.abs(body[:, 1] - CAST[n]['rail'][0] * CAST[n]['scale']) < .10; body = body[~(lie & (np.abs(body[:, 2] - .88) < .06))]  # sleeves lie on the rail; a hit is anything else, such as a post
    if n in BESIDE:  # walk in from the left until the outstretched hand meets the grown-up's clothes
        g = bpy.data.objects[HERO[BESIDE[n]][0]]; bpy.context.view_layer.update(); tr = [BVHTree.FromPolygons([o.matrix_world @ v.co for v in o.data.vertices], [p.vertices[:] for p in o.data.polygons]) for o in g.children_recursive if o.type == 'MESH' and o.name.split('_')[-1] in ('coat', 'T', 'trousers', 'skirt', 'legs')]; assert tr
        h_ = get(('arms',)); h_ = h_[(h_[:, 0] < 0) & (h_[:, 2] > .3)]; h_ = h_[np.argsort(h_[:, 1])[:300]]; R_ = Matrix.Rotation(f['yaw'], 3, 'Z'); gp = g.location; cand = []
        for dy in (0, .05, -.05, .1, -.1, .15, -.15, .2, -.2):
            for dx in np.arange(-1.2, -.15, .01):
                o_ = V((gp.x + dx, gp.y + dy - (R_ @ V(h_.mean(0))).y, gp.z)); m = min(b.find_nearest(o_ + R_ @ V(p), .3)[3] or 9 for b in tr for p in h_[::6])
                if m < .008: cand.append((abs(dy), o_.x - p0.x, o_.y - p0.y, 0)); break
        print('BESIDE', n, [[round(float(k), 2) for k in x] for x in cand]); assert cand
    for co_, x, y, t in cand:
        if top_ and co_ >= top_[0]: break  # nothing further away can be better
        M = Matrix.Translation(p0 + V((x, y, 0))) @ Euler((0, 0, f['yaw'] + t)).to_matrix().to_4x4(); hz = [WALL_ALL[c].ray_cast(M @ p + V((0, 0, .45)), V((0, 0, -1)), 1.2)[0] for p in feet]
        if any(h_ is None for h_ in hz): continue
        G = np.array([h_[:] for h_ in hz]); (sx, sy, sc_), *_ = np.linalg.lstsq(np.column_stack([G[:, :2], np.ones(4)]), G[:, 2], rcond=None); off = np.abs(G[:, :2] @ (sx, sy) + sc_ - G[:, 2]).max()
        if off > (.035 if c else .08 if climb else .05) or c and math.hypot(sx, sy) > .18: continue  # soles share one plane; the deck rises toward the bow, so the crew tilt with it
        T_ = V((0, 0, 1)).rotation_difference(V((-sx, -sy, 1)).normalized()).to_matrix().to_4x4() if tilt else Matrix(); o_ = M.translation.copy(); M = Matrix.Translation(o_) @ T_ @ Matrix.Translation(-o_) @ M
        M.translation.z += (dz := float(np.mean([h_.z - (M @ q_).z for h_, q_ in zip(hz, feet)]))); gap = max(abs(h_.z - (M @ q_).z) for h_, q_ in zip(hz, feet))
        if abs(M.translation.z - p0.z) > (.13 if n in AT else .30): continue  # not up on the gunwale
        if climb and gap > .03: continue
        hit = 0
        for i_, p in enumerate(body):
            w = M @ V(p); d_ = WALL[c].find_nearest(w, .017 if pole is not None and i_ < len(axis) else tol)  # a pole may rest on the gunwale: its axis one radius away
            hit += (d_[0] is not None) * (5 if pole is not None and i_ < len(axis) else 1) or (k and kd.find(w)[2] < .05)
            if top_ and co_ + hit * .15 >= top_[0]: break
        else: top_ = (co_ + hit * .15, x, y, t, dz, hit, M, gap)
        if not hit and top_ and top_[5] == 0: break
    assert top_, (n, 'no floor to stand on'); _, x, y, t, dz, hit, M, gap = top_; e.location = M.translation; e.rotation_euler = M.to_euler(); f['pos'] = [M.translation.x, M.translation.z, -M.translation.y]; placed[c].append([M @ V(p) for p in body]); bpy.context.view_layer.update(); assert all(abs(o.matrix_world.to_scale().x - CAST[n]['scale']) < .002 for o in e.children_recursive if o.type == 'MESH' and not o.name.startswith('donkey')), (n, 'lost its scale')
    print('SPOT', n, 'moved', round(x, 2), round(y, 2), 'turned', t, 'dz mm', round(dz * 1000), 'touching', hit, 'nearest mm', round(1000 * min(WALL[c].find_nearest(M @ V(p))[3] for p in body)), 'feet off ground mm', round(gap * 1000), 'slope', round(math.degrees(V((0, 0, 1)).angle(M.to_3x3() @ V((0, 0, 1)))), 1), 'pole tip z', None if pole is None else round(min((M @ V(p)).z for p in pole), 2), round(time.time() - t0, 1), 's', flush=True)
crowd.run(SimpleNamespace(**globals()))
bpy.data.collections.remove(col.pop('人物站位'))

# ---------------------------------------------------------------- cameras
def camera(name, pos, aim, lens=35): d = bpy.data.cameras.new(name); d.lens = lens; d.clip_end = 600; d.clip_start = .05; o = bpy.data.objects.new(name, d); sc.collection.objects.link(o); o.location = pos; o.rotation_euler = (V(aim) - V(pos)).to_track_quat('-Z', 'Y').to_euler(); return o
bpy.context.view_layer.update(); hp = {n: bpy.data.objects[zh].matrix_world.translation.copy() for n, (zh, _) in HERO.items()}; near = lambda n, d, h=1.0, lens=50: camera('近景_' + HERO[n][0], hp[n] + V(d), hp[n] + V((0, 0, h)), lens)
F, H, VH, U0, Z0 = 4100, 30.5, -1374, 2150, 60  # src/space.ts
scroll = camera('画卷视角', (0, -Z0, H), (0, 0, H), 36 * F / 4300); scroll.data.shift_y = -(700 - VH) / 4300
CAM = dict(scroll=(scroll, 2150, 700), bow=(camera('船头', (-5.5, -7.5, 4.6), (0, 0, 0), 35), 1600, 1000), bowlow=(camera('船头近看', (0, 0, 0), (0, 1, 0), 35), 1600, 1000), bridge=(camera('虹桥', (15, -5.5, 6.0), (1.5, 4.5, 2.0), 24), 1600, 1000), street=(camera('街面', (-9.5, -10.5, 3.6), (-11, -2, 1.2), 24), 1600, 1000), river=(camera('河面', (22, 3, 1.4), (4, 6, 2.0), 30), 1600, 1000),
    rail=(near('railer', (2.6, -3.6, .9), .9, 42), 1400, 1000), rail2=(near('armout', (3.0, -.9, 1.1), .9, 45), 1400, 1000), rail3=(near('railer', (-2.0, 2.0, .95), .8, 40), 1400, 1000), family=(near('father', (-1.6, -4.2, 1.5), .8, 45), 1400, 1000), rider=(near('rider', (-3.2, -4.2, 1.6), 1.0, 45), 1400, 1000), rider2=(near('rider', (3.0, -1.5, 1.9), 1.1, 40), 1400, 1000), waiter=(near('waiter', (1.2, -4.0, 1.4), .9), 1200, 1000), vest=(near('vest', (-3.2, -2.4, 1.4), .9), 1200, 1000),
    porter=(near('porter', (-3.2, -3.4, 1.7)), 1200, 1000), boatman=(near('boatman', (-2.6, -5.0, 1.8)), 1200, 1000), scholar=(near('scholar', (.8, -4.2, 1.6)), 1200, 1000))
crew_ = sum((hp[n] for n in HERO if who[HERO[n][1]]['crew']), V()) / sum(who[p]['crew'] for _, p in HERO.values()); print('BOW', [round(x, 2) for x in crew_])
for k, d, a_ in (('bow', (-3.5, -9, 4.2), .5), ('bowlow', (-6.5, -4.5, 2.2), .8)): o = CAM[k][0]; o.location = crew_ + V(d); o.rotation_euler = (V((0, 0, a_)) - V(d)).to_track_quat('-Z', 'Y').to_euler()
sc.camera = scroll; sc.render.engine = 'BLENDER_EEVEE'; ee = sc.eevee; ee.taa_render_samples = 32; ee.use_raytracing = True; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .6; sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 93; sc.render.resolution_x, sc.render.resolution_y = 2150, 700
for s in bpy.data.screens:
    for a in s.areas:
        if a.type == 'VIEW_3D': sp = a.spaces[0]; sp.shading.type = 'MATERIAL'; sp.shading.use_scene_lights = sp.shading.use_scene_world = True; sp.region_3d.view_perspective = 'CAMERA'; sp.clip_end = 600; sp.overlay.show_extras = False
bpy.ops.file.pack_all(); assert all(i.packed_file for i in bpy.data.images if i.source == 'FILE' and i.users), 'unpacked image'
bpy.ops.wm.save_as_mainfile(filepath=str(R / 'data/qingming.blend'), compress=True); print('SAVED', round(time.time() - t0, 1), 's', flush=True)
a = sys.argv[sys.argv.index('--') + 1:]; out = pathlib.Path(a[0]).resolve(); out.mkdir(parents=True, exist_ok=True)
for v in a[1:] or CAM: sc.camera, sc.render.resolution_x, sc.render.resolution_y = CAM[v]; sc.render.filepath = str(out / f'{v}.jpg'); t1 = time.time(); bpy.ops.render.render(write_still=True); print('VIEW', v, round(time.time() - t1, 1), 's', flush=True)
