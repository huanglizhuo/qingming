"""Evens out the old silk so the painting prints as ink and light tone on a pale page.
   source/bridge.jpg -> assets/ground.jpg            (the bridge page's own ground)
   source/scroll.png -> assets/ground/<seg>.jpg      (one per segment, reaching OVERLAP px into its neighbours;
                                                      top, bottom and the two scroll ends fade out raggedly)
What the page builds in 3D (the 彩楼 at the 十千脚店 door, its banner) is filled out of the segment prints.
Run: python3 tools/make_ground.py"""
import os
import cv2
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
PAGE = np.array([172, 201, 219], np.float32)                 # BGR: pale silk
OVERLAP, MAX_W = 400, 6000                                   # as in kit.js
SEGMENTS = {'city': (0, 3900), 'gate': (3900, 6800), 'street': (6800, 10300), 'inn': (10300, 12650),
            'bridge': (12650, 16150), 'wharf': (16150, 22700), 'village': (22700, 26200), 'country': (26200, 29587)}
BUILT = {                                                    # outlines in painted px (X, Y)
    'tower': [(12852,675),(12880,665),(12902,720),(12903,495),(12924,493),(12942,620),(12962,580),(12984,502),(13000,502),
              (13012,400),(13030,398),(13048,545),(13062,542),(13074,470),(13090,470),(13100,462),(13122,462),(13140,460),
              (13155,462),(13168,530),(13186,530),(13190,374),(13206,374),(13222,630),(13266,568),(13292,618),(13274,710),
              (13270,770),(13278,850),(13290,872),(13265,895),(13220,950),(13160,1010),(13140,1032),(13040,1036),
              (12925,1034),(12920,1000),(12882,992),(12878,920),(12910,900),(12905,840),(12878,830)],
    'flag': [(13348,706),(13476,706),(13476,890),(13348,890)],
    'arm': [(13255,698),(13485,690),(13485,712),(13255,716)],
    'rope': [(13366,706),(13352,706),(13286,872),(13300,878)],
}
RIVER = [(300, 455, 12520, 12880), (330, 500, 13340, 13520), (285, 372, 12850, 13320)]   # y0,y1,x0,x1: ripples only


def even(src):
    src = src.astype(np.float32)
    silk = cv2.GaussianBlur(cv2.dilate(cv2.resize(src, None, fx=.25, fy=.25), np.ones((9, 9))), (0, 0), 30)
    silk = cv2.resize(silk, (src.shape[1], src.shape[0]))
    out = np.clip(np.power(np.clip(src / silk, 0, 1), 1.15) * PAGE, 0, 255)
    assert 120 < out.mean() < 200, out.mean()                # neither mud nor blank
    return out


def noise(w, h, cell, rng):
    n = rng.random((h // cell + 2, w // cell + 2)).astype(np.float32)
    return cv2.resize(n, ((w // cell + 2) * cell, (h // cell + 2) * cell), interpolation=cv2.INTER_CUBIC)[:h, :w]


def fade_edges(img):
    """0 = page, 1 = painting: the edge wanders (two scales of noise) and is soft."""
    h, w = img.shape[:2]
    rng = np.random.default_rng(7)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    wander = (noise(w, h, 260, rng) - .5) * 150 + (noise(w, h, 55, rng) - .5) * 60
    d = np.minimum(np.minimum(y, h - 1 - y), np.minimum(x, w - 1 - x) * .6)
    a = np.clip((d + wander - 40) / 190, 0, 1) * np.clip(d / 25, 0, 1)
    a = (a * a * (3 - 2 * a))[..., None]
    return PAGE + (img - PAGE) * a, a


def clear_built(whole):
    """What stands in 3D is taken out of the print (in place): colour from the clean paper round it, grain from the river."""
    mask = np.zeros(whole.shape[:2], np.uint8)
    for outline in BUILT.values():
        cv2.fillPoly(mask, [np.array(outline)], 255)
    patch = np.s_[250:1200, 12700:13600]
    r = whole[patch].copy()
    m = (cv2.dilate(mask, np.ones((9, 9), np.uint8))[patch] > 0).astype(np.float32)
    g = cv2.cvtColor(r, cv2.COLOR_BGR2GRAY)
    paper = np.median(g[:200][m[:200] == 0])                 # dark ink is kept out of the colour
    ok = ((1 - cv2.dilate(m, np.ones((15, 15)))) * (g > paper - 10) * (g < paper + 25)).astype(np.float32)
    low, cover = 0, 0
    for s in (24, 60, 150):                                  # near colour first, farther where there is none
        w = cv2.GaussianBlur(ok, (0, 0), s)
        v = cv2.GaussianBlur(r * ok[..., None], (0, 0), s) / np.maximum(w, 1e-6)[..., None]
        k = np.clip(w / 0.25, 0, 1)[..., None]
        low, cover = low * cover + v * (1 - cover), np.clip(cover + k * (1 - cover), 0, 1)
    rng = np.random.default_rng(3)
    tw, th = 110, 70                                         # feathered tiles, half overlapped
    win = np.outer(np.hanning(th + 2)[1:-1], np.hanning(tw + 2)[1:-1]).astype(np.float32)
    hi = whole - cv2.GaussianBlur(whole, (0, 0), 9)
    grain, weight = np.zeros_like(r), np.zeros(r.shape[:2], np.float32)
    for y in range(-th // 2, r.shape[0], th // 2):
        for x in range(-tw // 2, r.shape[1], tw // 2):
            y0, y1, x0, x1 = RIVER[rng.integers(len(RIVER))]
            sy, sx = rng.integers(y0, y1 - th), rng.integers(x0, x1 - tw)
            to = np.s_[max(y, 0):min(y + th, r.shape[0]), max(x, 0):min(x + tw, r.shape[1])]
            cut = np.s_[to[0].start - y:to[0].stop - y, to[1].start - x:to[1].stop - x]
            grain[to] += (hi[sy:sy + th, sx:sx + tw] * win[..., None])[cut]
            weight[to] += (win ** 2)[cut]
    fill = low + grain / np.sqrt(np.maximum(weight, 1e-6))[..., None]   # root of squares: grain keeps its strength
    soft = np.maximum(cv2.GaussianBlur(m, (0, 0), 5), m)[..., None]
    whole[patch] = r * (1 - soft) + np.clip(fill, 0, 255) * soft


def write(path, img, q):
    assert cv2.imwrite(path, img, [cv2.IMWRITE_JPEG_QUALITY, q]), path
    assert os.path.getsize(path) < 4.2e6, (path, os.path.getsize(path))


if __name__ == '__main__':
    write(os.path.join(HERE, '../assets/ground.jpg'), even(cv2.imread(os.path.join(HERE, '../../source/bridge.jpg'))), 88)
    whole, alpha = fade_edges(even(cv2.imread(os.path.join(HERE, '../../source/scroll.png'))))
    assert alpha[0].max() == 0 and alpha[-1].max() == 0 and alpha[700, 1000:-1000].min() == 1
    clear_built(whole)
    os.makedirs(os.path.join(HERE, '../assets/ground'), exist_ok=True)
    for seg, (x0, x1) in SEGMENTS.items():
        crop = whole[:, max(0, x0 - OVERLAP):min(whole.shape[1], x1 + OVERLAP)]
        k = min(1, MAX_W / crop.shape[1])
        if k < 1:
            crop = cv2.resize(crop, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
        path = os.path.join(HERE, f'../assets/ground/{seg}.jpg')
        write(path, crop, 80)
        print(seg, crop.shape[1], crop.shape[0], round(os.path.getsize(path) / 1e6, 2), 'MB')
