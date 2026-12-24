"""Download the Palace Museum deep-zoom tiles and stitch the full scroll."""
import pathlib, subprocess
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
W, H, T, LEVEL = 29587, 1400, 256, 15
BASE = "https://www.dpm.org.cn/Uploads/tilegenerator/dest/files/image/8831/2007/1900/img0009_files"
ROOT = pathlib.Path(__file__).resolve().parent.parent / "source"
TILES = ROOT / "tiles"; TILES.mkdir(parents=True, exist_ok=True)
tiles = [(x, y) for x in range(-(-W // T)) for y in range(-(-H // T))]
todo = [t for t in tiles if not (TILES / f"{t[0]}_{t[1]}.jpg").exists()]
if todo:  # curl uses the system trust store and reuses connections
    cfg = "\n".join(f'url = "{BASE}/{LEVEL}/{x}_{y}.jpg"\noutput = "{TILES}/{x}_{y}.jpg"' for x, y in todo)
    subprocess.run(["curl", "-sSf", "--parallel", "--parallel-max", "8", "--retry", "3", "-m", "100",
                    "-A", "Mozilla/5.0", "-K", "-"], input=cfg, text=True, check=True)
out = Image.new("RGB", (W, H))
for x, y in tiles:  # tiles carry a 1px overlap on interior edges
    out.paste(Image.open(TILES / f"{x}_{y}.jpg"), (x * T - (x > 0), y * T - (y > 0)))
out.save(ROOT / "scroll.png", compress_level=1)
ov = out.resize((W // 8, H // 8)); ov.save(ROOT / "overview.jpg", quality=92)
w, h = ov.size; o = Image.new("RGB", (w // 3 + 1, h * 3 + 20))
for i in range(3): o.paste(ov.crop((i * w // 3, 0, (i + 1) * w // 3, h)), (0, i * (h + 10)))
o.save(ROOT / "ov3.jpg")
print("ok", out.size, len(tiles))
