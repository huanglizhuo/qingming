"""Build public/tex_color.jpg and public/tex_normal.jpg (a 12-layer vertical strip each, order = kit.LAYERS) and public/sky.hdr
from the CC0 Poly Haven sources in vendor/ph. Run: python3 tools/textures.py && tools/bl.sh tools/textures.py"""
import sys, pathlib, numpy as np
R = pathlib.Path(__file__).resolve().parent.parent; PH = R / 'vendor/ph'; N = 1024
# layer: source, quarter turns, contrast (the vertex tint carries the hue; the texture carries only relative detail)
SRC = [None, ('rough_wood', 0, 1), ('dark_wooden_planks', 1, .8), ('bamboo_veneer', 0, 1), ('bamboo_wall_02', 0, 1), ('reed_roof_04', 0, 1), ('old_stone_wall', 0, 1), ('clay_plaster', 0, 1), ('rough_linen', 0, 1), ('brown_mud_dry', 0, 1), ('brown_mud_leaves_01', 0, 1), ('bark_willow_02', 0, 1)]
def main():
    from PIL import Image
    C, M = [], []
    for s in SRC:
        if not s: C.append(np.full((N, N, 3), .5)); M.append(np.full((N, N, 3), .5)); continue
        load = lambda k: np.rot90(np.asarray(Image.open(PH / f'{s[0]}_{k}.jpg').convert('RGB').resize((N, N), Image.LANCZOS), float) / 255, s[1])
        d = load('diff') ** 2.2; m = d.mean((0, 1)); r = d / m; C.append(np.sqrt(np.clip(r ** s[2] / 4, 0, 1)))
        n = load('nor').copy(); 
        if s[1]: x, y = n[..., 0].copy(), n[..., 1].copy(); n[..., 0], n[..., 1] = 1 - y, x  # turn the vectors with the picture
        g = load('arm')[..., 1]; n[..., 2] = np.clip(.5 + (g - g.mean()) * 1.2, 0, 1); M.append(n)
        assert .7 < (C[-1] ** 2 * 4).mean() < 1.2, s
    for name, a, q in (('color', C, 84), ('normal', M, 88)): Image.fromarray((np.vstack(a) * 255 + .5).astype(np.uint8)).save(R / f'public/tex_{name}.jpg', quality=q, subsampling=0); print(name, (R / f'public/tex_{name}.jpg').stat().st_size // 1000, 'kB')
def sky():
    import bpy
    im = bpy.data.images.load(str(PH / 'kloofendal_48d_partly_cloudy_puresky.hdr')); im.scale(1024, 512); a = np.array(im.pixels[:], np.float32).reshape(512, 1024, 4); lum = a[..., :3].max(2); y, x = np.unravel_index(lum.argmax(), lum.shape)
    print('SUN az', x / 1024 * 360, 'el', (y / 512 - .5) * 180, 'peak', lum.max()); a[..., :3] *= np.minimum(1, 6 / np.maximum(lum, 1e-6))[..., None]  # the sun itself is a separate light
    o = bpy.data.images.new('s', 1024, 512, float_buffer=True); o.pixels = a.ravel(); o.file_format = 'HDR'; o.filepath_raw = str(R / 'public/sky.hdr'); o.save()
try: import bpy; sky()
except ImportError: main()
