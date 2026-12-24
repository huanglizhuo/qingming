"""Eevee previews of one hero figure.  tools/bl.sh tools/hero_shot.py -- NAME OUTDIR [views]"""
import bpy, sys, math, pathlib
from mathutils import Vector as V
R = pathlib.Path(__file__).resolve().parent.parent; sys.path.insert(0, str(R / 'tools')); from cast import CAST
a = sys.argv[sys.argv.index('--') + 1:]; n, out = a[0], pathlib.Path(a[1]).resolve(); POSE = CAST[n]['pose']; want = a[2].split(',') if len(a) > 2 else None
bpy.ops.wm.open_mainfile(filepath=str(R / f'data/hero/{n}.blend')); sc = bpy.context.scene
def bb(k): o = bpy.data.objects[f'{n}_{k}']; q = [o.matrix_world @ v.co for v in o.data.vertices]; return q
bpy.context.view_layer.update(); mean = lambda q: sum(q, V()) / len(q); head = mean(bb('head')); arms = bb('arms'); L = mean([p for p in arms if p.x > head.x]); hands = {}
co = bpy.data.objects[f'{n}_arms']; me = co.data; isl = {}
par = list(range(len(me.vertices)))
def f(i):
    while par[i] != i: par[i] = par[par[i]]; i = par[i]
    return i
for e in me.edges: par[f(e.vertices[0])] = f(e.vertices[1])
for v in me.vertices: isl.setdefault(f(v.index), []).append(co.matrix_world @ v.co)
two = sorted(isl.values(), key=len)[-2:]; two = [sorted(q, key=lambda p: -(p - max(q, key=lambda x: x.z)).length)[:len(q) * 2 // 3] for q in two]; two.sort(key=lambda q: -mean(q).x); hl, hr = mean(two[0]), mean(two[1])
pl = bpy.data.meshes.new('g'); s_ = 30; pl.from_pydata([(-s_, -s_, 0), (s_, -s_, 0), (s_, s_, 0), (-s_, s_, 0)], [], [(0, 1, 2, 3)]); g = bpy.data.objects.new('g', pl); g.location.z = -.56 if POSE == 'pole' else -.011; sc.collection.objects.link(g)
if CAST[n].get('rail'): k_ = CAST[n]['scale']; y_, z_ = CAST[n]['rail']; bpy.ops.mesh.primitive_cube_add(size=1, location=(0, y_ * k_, (z_ - .035) * k_)); bpy.context.object.scale = (2.6, .08 * k_, .07 * k_)
if CAST[n].get('seat'): k_ = CAST[n]['scale']; bpy.ops.mesh.primitive_cube_add(size=1, location=(0, .03, CAST[n]['seat'] * k_ / 2)); bpy.context.object.scale = (.5, .38, CAST[n]['seat'] * k_)
if True: m = bpy.data.materials.new('g'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.36, .31, .25, 1); m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 1; pl.materials.append(m)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes['Background']; bg.inputs[0].default_value = (.82, .82, .82, 1); bg.inputs[1].default_value = .62
def sun(rot, e, col): l = bpy.data.lights.new('s', 'SUN'); l.energy = e; l.color = col; l.angle = .06; o = bpy.data.objects.new('s', l); o.rotation_euler = rot; sc.collection.objects.link(o)
sun((.80, .0, -.65), 3.0, (1, .95, .87)); sun((1.0, 0, 2.4), .5, (.8, .88, 1))
cam = bpy.data.cameras.new('c'); c = bpy.data.objects.new('c', cam); sc.collection.objects.link(c); sc.camera = c; sc.render.engine = 'BLENDER_EEVEE'; sc.eevee.taa_render_samples = 48; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .7; sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 93
def shot(k, tgt, az, el, dist, lens, res):
    if want and k not in want: return
    tgt = V(tgt); d = V((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))); c.location = tgt + d * dist; c.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); cam.lens = lens; sc.render.resolution_x, sc.render.resolution_y = res; sc.render.filepath = str(out / f'{n}_{k}.jpg'); bpy.ops.render.render(write_still=True)
cz = dict(pole=.62, ride=.95).get(POSE, .80); mid = V((head.x * .5, head.y * .5, cz)); full = (900, 1200)
for k, az in (('front', .0), ('side', -math.pi / 2), ('back', math.pi), ('q', -.65)): shot(k, mid, az, .06, dict(shoulder=6.6, pole=5.6, ride=7.4).get(POSE, 5.1), 85, full)
shot('face', head + V((0, 0, .02)), .30, .02, 1.15, 85, (900, 1000)); shot('face2', head + V((0, 0, .02)), -.75, .03, 1.15, 85, (900, 1000))
shot('handR', hr, -.25 if POSE == 'pole' else -.7, .25, .95, 85, (900, 900)); shot('handL', hl, .7, .25, .95, 85, (900, 900)); shot('feet', V((mid.x, mid.y, .16)), -.5, .3, 1.9, 75, (900, 900)); shot('chest', head + V((0, 0, -.36)), .1, .08, 1.7, 80, (900, 1000))
