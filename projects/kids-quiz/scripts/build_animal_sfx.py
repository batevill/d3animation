#!/usr/bin/env python3
"""
Builds 44.1kHz mono 16-bit normalized WAV sound cues for all 34 animals into:
  projects/kids-quiz/assets/sfx/animals/<id>.wav

1. Attempts to fetch verified CC0 / Public Domain recordings from Wikimedia Commons
   for iconic vocal animals (recording license metadata in SOURCES.md).
2. Synthesizes rich, kid-friendly cartoon/formant SFX with numpy as tailored cues
   for quiet/action animals (kangaroo boing, turtle knock, chameleon shimmer, etc.)
   and as an automatic fallback if network or CC0 search yields no match.
"""
import argparse
import json
import math
import os
import subprocess
import time
import urllib.parse
import urllib.request
import wave

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
PROJECT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SFX_DIR = os.path.join(PROJECT_DIR, "assets", "sfx", "animals")
POOL_PATH = os.path.join(PROJECT_DIR, "scenarios", "animals_pool.json")
SR = 44100

VERIFIED_CC0_FILES = {
    "cat": {
        "source": "commons",
        "title": "File:Meow of a Siamese cat - freemaster2.wav",
        "license": "CC0",
    },
    "horse": {
        "source": "commons",
        "title": "File:Wiehern.ogg",
        "license": "Public domain",
    },
    "dog": {
        "source": "archive",
        "identifier": "various-animal-sounds",
        "filename": "barking-3-47779.mp3",
        "license": "CC0 1.0",
    },
    "cow": {
        "source": "archive",
        "identifier": "various-animal-sounds",
        "filename": "mixkit-cow-single-moo-1747.wav",
        "license": "CC0 1.0",
    },
    "duck": {
        "source": "archive",
        "identifier": "Sound_Effects",
        "filename": "quack.flac",
        "license": "CC0 1.0",
    },
    "sheep": {
        "source": "archive",
        "identifier": "various-animal-sounds",
        "filename": "mixkit-sheep-sounds-1741.wav",
        "license": "CC0 1.0",
    },
    "frog": {
        "source": "archive",
        "identifier": "Sound_Effects",
        "filename": "ribbit.flac",
        "license": "CC0 1.0",
    },
    "bear": {
        "source": "archive",
        "identifier": "Sound_Effects",
        "filename": "bear roaring.flac",
        "license": "CC0 1.0",
    },
    "elephant": {
        "source": "archive",
        "identifier": "various-animal-sounds",
        "filename": "elephant-trumpets-growls-6047.mp3",
        "license": "CC0 1.0",
    },
    "lion": {
        "source": "archive",
        "identifier": "various-animal-sounds",
        "filename": "mixkit-wild-lion-animal-roar-6.wav",
        "license": "CC0 1.0",
    },
    "tiger": {
        "source": "archive",
        "identifier": "Sound_Effects",
        "filename": "tiger roar 1.flac",
        "license": "CC0 1.0",
    },
    "monkey": {
        "source": "archive",
        "identifier": "various-animal-sounds",
        "filename": "mixkit-monkey-excited-screech-105.wav",
        "license": "CC0 1.0",
    },
    "owl": {
        "source": "archive",
        "identifier": "Sound_Effects",
        "filename": "owl 1.flac",
        "license": "CC0 1.0",
    },
    "parrot": {
        "source": "archive",
        "identifier": "various-bird-sounds",
        "filename": "parrots-26716.mp3",
        "license": "CC0 1.0",
        "start_sec": 1.0,
    },
    "bee": {
        "source": "archive",
        "identifier": "various-animal-sounds",
        "filename": "mixkit-bumblebee-short-buzz-329.wav",
        "license": "CC0 1.0",
    },
    "penguin": {
        "source": "archive",
        "identifier": "Sound_Effects",
        "filename": "penguin.flac",
        "license": "CC0 1.0",
    },
    "dolphin": {
        "source": "archive",
        "identifier": "GOLD_TAPE_12_Animals",
        "filename": "G12-15-Dolphins Underwater.mp3",
        "license": "CC0 1.0",
        "start_sec": 6.0,
    },
    "flamingo": {
        "source": "archive",
        "identifier": "various-bird-sounds",
        "filename": "flamingos-31019.mp3",
        "license": "CC0 1.0",
        "start_sec": 1.0,
    },
}


