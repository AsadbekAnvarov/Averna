"""Rebuild Averna's recorded Piano, Coast and UI masters from pinned inputs.

Usage: python scripts/render-study-sound.py SOURCE_DIR OUTPUT_DIR
Python 3.11+, numpy, scipy and FFmpeg with libmp3lame / libvorbis are required.
See docs/study-sound.md for source URLs and hashes. Original media is not vendored.
"""
import argparse
from functools import cache
from fractions import Fraction
from pathlib import Path
import subprocess

import numpy as np
from scipy.signal import butter, resample_poly, sosfiltfilt

ap = argparse.ArgumentParser(description=__doc__)
ap.add_argument("inputs", type=Path)
ap.add_argument("out", type=Path)
args = ap.parse_args()
args.out.mkdir(parents=True, exist_ok=True)

RATE, FX_RATE = 32000, 24000
SEMITONES = ("C", "D#", "F#", "A")


def ffmpeg(*args, data=None):
    return subprocess.run(
        ["ffmpeg", "-nostdin", "-v", "error", *map(str, args)],
        input=data, capture_output=True, check=True,
    ).stdout


def read(path, rate=RATE, channels=2):
    data = ffmpeg("-i", path, "-vn", "-f", "f32le", "-ar", rate, "-ac", channels, "-")
    return np.frombuffer(data, dtype="<f4").reshape(-1, channels).astype(np.float64)


def band(y, rate, low, high):
    filt = butter(2, [low, high], btype="bandpass", fs=rate, output="sos")
    return sosfiltfilt(filt, y, axis=0)


def gain(y, peak, rms):
    return y * min(peak / np.max(np.abs(y)), rms / np.sqrt(np.mean(y*y)))


def fade(y, rate, attack=.012, release=.4):
    y = y.copy()
    head, tail = min(round(rate * attack), len(y)), min(round(rate * release), len(y))
    if head:
        y[:head] *= np.linspace(0, 1, head)[:, None]
    if tail:
        y[-tail:] *= np.linspace(1, 0, tail)[:, None] ** 2
    return y


def outputs(name, y, rate, effects=False):
    opts = ("-codec:a", "libmp3lame", "-q:a", "7") if effects else ("-codec:a", "libmp3lame", "-b:a", "56k")
    raw = y.astype("<f4").tobytes()
    common = ("-y", "-f", "f32le", "-ar", rate, "-ac", y.shape[1], "-i", "-", "-map_metadata", "-1")
    ffmpeg(*common, *opts, args.out / (name + ".mp3"), data=raw)
    if not effects:
        ogg = ("-b:a", "49k") if name == "ocean" else ("-q:a", "2")
        ffmpeg(*common, "-codec:a", "libvorbis", *ogg, args.out / (name + ".ogg"), data=raw)


