"""Download CC0 textures and sky light from Poly Haven into vendor/ph (parallel, skips what is already there)."""
import json, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / 'vendor/ph'; OUT.mkdir(parents=True, exist_ok=True)
UA = 'scene-texture-fetch/1.0'
TEX = '''grey_roof_tiles grey_roof_tiles_02 clay_roof_tiles_02 reed_roof_03 reed_roof_04 thatch_roof_angled riet_01 bamboo_wall bamboo_wall_02 bamboo_veneer
bark_willow bark_willow_02 brown_mud_dry brown_mud_02 brown_mud_03 brown_mud_leaves_01 rough_linen caban crepe_satin brown_leather clay_plaster
old_stone_wall stacked_stone_wall brown_planks_03 brown_planks_05 brown_planks_09 dark_planks dark_wooden_planks weathered_planks weathered_brown_planks wood_planks_grey
old_planks_02 rough_wood raw_plank_wall dirt_floor dry_ground_01 cotton_jersey'''.split()
MAPS = {'Diffuse': 'diff', 'nor_gl': 'nor', 'arm': 'arm'}

def get(url, *a): return subprocess.run(['curl', '-sfL', '-m', '120', '-A', UA, *a, url], capture_output=True)
def one(name):
    r = get('https://api.polyhaven.com/files/' + name)
    if r.returncode: return f'{name}: missing'
    f = json.loads(r.stdout); n = 0
    for key, short in MAPS.items():
        dst = OUT / f'{name}_{short}.jpg'
        if dst.exists(): n += 1; continue
        try: url = f[key]['2k']['jpg']['url']
        except KeyError: continue
        if get(url, '-o', str(dst)).returncode == 0: n += 1
    return f'{name}: {n}/3'
def hdri(name):
    dst = OUT / f'{name}.hdr'
    if not dst.exists():
        r = get('https://api.polyhaven.com/files/' + name)
        if r.returncode: return f'{name}: missing'
        get(json.loads(r.stdout)['hdri']['2k']['hdr']['url'], '-o', str(dst))
    return f'{name}: {dst.stat().st_size // 1024} KB'
with ThreadPoolExecutor(8) as ex:
    for line in ex.map(one, TEX): print(line)
    for line in ex.map(hdri, sys.argv[1:] or ['kloofendal_48d_partly_cloudy_puresky', 'autumn_field_puresky']): print(line)
