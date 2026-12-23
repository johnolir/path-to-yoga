"""Peint un visage calme (yeux clos, léger sourire) sur les postures.
   uv run --with pillow python art/faces.py postures.png sortie.png"""
import math
import sys
from PIL import Image, ImageDraw, ImageFilter

K = 12                                     # suréchantillonnage
LASH, BROW, NOSE, LIPS = (74, 38, 34), (120, 72, 38), (196, 104, 78), (178, 62, 62)
# centre entre les yeux (px dans l'atlas), angle en degrés, écart des yeux, hauteur yeux-bouche
FRONT = [(765.0, 174.6, 0, 6.9, 13.2), (251.0, 634.6, 0, 6.6, 13.4), (1295.4, 628.8, 0, 6.7, 14.0), (1789.2, 819.0, 0, 6.6, 13.6), (1180.6, 301.2, -79, 6.6, 12.6)]


def paint(size):
    layers = {c: Image.new('L', size, 0) for c in (LASH, BROW, NOSE, LIPS)}

    def curve(color, frame, points, width, alpha):
        """Trait effilé : courbe de Bézier quadratique dans le repère du visage."""
        x0, y0, a, ox, oy = frame
        (ax, ay), (bx, by), (cx, cy) = points
        d = ImageDraw.Draw(layers[color])
        for i in range(61):
            t = i / 60
            x, y = (1 - t) ** 2 * ax + 2 * t * (1 - t) * bx + t * t * cx, (1 - t) ** 2 * ay + 2 * t * (1 - t) * by + t * t * cy
            px, py = x0 + x * math.cos(a) - y * math.sin(a) - ox, y0 + x * math.sin(a) + y * math.cos(a) - oy
            r = width * K / 2 * (.45 + .55 * math.sin(math.pi * min(1, .12 + t * .86)) ** .6)
            d.ellipse((px * K - r, py * K - r, px * K + r, py * K + r), fill=int(255 * alpha))

    return layers, curve


def face(atlas, frame):
    x, y, deg, gap, mouth = frame
    ox, oy, n = int(x) - 32, int(y) - 26, 64
    layers, curve = paint((n * K, n * K))
    f = (x, y, math.radians(deg), ox, oy)
    for s in (-1, 1):
        curve(LASH, f, ((s * (gap - 3.1), .1), (s * gap, 2.9), (s * (gap + 3.3), -.5)), 1.25, .92)
        curve(LASH, f, ((s * (gap + 2.7), .5), (s * (gap + 3.5), .9), (s * (gap + 4.1), .7)), .7, .7)
        curve(BROW, f, ((s * (gap - 3), -4.6), (s * (gap + .4), -6.7), (s * (gap + 3.7), -4.4)), 1.05, .55)
    curve(NOSE, f, ((-1.5, mouth * .5), (.1, mouth * .5 + 1.3), (1.7, mouth * .5 - .1)), .95, .75)
    curve(LIPS, f, ((-3.7, mouth - .8), (0, mouth + 2.3), (3.7, mouth - .8)), 1.3, .95)
    curve(LIPS, f, ((-1.5, mouth + 2.1), (0, mouth + 2.9), (1.5, mouth + 2.1)), .8, .35)
    stamp(atlas, layers, (ox, oy), n)


def profile(atlas):
    ox, oy, n = 754, 658, 64                # la guerrière regarde devant elle, à droite
    layers, curve = paint((n * K, n * K))
    f = (ox, oy, 0, ox, oy)
    curve(LASH, f, ((37.0, 25.9), (39.9, 28.9), (42.9, 26.6)), 1.25, .92)
    curve(BROW, f, ((36.8, 22.0), (40.2, 19.8), (43.4, 21.7)), 1.05, .55)
    curve(LIPS, f, ((42.4, 43.0), (44.4, 45.0), (46.6, 44.2)), 1.25, .9)
    stamp(atlas, layers, (ox, oy), n)


def stamp(atlas, layers, at, n):
    tile = atlas.crop((*at, at[0] + n, at[1] + n))
    alpha = tile.getchannel('A')
    for color, mask in layers.items():
        soft = mask.filter(ImageFilter.GaussianBlur(K * .22)).resize((n, n), Image.LANCZOS)
        tile = Image.composite(Image.new('RGBA', (n, n), (*color, 255)), tile, soft)
    tile.putalpha(alpha)
    atlas.paste(tile, at)


if __name__ == '__main__':
    src, dst = sys.argv[1:]
    atlas = Image.open(src).convert('RGBA')
    for frame in FRONT:
        face(atlas, frame)
    profile(atlas)
    atlas.save(dst)
