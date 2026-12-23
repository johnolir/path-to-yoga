"""Tire d'une image peinte son dessin au crayon, et assombrit une vue pour la nuit.
   uv run --with pillow --with numpy --with scipy python art/pencil.py crayon|nuit entree.png sortie.png"""
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as blur, sobel

PAPER = np.array([253, 249, 245], np.float32) / 255
GRAPHITE = np.array([92, 82, 108], np.float32) / 255


def noise(shape, scale, seed):
    r = np.random.default_rng(seed).random((shape[0] // scale + 2, shape[1] // scale + 2)).astype(np.float32)
    big = Image.fromarray((r * 255).astype(np.uint8)).resize((shape[1], shape[0]), Image.BICUBIC)
    return np.asarray(big, np.float32) / 255


def pencil(img):
    out = np.zeros(img.shape[:2], np.float32)
    for channel in range(3):                       # les contours de couleur comptent autant que ceux de lumière
        for sigma, gain in ((1.1, 1.5), (2.4, 1.6)):
            g = blur(img[..., channel], sigma)
            out = np.maximum(out, np.hypot(sobel(g, 0), sobel(g, 1)) * gain / 3)
    line = np.clip((out - .1) * 1.7, 0, 1) ** .8
    grain = .45 + .75 * noise(line.shape, 1, 3) * (.5 + noise(line.shape, 40, 5))   # la mine accroche le papier
    line = np.clip(line * grain, 0, .82)[..., None]
    return PAPER * (1 - line) + GRAPHITE * line


def night(img):
    h, w = img.shape[:2]
    y = np.linspace(0, 1, h, dtype=np.float32)[:, None, None]
    tint = np.array([.44, .51, .74], np.float32) * (1 - y) + np.array([.23, .29, .49], np.float32) * y
    r, g, b = (blur(img[..., c], 2.5) for c in range(3))
    pink = (np.clip((r - g - .03) * 7, 0, 1) * np.clip((b - g + .02) * 9, 0, 1))[..., None]    # la fleur garde sa couleur
    tint = tint * (1 - pink) + np.array([.69, .57, .70], np.float32) * (1.05 - .45 * y) * pink
    luma = img.mean(2)
    yy, xx = np.mgrid[0:h, 0:w]
    bright = np.where((luma > .84) & (img[..., 0] - img[..., 2] > .1) & (yy < h * .5), luma, 0)   # la lune est la seule tache claire et chaude du ciel
    cy, cx = (np.average(yy, weights=bright), np.average(xx, weights=bright)) if bright.sum() > 50 else (h * .3, w * .7)
    d = np.hypot(yy - cy, xx - cx) / h
    disc = np.clip(blur(bright, 1.5) * 1.3, 0, 1) * (d < .07)
    glow = np.exp(-(d / .17) ** 1.3)[..., None]
    out = img * tint * (1 + .75 * glow) + np.array([.16, .15, .10], np.float32) * glow
    return out * (1 - disc[..., None]) + np.array([1, .96, .82], np.float32) * disc[..., None] * (img * .25 + .75)


if __name__ == '__main__':
    mode, src, dst = sys.argv[1:]
    a = np.asarray(Image.open(src).convert('RGB'), np.float32) / 255
    b = {'crayon': pencil, 'nuit': night}[mode](a)
    Image.fromarray((np.clip(b, 0, 1) * 255).astype(np.uint8)).save(dst)
