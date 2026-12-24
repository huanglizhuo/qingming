"""Subset the sign font: python3 tools/make_font.py <寒蝉正楷体_Big5.ttf>   -> assets/fonts/qm-kai.woff2
寒蝉正楷体 (ChillKai, github.com/Warren2060/Chillkai, SIL OFL 1.1: assets/fonts/OFL.txt). Keeps every Chinese character
found in the page's own files, so run it again after a sign or a label gets a new character. Fails if one is missing."""
import pathlib, re, sys
from fontTools import subset
from fontTools.ttLib import TTFont

root = pathlib.Path(__file__).resolve().parent.parent
files = [root / 'index.html', *root.glob('*.js'), *root.glob('segments/*.js')]
text = {c for f in files for c in re.findall(r'[\u4e00-\u9fff]', f.read_text())}
need = {ord(c) for c in text} | set(range(0x20, 0x7f)) | {ord(c) for c in '·，。、：；（）「」《》←→↑↓'}
font = TTFont(sys.argv[1])
lost = [chr(c) for c in need if c > 0x4dff and c not in font.getBestCmap() and c < 0xa000]
if lost: sys.exit('not in the font: ' + ''.join(lost))
opt = subset.Options(flavor='woff2', layout_features=[], hinting=False)
s = subset.Subsetter(opt); s.populate(unicodes=need); s.subset(font)
out = root / 'assets/fonts/qm-kai.woff2'; font.flavor = 'woff2'; font.save(out)
print(len(text), 'characters,', out.stat().st_size // 1024, 'KB')
