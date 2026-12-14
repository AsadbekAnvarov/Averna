"""Build loop assets from two identified public recording encodes (no synthesized stems)."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
from subprocess import check_output, run
import numpy as np

RATE = 32000
parser = ArgumentParser(description=__doc__)
parser.add_argument("inputs", type=Path)
parser.add_argument("out", type=Path)
cli = parser.parse_args()
RAW = cli.inputs
OUT = cli.out
OUT.mkdir(parents=True, exist_ok=True)
SPECS = {
    "rain": ("rain-andron827-share-hq.mp3", "ebf3ab59c140a5d44f939f3f871a58ed205377dcccb02fe6d0147d29535fcadb", 8.0, 40, 3.5, 75, 7500, -29.0),
    "night": ("library-kyles-share-hq.complete.mp3", "c5693beb0f66304836744901f57737abd3854a89c313436c23840e93fc4a0e6a", 4.0, 38, 4.0, 52, 6800, -34.0),
}
def ff(args):
    return ["ffmpeg", "-nostdin", "-hide_banner", "-loglevel", "error", *args]

def decode(f, af=None):
    args = ["-i", str(f)]
    if af: args += ["-af", af]
    return np.frombuffer(check_output(ff([*args, "-ac", "2", "-ar", str(RATE), "-f", "f32le", "-"])), dtype="<f4").reshape(-1, 2)

def db(x):
    return float(20*np.log10(max(1e-9, x)))

def rms(x):
    return float(np.sqrt(np.mean(np.square(x))))

for name, (source, expected, start, duration, cross, high, low, aim) in SPECS.items():
    path = RAW / source
    assert sha256(path.read_bytes()).hexdigest() == expected
    decoded = decode(path, f"highpass=f={high},lowpass=f={low}")
    D, C, A = round(duration*RATE), round(cross*RATE), round(start*RATE)
    pos = decoded[A:A+D+C]
    assert len(pos) == D+C
    # Circular rotation: normal consecutive samples around the wrap after an
    # equal-power overlap, with no silence or fade-to-black stitched in.
    weights = np.linspace(0, np.pi/2, C, dtype=np.float32)[:,None]
    mix = pos[D:] * np.cos(weights) + pos[:C] * np.sin(weights)
    track = np.concatenate((pos[C:D], mix))
    assert len(track) == D
    d = 10**(aim/20)/rms(track)
    track *= d
    absolute = np.abs(track)
    overs = absolute > .12
    # Preserve ordinary dynamics; round off only sparse drop/footfall peaks.
    track[overs] = np.sign(track[overs]) * (.12+.09*np.tanh((absolute[overs]-.12)/.09))
    assert np.isfinite(track).all()
    for fmt, args in (("ogg", ["-c:a","libvorbis","-b:a","49k"]), ("mp3", ["-c:a","libmp3lame","-b:a","56k","-joint_stereo","1"])):
        target = OUT / f"{name}.{fmt}"
        run(ff(["-y","-f","f32le","-ar",str(RATE),"-ac","2","-i","-","-map_metadata","-1",
                "-metadata",f"title={'Rain' if name == 'rain' else 'Quiet library'} — Averna study ambience","-metadata","license=https://creativecommons.org/publicdomain/zero/1.0/",
                *args,str(target)]), input=track.astype("<f4").tobytes(), check=True)
        out = decode(target)
        seam = float(np.max(np.abs(out[0] - out[-1])))
        before, after = db(rms(out[-8000:])), db(rms(out[:8000]))
        assert abs((len(out)/RATE)-duration) < .02
        assert abs(before-after) < 3.5
        assert db(np.max(abs(out))) < -9.0
        print(f"{target}: {len(out)/RATE:.3f}s; {target.stat().st_size:,} bytes; RMS {db(rms(out)):.1f} dBFS; peak {db(np.max(abs(out))):.1f} dBFS; seam {db(seam):.1f} dBFS, 250 ms RMS delta {abs(before-after):.1f} dB; sha256 {sha256(target.read_bytes()).hexdigest()}")
