"""Draw the new chapter artwork and compose their music from local sources."""
from pathlib import Path
import array
import json
import math
import random
import subprocess
import sys
import wave
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'browser/assets'
levels = json.loads(subprocess.check_output([
    'node', '--input-type=module', '-e',
    "import {archive, coast} from './browser/src/new-levels.mjs'; import {tunnels} from './browser/src/tunnels.mjs'; import {rail, gardens, seawall} from './browser/src/extra-levels.mjs'; import {nightwatch} from './browser/src/endless.mjs'; console.log(JSON.stringify([archive, coast, tunnels, rail, gardens, seawall, nightwatch]));"
], cwd=ROOT))
S = 4
rng = random.Random(2411)


def rect(draw, box, fill, outline=None):
    draw.rectangle(tuple(round(v / S) for v in box), fill=fill, outline=outline)


def line(draw, points, fill, width=4):
    draw.line([(round(x / S), round(y / S)) for x, y in points], fill=fill, width=max(1, width // S))


def save(image, name, size):
    image.resize(size, Image.Resampling.NEAREST).save(OUT / (name + '.png'))


for level in levels:
    w, h, theme = level['width'], level['height'], level['theme']
    bg = Image.new('RGBA', (w // S, h // S))
    d = ImageDraw.Draw(bg)
    if theme == 'tunnels':
        d.rectangle((0, 0, w // S, h // S), fill='#102a32')
        for x in range(0, w, 360):
            rect(d, (x + 20, 320, x + 330, 890), '#233e43', '#4f6866')
            d.ellipse((round((x + 24) / S), 42, round((x + 326) / S), 145), fill='#233e43', outline='#4f6866', width=3)
            rect(d, (x + 44, 335, x + 308, 880), '#173139')
            for y in range(350, 850, 32):
                line(d, [(x + 48, y), (x + 306, y)], '#24424a')
            rect(d, (x + 4, 400, x + 20, 900), '#57665c')
            rect(d, (x + 335, 400, x + 352, 900), '#57665c')
        for y in (275, 320, 375):
            rect(d, (0, y, w, y + 12), '#63796e')
            for x in range(30, w, 180):
                rect(d, (x, y - 4, x + 8, y + 16), '#b39b69')
        for x, label in [(240, 'PUMPE C'), (1670, 'ENTWAESSERUNG'), (2980, 'SCHUTZRAUM')]:
            rect(d, (x, 425, x + 250, 490), '#9c9569')
            d.text((round((x + 14) / S), 110), label, fill='#21393d')
        rect(d, (1520, 790, 2720, 960), '#102832')
        for x in range(1570, 2700, 130):
            line(d, [(x, 800), (x, 935)], '#456466', 8)
        for x in (600, 1150, 2350, 3300):
            rect(d, (x, 400, x + 70, 408), '#d6bd80')
            rect(d, (x + 18, 408, x + 54, 416), '#7fada5')
    elif theme == 'archive':
        d.rectangle((0, 0, w // S, h // S), fill='#152930')
        for y in range(48, h, 48):
            for x in range(0, w, 96):
                rect(d, (x + (48 if y % 96 else 0), y, x + 92 + (48 if y % 96 else 0), y + 44),
                     rng.choice(['#1c343b', '#20363b', '#20383d', '#1a3038']))
        for x in range(64, w, 320):
            rect(d, (x, 80, x + 28, h), '#0e242d')
            rect(d, (x + 28, 80, x + 36, h), '#38515a')
            rect(d, (x + 80, 260, x + 224, 520), '#10232b', '#354f56')
            for y in range(276, 510, 28):
                rect(d, (x + 92, y, x + 208, y + 16), '#233e47')
                rect(d, (x + 180, y + 4, x + 188, y + 8), '#82b8a0')
        for y in (104, 156, 220):
            rect(d, (0, y, w, y + 12), '#3b5152')
            rect(d, (0, y, w, y + 4), '#687966')
            for x in range(24, w, 220):
                rect(d, (x, y - 4, x + 8, y + 16), '#9b8057')
        for x in (340, 1450, 2710):
            rect(d, (x - 70, 320 if x == 1450 else 480, x + 75, 380 if x == 1450 else 590), '#0d222a', '#618078')
            for j in range(7):
                line(d, [(x - 55 + j * 16, 350 if x == 1450 else 530),
                         (x - 55 + j * 16, (350 if x == 1450 else 530) - rng.randrange(12, 48))], '#609f8f')
        # Damaged containment seen through the maintenance gallery window.
        rect(d, (2280, 240, 2920, 510), '#111e26', '#6c7365')
        d.polygon([(586, 124), (594, 75), (610, 57), (658, 57), (677, 78), (683, 124)], fill='#5e645b')
        d.polygon([(600, 119), (605, 79), (615, 65), (650, 65), (666, 83), (670, 119)], fill='#777b67')
        for y in (332, 404, 468):
            rect(d, (2384, y, 2692, y + 12), '#3d5151')
        for crack in [[(2516, 228), (2536, 288), (2512, 328), (2548, 372), (2532, 452)],
                      [(2560, 316), (2604, 344), (2588, 388)]]:
            line(d, crack, '#3b2926', 20)
            line(d, crack, '#d08a54', 8)
        for x in (2340, 2780):
            line(d, [(x, 440), (x, 368), (x + 72, 368)], '#7f7961', 20)
        rect(d, (2468, 488, 2600, 510), '#c0a469')
        d.text((620, 122), 'BLOCK 7', fill='#23343c')
        for x in (2288, 2900):
            rect(d, (x, 232, x + 12, 518), '#657568')
        for x in (3080, 3260, 3440):
            rect(d, (x, 290, x + 120, 590), '#19303a', '#5e7874')
            for y in range(310, 570, 48):
                rect(d, (x + 12, y, x + 104, y + 32), '#395553')
                rect(d, (x + 80, y + 12, x + 88, y + 18), '#b6b678')
        rect(d, (2790, 365, 2990, 408), '#b0aa83')
        d.text((701, 94), 'LABOR / SCHICHT 7', fill='#233b42')
    elif theme in ('rail', 'gardens', 'seawall', 'night'):
        d.rectangle((0, 0, w // S, h // S), fill={'rail': '#192d3b', 'gardens': '#183c36', 'seawall': '#253e4d', 'night': '#122737'}[theme])
        if theme == 'rail':
            for x in range(0, w, 420):
                line(d, [(x, 250), (x, 180), (x + 260, 180), (x + 260, 420)], '#4b6366', 12)
                rect(d, (x + 35, 485, x + 350, 640), '#735c4c' if x % 840 else '#426067')
                for sx in range(x + 48, x + 340, 30):
                    line(d, [(sx, 500), (sx, 620)], '#243d43', 8)
                for sx in (x + 90, x + 290):
                    d.ellipse((round((sx - 23) / S), 151, round((sx + 23) / S), 166), fill='#182e35', outline='#768477')
                rect(d, (x + 45, 498, x + 110, 522), '#bcaa79')
            for y in (644, 675):
                line(d, [(0, y), (w, y)], '#bdac83', 4)
            for x in range(0, w, 52):
                line(d, [(x, 640), (x + 24, 684)], '#5d685f', 8)
        elif theme == 'gardens':
            for x in range(0, w, 360):
                d.arc((round(x / S), 36, round((x + 360) / S), 180), 180, 360, fill='#82a59b', width=3)
                rect(d, (x + 6, 360, x + 14, 750), '#638c82')
                for y in (365, 450, 540):
                    line(d, [(x + 14, y), (x + 346, y)], '#426c67')
                for sx in range(x + 40, x + 330, 60):
                    line(d, [(sx, 400), (sx, 650)], '#354f44', 8)
                    for sy in range(435, 630, 45):
                        d.ellipse((round((sx - 23) / S), round(sy / S), round((sx + 16) / S), round((sy + 22) / S)), fill=rng.choice(['#4d8566', '#659475', '#376b58']))
                rect(d, (x + 30, 665, x + 330, 720), '#35564f', '#809883')
                rect(d, (x + 38, 668, x + 322, 678), '#93b88b')
            for x in (530, 1740, 2830):
                rect(d, (x, 470, x + 70, 690), '#406d66', '#a2b298')
                rect(d, (x + 12, 490, x + 58, 605), '#90bb9a')
        elif theme == 'seawall':
            rect(d, (0, 410, w, h), '#274a57')
            for i in range(500):
                x, y = rng.randrange(w), rng.randrange(450, h)
                line(d, [(x, y), (x + rng.randrange(25, 100), y)], '#72908c' if i % 5 == 0 else '#426b76')
            for x in range(0, w, 600):
                d.polygon([(x // S, 190), ((x + 220) // S, 145), ((x + 380) // S, 190)], fill='#5b6a68')
                line(d, [(x + 360, 720), (x + 360, 340), (x + 465, 340)], '#91a89d', 8)
                rect(d, (x + 418, 342, x + 465, 356), '#d2bd85')
            for y in (120, 180, 230):
                line(d, [(0, y), (w, y - 70)], '#344e5c', 28)
        else:
            for y in range(h // S):
                t = min(1, y / 130)
                d.line((0, y, w // S, y), fill=(int(13 + 12 * t), int(29 + 23 * t), int(43 + 24 * t)))
            for i in range(64):
                x, y = (i * 83 + 29) % w, (i * 47 + 13) % 290
                rect(d, (x, y, x + 3, y + 3), '#799998' if i % 5 == 0 else '#3d5b68')
            d.ellipse((188, 16, 213, 41), fill='#cfcbad')
            d.ellipse((190, 18, 209, 39), fill='#c0c2a7')
            for x, y in ((90, 166), (430, 210), (790, 177)):
                rect(d, (x, y, x + 170, y + 10), '#2b4658')
                rect(d, (x + 50, y - 8, x + 230, y), '#223c4f')
            d.polygon([(0, 91), (30, 80), (53, 88), (77, 73), (101, 87), (127, 82), (151, 92), (193, 78), (224, 88), (259, 82), (280, 96)], fill='#294452')
            rect(d, (0, 386, w, h), '#193b4b')
            for i in range(88):
                x, y = (i * 89 + 17) % w, 393 + (i * 31) % 181
                line(d, [(x, y), (x + 20 + i % 5 * 9, y)], '#335a69' if i % 4 else '#52767a')
            for x in (185, 374, 707, 881):
                rect(d, (x, 342, x + 75, 395), '#223d49')
                d.polygon([(x // S - 2, 85), ((x + 38) // S, 79), ((x + 80) // S, 85)], fill='#426269')
                for wx in (x + 13, x + 47):
                    rect(d, (wx, 360, wx + 14, 377), '#b7ac77')
                    rect(d, (wx + 4, 377, wx + 18, 404), '#687363')
            line(d, [(0, 518), (w, 518)], '#294d58', 12)
            for x in range(0, w, 28):
                line(d, [(x, 500), (x, 580)], '#3f6367')
            for x in (490, 620):
                line(d, [(x, 580), (555, 120)], '#6b8989', 12)
            for y in range(170, 510, 70):
                line(d, [(510, y), (600, y + 50)], '#46666f', 8)
            rect(d, (528, 100, 587, 160), '#374e5a', '#a2b5a5')
            rect(d, (551, 85, 563, 103), '#e6ba7f')
            rect(d, (540, 181, 569, 219), '#21414c', '#608b85')
            for y in (188, 199, 210):
                rect(d, (547, y, 560, y + 3), '#9dc3a9')
            for x in (185, 900):
                line(d, [(x, 535), (x, 432), (x + 21, 432)], '#6a8481', 4)
                rect(d, (x + 12, 433, x + 27, 441), '#d1c18b')
                line(d, [(x, 529), (x + 39, 529)], '#385f65', 4)
            for x in (60, 945):
                rect(d, (x, 320, x + 96, 580), '#263c48', '#4f7780')
                for y in range(344, 560, 24):
                    rect(d, (x + 12, y, x + 84, y + 8), '#68998f')
    else:
        for y in range(h // S):
            t = min(1, y / 150)
            d.line((0, y, w // S, y), fill=(int(22 + 42 * t), int(38 + 36 * t), int(55 + 22 * t)))
        for x in range(0, w, 180):
            height = rng.randrange(90, 210)
            rect(d, (x, 500 - height, x + 110, 520), '#243b46')
            rect(d, (x + 24, 500 - height - 16, x + 68, 500 - height), '#273f48')
        rect(d, (0, 520, w, h), '#254650')
        for i in range(900):
            x, y = rng.randrange(w), rng.randrange(530, h)
            line(d, [(x, y), (x + rng.randrange(8, 60), y)], rng.choice(['#3a5962', '#456773', '#2e4e59']))
        for x in (250, 1300, 2020):
            line(d, [(x, 720), (x + 100, 440), (x + 165, 720)], '#30434c', 12)
            line(d, [(x + 100, 440), (x + 270, 470)], '#46595d', 8)
        # The final tower aligns with the playable upper maintenance deck.
        d.polygon([(1153, 200), (1167, 69), (1215, 69), (1229, 200)], fill='#bac0a5')
        for y in (380, 520, 670):
            rect(d, (4640, y, 4872, y + 52), '#784f48')
        rect(d, (4656, 240, 4860, 320), '#193039', '#beaa78')
        for x in range(4680, 4860, 48):
            rect(d, (x, 244, x + 8, 316), '#b9aa82')
        d.polygon([(1160, 60), (1190, 40), (1220, 60)], fill='#455961')
        rect(d, (4620, 320, 4900, 344), '#344c52')
        for y in range(430, 770, 90):
            rect(d, (4740, y, 4772, y + 40), '#263c46')
        # Suspended cargo bridge, mooring posts and a stranded trawler.
        for x in (1330, 2230):
            line(d, [(x, 820), (x, 390), (x + 24, 390), (x + 24, 820)], '#74827a', 12)
        line(d, [(1330, 405), (2254, 405)], '#baad79', 16)
        for x in range(1340, 2230, 72):
            line(d, [(x, 410), (x + 36, 445), (x + 72, 410)], '#465d64', 8)
        d.polygon([(360, 216), (504, 216), (484, 230), (380, 230)], fill='#6e6e5b')
        rect(d, (1530, 785, 1710, 862), '#758884')
        rect(d, (1540, 796, 1680, 816), '#233e47')
        line(d, [(1620, 785), (1620, 610)], '#a8ac85', 8)
        for x, color in [(2280, '#4b6668'), (2430, '#8b6555')]:
            rect(d, (x, 650, x + 130, 800), color)
            for sx in range(x + 12, x + 120, 20):
                line(d, [(sx, 660), (sx, 788)], '#324a51')
    save(bg, theme + '-back', (w, h))

    fg = Image.new('RGBA', (w // S, h // S))
    d = ImageDraw.Draw(fg)
    for shape in level['terrain']:
        x, y, sw, sh = [shape[k] for k in ('x', 'y', 'w', 'h')]
        if shape.get('oneWay'):
            rect(d, (x, y, x + sw, y + sh), '#475b5e')
            rect(d, (x, y, x + sw, y + 4), '#c5b588')
            for pillar in range(x + 12, x + sw, 64):
                line(d, [(pillar, y + 12), (pillar + 36, y + 64)], '#2b434a', 8)
            continue
        rect(d, (x, y, x + sw, y + sh), '#26383f')
        for by in range(y + 8, y + sh, 24):
            for bx in range(x, x + sw, 48):
                rect(d, (bx + 2, by, min(x + sw, bx + 44), min(y + sh, by + 20)),
                     rng.choice(['#35454a', '#394b4d', '#30434a']))
        rect(d, (x, y, x + sw, y + 4), '#afb39a')
        rect(d, (x, y + 4, x + sw, y + 8), '#65796e')
    # Broken signs, coiled cables and lamps keep the industrial palette of the original.
    for station in level['stations']:
        x, floor = station['x'], station['floor']
        rect(d, (x - 110, floor - 150, x - 104, floor), '#405456')
        rect(d, (x - 112, floor - 154, x - 40, floor - 148), '#869178')
        rect(d, (x - 64, floor - 148, x - 40, floor - 140), '#f0cb83')
        line(d, [(x - 108, floor - 130), (x - 78, floor - 114), (x - 48, floor - 130)], '#52635b')
    save(fg, theme + '-front', (w, h))

# Small additions use the same 3–4 world-unit pixels as the existing character.
lift = Image.new('RGBA', (30, 6))
d = ImageDraw.Draw(lift)
d.rectangle((0, 0, 29, 2), fill='#b9b89a')
d.rectangle((0, 3, 29, 5), fill='#40545b')
for x in range(0, 30, 6):
    d.polygon([(x, 0), (x + 3, 0), (x + 1, 2), (x - 2, 2)], fill='#d7a45b')
lift.save(OUT / 'lift.png')
vent = Image.new('RGBA', (16, 6))
d = ImageDraw.Draw(vent)
d.rectangle((0, 2, 15, 5), fill='#25363b')
d.rectangle((1, 0, 14, 2), fill='#8e9480')
for x in range(2, 14, 3):
    d.rectangle((x, 0, x + 1, 3), fill='#2c4147')
vent.save(OUT / 'vent.png')
sign = Image.new('RGBA', (16, 32))
d = ImageDraw.Draw(sign)
d.rectangle((7, 16, 8, 31), fill='#85907a')
d.polygon([(7, 0), (15, 16), (0, 16)], fill='#d6b264')
for angle in (30, 150, 270):
    d.pieslice((3, 5, 11, 13), angle, angle + 60, fill='#27363b')
d.ellipse((6, 8, 8, 10), fill='#27363b')
sign.save(OUT / 'radiation-sign.png')
portrait = Image.new('RGBA', (24, 24))
d = ImageDraw.Draw(portrait)
d.rectangle((2, 2, 21, 21), fill='#425d5f')
d.rectangle((4, 4, 19, 15), fill='#102b33')
for x, height in enumerate([2, 3, 5, 2, 4, 6, 3]):
    d.line((5 + x * 2, 10 - height // 2, 5 + x * 2, 10 + height // 2), fill='#99d5bb')
d.rectangle((5, 18, 12, 19), fill='#cfaf72')
d.rectangle((17, 18, 18, 19), fill='#99d5bb')
portrait.save(OUT / 'echo-portrait.png')

# Original energy indicator: stable states instead of continuously flashing GIFs.
health = Image.new('RGBA', (320, 15))
with Image.open(ROOT / 'Bilder/IO/Health_gifs/Health8.png') as full_health:
    health_alpha = full_health.getchannel('A')
for hp in range(8):
    source = ROOT / 'Bilder/IO/Health_gifs' / ('Health8.png' if hp == 7 else f'Health{hp + 1}.gif')
    with Image.open(source) as frame:
        frame.seek(getattr(frame, 'n_frames', 1) - 1)
        state = frame.convert('RGBA')
        # The GIFs flattened the battery's transparent corner to white.
        state.putalpha(health_alpha)
        health.paste(state, (hp * 40, 0))
health.save(OUT / 'health.png')
ila = Image.new('RGBA', (16, 24))
d = ImageDraw.Draw(ila)
d.rectangle((5, 2, 11, 5), fill='#b3b4a0')
d.rectangle((5, 5, 11, 9), fill='#d3b182')
d.rectangle((4, 4, 5, 8), fill='#596b65')
d.rectangle((10, 6, 11, 7), fill='#273c40')
d.rectangle((4, 10, 11, 18), fill='#70988e')
d.rectangle((6, 10, 7, 18), fill='#d9bc7f')
d.rectangle((2, 11, 3, 18), fill='#60857e')
d.rectangle((12, 11, 13, 18), fill='#60857e')
d.rectangle((4, 19, 6, 23), fill='#334c52')
d.rectangle((9, 19, 11, 23), fill='#334c52')
ila.save(OUT / 'ila-portrait.png')

mira = Image.new('RGBA', (16, 24))
d = ImageDraw.Draw(mira)
d.rectangle((6, 1, 11, 5), fill='#493e37')
d.rectangle((3, 4, 5, 10), fill='#493e37')
d.rectangle((6, 4, 12, 9), fill='#e0c091')
d.rectangle((6, 3, 10, 4), fill='#655047')
d.rectangle((10, 6, 11, 6), fill='#223841')
d.rectangle((7, 10, 10, 11), fill='#b18d68')
d.rectangle((4, 11, 12, 18), fill='#477980')
d.rectangle((2, 12, 3, 18), fill='#75a19b')
d.rectangle((13, 12, 14, 18), fill='#75a19b')
d.rectangle((5, 12, 7, 17), fill='#d4ac71')
d.rectangle((10, 12, 12, 17), fill='#d4ac71')
d.rectangle((2, 18, 3, 19), fill='#e0c091')
d.rectangle((13, 18, 14, 19), fill='#e0c091')
d.rectangle((4, 19, 7, 23), fill='#304852')
d.rectangle((10, 19, 12, 23), fill='#304852')
mira.save(OUT / 'mira-portrait.png')

# Garment recolors preserve face, hair and all animation geometry.
for skin, color in [('rust', (193, 139, 73)), ('garden', (83, 143, 105)), ('north', (89, 172, 187)), ('ember', (188, 91, 71)), ('signal', (171, 185, 182)), ('storm', (128, 119, 178))]:
    for source in ('player-run', 'player-jump', 'player-crouch', 'player-portrait'):
        with Image.open(OUT / (source + '.png')) as original:
            sprite = original.convert('RGBA')
        pixels = []
        for r, g, b, alpha in sprite.getdata():
            if r > g >= b and r < 170 and r - g > 4:
                light = max(.35, (r + g + b) / 290)
                pixels.append((*[min(240, round(c * light)) for c in color], alpha))
            else:
                pixels.append((r, g, b, alpha))
        sprite.putdata(pixels)
        sprite.save(OUT / (source + '-' + skin + '.png'))

if '--art-only' in sys.argv:
    print('Exported campaign artwork, energy indicator and portraits.')
    raise SystemExit(0)

# Original music: a minor pulse for the archive, a resolving motif for the coast.
RATE = 22050
audio = OUT / 'audio'
audio.mkdir(exist_ok=True)


def write_audio(name, samples):
    path = audio / (name + '.wav')
    peak = max(abs(v) for v in samples) or 1
    pcm = array.array('h', (round(v / peak * 24000) for v in samples))
    with wave.open(str(path), 'wb') as sound:
        sound.setparams((1, 2, RATE, 0, 'NONE', 'not compressed'))
        sound.writeframes(pcm.tobytes())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(path), '-b:a', '96k',
                    str(audio / (name + '.mp3'))], check=True)
    path.unlink()


for name, chords in [('archive', [[45, 52, 60], [41, 48, 57], [43, 50, 59], [40, 47, 55]]),
                     ('coast', [[48, 55, 64], [43, 55, 62], [45, 57, 64], [41, 53, 60]])]:
    beat = .625
    duration = beat * 48
    samples = array.array('f', [0]) * round(duration * RATE)
    for i in range(len(samples)):
        t = i / RATE
        chord_index = int(t / (beat * 12)) % 4
        chord = chords[chord_index]
        chord_time = t % (beat * 12)
        pad_env = min(1, chord_time / .4, (beat * 12 - chord_time) / .6)
        pad = sum(math.sin(2 * math.pi * 440 * 2 ** ((note - 69) / 12) * t)
                  + .15 * math.sin(2 * math.pi * 440 * 2 ** ((note - 69) / 12) * 2.003 * t) for note in chord)
        tick = t % beat
        note = chord[int(t / beat) % 3] + 12
        pulse = math.sin(2 * math.pi * 440 * 2 ** ((note - 69) / 12) * tick) * math.exp(-tick * 9)
        kick_t = t % (beat * 2)
        kick = math.sin(2 * math.pi * (42 * kick_t + 2 * (1 - math.exp(-kick_t * 25)))) * math.exp(-kick_t * 16)
        edge = min(1, t / .15, (duration - t) / .4)
        samples[i] = edge * (pad * .045 * pad_env + pulse * .10 + kick * .06)
    write_audio(name, samples)

for name, duration in [('steam', .95), ('radio-static', .16), ('beacon', 2.5)]:
    samples = array.array('f')
    smooth = 0
    for i in range(round(duration * RATE)):
        t = i / RATE
        smooth = smooth * .8 + rng.uniform(-1, 1) * .2
        envelope = min(1, t / .03) * (1 - t / duration)
        if name == 'beacon':
            value = sum(math.sin(2 * math.pi * f * t) for f in (261.63, 329.63, 392)) / 5
        else:
            value = smooth * (1 if name == 'steam' else math.sin(t * 8400))
        samples.append(value * envelope)
    write_audio(name, samples)
print('Exported archive, coast, machinery, portraits and five audio files.')
