"""Export original artwork and the chapter's additional pixel sprites."""
from pathlib import Path
import json
import math
import random
import struct
import subprocess
import wave
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'browser/assets'
OUT.mkdir(parents=True, exist_ok=True)


def transparent_frame(image):
    image = image.convert('RGBA')
    image.putdata([(r, g, b, 0 if (r, g, b) == (255, 255, 255) else a)
                   for r, g, b, a in image.getdata()])
    return image


def animation(source, name, native_size, offset):
    with Image.open(ROOT / source) as image:
        sheet = Image.new('RGBA', (16 * image.n_frames, 24))
        for frame in range(image.n_frames):
            image.seek(frame)
            sprite = transparent_frame(image).resize(native_size, Image.Resampling.NEAREST)
            baseline = 24 - sprite.getbbox()[3] if name == 'player-run.png' else offset[1]
            sheet.paste(sprite, (frame * 16 + offset[0], baseline))
        sheet.save(OUT / name)


animation('Bilder/Objekte/Test 2 Animation running 1.gif', 'player-run.png', (12, 19), (2, 5))
animation('Bilder/IO/1 complete jump.gif', 'player-jump.png', (13, 22), (1, 2))
for source, name in [('reload.webp', 'magazine-reload.png')] + [
    (f'Trommel Schuss {i}.webp', f'magazine-shot-{i}.png') for i in range(1, 5)
]:
    with Image.open(ROOT / 'Bilder/IO' / source) as image:
        sheet = Image.new('RGBA', (24 * image.n_frames, 24))
        for frame in range(image.n_frames):
            image.seek(frame)
            sheet.paste(transparent_frame(image).resize((24, 24), Image.Resampling.NEAREST), (frame * 24, 0))
        sheet.save(OUT / name)

for source, name, frames in [('enemy trooper.png', 'soldier-idle.png', 4),
                             ('enemy trooper_walk.png', 'soldier-walk.png', 6)]:
    with Image.open(ROOT / 'Bilder/downloads' / source) as image:
        image.crop((0, 0, frames * 64, 64)).resize((frames * 32, 32), Image.Resampling.NEAREST).save(OUT / name)
with Image.open(OUT / 'player-run.png') as image:
    image.crop((48, 0, 64, 24)).save(OUT / 'player-portrait.png')

palette = {'k': '#161817', 'h': '#eac18c', 'c': '#52382f', 'l': '#715448',
           's': '#9e8679', 'p': '#414540'}
pose = [
    '........kkkk....', '.......kkhhh....', '.......khhhh....',
    '......clshh.....', '....cclssllh....', '..cccllssll.....',
    '.cccllpppp......', 'cccclpp..pp.....',
    '..pk......pk....', '..kkk.....kkk...',
]
crouch = Image.new('RGBA', (16, 24))
for y, row in enumerate(pose):
    for x, color in enumerate(row):
        if color != '.':
            crouch.putpixel((x, y + 14), tuple(int(palette[color][i:i+2], 16) for i in (1, 3, 5)) + (255,))
crouch.save(OUT / 'player-crouch.png')

for source, name, size in [
    ('Bilder/Level 1/Level1_11200x1080_V3.1_hintergrund_1.png', 'sky.png', (5600, 540)),
    ('Bilder/Level 1/Level1_11200x1080_V3.2_hintergrund_2.png', 'ruins.png', (5600, 540)),
    ('Bilder/Level 1/Level1_11200x1080_V3.3_vordergrund.png', 'foreground.png', (5600, 540)),
    ('Bilder/Level 2/Level2_NotOverlay.png', 'ruins-2.png', (5600, 540)),
    ('Bilder/Level 2/Level2_Overlay.png', 'foreground-2.png', (5600, 540)),
    ('Bilder/downloads/turret1.png', 'turret.png', (36, 38)),
    ('Bilder/downloads/turret_2.png', 'turret-barrel.png', (22, 26)),
]:
    with Image.open(ROOT / source) as image:
        image.convert('RGBA').resize(size, Image.Resampling.NEAREST).save(OUT / name)

