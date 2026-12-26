"""The original painting for 对比 (compare.js): source/scroll.png cut into tiles, not retouched, only re-encoded.
   source/scroll.png -> assets/original/NN.webp  (2048 px wide, full height; OVER px more at the right, so that two
   tiles scaled on the page leave no hairline between them)
Run: python3 tools/make_original.py"""
import os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
TILE, OVER, QUALITY = 2048, 2, 64                             # TILE as in compare.js

Image.MAX_IMAGE_PIXELS = None
src = Image.open(os.path.join(HERE, '../../source/scroll.png')).convert('RGB')
out = os.path.join(HERE, '../assets/original')
os.makedirs(out, exist_ok=True)
total = 0
for i in range((src.width + TILE - 1) // TILE):
    path = f'{out}/{i:02d}.webp'
    src.crop((i * TILE, 0, min(src.width, i * TILE + TILE + OVER), src.height)).save(path, quality=QUALITY, method=6)
    total += os.path.getsize(path)
print(f'{i + 1} tiles, {total / 1e6:.1f} MB')
assert total < 10.5e6
