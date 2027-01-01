"""Cuts real calls from XC2202 (Sjoerd Mayer, xeno-canto) into short sounds by type, all in one file: python test/cut_calls.py file.mp3
The flock has about twelve birds, so many sounds and moods come from real green-cheeks. Hiss and insects are reduced by comparing with parts where no bird calls"""

import json, pathlib, subprocess, sys
import numpy as np
from scipy.signal import butter, istft, sosfiltfilt, stft
from scipy.ndimage import uniform_filter, gaussian_filter1d

SR = 32000
root = pathlib.Path(__file__).parent.parent
(root / "shots").mkdir(exist_ok=True)
PICK = {
    # short single chirps
    "chip": [
        (0.12, 0.27),
        (0.34, 0.41),
        (0.56, 0.66),
        (3.66, 3.76),
        (10.60, 10.77),
        (11.51, 11.72),
        (12.59, 12.75),
        (29.12, 29.28),
        (12.93, 13.11),
        (14.20, 14.40),
    ],
    # rolling calls to find each other
    "kree": [
        (1.94, 2.20),
        (6.75, 7.04),
        (14.86, 15.13),
        (15.24, 15.50),
        (19.35, 19.52),
        (20.12, 20.42),
        (22.96, 23.28),
        (24.96, 25.15),
        (28.15, 28.46),
        (28.50, 28.77),
        (32.18, 32.42),
    ],
    # short, high and falling: interested or happy
    "tsiu": [(28.87, 28.99), (25.22, 25.38), (31.08, 31.27), (2.26, 2.64), (31.56, 31.79)],
    # long whistle
    "whee": [(5.12, 5.60), (5.94, 6.36), (23.30, 23.63), (1.70, 1.96)],
    # chatter in phrases
    "chat": [
        (0.97, 1.63),
        (3.56, 4.90),
        (8.09, 9.15),
        (13.23, 13.83),
        (14.56, 15.77),
        (15.93, 16.47),
        (19.63, 20.42),
        (20.48, 21.10),
        (21.10, 21.98),
        (24.32, 25.38),
        (26.69, 27.75),
        (29.94, 30.78),
        (30.80, 31.80),
        (31.88, 32.97),
        (28.13, 28.78),
    ],
    # loud, when excited or taking off
    "loud": [
        (16.60, 17.68),
        (25.54, 26.49),
        (33.72, 34.46),
        (34.50, 35.22),
        (36.02, 36.80),
        (42.44, 42.82),
        (42.98, 43.46),
    ],
    # short and hoarse: startled or annoyed
    "krek": [
        (34.06, 34.37),
        (34.79, 34.97),
        (35.34, 35.50),
        (35.51, 35.62),
        (35.65, 35.75),
        (36.17, 36.27),
        (36.50, 36.67),
        (16.61, 16.83),
        (17.47, 17.67),
        (29.47, 29.70),
        (32.72, 32.95),
    ],
    # soft content mumbling
    "mumble": [(0.10, 0.80), (3.05, 3.50), (7.88, 8.30), (11.03, 11.74), (11.50, 12.18)],
    # a flock really flying away
    "far": [(44.78, 45.32), (45.36, 46.90), (46.95, 47.28), (47.48, 48.10), (48.15, 48.62), (50.45, 51.90)],
}
QUIET = [(9.35, 10.45), (17.85, 19.20)]  # no birds here, used to measure the background
raw = subprocess.run(
    [
        "ffmpeg",
        "-v",
        "error",
        "-i",
        sys.argv[1],
        "-af",
        "highpass=f=1100:poles=2",
        "-ar",
        str(SR),
        "-ac",
        "1",
        "-f",
        "f32le",
        "-",
    ],
    capture_output=True,
    check=True,
).stdout
x = np.frombuffer(raw, np.float32).astype(np.float64)
NF, HOP = 1024, 128
f, t, Z = stft(x, SR, nperseg=NF, noverlap=NF - HOP)
P = np.abs(Z) ** 2
N = np.mean([P[:, (t > a) & (t < b)].mean(1) for a, b in QUIET], 0)[:, None]
snr = uniform_filter(P, (3, 5)) / (N + 1e-14)


def clean(
    k, floor
):  # k: strength, floor: how much background to keep. Quiet calls use gentler values, or they sound as if under water
    G = np.clip(1 - k / np.maximum(snr, 1e-6), 0, 1) ** 0.7
    G = np.maximum(gaussian_filter1d(gaussian_filter1d(G, 1.2, axis=1), 0.8, axis=0), floor)
    return istft(Z * G, SR, nperseg=NF, noverlap=NF - HOP)[1][: len(x)]


y, soft = clean(3.2, 0.035), clean(1.8, 0.13)
far = sosfiltfilt(butter(4, 5200, "low", fs=SR, output="sos"), soft)  # far flock: remove the band with insects
SRC = {"mumble": soft, "far": far, "whee": soft}
LOUD = {
    "chip": 0.12,
    "kree": 0.17,
    "tsiu": 0.15,
    "whee": 0.12,
    "chat": 0.16,
    "loud": 0.17,
    "krek": 0.16,
    "mumble": 0.10,
    "far": 0.10,
}

if __name__ == "__main__":
    out, spots, T = [np.zeros(int(0.1 * SR))], {k: [] for k in PICK}, 0.1
    for kind, cuts in PICK.items():
        for a, z in cuts:
            c = SRC.get(kind, y)[int((a - 0.02) * SR) : int((z + 0.05) * SR)].copy()
            up, dn = int(0.010 * SR), int(0.045 * SR)
            c[:up] *= np.linspace(0, 1, up) ** 2
            c[-dn:] *= np.linspace(1, 0, dn) ** 2
            c *= LOUD[kind] / np.sqrt(np.mean(np.sort(c**2)[len(c) // 2 :]))  # similar loudness within each type
            c = np.tanh(c * 1.1) / 1.1
            spots[kind].append([round(T, 3), round(len(c) / SR, 3)])
            out += [c, np.zeros(int(0.13 * SR))]
            T += len(c) / SR + 0.13
    o = np.concatenate(out).astype(np.float32)
    dst = root / "audio/calls.mp3"
    subprocess.run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-y",
            "-f",
            "f32le",
            "-ar",
            str(SR),
            "-ac",
            "1",
            "-i",
            "-",
            "-c:a",
            "libmp3lame",
            "-b:a",
            "96k",
            "-metadata",
            "title=Green-cheeked Parakeet calls (cut from XC2202)",
            "-metadata",
            "artist=Sjoerd Mayer",
            "-metadata",
            "comment=xeno-canto XC2202",
            str(dst),
        ],
        input=o.tobytes(),
        check=True,
    )
    print(json.dumps(spots, separators=(",", ":")))
    print(
        sum(len(v) for v in spots.values()),
        "sounds",
        f"{len(o) / SR:.1f} s",
        dst.stat().st_size // 1024,
        "KB",
        "peak",
        round(float(np.abs(o).max()), 3),
    )
