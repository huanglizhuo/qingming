"""Camera move over the finished scene, frames for a preview video.
tools/bl.sh tools/film.py -- OUTDIR check                         distance of the lens to the nearest thing, every quarter second, and a coarse still every 2 s
tools/bl.sh tools/film.py -- OUTDIR FIRST LAST [WIDTH] [SAMPLES]  frames to OUTDIR/f_####.jpg; ranges can run side by side
ffmpeg -framerate 24 -i OUTDIR/f_%04d.jpg -c:v libx264 -crf 17 -pix_fmt yuv420p -movflags +faststart qingming.mp4"""
import bpy, sys, pathlib, time
import numpy as np
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
R = pathlib.Path(__file__).resolve().parent.parent; out, *a = sys.argv[sys.argv.index('--') + 1:]; FPS = 24
PATH = [  # seconds, camera, what it looks at, lens
    (0, (2, -46, 21), (1, 2, 0), 32), (7, (4.5, -19, 9), (8.5, 2, 1.6), 32), (13, (5.2, -7.2, 4.4), (9.4, .6, 2.0), 32), (18, (5.5, -3.6, 5.4), (4.6, 5.5, 4.9), 32), (24, (-3.8, -5.6, 7.6), (1.0, 6.2, 4.2), 30),
    (30, (-8.2, -11, 4.6), (-6.5, -1, 1.6), 28), (36, (-15.5, -17.5, 3.4), (-9.5, -8.5, 1.2), 28), (44, (-14, -44, 18), (1, 2, 0), 32)]
bpy.ops.wm.open_mainfile(filepath=str(R / 'data/qingming.blend')); sc = bpy.context.scene; d = bpy.data.cameras.new('运镜'); cam = bpy.data.objects.new('运镜', d); aim = bpy.data.objects.new('运镜目标', None); d.clip_end = 600; d.clip_start = .05; d.sensor_width = 36
[sc.collection.objects.link(o) for o in (cam, aim)]; k = cam.constraints.new('TRACK_TO'); k.target = aim; k.track_axis = 'TRACK_NEGATIVE_Z'; k.up_axis = 'UP_Y'; sc.camera = cam; sc.render.fps = FPS; END = PATH[-1][0] * FPS
for t, p, q, l in PATH: cam.location, aim.location, d.lens = p, q, l; [o.keyframe_insert(c, frame=t * FPS) for o, c in ((cam, 'location'), (aim, 'location'), (d, 'lens'))]
r = sc.render; r.resolution_percentage = 100; r.image_settings.file_format = 'JPEG'; r.image_settings.quality = 95; r.use_persistent_data = True
def shot(f, name): sc.frame_set(f); r.filepath = f'{out}/{name}.jpg'; bpy.ops.render.render(write_still=True)
pathlib.Path(out).mkdir(parents=True, exist_ok=True); t0 = time.time()
if a[0] == 'check':
    dg = bpy.context.evaluated_depsgraph_get(); pts = []; near = {}
    for f in range(0, END + 1, FPS // 4): sc.frame_set(f); pts.append((f / FPS, cam.matrix_world.translation.copy(), aim.matrix_world.translation.copy()))
    for o in list(bpy.data.objects):
        if o.type != 'MESH' or o.hide_render or not o.visible_get(): continue
        M = o.matrix_world; b = np.array([M @ V(c) for c in o.bound_box]); lo, hi = b.min(0), b.max(0); hit = [i for i, (_, p, _) in enumerate(pts) if (np.maximum(np.maximum(lo - np.array(p), np.array(p) - hi), 0) ** 2).sum() < 2.25]
        if not hit: continue
        t = BVHTree.FromPolygons([M @ v.co for v in o.data.vertices], [p.vertices[:] for p in o.data.polygons])
        for i in hit:
            n = t.find_nearest(pts[i][1], 1.5)
            if n[0] is not None and n[3] < near.get(i, (9,))[0]: near[i] = (n[3], o.name)
    for i, (d_, n) in sorted(near.items()): print('NEAR', pts[i][0], 's', round(d_, 2), 'm', n)
    print('NEAR worst', min([d_ for d_, _ in near.values()] + [1.5]), round(time.time() - t0, 1), 's'); r.resolution_x, r.resolution_y = 640, 360; sc.eevee.taa_render_samples = 8
    for s in range(0, PATH[-1][0] + 1, int(a[1]) if len(a) > 1 else 2): shot(s * FPS, f'c_{s:02d}')
else:
    w = int(a[2]) if len(a) > 2 else 1920; r.resolution_x, r.resolution_y = w, w * 9 // 16; sc.eevee.taa_render_samples = int(a[3]) if len(a) > 3 else 32
    sc.frame_start, sc.frame_end = int(a[0]), min(int(a[1]), END); r.filepath = f'{out}/f_'; r.use_overwrite = False; bpy.ops.render.render(animation=True)  # one render job keeps meshes on the GPU; frames already there are kept
print('FILM', round(time.time() - t0, 1), 's')