@cache
def key(note, layer=4):
    nearest = min(range(36, 85, 3), key=lambda m: abs(note - m))
    stem = SEMITONES[(nearest % 12) // 3] + str(nearest // 12 - 1)
    original = read(args.inputs / f"{stem}v{layer}.flac")[:RATE * 9]
    # The recorded mic capture and natural decay are preserved; change pitch by at most a semitone.
    ratio = Fraction(2 ** ((nearest - note) / 12)).limit_denominator(150)
    return resample_poly(original, ratio.numerator, ratio.denominator, axis=0)


def piece(name, bar_length, bars, target):
    total = round(bar_length * len(bars) * RATE)
    mix = np.zeros((total, 2))
    for bar, events in enumerate(bars):
        for at, midi, level, hold, layer in events:
            y = key(midi, layer)[:round(RATE * hold)]
            y = fade(y, RATE, .008, min(.95, hold * .28)) * level
            start = round((bar * bar_length + at) * RATE)
            part = min(len(y), total - start)
            mix[start:start + part] += y[:part]
            if part < len(y):
                mix[:len(y) - part] += y[part:]  # carry the acoustic tail across the loop
    mix = band(mix, RATE, 38, 10500)
    outputs(name, gain(mix, .30, target), RATE)


# Original miniature in D, with flexible note placement, light dynamic variation,
# reversed voicings and space between phrases. The tuple fields are seconds,
# MIDI pitch, relative weight, tail length and the captured velocity layer.
piece("focus", 6, [
    [(0.22,50,.55,6,4),(.38,57,.48,4.8,4),(1.43,66,.76,4.6,6),(2.63,69,.64,3.4,4),(4.19,73,.50,4.2,4)],
    [(0.24,47,.52,5.8,4),(.56,54,.42,4.8,4),(1.41,69,.64,4.2,4),(2.68,66,.54,3.8,4),(4.46,62,.51,4,4)],
    [(0.20,52,.51,6,4),(.45,59,.51,4.8,4),(1.54,67,.73,4,6),(3.37,66,.57,4.2,4),(4.93,62,.45,3.2,4)],
    [(0.23,45,.62,5.5,4),(.60,55,.41,4.5,4),(1.52,64,.64,4.4,4),(3.13,62,.54,4.3,4),(5.17,61,.46,3.7,4)],
    [(0.23,50,.56,6,4),(.52,57,.45,4.5,4),(1.74,66,.64,4.3,6),(3.35,74,.59,3.5,4),(4.90,73,.43,4,4)],
    [(0.22,43,.52,6,4),(.58,55,.43,4.2,4),(1.58,71,.62,4.6,4),(2.82,66,.55,4.3,4),(4.51,67,.42,3.6,4)],
    [(0.20,52,.50,5.7,4),(.48,59,.43,4.4,4),(1.75,66,.62,3.8,6),(2.96,64,.48,4.1,4),(4.69,62,.45,3.7,4)],
    [(0.28,45,.53,5.8,4),(.65,57,.47,4.5,4),(1.64,64,.55,4.6,4),(2.89,61,.4,4.1,4),(4.89,62,.38,4.5,4)],
], .025)

# Original slower C-minor miniature, without percussion or a second audio bed.
piece("cosmos", 7, [
    [(0.38,48,.53,6.7,4),(.67,55,.52,5.3,4),(1.48,63,.65,5.2,4),(4.87,67,.43,4.7,4)],
    [(0.32,44,.54,6.8,4),(.69,51,.45,5.6,4),(1.66,60,.61,5.4,4),(3.79,63,.44,5.3,4)],
    [(0.24,51,.56,6.4,4),(.55,58,.45,5.2,4),(1.84,65,.62,5.5,4),(4.25,67,.42,5.7,4)],
    [(0.31,46,.50,6.7,4),(.76,53,.44,4.8,4),(2.63,62,.60,5.5,4)],
    [(0.29,41,.50,6.3,4),(.63,53,.46,5.4,4),(1.70,60,.64,5.5,4),(4.77,65,.41,4.5,4)],
    [(0.35,44,.53,6.8,4),(.61,51,.46,5.2,4),(1.77,63,.59,5.3,4),(4.66,60,.40,4.6,4)],
    [(0.36,43,.54,6.6,4),(.63,55,.51,5.4,4),(2.07,62,.52,5.2,4),(4.40,60,.46,5.7,4)],
], .019)

# Equal-power 3 second overlap across the edge; high-pass rumble and roll off
# splash hiss without replacing waves or stripping the original stereo image.
waves = band(read(args.inputs / "ocean-source.ogg"), RATE, 65, 8500)[RATE * 9:RATE * 62]
overlap = RATE * 3
curve = np.linspace(0, np.pi/2, overlap)[:, None]
loop = waves[:-overlap].copy()
loop[:overlap] = waves[-overlap:] * np.cos(curve) + loop[:overlap] * np.sin(curve)
# Bring the quiet wash up without letting isolated stone/splash peaks dominate.
outputs("ocean", .20 * np.tanh(gain(loop, .23, .027) * 9), RATE)

# Interface sprites: five one-second slots in UI_SOUNDS order. Wood/glass are
# actual desk and glass taps; the wood pack's feedback is a soft piano dyad.
wood = band(read(args.inputs / "wood-source.mp3", FX_RATE, 1), FX_RATE, 100, 4600)
glass = band(read(args.inputs / "glass-source.mp3", FX_RATE, 1), FX_RATE, 360, 4800)


def transient(y, release, tone=1):
    onset = int(np.argmax(np.abs(y) > .11*np.max(np.abs(y))))
    cut = y[max(0, onset - 45):onset + round(FX_RATE * release)]
    f = Fraction(tone).limit_denominator(30)
    return fade(resample_poly(cut, f.numerator, f.denominator, axis=0), FX_RATE, .003, .066)


def brief_note(midi):
    y = resample_poly(key(midi)[:RATE // 2, :].mean(axis=1, keepdims=True), 3, 4, axis=0)
    return fade(band(y, FX_RATE, 130, 4650), FX_RATE, .014, .27)


def sprite(name, events, scales):
    row = np.zeros((5*FX_RATE, 1))
    for slot, (notes, scale) in enumerate(zip(events, scales)):
        for when, sample in notes:
            start = FX_RATE*slot + round(FX_RATE*when)
            sample = sample * (scale / np.max(np.abs(sample)))
            row[start:start+len(sample)] += sample
    outputs("ui-" + name, row, FX_RATE, effects=True)


sprite("soft", [
    [(0, transient(wood, .11))],
    [(0, transient(wood, .12, .90))],
    [(0, brief_note(71)), (.13, brief_note(74))],
    [(0, brief_note(62)), (.16, brief_note(57))],
    [(0, brief_note(69)), (.14, brief_note(74))],
], [.052, .055, .085, .082, .072])
sprite("glass", [
    [(0, transient(glass, .11))],
    [(0, transient(glass, .21, 1.10))],
    [(0, transient(glass, .27, 1.12)), (.16, transient(glass, .29, .92))],
    [(0, transient(glass, .30, 1.20))],
    [(0, transient(glass, .36, .94))],
], [.043, .053, .071, .065, .065])
sprite("minimal", [
    [(0, transient(wood, .070, 1.14))],
    [(0, transient(wood, .082, 1.01))],
    [(0, transient(wood, .070, 1.03)), (.105, transient(wood, .077, .92))],
    [(0, transient(wood, .093, 1.18))],
    [(0, transient(wood, .086, .96))],
], [.029, .036, .045, .044, .038])