def lookup_exact_wikimedia_file(file_title):
    params = urllib.parse.urlencode({
        "action": "query",
        "titles": file_title,
        "prop": "imageinfo",
        "iiprop": "url",
        "format": "json",
    })
    url = f"https://commons.wikimedia.org/w/api.php?{params}"
    req = urllib.request.Request(url, headers={"User-Agent": "d3animation-kids-quiz/1.0"})
    with urllib.request.urlopen(req, timeout=8) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    pages = list((data.get("query") or {}).get("pages", {}).values())
    if not pages:
        return None
    info = (pages[0].get("imageinfo") or [None])[0]
    if not info:
        return None
    return {
        "title": file_title,
        "url": info.get("url"),
        "pageUrl": info.get("descriptionurl", f"https://commons.wikimedia.org/wiki/{urllib.parse.quote(file_title)}"),
    }


def lookup_archive_file(identifier, filename):
    encoded_file = urllib.parse.quote(filename)
    return {
        "title": f"{identifier}/{filename}",
        "url": f"https://archive.org/download/{identifier}/{encoded_file}",
        "pageUrl": f"https://archive.org/details/{identifier}",
    }


def download_and_normalize(url, wav_out, start_sec=0.0):
    tmp_raw = wav_out + ".dl"
    req = urllib.request.Request(url, headers={"User-Agent": "d3animation-kids-quiz/1.0"})
    with urllib.request.urlopen(req, timeout=20) as resp, open(tmp_raw, "wb") as f:
        f.write(resp.read())
    try:
        # Trim leading/trailing silence, cap at 1.25s, smooth fades, and loudnorm to consistent gentle level
        af = (
            "silenceremove=start_periods=1:start_duration=0.02:start_threshold=-38dB,"
            "atrim=duration=1.25,"
            "areverse,"
            "silenceremove=start_periods=1:start_duration=0.02:start_threshold=-40dB,"
            "afade=t=in:st=0:d=0.14,"
            "areverse,"
            "afade=t=in:st=0:d=0.02,"
            "loudnorm=I=-18:TP=-3:LRA=9"
        )
        cmd = ["ffmpeg", "-y"]
        if start_sec and start_sec > 0:
            cmd.extend(["-ss", f"{start_sec:.2f}"])
        cmd.extend(["-i", tmp_raw, "-af", af, "-ar", str(SR), "-ac", "1", "-sample_fmt", "s16", wav_out, "-loglevel", "error"])
        subprocess.run(cmd, check=True)
        return os.path.exists(wav_out) and os.path.getsize(wav_out) > 4000
    finally:
        if os.path.exists(tmp_raw):
            os.remove(tmp_raw)


