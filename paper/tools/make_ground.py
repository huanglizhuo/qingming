"""Evens out the old silk so the painting prints as ink and light tone on a pale page.
   source/bridge.jpg -> assets/ground.jpg            (the bridge page's own ground)
   source/scroll.png -> assets/ground/<seg>.jpg      (one per segment, reaching OVERLAP px into its neighbours;
                                                      top, bottom and the two scroll ends fade out raggedly)
Run: python3 tools/make_ground.py"""
import os
import cv2
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
PAGE = np.array([172, 201, 219], np.float32)                 # BGR: pale silk
OVERLAP, MAX_W = 400, 6000                                   # as in kit.js
SEGMENTS = {'city': (0, 3900), 'gate': (3900, 6800), 'street': (6800, 10300), 'inn': (10300, 12650),
            'bridge': (12650, 16150), 'wharf': (16150, 22700), 'village': (22700, 26200), 'country': (26200, 29587)}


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


def write(path, img, q):
    assert cv2.imwrite(path, img, [cv2.IMWRITE_JPEG_QUALITY, q]), path
    assert os.path.getsize(path) < 4.2e6, (path, os.path.getsize(path))


if __name__ == '__main__':
    write(os.path.join(HERE, '../assets/ground.jpg'), even(cv2.imread(os.path.join(HERE, '../../source/bridge.jpg'))), 88)
    whole, alpha = fade_edges(even(cv2.imread(os.path.join(HERE, '../../source/scroll.png'))))
    assert alpha[0].max() == 0 and alpha[-1].max() == 0 and alpha[700, 1000:-1000].min() == 1
    os.makedirs(os.path.join(HERE, '../assets/ground'), exist_ok=True)
    for seg, (x0, x1) in SEGMENTS.items():
        crop = whole[:, max(0, x0 - OVERLAP):min(whole.shape[1], x1 + OVERLAP)]
        k = min(1, MAX_W / crop.shape[1])
        if k < 1:
            crop = cv2.resize(crop, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
        path = os.path.join(HERE, f'../assets/ground/{seg}.jpg')
        write(path, crop, 80)
        print(seg, crop.shape[1], crop.shape[0], round(os.path.getsize(path) / 1e6, 2), 'MB')
