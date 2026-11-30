"""Draw the two mobile nightwatch positions on the campaign's four-pixel grid."""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[1] / 'assets'
SIZE = (1120, 680)
SCALE = 4


def box(draw, bounds, color):
    draw.rectangle(tuple(round(value / SCALE) for value in bounds), fill=color)


def path(draw, points, color, width=4):
    draw.line([(round(x / SCALE), round(y / SCALE)) for x, y in points], fill=color, width=max(1, width // SCALE))


def polygon(draw, points, color):
    draw.polygon([(round(x / SCALE), round(y / SCALE)) for x, y in points], fill=color)


def coast():
    image = Image.new('RGBA', (SIZE[0] // SCALE, SIZE[1] // SCALE))
    draw = ImageDraw.Draw(image)
    for y in range(SIZE[1] // SCALE):
        t = min(1, y / 120)
        draw.line((0, y, SIZE[0] // SCALE, y), fill=(int(12 + 12 * t), int(27 + 24 * t), int(40 + 24 * t)))
    for i in range(48):
        x, y = (i * 83 + 29) % SIZE[0], (i * 47 + 13) % 290
        box(draw, (x, y, x + 3, y + 3), '#668883' if i % 7 == 0 else '#355567')
    draw.ellipse((198, 15, 217, 34), fill='#aab8a6')
    draw.ellipse((201, 17, 214, 32), fill='#9dada0')
    for x, y in [(80, 185), (465, 158), (840, 218)]:
        box(draw, (x, y, x + 180, y + 8), '#274454')
        box(draw, (x + 55, y - 8, x + 218, y), '#243e50')
    polygon(draw, [(0, 352), (125, 323), (228, 346), (351, 302), (478, 341), (640, 326), (790, 350), (911, 322), (1120, 346), (1120, 410), (0, 410)], '#233d4a')
    box(draw, (0, 382, 1120, 680), '#193845')
    for i in range(95):
        x, y = (i * 97 + 11) % 1120, 388 + (i * 31) % 186
        path(draw, [(x, y), (x + 18 + i % 5 * 9, y)], '#486b6f' if i % 6 == 0 else '#2c4d5b')
    return image, draw


def receiver(draw):
    path(draw, [(516, 580), (551, 170), (569, 170), (607, 580)], '#4b6b70', 8)
    for y in range(220, 530, 56):
        path(draw, [(530, y), (592, y + 44), (529, y + 44)], '#35545f', 4)
    box(draw, (534, 142, 587, 174), '#2c4858')
    box(draw, (541, 150, 579, 164), '#9eab87')
    path(draw, [(560, 142), (560, 98)], '#78918b', 4)
    box(draw, (552, 92, 564, 100), '#d7c794')


def dock():
    image, draw = coast()
    for x in (28, 954):
        box(draw, (x, 312, x + 136, 435), '#203942')
        polygon(draw, [(x - 8, 312), (x + 62, 279), (x + 144, 312)], '#3a5358')
        for at in range(x + 16, x + 128, 32):
            box(draw, (at, 328, at + 16, 343), '#75876f')
            box(draw, (at, 348, at + 16, 407), '#2a474c')
    # A ship above the waterline makes this position read as a working dry dock.
    polygon(draw, [(352, 390), (752, 390), (697, 463), (414, 463)], '#3d5657')
    polygon(draw, [(359, 398), (739, 398), (714, 418), (382, 418)], '#627263')
    path(draw, [(419, 453), (693, 453)], '#745d51', 8)
    box(draw, (468, 336, 654, 391), '#4d6766')
    box(draw, (483, 327, 637, 337), '#758477')
    for x in range(484, 640, 32):
        box(draw, (x, 347, x + 20, 367), '#263d48')
        box(draw, (x, 347, x + 20, 351), '#7e9790')
    box(draw, (517, 282, 527, 333), '#516d70')
    path(draw, [(478, 319), (592, 319)], '#516d70')
    for x in (436, 656):
        polygon(draw, [(x, 467), (x + 12, 433), (x + 24, 467)], '#415758')
        path(draw, [(x - 12, 470), (x + 36, 470)], '#243e49', 8)
    for x in (135, 960):
        box(draw, (x, 194, x + 12, 580), '#354f58')
        path(draw, [(x - 74, 190), (x + 75, 190)], '#657971', 12)
        path(draw, [(x - 67, 184), (x, 153), (x + 68, 184)], '#42616a')
        for y in range(240, 561, 48):
            path(draw, [(x, y), (x + 12, y + 32)], '#60817d')
    path(draw, [(147, 211), (960, 211)], '#34515c', 8)
    for x in range(156, 950, 64):
        path(draw, [(x, 209), (x + 32, 241), (x + 64, 209)], '#2e4855')
    for x in (242, 834):
        box(draw, (x, 515, x + 45, 568), '#405b5b')
        box(draw, (x + 7, 523, x + 36, 537), '#b5a77a')
        for y in range(546, 565, 8):
            path(draw, [(x + 8, y), (x + 35, y)], '#263f49')
    receiver(draw)
    return image


def breakwater():
    image, draw = coast()
    # The damaged reactor remains on the far shore; its scale separates it from play space.
    for x, top in [(130, 277), (184, 255), (269, 292)]:
        box(draw, (x, top, x + 14, 348), '#3b525d')
        box(draw, (x - 3, top, x + 17, top + 6), '#66746d')
    polygon(draw, [(74, 350), (88, 309), (111, 294), (138, 295), (159, 313), (173, 350)], '#40565e')
    path(draw, [(116, 297), (119, 313), (110, 322), (123, 335)], '#94735c')
    for i in range(6):
        box(draw, (185 + i * 24, 234 - i * 6, 237 + i * 24, 244 - i * 6), '#354752')
    for x in (50, 1040):
        box(draw, (x, 254, x + 22, 580), '#37525a')
        box(draw, (x - 5, 246, x + 27, 255), '#7d9388')
        box(draw, (x + 4, 251, x + 17, 256), '#c4ceb0')
    for x in (0, 840):
        polygon(draw, [(x, 492), (x + 74, 470), (x + 186, 480), (x + 280, 512), (x + 280, 580), (x, 580)], '#2e4a54')
        for n in range(4):
            at = x + n * 65
            polygon(draw, [(at, 508), (at + 22, 481), (at + 56, 488), (at + 76, 527), (at + 58, 543), (at + 17, 533)], '#3e5860')
            path(draw, [(at + 22, 485), (at + 54, 493), (at + 61, 510)], '#65756f')
        path(draw, [(x, 534), (x + 280, 550)], '#77948b')
        path(draw, [(x, 542), (x + 140, 548)], '#486e73')
    for x in (340, 735):
        box(draw, (x, 403, x + 8, 432), '#9a9a78')
        box(draw, (x - 6, 431, x + 14, 438), '#304f59')
        box(draw, (x, 401, x + 8, 406), '#b4c5a2')
    receiver(draw)
    return image


if __name__ == '__main__':
    for name, image in [('night-dock-back', dock()), ('night-breakwater-back', breakwater())]:
        image.resize(SIZE, Image.Resampling.NEAREST).save(OUT / (name + '.png'))