def save_pcm_wav(wav_path, samples):
    import numpy as np
    samples = np.clip(samples, -0.95, 0.95)
    pcm = (samples * 32767.0).astype(np.int16)
    with wave.open(wav_path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def synth_formant(t, f0_arr, formants, bw=140.0):
    import numpy as np
    phase = 2.0 * np.pi * np.cumsum(f0_arr) / SR
    src = np.sin(phase) + 0.55 * np.sin(2 * phase) + 0.30 * np.sin(3 * phase) + 0.15 * np.sin(4 * phase)
    out = np.zeros_like(t)
    for freq, gain in formants:
        # Simple spectral emphasis via modulated carrier ring
        env_res = np.sin(2.0 * np.pi * freq * t) * 0.35
        out += gain * (src * 0.65 + env_res * np.abs(np.sin(phase * 0.5)))
    return out / max(1.0, sum(g for _, g in formants))


def synth_cartoon_sfx(animal_id, seed=42):
    """Generates charming, distinct kid-friendly procedural SFX for any animal."""
    import numpy as np
    rng = np.random.default_rng(seed + abs(hash(animal_id)) % 10000)

    if animal_id == "cat":
        dur = 0.85
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        f0 = 520 + 240 * np.sin(np.pi * (t / dur)) - 120 * (t / dur)
        sig = synth_formant(t, f0, [(900, 0.7), (1800, 0.3)])
        env = np.sin(np.pi * (t / dur)) ** 0.8
        return 0.45 * sig * env

    if animal_id == "dog":
        dur = 0.75
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        out = np.zeros_like(t)
        for st in (0.04, 0.38):
            m = (t >= st) & (t < st + 0.22)
            lt = t[m] - st
            f0 = 260 - 110 * (lt / 0.22)
            ph = 2 * np.pi * np.cumsum(f0) / SR
            bark = np.tanh(2.2 * (np.sin(ph) + 0.5 * np.sin(2 * ph)))
            env = np.exp(-lt * 14.0) * np.sin(np.pi * np.minimum(1.0, lt / 0.04))
            out[m] += 0.52 * bark * env
        return out

    if animal_id == "cow":
        dur = 1.05
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        f0 = 135 + 18 * np.sin(np.pi * t / dur) + 3 * np.sin(2 * np.pi * 5 * t)
        ph = 2 * np.pi * np.cumsum(f0) / SR
        moo = np.tanh(1.6 * (np.sin(ph) + 0.65 * np.sin(2 * ph) + 0.35 * np.sin(3 * ph)))
        env = np.minimum(1.0, t / 0.12) * np.minimum(1.0, (dur - t) / 0.22)
        return 0.42 * moo * env

    if animal_id == "duck":
        dur = 0.82
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        out = np.zeros_like(t)
        for st in (0.04, 0.36):
            m = (t >= st) & (t < st + 0.24)
            lt = t[m] - st
            f0 = 320 - 40 * (lt / 0.24)
            ph = 2 * np.pi * np.cumsum(f0) / SR
            quack = np.tanh(2.8 * (np.sin(ph) + 0.8 * np.sin(3 * ph) + 0.4 * np.sin(5 * ph)))
            env = np.sin(np.pi * lt / 0.24) ** 0.7
            out[m] += 0.40 * quack * env
        return out

    if animal_id in ("lion", "tiger", "bear"):
        dur = 1.0
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        f0 = 110 - 30 * (t / dur) + 8 * np.sin(2 * np.pi * 16 * t)
        ph = 2 * np.pi * np.cumsum(f0) / SR
        noise = rng.normal(0, 0.28, len(t))
        roar = np.tanh(2.0 * (np.sin(ph) + 0.6 * np.sin(2 * ph) + noise))
        env = np.sin(np.pi * (t / dur)) ** 0.7
        return 0.42 * roar * env

    if animal_id == "sheep":
        dur = 0.95
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        f0 = 240 + 22 * np.sin(2 * np.pi * 11 * t)
        ph = 2 * np.pi * np.cumsum(f0) / SR
        bleat = np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph)
        trem = 0.75 + 0.25 * np.sin(2 * np.pi * 12 * t)
        env = np.minimum(1.0, t / 0.08) * np.minimum(1.0, (dur - t) / 0.18)
        return 0.36 * bleat * trem * env

    if animal_id in ("horse", "zebra"):
        dur = 0.90
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        out = np.zeros_like(t)
        # Playful hoof clip-clop + bright whinny trill
        for idx, st in enumerate((0.04, 0.20, 0.38, 0.54)):
            m = (t >= st) & (t < st + 0.09)
            lt = t[m] - st
            freq = 640 if idx % 2 == 0 else 480
            clop = np.sin(2 * np.pi * freq * lt) * np.exp(-lt * 45)
            out[m] += 0.45 * clop
        m = t >= 0.56
        lt = t[m] - 0.56
        f0 = 580 - 220 * (lt / 0.34) + 35 * np.sin(2 * np.pi * 18 * lt)
        ph = 2 * np.pi * np.cumsum(f0) / SR
        out[m] += 0.28 * np.sin(ph) * np.sin(np.pi * lt / 0.34)
        return out

    if animal_id == "frog":
        dur = 0.80
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        out = np.zeros_like(t)
        for st, dur_n, f1, f2 in ((0.05, 0.14, 210, 420), (0.30, 0.22, 240, 560)):
            m = (t >= st) & (t < st + dur_n)
            lt = t[m] - st
            f0 = f1 + (f2 - f1) * (lt / dur_n)
            ph = 2 * np.pi * np.cumsum(f0) / SR
            pulse = np.sin(ph) * (0.6 + 0.4 * np.sin(2 * np.pi * 28 * lt))
            out[m] += 0.45 * pulse * np.sin(np.pi * lt / dur_n)
        return out

    if animal_id in ("kangaroo", "rabbit"):
        dur = 0.85
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        out = np.zeros_like(t)
        for idx, st in enumerate((0.04, 0.32, 0.58)):
            m = (t >= st) & (t < st + 0.22)
            lt = t[m] - st
            f0 = 220 + (260 + idx * 45) * np.sin(np.pi * lt / 0.22)
            ph = 2 * np.pi * np.cumsum(f0) / SR
            out[m] += 0.44 * np.sin(ph) * np.exp(-lt * 7.5)
        return out

    if animal_id == "owl":
        dur = 0.95
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        out = np.zeros_like(t)
        for st, d_h in ((0.06, 0.24), (0.42, 0.40)):
            m = (t >= st) & (t < st + d_h)
            lt = t[m] - st
            freq = 440 - 45 * (lt / d_h)
            ph = 2 * np.pi * np.cumsum(freq) / SR
            out[m] += 0.40 * (np.sin(ph) + 0.15 * np.sin(2 * ph)) * np.sin(np.pi * lt / d_h)
        return out

    if animal_id == "bee":
        dur = 0.90
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        f0 = 195 + 24 * np.sin(2 * np.pi * 4.5 * t)
        ph = 2 * np.pi * np.cumsum(f0) / SR
        buzz = np.tanh(1.9 * (np.sin(ph) + 0.55 * np.sin(2 * ph) + 0.35 * np.sin(3 * ph)))
        env = np.sin(np.pi * t / dur)
        return 0.32 * buzz * env

    if animal_id in ("dolphin", "shark", "octopus", "hippo", "beaver"):
        dur = 0.90
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        out = np.zeros_like(t)
        if animal_id == "beaver":
            # Woody chomp-chomp + splash
            for st in (0.05, 0.24):
                m = (t >= st) & (t < st + 0.11)
                lt = t[m] - st
                out[m] += 0.45 * np.sin(2 * np.pi * 420 * lt) * np.exp(-lt * 38)
        # Cheerful water bubbles + splash
        bubble_times = (0.08, 0.20, 0.34, 0.48, 0.62) if animal_id != "beaver" else (0.42, 0.56, 0.70)
        for i, st in enumerate(bubble_times):
            m = (t >= st) & (t < st + 0.14)
            lt = t[m] - st
            f0 = (380 + i * 95) + 460 * (lt / 0.14)
            ph = 2 * np.pi * np.cumsum(f0) / SR
            out[m] += 0.36 * np.sin(ph) * np.exp(-lt * 16)
        if animal_id == "dolphin":
            m = (t >= 0.05) & (t < 0.50)
            lt = t[m] - 0.05
            f0 = 1400 + 600 * np.sin(np.pi * lt / 0.45)
            ph = 2 * np.pi * np.cumsum(f0) / SR
            out[m] += 0.20 * np.sin(ph) * np.sin(np.pi * lt / 0.45)
        return out

    if animal_id == "turtle":
        dur = 0.70
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        out = np.zeros_like(t)
        for st, freq in ((0.06, 480), (0.26, 540), (0.46, 480)):
            m = (t >= st) & (t < st + 0.12)
            lt = t[m] - st
            out[m] += 0.50 * (np.sin(2 * np.pi * freq * lt) + 0.35 * np.sin(2 * np.pi * freq * 1.5 * lt)) * np.exp(-lt * 28)
        return out

    if animal_id in ("butterfly", "chameleon"):
        dur = 0.90
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        out = np.zeros_like(t)
        notes = [587.33, 739.99, 880.0, 1174.66, 1318.51] if animal_id == "chameleon" else [659.25, 783.99, 987.77, 1318.51]
        for i, nf in enumerate(notes):
            st = 0.04 + i * 0.11
            m = (t >= st) & (t < st + 0.34)
            lt = t[m] - st
            out[m] += 0.25 * (np.sin(2 * np.pi * nf * lt) + 0.25 * np.sin(4 * np.pi * nf * lt)) * np.exp(-lt * 7.5)
        return out

    if animal_id == "squirrel":
        dur = 0.85
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        out = np.zeros_like(t)
        for idx, st in enumerate((0.05, 0.24, 0.44, 0.62)):
            m = (t >= st) & (t < st + 0.13)
            lt = t[m] - st
            f0 = (1250 + (idx % 2) * 240) + 550 * np.sin(np.pi * lt / 0.13)
            ph = 2 * np.pi * np.cumsum(f0) / SR
            out[m] += 0.36 * (np.sin(ph) + 0.3 * np.sin(2 * ph)) * np.sin(np.pi * lt / 0.13)
        return out

    if animal_id in ("panda", "giraffe", "hedgehog"):
        dur = 0.85
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        out = np.zeros_like(t)
        # Cute crisp crunch-crunch / playful nibble
        for st in (0.06, 0.30, 0.52):
            m = (t >= st) & (t < st + 0.14)
            lt = t[m] - st
            crunch = rng.normal(0, 0.35, len(lt)) + 0.5 * np.sin(2 * np.pi * 520 * lt)
            out[m] += 0.36 * crunch * np.exp(-lt * 22)
        return out

    if animal_id == "koala":
        dur = 0.95
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        out = np.zeros_like(t)
        for st, nf in ((0.06, 523.25), (0.36, 440.0)):
            m = (t >= st) & (t < st + 0.42)
            lt = t[m] - st
            out[m] += 0.30 * np.sin(2 * np.pi * nf * lt) * np.sin(np.pi * lt / 0.42)
        return out

    if animal_id in ("elephant", "monkey", "parrot", "penguin", "flamingo", "deer"):
        dur = 0.85
        t = np.linspace(0, dur, int(SR * dur), endpoint=False)
        if animal_id == "elephant":
            f0 = 320 + 260 * np.sin(np.pi * t / dur)
            ph = 2 * np.pi * np.cumsum(f0) / SR
            sig = np.tanh(2.2 * (np.sin(ph) + 0.6 * np.sin(2 * ph) + 0.3 * np.sin(3 * ph)))
            return 0.42 * sig * np.sin(np.pi * t / dur)
        if animal_id in ("monkey", "parrot", "penguin", "flamingo"):
            out = np.zeros_like(t)
            for idx, st in enumerate((0.05, 0.28, 0.52)):
                m = (t >= st) & (t < st + 0.18)
                lt = t[m] - st
                f0 = (640 if animal_id == "parrot" else 480) + 180 * np.sin(np.pi * lt / 0.18)
                ph = 2 * np.pi * np.cumsum(f0) / SR
                out[m] += 0.36 * np.sin(ph) * np.sin(np.pi * lt / 0.18)
            return out
        # deer
        out = np.zeros_like(t)
        for idx, nf in enumerate((523.25, 659.25, 783.99)):
            st = 0.06 + idx * 0.14
            m = (t >= st) & (t < st + 0.24)
            lt = t[m] - st
            out[m] += 0.32 * np.sin(2 * np.pi * nf * lt) * np.exp(-lt * 10)
        return out

    # Generic cheerful chime fallback
    dur = 0.70
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    return 0.35 * np.sin(2 * np.pi * 660 * t) * np.exp(-t * 6.0)


