"""Textures for the hero figures, made from the Rocketbox (MIT) maps: tattoo removed, skin weathered, cloth and basket weave."""
import pathlib, numpy as np
from PIL import Image, ImageFilter
R = pathlib.Path(__file__).resolve().parent.parent; M = R / 'source/models/rocketbox'; T = M / 'tex'
load = lambda p, s=2048: np.asarray(Image.open(p).convert('RGB').resize((s, s), 3), np.float32) / 255
save = lambda a, n: Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).save(T / n, quality=93)
blur = lambda a, r: np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)), np.float32) / 255
rng = np.random.default_rng(7)
import sys; sys.path.insert(0, str(R / 'tools')); from cast import CAST
PRE = dict(Male_Adult_10='m024', Male_Adult_09='m017', Business_Male_02='m008', Business_Male_05='m016', Male_Adult_07='m013', Male_Adult_14='m012', Business_Male_07='m018', Male_Child_01='cm001'); OLD = ('Business_Male_07', 'm018')
# skin = age: how much of the older face's relief is mixed in; tone: multiplies skin; stub: stubble strength
AV = {n: (c['head'], PRE[c['head']]) for n, c in CAST.items()}; SET = {n: c['skin'] for n, c in CAST.items()}
v, u = np.mgrid[0:2048, 0:2048] / 2048; v = 1 - v
def bump(cu, cv, ru, rv, p=2): return np.exp(-(np.abs((u - cu) / ru) ** p + np.abs((v - cv) / rv) ** p))
face = bump(.5, .60, .17, .20, 4)
old = load(M / OLD[0] / (OLD[1] + '_head_color.tga')); oldn = load(M / OLD[0] / (OLD[1] + '_head_normal.tga')); wr = old.mean(2) - blur(old, 26).mean(2)
arm = load(M / 'Male_Adult_09/m017_body_color.tga'); an = load(M / 'Male_Adult_09/m017_body_normal.tga')
# the left forearm carries a tattoo: take the same skin from the right forearm, which is laid out as its mirror image
def untattoo(a):
    y0, y1, x0, x1 = 1440, 1740, 130, 300; src = a[:, ::-1][y0:y1, x0:x1]; m = np.zeros((y1 - y0, x1 - x0)); m[24:-24, 24:-24] = 1; m = blur(np.repeat(m[..., None], 3, 2), 9); a = a.copy(); a[y0:y1, x0:x1] = a[y0:y1, x0:x1] * (1 - m) + src * m; return a
EYE = (slice(1760, 2048), slice(400, 720)); iris = load(M / 'Male_Adult_09/m017_head_color.tga')[EYE]  # every map keeps the eyeball in the same corner: all get the brown one
arm, an = untattoo(arm), untattoo(an); dark = np.repeat((blur(arm, 3).max(2) < .30).astype(np.float32)[..., None], 3, 2); dark = blur((blur(dark, 7) > .06).astype(np.float32), 4); s_ = arm[1320:1576, 180:436]; s_ = np.hstack([np.vstack([s_, s_[::-1]]), np.vstack([s_, s_[::-1]])[:, ::-1]]); arm = arm * (1 - dark) + np.tile(s_, (4, 4, 1)) * dark; an = an * (1 - dark) + np.array([.5, .5, 1]) * dark  # the scan's black T-shirt becomes bare arm
ref = arm[1300:1650, 80:520].reshape(-1, 3).mean(0)
for n, (av, pre) in AV.items():
    if sys.argv[1:] and n not in sys.argv[1:]: continue  # hero_tex.py [names]
    age, tone, stub = SET[n]; c = load(M / av / (pre + '_head_color.tga')); c[EYE] = iris; nm = load(M / av / (pre + '_head_normal.tga'))
    skin = np.clip((c[..., 0] - c[..., 2] - .05) / .12, 0, 1) * np.clip((c.mean(2) - .22) / .2, 0, 1); cheek = c[1000:1080, 860:930].reshape(-1, 3).mean(0)
    out = c + (wr * age * face * 1.0)[..., None]; sun = 1 + .05 * (bump(.5, .66, .05, .06) + bump(.40, .60, .05, .04) + bump(.60, .60, .05, .04)); sk = skin[..., None]
    t = np.array(tone) * np.stack([sun, np.ones_like(sun) * .99, np.ones_like(sun) * .98], 2); out = out * (1 - sk) + out * t * sk
    beard = np.clip(bump(.5, .49, .13, .055, 4) + .9 * bump(.5, .625, .055, .016, 4) + .5 * bump(.37, .53, .04, .06) + .5 * bump(.63, .53, .04, .06), 0, 1) * (1 - bump(.5, .588, .05, .02, 4)); hair = blur(np.repeat((rng.random((2048, 2048)) > .80).astype(np.float32)[..., None], 3, 2), 1.1)[..., :1]
    out = out * (1 - (beard * stub)[..., None] * (.35 + 1.5 * hair) * sk); save(out, f'{n}_head.jpg'); k = (age * face)[..., None]; save(nm * (1 - k) + oldn * k, f'{n}_head_n.jpg')
    b = arm * (cheek / ref) ** .9 * np.array(tone) * 1.12; save(b[::2, ::2], f'{n}_body.jpg'); s = b[1320:1576, 180:436]; s = np.vstack([np.hstack([s, s[:, ::-1]]), np.hstack([s, s[:, ::-1]])[::-1]]); lo = blur(s, 40); save(s - lo + lo.mean((0, 1)), f'{n}_skin.jpg'); print(n, 'cheek', cheek.round(2))
save(an[::2, ::2], 'body_n.jpg')
# basket weave: flat splits over and under upright stakes
N = 512; y, x = np.mgrid[0:N, 0:N] / N; ku, kv = 8, 16; pu, pv = x * ku, y * kv; row = np.floor(pv).astype(int); over = np.cos(np.pi * (pu + row % 2)); band = np.sqrt(np.clip(1 - (2 * (pv % 1) - 1) ** 2, 0, 1)); h = np.maximum(band * (.55 + .45 * over), .45 * np.clip(1 - np.abs((pu % 1) - .5) * 4, 0, 1))
gy, gx = np.gradient(np.pad(h, 1, mode='wrap')); gx, gy = gx[1:-1, 1:-1] * 9, gy[1:-1, 1:-1] * 9; nn = np.stack([-gx, gy, np.ones_like(gx)], 2); nn /= np.linalg.norm(nn, axis=2, keepdims=True); save(nn * .5 + .5, 'weave_n.jpg')
tint = rng.normal(1, .10, (kv, ku))[row % kv, np.floor(pu + .5 * (row % 2)).astype(int) % ku]; fib = blur(np.repeat(rng.random((N, 1, 1)).repeat(N, 1), 3, 2), .8); save(np.array([.60, .46, .27]) * (tint * (.62 + .38 * h))[..., None] * (.85 + .3 * fib), 'weave.jpg')
g = np.asarray(Image.open(R / 'vendor/ph/rough_linen_diff.jpg').convert('L').resize((1024, 1024), 3), np.float32); g = .8 + (g - g.mean()) / 255 * 1.6; save(np.repeat(g[..., None], 3, 2), 'linen_diff.jpg')
for k in ('nor', 'arm'): Image.open(R / f'vendor/ph/rough_linen_{k}.jpg').convert('RGB').resize((1024, 1024), 3).save(T / f'linen_{k}.jpg', quality=92)
Image.open(R / 'vendor/ph/bamboo_veneer_diff.jpg').convert('RGB').resize((512, 512), 3).save(T / 'wood.jpg', quality=92)
