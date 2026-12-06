"""Sound for "The Ben Franklin effect": an original light office-comedy music bed (synthesized here, no samples) kept well
under the dialogue (~18 dB under the speech RMS, a further -4 dB duck while anyone speaks), transition SFX on every whip
and dissolve, story SFX on exact words (plan.gen.json), each leveled against the voice, then a two-pass loudnorm to
-14 LUFS / -1 dBTP. SFX files come from the private vault's sfxv2/ (licensed: never commit them to the public repo).
Usage: python3 audio/franklin_mix.py vo/franklin src/videos/franklin/plan.gen.json out/franklin/audio <sfxv2 dir>
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np
import soundfile as sf

sys.path.insert(0, str(Path(__file__).parent))
from calendar_mix import SR, env, lp, noise, rms, sfx as synth, tone  # noqa: E402

BED_UNDER = 18  # dB under the speech RMS
DUCK = -4       # dB while anyone speaks


def load(path):
    """decode any audio file to mono float at SR"""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    y = np.frombuffer(raw, np.float32).astype(np.float64)
    nz = np.where(np.abs(y) > 0.005)[0]
    return y[nz[0]:] if len(nz) else y


def bed(dur, bpm=112):
    """a light, sneaky office groove in F major, 4/4: pizzicato bass on 1 and 3, staccato chord plucks on the
    offbeats, a bell motif every other bar, a soft pad; deterministic"""
    out = np.zeros(int((dur + 3) * SR))
    beat = 60 / bpm
    F = 174.61
    semis = lambda n: F * 2 ** (n / 12)
    prog = [(0, [4, 7, 12]), (-3, [0, 4, 9]), (-7, [2, 5, 9]), (-5, [2, 7, 11])]  # F, Dm, Bb, C (offsets from F)
    motif = [12, 14, 16, 19, 16, 14, 12, 9]

    def put(y, at):
        i = int(at * SR)
        if i < len(out):
            out[i:i + len(y)] += y[: len(out) - i]

    t, bar = 0.0, 0
    while t < dur:
        root, ch = prog[bar % 4]
        put(tone(semis(root - 12), 0.45, "pluck", 0.55), t)
        put(tone(semis(root - 12 + 7), 0.4, "pluck", 0.4), t + 2 * beat)
        for k in (0.5, 1.5, 2.5, 3.5):
            for c in ch:
                put(tone(semis(root + c), 0.18, "pluck", 0.12), t + k * beat)
        put(tone(semis(root), 4 * beat, "pad", 0.05), t)
        if bar % 2 == 1:
            for j, m in enumerate(motif[(bar // 2) % 2 * 4:(bar // 2) % 2 * 4 + 4]):
                put(tone(semis(m), 0.5, "bell", 0.1), t + j * beat * 0.5 + 2 * beat)
        t += 4 * beat
        bar += 1
    return out[: int(dur * SR)]


def scribble(n_s=0.45):
    """a marker squeaking on a whiteboard: band-limited noise bursts"""
    n = int(n_s * SR)
    tt = np.arange(n) / SR
    y = (noise(n) - lp(noise(n), 0.05)) * (0.5 + 0.5 * np.sin(2 * np.pi * 9 * tt) ** 2)
    return lp(y, 0.6) * np.minimum(1, tt / 0.02) * np.minimum(1, (n_s - tt) / 0.05)


def main(vdir, planp, outd, sfxd):
    out = Path(outd)
    out.mkdir(parents=True, exist_ok=True)
    S = Path(sfxd)
    lib = {
        "whoosh": load(S / "fast-whoosh.mp3"), "swish": load(S / "fast-swish.mp3"),
        "wide": load(next(S.glob("ES_Designed, Swoosh, Wide*"))), "shimmer": load(S / "generated/light-leak-shimmer.wav"),
        "rglass": load(next(S.glob("ES_Cinematic Reverse Glass*"))), "impact": load(S / "generated/shake-impact.wav"),
        "pop": load(S / "pop_7e9Is8L.mp3"), "pops": load(next(S.glob("ES_Pops x6*"))), "flip": load(S / "newspaper-flip.mp3"),
        "click": load(S / "mouse-click-sound.mp3"), "keys": load(S / "keyboard-click.mp3"), "rding": load(S / "reverse-ding.mp3"),
        "tick": load(next(S.glob("Sampletraxx*"))),
    }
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
    v_rms = rms(voice[speech])
    v_peak = float(np.max(np.abs(voice)))

    # ---- music bed, well under the dialogue
    b = bed(dur)
    b *= (v_rms * 10 ** (-BED_UNDER / 20)) / rms(b)
    talking = np.convolve(speech.astype(float), np.ones(int(0.25 * SR)) / int(0.25 * SR), "same") > 0.05
    g = np.where(talking, 10 ** (DUCK / 20), 1.0)
    g = np.convolve(g, np.ones(int(0.12 * SR)) / int(0.12 * SR), "same")  # smooth the duck (no pumping clicks)
    b *= g
    fi, fo = int(0.6 * SR), int(1.5 * SR)
    b[:fi] *= np.linspace(0, 1, fi)
    b[-fo:] *= np.linspace(1, 0, fo)

    # ---- cues: (time, sound, level dB relative to the leveling rule; 0 = the rule's maximum)
    cues = []
    # transitions: a whoosh into every whip (alternating sounds), a shimmer/swoosh on every dissolve
    whips = [s for s in plan["shots"] if s["tr"] == "whip"]
    for k, s in enumerate(whips):
        cues.append((s["t"] - 0.2, "whoosh" if k % 2 == 0 else "swish", -1))
    cues += [
        (sh["S12"]["t"] - 0.15, "wide", -3), (sh["S12"]["t"] + 0.05, "tick", -9),       # hours later
        (sh["S17"]["t"] - 0.35, "rglass", -3), (sh["S17"]["t"] + 0.05, "shimmer", -4),  # into the flashback
        (sh["S22"]["t"] - 0.15, "wide", -3),                                            # back to the office
        (sh["S23"]["t"] - 0.1, "shimmer", -4),                                          # into 1969
        (sh["S25"]["t"] - 0.15, "wide", -3),                                            # back again
    ]
    # story SFX on the words
    cues += [
        (sh["S02"]["t"] + 0.3, "pop", -4),                                    # the broken stapler springs open
        (ev["three"], "pop", -6), (ev["three"] + 0.22, "pop", -6), (ev["three"] + 0.44, "pop", -6),  # tally marks
        (ev["bring"] - 0.1, "click", -6),                                     # stapler handed over
        (sh["S07"]["t"] + 0.05, "flip", -7), (sh["S09"]["t"] + 0.05, "flip", -7),  # calendar day changes
        (ev["fine2"] + 0.4, "click", -6),                                     # charger
        (sh["S09"]["t"] + 0.5, "keys", -9),                                   # laptop
        (ev["chair"] + 0.1, "swish", -8),                                     # chair rolls in
        (ev["favor"] - 0.1, "scribble", -6), (ev["reason"] - 0.1, "scribble", -6), (ev["like"] - 0.1, "scribble", -6),
        (sh["S16"]["t"] + 0.05, "impact", -4),                                # the outrage punch-in
        (ev["books"], "flip", -5), (ev["week"], "flip", -5), (ev["note"], "flip", -7),
        (ev["friends"], "chime", -7),
        (ev["favor2"] + 0.2, "flip", -7), (ev["more"], "pops", -6),           # money handed back, stars rise
        (ev["trap"], "boing", -6), (ev["passed"], "chime", -6),
        (sh["S28"]["t"] + 0.05, "impact", -6), (ev["doing"] + 0.4, "rding", -5),
    ]
    fx = np.zeros(N)
    for at, kind, db in cues:
        y = lib[kind] if kind in lib else scribble() if kind == "scribble" else synth(kind)
        y = y[: int(2.5 * SR)]
        pk = float(np.max(np.abs(y))) + 1e-9
        gg = (v_peak * 10 ** (-8 / 20)) / pk  # peak ~8 dB under the voice peak
        w = int(0.1 * SR)
        loud = max(rms(y[i:i + w] * gg) for i in range(0, max(1, len(y) - w), w // 2))
        if loud > v_rms * 10 ** (-6 / 20):  # loudest 100 ms >= 6 dB under the speech RMS
            gg *= (v_rms * 10 ** (-6 / 20)) / loud
        gg *= 10 ** (db / 20)
        i = max(0, int(at * SR))
        fx[i:i + len(y)] += (y * gg)[: max(0, N - i)]
    mix = voice + b + fx
    for name, x in (("voice", voice), ("bed", b), ("sfx", fx)):
        sf.write(out / f"{name}.wav", x, SR)
    sf.write(out / "premix.wav", mix / max(1.0, float(np.max(np.abs(mix)))), SR)
    m = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(out / "premix.wav"), "-af", "loudnorm=I=-14:TP=-1:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
    j = json.loads(m[m.rindex("{"): m.rindex("}") + 1])
    af = (f"loudnorm=I=-14:TP=-1:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}"
          f":measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(out / "premix.wav"), "-af", af, "-ar", str(SR), str(out / "mix.wav")], check=True)
    sp = speech
    print(f"mix.wav {dur:.2f} s, {len(cues)} cues; bed under speech: {20 * np.log10(rms(b[sp]) / v_rms):.1f} dB, "
          f"bed in pauses: {20 * np.log10(rms(b[~sp]) / v_rms):.1f} dB (vs speech RMS)")


if __name__ == "__main__":
    main(*sys.argv[1:5])
