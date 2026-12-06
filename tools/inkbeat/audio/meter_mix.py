"""Sound for "The first parking meter" (library test clip): an original 1930s ragtime-style bed (synthesized, no
samples), street and meter SFX on plan events, and the master mix with the calendar_mix.py rules (voice on top, bed
~14 dB under the speech with a -3 dB duck, each SFX leveled against the voice, two-pass loudnorm to -14 LUFS).
Usage: python3 audio/meter_mix.py vo/meter src/videos/meter/plan.gen.json out/meter/audio
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

sys.path.insert(0, str(Path(__file__).parent))
import calendar_mix as cm  # noqa: E402

SR = cm.SR
rng = np.random.default_rng(7)


def bed(dur, bpm=112):
    """a light stride-piano groove in F: oom-pah bass and chords, a syncopated pluck melody, brushed hats"""
    out = np.zeros(int((dur + 2) * SR))
    beat = 60 / bpm
    F = 174.61
    semi = lambda n: F * 2 ** (n / 12)
    prog = [(0, [4, 7, 12]), (5, [9, 12, 17]), (7, [11, 14, 17]), (0, [4, 7, 12])]
    mel = [[12, 16, 19, 16], [17, 21, 19, 17], [14, 17, 19, 23], [24, 19, 16, 12]]

    def put(y, at):
        i = int(at * SR)
        if i < len(out):
            out[i:i + len(y)] += y[: max(0, len(out) - i)]

    t, bar = 0.0, 0
    while t < dur:
        root, ch = prog[bar % 4]
        for k in range(4):
            at = t + k * beat
            if k % 2 == 0:
                put(cm.tone(semi(root - 12 + (7 if k == 2 else 0)), 0.3, "pluck", 0.45), at)
            else:
                for n in ch:
                    put(cm.tone(semi(n), 0.18, "pluck", 0.14), at)
            nh = int(0.05 * SR)
            put(cm.lp(rng.standard_normal(nh), 0.9) * cm.env(nh, 0.001, 0.015) * 0.06, at + beat / 2)
        for k, n in enumerate(mel[bar % 4]):
            put(cm.tone(semi(n), 0.25, "bell", 0.12), t + (k * 0.75 + 0.5 * (k % 2)) * beat)
        t += 4 * beat
        bar += 1
    return out[: int(dur * SR)]


def sfx(kind):
    n = lambda s: int(s * SR)
    if kind in ("horn", "horn2"):  # an old klaxon-ish car horn: two detuned buzzy tones
        N = n(0.45 if kind == "horn" else 0.3)
        t = np.arange(N) / SR
        f = 380 if kind == "horn" else 330
        y = np.sign(np.sin(2 * np.pi * f * t)) * 0.5 + np.sign(np.sin(2 * np.pi * f * 1.26 * t)) * 0.4
        return cm.lp(y, 0.25) * cm.env(N, 0.01, 0.06)
    if kind == "putter":  # idling engines of the jam
        N = n(2.4)
        t = np.arange(N) / SR
        pulses = 0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 14 * t))
        return cm.lp(rng.standard_normal(N), 0.12) * pulses * np.sin(np.pi * t / 2.4) * 1.2
    if kind == "door":  # a car door shuts
        N = n(0.25)
        t = np.arange(N) / SR
        return np.sin(2 * np.pi * 90 * t) * cm.env(N, 0.001, 0.05) + cm.lp(rng.standard_normal(N), 0.4) * cm.env(N, 0.001, 0.02) * 0.6
    if kind == "clank":  # the meter set down on the curb: a metal clank
        y = cm.tone(523, 0.5, "bell", 0.5) + cm.tone(781, 0.5, "bell", 0.3)
        N = n(0.12)
        y[:N] += cm.lp(rng.standard_normal(N), 0.6) * cm.env(N, 0.001, 0.02)
        return y
    if kind == "coin":  # the nickel drops in: two bright clinks
        y = np.zeros(n(0.5))
        for at, f in ((0.0, 3200), (0.11, 2600)):
            c = cm.tone(f, 0.25, "bell", 0.7)
            i = n(at)
            y[i:i + len(c)] += c[: len(y) - i]
        return y
    if kind == "ratchet":  # the dial winds: a run of fast ticks
        y = np.zeros(n(0.6))
        for k in range(9):
            c = cm.sfx("tick") * 0.6
            i = n(k * 0.06)
            y[i:i + len(c)] += c[: max(0, len(y) - i)]
        return y
    if kind == "ding":
        return cm.tone(1318.5, 1.2, "bell", 0.8)
    return cm.sfx(kind)


def main(vdir, planp, outd):
    out = Path(outd)
    out.mkdir(parents=True, exist_ok=True)
    v, vsr = sf.read(f"{vdir}/voice.wav")
    v = v if v.ndim == 1 else v.mean(1)
    if vsr != SR:
        idx = np.arange(int(len(v) * SR / vsr)) * (vsr / SR)
        v = np.interp(idx, np.arange(len(v)), v)
    plan = json.loads(Path(planp).read_text())
    dur = plan["duration_s"]
    N = int(dur * SR)
    voice = np.zeros(N)
    voice[: min(N, len(v))] = v[:N]
    ev = plan["events"]
    sh = {s["id"]: s for s in plan["shots"]}
    win = int(0.05 * SR)
    act = np.convolve(np.abs(voice), np.ones(win) / win, "same")
    speech = act > 0.02
    v_rms = cm.rms(voice[speech]) if speech.any() else 0.05
    v_peak = float(np.max(np.abs(voice)))
    # ---- bed: ~14 dB under the speech, -3 dB duck, faded at the end
    b = bed(dur)
    b *= (v_rms * 10 ** (-14 / 20)) / cm.rms(b)
    duck = np.where(cm.lp(speech.astype(float), 0.0005) > 0.3, 10 ** (-3 / 20), 1.0)
    b *= duck
    fade = int(1.4 * SR)
    b[-fade:] *= np.linspace(1, 0, fade)
    # ---- SFX on visible events (time, kind)
    cues = [
        (sh["S02"]["t"] + 0.1, "horn"),
        (sh["S03"]["t"] + 0.05, "door"), (ev["spot"] - 0.1, "horn2"),
        (ev["pole"] - 0.3, "clank"), (ev["nickel"] + 0.05, "coin"),
        (ev["nickel"] + 0.3, "ratchet"), (ev["first"] + 0.2, "ding"),
    ]
    fx = np.zeros(N)
    for at, kind in cues:
        y = sfx(kind)
        pk = float(np.max(np.abs(y))) + 1e-9
        g = (v_peak * 10 ** (-8 / 20)) / pk
        w = int(0.1 * SR)
        loud = max(cm.rms(y[i:i + w] * g) for i in range(0, max(1, len(y) - w), w // 2))
        # the crash may sit a little hotter than the rule (the story's one big hit), never over the voice
        lim = -6
        if loud > v_rms * 10 ** (lim / 20):
            g *= (v_rms * 10 ** (lim / 20)) / loud
        i = max(0, int(at * SR))
        fx[i:i + len(y)] += (y * g)[: max(0, N - i)]
    mix = voice + b + fx
    sf.write(out / "voice.wav", voice, SR)
    sf.write(out / "bed.wav", b, SR)
    sf.write(out / "sfx.wav", fx, SR)
    sf.write(out / "premix.wav", mix / max(1.0, float(np.max(np.abs(mix)))), SR)
    m = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(out / "premix.wav"), "-af", "loudnorm=I=-14:TP=-1:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
    j = json.loads(m[m.rindex("{"): m.rindex("}") + 1])
    af = (f"loudnorm=I=-14:TP=-1:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}"
          f":measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(out / "premix.wav"), "-af", af, "-ar", str(SR), str(out / "mix.wav")], check=True)
    print(f"mix.wav {dur:.2f} s, {len(cues)} SFX cues ({len(cues) / dur * 20:.1f} per 20 s)")


if __name__ == "__main__":
    main(*sys.argv[1:4])