coins = Image.new('RGBA', (16 * 8, 16))
for index, source in enumerate(sorted((ROOT / 'coins').glob('*.png'))):
    with Image.open(source) as image:
        sprite = image.convert('RGBA').resize((round(image.width / 3), 16), Image.Resampling.NEAREST)
        coins.paste(sprite, (index * 16 + (16 - sprite.width) // 2, 0))
coins.save(OUT / 'coins.png')

signal = Image.new('RGBA', (64, 48))
for state in range(2):
    d = ImageDraw.Draw(signal)
    x = state * 32
    d.rectangle((x+14, 0, x+15, 10), fill='#757a66')
    d.rectangle((x+10, 0, x+19, 2), fill='#d4b777')
    d.rectangle((x+4, 10, x+27, 43), fill='#182e2b')
    d.rectangle((x+6, 12, x+25, 41), fill='#8b7351')
    d.rectangle((x+8, 14, x+23, 28), fill='#1a2828')
    color = '#a8e1a1' if state else '#db9844'
    d.rectangle((x+11, 19, x+20, 21), fill=color)
    d.rectangle((x+14, 16, x+16, 24), fill=color)
    for dot in range(3):
        d.rectangle((x+9+dot*5, 33, x+11+dot*5, 35), fill=color if state else '#38443a')
    d.rectangle((x+2, 44, x+29, 47), fill='#39433a')
signal.save(OUT / 'signal.png')

gate = Image.new('RGBA', (192, 96))
for state in range(2):
    d = ImageDraw.Draw(gate)
    x = state * 96
    d.rectangle((x+8, 6, x+87, 95), fill='#101e1b')
    d.rectangle((x+14, 12, x+81, 95), fill='#24302b')
    d.rectangle((x+20, 16, x+75, 95), fill='#080f10')
    for y in range(18, 30 if state else 94, 8):
        d.rectangle((x+20, y, x+75, y+5), fill='#485347')
        d.line((x+20, y, x+75, y), fill='#727c65', width=2)
    for y in range(16, 96, 10):
        d.rectangle((x+9, y, x+13, y+4), fill='#d9aa54')
        d.rectangle((x+82, y+5, x+86, y+9), fill='#d9aa54')
    d.rectangle((x+24, 4, x+71, 12), fill='#9dd0a0' if state else '#d9aa54')
gate.save(OUT / 'gate.png')

medkit = Image.new('RGBA', (16, 14))
d = ImageDraw.Draw(medkit)
d.rectangle((3, 0, 12, 2), fill='#6a796b')
d.rectangle((0, 3, 15, 13), fill='#dfd7ba')
d.rectangle((2, 5, 13, 11), fill='#9caa8b')
d.rectangle((7, 5, 8, 11), fill='#ece3c6')
d.rectangle((5, 7, 10, 9), fill='#ece3c6')
medkit.save(OUT / 'medkit.png')

cell = Image.new('RGBA', (16, 24))
d = ImageDraw.Draw(cell)
d.rectangle((4, 0, 11, 2), fill='#a6b6ad')
d.rectangle((1, 3, 14, 22), fill='#233b40')
d.rectangle((3, 5, 12, 20), fill='#578f97')
d.rectangle((5, 7, 10, 18), fill='#b9f3e3')
d.rectangle((6, 8, 8, 15), fill='#fff6ce')
cell.save(OUT / 'cell.png')

drone = Image.new('RGBA', (32, 20))
d = ImageDraw.Draw(drone)
d.rectangle((8, 5, 23, 14), fill='#303b40')
d.rectangle((11, 7, 20, 11), fill='#82969a')
d.rectangle((13, 11, 18, 15), fill='#e89e55')
for x in (0, 24):
    d.rectangle((x, 3, x+7, 9), fill='#303b40')
    d.rectangle((x, 1, x+7, 2), fill='#b1c0b0')
    d.rectangle((x+2, 10, x+5, 12), fill='#efb76c')
drone.save(OUT / 'drone.png')

platform = Image.new('RGBA', (40, 40))
d = ImageDraw.Draw(platform)
d.rectangle((0, 0, 39, 6), fill='#747e72')
d.rectangle((0, 0, 39, 1), fill='#c9bb8e')
for x in (4, 34):
    d.rectangle((x, 7, x+2, 39), fill='#3c514b')
d.line((6, 38, 35, 8), fill='#627069', width=2)
platform.save(OUT / 'platform.png')

# Merge equal column spans: these shapes preserve the original level silhouette.
for source, name in [('Bilder/Level 1/Level1_11200x1080_V1_Collisions.png', 'terrain'),
                     ('Bilder/Level 2/Level2_Collisions.png', 'terrain2')]:
    with Image.open(ROOT / source) as image:
        mask = image.convert('RGBA').resize((1120, 108), Image.Resampling.NEAREST)
        rectangles, active = [], {}
        for x in range(mask.width + 1):
            runs, start = [], None
            if x < mask.width:
                for y in range(mask.height + 1):
                    solid = y < mask.height and mask.getpixel((x, y))[3] > 0
                    if solid and start is None:
                        start = y
                    if not solid and start is not None:
                        runs.append((start, y))
                        start = None
            for run in list(active):
                if run not in runs:
                    begin = active.pop(run)
                    rectangles.append([begin * 5, run[0] * 5, (x - begin) * 5, (run[1] - run[0]) * 5])
            for run in runs:
                active.setdefault(run, x)
        target = ROOT / f'browser/src/{name}.mjs'
        target.parent.mkdir(exist_ok=True)
        target.write_text('// Generated by browser/tools/export_assets.py from the original collision mask.\n'
                          + f'export const {name} = ' + json.dumps(rectangles, separators=(',', ':')) + ';\n')

audio = OUT / 'audio'
audio.mkdir(exist_ok=True)
for source, name, music in [
    ('Player/170161__timgormly__8-bit-laser.aiff', 'shot', False),
    ('Player/399095__plasterbrain__8bit-jump.flac', 'jump', False),
    ('Player/143610__dwoboyle__weapons-synth-blast-02.wav', 'hit', False),
    ('Player/547711__flubek__outofammo.wav', 'empty', False),
    ('Background/696485__gis_sweden__minimal-tech-background-music-mtbm02.wav', 'city', True),
    ('Background/671900__bertsz__calm-background-music.mp3', 'forest', True),
]:
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(ROOT / 'Sounds' / source),
                    '-af', 'loudnorm=I=-20:TP=-2:LRA=7', '-ar', '44100', '-ac', '2' if music else '1',
                    '-b:a', '112k' if music else '96k', str(audio / f'{name}.mp3')], check=True)

# Short mechanical and impact sounds complement the existing recordings.
rng = random.Random(11)
for name, duration in [('reload', .065), ('dash', .18), ('destroyed', .4), ('land', .09)]:
    samples = []
    for i in range(round(44100 * duration)):
        t = i / 44100
        envelope = (1 - t / duration) ** 3
        tone = math.sin(2 * math.pi * (120 if name == 'destroyed' else 850) * t)
        noise = rng.uniform(-1, 1)
        samples.append(struct.pack('<h', int((noise * .65 + tone * .35) * envelope * 18000)))
    with wave.open(str(audio / f'{name}.wav'), 'wb') as sound:
        sound.setparams((1, 2, 44100, 0, 'NONE', 'not compressed'))
        sound.writeframes(b''.join(samples))
