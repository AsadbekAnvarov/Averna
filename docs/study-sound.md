# Averna Sound Studio

The original preference keys and five scene IDs are stable; the previous synthetic labels have changed to match the actual recordings. The "night" file is indoor room tone, not an outdoor recording. Background and interface levels are independent, playback is always opt-in, and both remain off by default. Storing the last scene does not start playback on reload, route entry or return to a hidden tab. The user-facing attribution appears in Settings > Sound and [credits.txt](../public/sound/studio-v1/credits.txt).

## Sources and reproduction

- Piano: [Alexander Holm's Salamander Grand Piano V3](https://github.com/sfzinstruments/SalamanderGrandPiano/tree/3382bf9496bba2486f5ab0de55a264d1dfc38404), CC BY 3.0. Download each `*.flac` listed in [study-sound-inputs.sha256](study-sound-inputs.sha256) from the pinned tree's `Samples/` directory. In HTTP paths, encode the `#` in sharp notes as `%23`. These are sustained takes (velocity layers 4 and 6), not assembled piano MP3s. Two original scores are written as timing/event lists in the render script.
- `ocean-source.ogg`: [Luftrum's file and CC BY 3.0 terms](https://commons.wikimedia.org/wiki/File:Oceanwavescrushing.ogg); [direct file](https://upload.wikimedia.org/wikipedia/commons/f/f1/Oceanwavescrushing.ogg).
- `wood-source.mp3`: [zembacraftworks, CC0](https://freesound.org/people/zembacraftworks/sounds/427393/); [author page public HQ share encode](https://cdn.freesound.org/previews/427/427393_8617763-hq.mp3).
- `glass-source.mp3`: [zembacraftworks, CC0](https://freesound.org/people/zembacraftworks/sounds/427389/); [author page public HQ share encode](https://cdn.freesound.org/previews/427/427389_8617763-hq.mp3).

Validate those inputs using `sha256sum -c` from the input directory, then run:
```sh
python scripts/render-study-sound.py /path/to/pinned/inputs public/sound/studio-v1
```
The rendering environment used FFmpeg 7 and Python 3 with NumPy and SciPy; Ogg stream serialization may vary across exports even for identical decoded audio. Freshly shipped file hashes are in [study-sound.sha256](study-sound.sha256). The runtime does not depend on FFmpeg, Python, native libraries, or remote audio hosts.

## Field ambience masters

Save the two author-linked HQ encodes below as `rain-andron827-share-hq.mp3` and `library-kyles-share-hq.complete.mp3`, then run `python scripts/render-room-ambience.py /path/to/ambient/inputs public/sound/studio-v1`. This script verifies each source hash before rendering.

The two ambience beds are edited field recordings, not generated audio. These assets may be redistributed as part of Averna under the sources' [CC0 1.0 Universal public domain dedication](https://creativecommons.org/publicdomain/zero/1.0/). Attribution is provided voluntarily.

| Files | Recording / credited creator | Source | Exact downloaded source |
| --- | --- | --- | --- |
| rain.mp3, rain.ogg | “rain rws natural 3-23-2019 151am.wav” by **Andron827**. Rain and nearby droplets recorded outdoors in Redwood Shores, California. | [Freesound recording and CC0 notice](https://freesound.org/people/Andron827/sounds/464334/) | [HQ share encode](https://cdn.freesound.org/previews/464/464334_1504845-hq.mp3), SHA-256 ebf3ab59c140a5d44f939f3f871a58ed205377dcccb02fe6d0147d29535fcadb |
| night.mp3, night.ogg | “room tone medium quiet library carpeted empty with heavy building ambience +distant sounds.flac” by **kyles**. Empty library room tone captured with a Sony PCM-D50. | [Freesound recording and CC0 notice](https://freesound.org/people/kyles/sounds/635727/) | [HQ share encode](https://cdn.freesound.org/previews/635/635727_612689-hq.mp3), SHA-256 c5693beb0f66304836744901f57737abd3854a89c313436c23840e93fc4a0e6a |

The inputs are the public HQ files linked from each author page (the Share URL), not the gated original WAV/FLAC masters. Averna edits: excerpt, gentle rumble/high-frequency filtering, level adjustment, circular crossfade (rain 3.5 seconds / library 4 seconds), stereo Ogg Vorbis and MP3 transcodes. No synthesized stems, narration, or music were added. The legacy file ID “night” names a choice in the app; the source is a quiet indoor room, not a night outdoors recording.

Decoded analysis: Rain 40.000 seconds, MP3 –25.7 LUFS, –11.1 dBTP, 280,884 bytes. Library 38.000 seconds, MP3 –32.8 LUFS, –20.7 dBTP, 266,781 bytes. Both decoded Ogg versions also have exact loop durations and at least 9.7 dB true peak headroom. Seam level differs by no more than 2.1 dB in the adjacent quarter-second windows at the wrap. With Web Audio, set loopEnd explicitly to 40 seconds for rain or 38 seconds for library, clamped to the decoded buffer duration. Chromium may add one Vorbis padding block with the Ogg fallback even though FFmpeg trims to the correct duration; the MP3 versions decode to the exact sample count in Chromium. HTML media looping can have browser-dependent timing.