def ensure_all_animal_sfx(fetch_cc0=True, force=False):
    os.makedirs(SFX_DIR, exist_ok=True)
    with open(POOL_PATH, "r", encoding="utf-8") as f:
        animals = json.load(f)["animals"]

    sources_lines = [
        "# Animal SFX Sources & Licenses",
        "",
        "All files in `projects/kids-quiz/assets/sfx/animals/` are 44.1kHz mono PCM WAVs.",
        "Fetched clips were verified CC0 / Public Domain on Wikimedia Commons or Archive.org; others are procedurally synthesized in `build_animal_sfx.py`.",
        "",
    ]

    for a in animals:
        aid = a["id"]
        wav_path = os.path.join(SFX_DIR, f"{aid}.wav")
        if os.path.exists(wav_path) and os.path.getsize(wav_path) > 4000 and not force:
            if aid in VERIFIED_CC0_FILES:
                spec = VERIFIED_CC0_FILES[aid]
                if spec["source"] == "commons":
                    label = spec["title"]
                    page_url = f"https://commons.wikimedia.org/wiki/{urllib.parse.quote(spec['title'])}"
                else:
                    label = f"{spec['identifier']}/{spec['filename']}"
                    page_url = f"https://archive.org/details/{spec['identifier']}"
                sources_lines.append(f"- `{aid}.wav`: `{label}` ({spec['license']}) — {page_url}")
            else:
                sources_lines.append(f"- `{aid}.wav`: Procedural cartoon SFX (`build_animal_sfx.py`)")
            continue

        fetched = None
        if fetch_cc0 and aid in VERIFIED_CC0_FILES:
            spec = VERIFIED_CC0_FILES[aid]
            try:
                if spec["source"] == "commons":
                    hit = lookup_exact_wikimedia_file(spec["title"])
                else:
                    hit = lookup_archive_file(spec["identifier"], spec["filename"])
                if hit and hit.get("url") and download_and_normalize(hit["url"], wav_path, start_sec=spec.get("start_sec", 0.0)):
                    hit["license"] = spec["license"]
                    fetched = hit
            except Exception as exc:
                print(f"  [CC0 lookup fallback for {aid}] {exc}")

        if fetched:
            print(f"  [CC0] {aid}.wav <- {fetched['title']} ({fetched['license']})")
            sources_lines.append(f"- `{aid}.wav`: `{fetched['title']}` ({fetched['license']}) — {fetched['pageUrl']}")
        else:
            samples = synth_cartoon_sfx(aid)
            save_pcm_wav(wav_path, samples)
            print(f"  [SYNTH] {aid}.wav")
            sources_lines.append(f"- `{aid}.wav`: Procedural cartoon SFX (`build_animal_sfx.py`)")

    sources_path = os.path.join(SFX_DIR, "SOURCES.md")
    if not os.path.exists(sources_path) or force or fetch_cc0:
        with open(sources_path, "w", encoding="utf-8") as sf:
            sf.write("\n".join(sources_lines) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--no-fetch", action="store_true", help="Skip Wikimedia CC0 lookup and synthesize all SFX locally")
    parser.add_argument("--force", action="store_true", help="Rebuild all WAV files even if cached")
    args = parser.parse_args()
    ensure_all_animal_sfx(fetch_cc0=not args.no_fetch, force=args.force)
