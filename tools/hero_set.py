"""Stand the three hero figures side by side in one self-contained file.  tools/bl.sh tools/hero_set.py -- OUT.jpg"""
import bpy, sys, math, pathlib
from mathutils import Vector as V
R = pathlib.Path(__file__).resolve().parent.parent; out = pathlib.Path(sys.argv[-1]).resolve()
bpy.ops.wm.read_factory_settings(); sc = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
for n, zh, x, turn in (('porter', '挑夫', -2.1, .9), ('boatman', '船工', .2, .35), ('scholar', '文士', 1.9, -.1)):
    with bpy.data.libraries.load(str(R / f'data/hero/{n}.blend')) as (src, dst): dst.objects = src.objects
    c = bpy.data.collections.new(zh); sc.collection.children.link(c); e = bpy.data.objects.new(zh, None); c.objects.link(e); obs = [o for o in dst.objects if o and o.type == 'MESH' and o.name.startswith(n)]; assert len(obs) > 5, n
    for o in obs:
        c.objects.link(o)
        if o.parent not in obs: o.parent = e
    e.location = (x, 0, .56 if n == 'boatman' else 0); e.rotation_euler.z = turn
me = bpy.data.meshes.new('地面'); me.from_pydata([(-30, -30, -.011), (30, -30, -.011), (30, 30, -.011), (-30, 30, -.011)], [], [(0, 1, 2, 3)]); g = bpy.data.objects.new('地面', me); sc.collection.objects.link(g); m = bpy.data.materials.new('地面'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.36, .31, .25, 1); b.inputs['Roughness'].default_value = 1; me.materials.append(m)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.82, .82, .82, 1); bg.inputs[1].default_value = .62
for rot, e, col in (((.80, 0, -.65), 3, (1, .95, .87)), ((1, 0, 2.4), .5, (.8, .88, 1))): l = bpy.data.lights.new('sun', 'SUN'); l.energy = e; l.color = col; l.angle = .06; o = bpy.data.objects.new('sun', l); o.rotation_euler = rot; sc.collection.objects.link(o)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.location = (0, -9.5, 1.6); cam.rotation_euler = (V((0, 0, .95)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = 58
sc.render.engine = 'BLENDER_EEVEE'; sc.eevee.taa_render_samples = 64; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .7; sc.render.resolution_x, sc.render.resolution_y = 2000, 1000; sc.render.image_settings.file_format = 'JPEG'; sc.render.filepath = str(out)
for s in bpy.data.screens:
    for a in s.areas:
        if a.type == 'VIEW_3D': sp = a.spaces[0]; sp.shading.type = 'MATERIAL'; sp.shading.use_scene_lights = sp.shading.use_scene_world = True; sp.region_3d.view_perspective = 'CAMERA'; sp.overlay.show_extras = False
bpy.ops.render.render(write_still=True); bpy.ops.file.pack_all()
used = [i for i in bpy.data.images if i.source == 'FILE']; assert used and all(i.packed_file and i.size[0] for i in used), 'unpacked image'
bpy.ops.wm.save_as_mainfile(filepath=str(R / 'data/hero/three.blend'), compress=True); print('SET', len(used), 'images packed')
