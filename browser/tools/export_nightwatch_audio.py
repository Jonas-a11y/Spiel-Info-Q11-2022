"""Compose three related, seamless nightwatch loops without external samples."""
from array import array
import math
from pathlib import Path
import struct
import subprocess
import tempfile
import wave

OUT = Path(__file__).resolve().parents[1] / 'assets' / 'audio'
RATE = 22050
BEAT = .625
DURATION = 40
TAU = math.tau


def note(channels, start, duration, frequency, volume, kind, pan=0):
    start = round(start * RATE)
    length = round(duration * RATE)
    gains = (math.sqrt((1 - pan) / 2), math.sqrt((1 + pan) / 2))
    for index in range(length):
        t = index / RATE
        phase = TAU * frequency * t
        if kind == 'pad':
            envelope = math.sin(math.pi * t / duration) ** 2
            value = (math.sin(phase) + .16 * math.sin(phase * 2) + .08 * math.sin(phase * 3)) * envelope
        elif kind == 'metal':
            envelope = (1 - math.exp(-t * 100)) * math.exp(-t * 7)
            value = (math.sin(phase) + .24 * math.sin(phase * 2.71) + .09 * math.sin(phase * 4.13)) * envelope
        elif kind == 'bell':
            envelope = (1 - math.exp(-t * 70)) * math.exp(-t * 2.8)
            value = (math.sin(phase) + .15 * math.sin(phase * 3)) * envelope
        else:
            envelope = min(1, t / .025) * min(1, (duration - t) / .09) * math.exp(-t * 2)
            value = (math.sin(phase) + .2 * math.sin(phase * 2)) * envelope
        value *= min(1, (duration - t) / .04)
        at = (start + index) % len(channels[0])
        for channel, gain in zip(channels, gains):
            channel[at] += value * volume * gain


def frequency(midi):
    return 440 * 2 ** ((midi - 69) / 12)


def compose(place):
    channels = [array('f', [0]) * (RATE * DURATION) for _ in range(2)]
    chords = [(50, 53, 57), (46, 50, 53), (48, 53, 57), (48, 52, 55)]
    motifs = {
        'quay': [74, 69, 72, 65, 69, 67, 65, 64],
        'breakwater': [69, 74, 77, 76, 72, 69, 67, 65],
    }
    for bar in range(16):
        start = bar * 4 * BEAT
        chord = chords[(bar // 2) % 4]
        for index, pitch in enumerate(chord):
            note(channels, start, 5 * BEAT, frequency(pitch), .065, 'pad', (index - 1) * .45)
        for beat in range(4):
            if place == 'breakwater' and beat % 2:
                continue
            pitch = chord[0] - 12 + (12 if beat == 3 and place == 'dock' else 0)
            note(channels, start + beat * BEAT, .46, frequency(pitch), .13 if beat % 2 == 0 else .075, 'bass')
        # Shared harmony connects the sites; rhythm and timbre distinguish them.
        if place == 'dock':
            for beat in range(4):
                pitch = chord[(bar + beat) % 3] + 12
                note(channels, start + (beat + .5) * BEAT, .65, frequency(pitch), .065, 'metal', (-1 if beat % 2 else 1) * .32)
        else:
            pitch = motifs[place][bar % 8]
            note(channels, start + BEAT, 1.65, frequency(pitch), .07 if place == 'quay' else .10, 'bell', math.sin(bar * .9) * .4)
            if bar % 4 == 3:
                note(channels, start + 3 * BEAT, 1.1, frequency(chord[2] + 12), .045, 'bell', -.35)
    peak = max(abs(value) for channel in channels for value in channel)
    gain = .58 / peak
    with tempfile.TemporaryDirectory() as directory:
        wav = Path(directory) / 'loop.wav'
        pcm = bytearray()
        for left, right in zip(*channels):
            pcm.extend(struct.pack('<hh', round(left * gain * 32767), round(right * gain * 32767)))
        with wave.open(str(wav), 'wb') as audio:
            audio.setparams((2, 2, RATE, 0, 'NONE', 'not compressed'))
            audio.writeframes(pcm)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(wav), '-codec:a', 'libmp3lame',
                        '-b:a', '96k', '-map_metadata', '-1', str(OUT / ('night-' + place + '.mp3'))], check=True)
    rms = math.sqrt(sum(value * value for channel in channels for value in channel) / (2 * RATE * DURATION)) * gain
    seam = max(abs(channel[0] - channel[-1]) for channel in channels) * gain
    print(place, {'duration': DURATION, 'peak': .58, 'rms': round(rms, 5), 'seam_step': round(seam, 6)})


if __name__ == '__main__':
    for place in ('quay', 'dock', 'breakwater'):
        compose(place)
