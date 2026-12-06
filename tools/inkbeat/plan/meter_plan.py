"""Plan for "The first parking meter" (library test clip): shots and events anchored to the voice-over words.
    python3 plan/meter_plan.py vo/meter/timings.json src/videos/meter/plan.gen.ts
"""
import json
import re
import sys
from pathlib import Path

FPS = 30
LEAD = 2  # captions appear 2 frames before the word (applied by makeChunks in core/captions.tsx)

# ---- the story, by words ---------------------------------------------------------------------------------------
# A shot is a setup (a set, a mood, a lens). Inside it the beat rig moves the camera about once a second (SKILL.md
# section 1); change setups only where the picture must change (a new subject, a reaction, the payoff).
SHOTS = [
    ("S01", (1, "July", 1), "day", "street", "the date: a JULY 16 1935 banner over a 1930s main street"),
    ("S02", (1, "Downtown", 1), "day", "street", "overhead: the street jammed, cars bumper to bumper; OKLAHOMA CITY tag"),
    ("S03", (2, "Workers", 1), "day", "street", "a worker parks and walks off to the office; ALL DAY tag"),
    ("S04", (2, "shoppers", 1), "day", "street", "a shopper with a book, annoyed, a car crawls past looking for a spot"),
    ("S05", (3, "So", 1), "day", "street", "the newspaperman with his paper at the curb"),
    ("S06", (3, "puts", 1), "day", "street", "the meter rises at the curb: a coin clock on a pole"),
    ("S07", (4, "Drop", 1), "day", "street", "close: a nickel drops in, the needle swings; 5 CENTS tag"),
    ("S08", (4, "The", 1), "golden", "street", "pull back: a row of meters along the curb; FIRST PARKING METER tag"),
]
ACCENT = set()
TAGS = []
EVENTS = {"spot": (2, "spot", 1), "pole": (3, "pole", 1), "nickel": (4, "nickel", 1), "time": (4, "time", 1), "first": (4, "first", 1)}
MOVES = ["PUSH", "ORBIT_L", "PUSH", "DOLLY_R", "PULL", "ORBIT_R", "PUSH", "CRANE_UP", "PUSH", "DOLLY_L", "PULL", "TILT_UP"]


def beats_for(words, shots):
    """camera beats on words: one at most every ~0.85 s, sentence starts first, never a gap over ~1.3 s"""
    out = []
    for si, s in enumerate(shots):
        last = s["t"]
        k = si * 5
        ws = [w for w in words if s["t"] + 0.5 <= w["t"] < s["end"] - 0.35]
        prev_end = None
        for i, w in enumerate(ws):
            start = i == 0 or re.search(r"[.?!,]$", ws[i - 1]["w"]) is not None
            gap = w["t"] - last
            if (start and gap >= 0.7) or gap >= 0.85:
                mv = MOVES[k % len(MOVES)]
                k += 1
                out.append({"shot": s["id"], "t": round(max(s["t"] + 0.4, w["t"] - 0.2), 3), "move": mv, "word": w["w"]})
                last = w["t"]
        # fill any hold over 1.25 s (pauses, long words) with evenly spaced small moves
        ts = [s["t"]] + [b["t"] for b in out if b["shot"] == s["id"]] + [s["end"] - 0.3]
        for a, b in zip(ts, ts[1:]):
            m = int((b - a) / 0.85)
            if b - a > 1.1:
                for j in range(1, m):
                    mv = MOVES[k % len(MOVES)]
                    k += 1
                    out.append({"shot": s["id"], "t": round(a + j * (b - a) / m, 3), "move": mv, "word": ""})
    out.sort(key=lambda b: b["t"])
    return out


def norm(w):
    """the same normalization as core/captions.tsx: lowercase, keep letters, digits, ' and -"""
    return re.sub(r"[^a-z0-9'-]", "", w.lower())


def load(p):
    words = []
    for tr in json.loads(Path(p).read_text(encoding="utf8"))["turns"]:
        for w in tr["words"]:
            words.append({"turn": tr["turn"], "w": w["w"], "t": w["t"], "end": w["end"]})
    if not words:
        raise SystemExit(f"no words in {p}")
    return words


def find(words, turn, word, nth=1):
    k = 0
    for w in words:
        if w["turn"] == turn and norm(w["w"]) == norm(word):
            k += 1
            if k == nth:
                return w
    turns = sorted({w["turn"] for w in words})
    raise SystemExit(f"anchor not found: turn {turn} word {word!r} #{nth} (turns in this file: {turns}); "
                     "edit SHOTS / ACCENT / TAGS to words of your voice-over")


def chunk_count(words):
    """the same 1-2 word rule as makeChunks() in core/captions.tsx, for the report"""
    letters = lambda s: len(re.sub(r"[^a-z0-9]", "", s.lower()))
    i = n = 0
    while i < len(words):
        w = words[i]["w"]
        nx = words[i + 1]["w"] if i + 1 < len(words) else None
        two = nx is not None and not re.search(r"[.?!,]$", w) and letters(w) <= 4 and letters(nx) <= 5 \
            and letters(w) + letters(nx) <= 9
        i += 2 if two else 1
        n += 1
    return n


def main(p, out):
    out = Path(out)
    if not out.parent.is_dir():
        raise SystemExit(f"{out.parent} does not exist: run this from the project folder or pass the output path")
    words = load(p)
    total = words[-1]["end"] + 0.6
    shots = []
    for i, (sid, (tn, wd, nth), mood, setn, note) in enumerate(SHOTS):
        t0 = 0.0 if i == 0 else find(words, tn, wd, nth)["t"]
        shots.append({"id": sid, "t": round(t0, 3), "mood": mood, "set": setn, "note": note})
    for a, b in zip(shots, shots[1:] + [{"t": total}]):
        a["end"] = round(b["t"], 3)
        if a["end"] - a["t"] < 1.5:
            print(f"WARN {a['id']} is only {a['end'] - a['t']:.2f} s")
    for tn, wd in ACCENT:
        find(words, tn, wd)  # every accent word must exist
    accent_words = sorted({norm(wd) for _, wd in ACCENT})
    events = {k: round(find(words, *a)["t"], 3) for k, a in EVENTS.items()}
    events["end"] = round(words[-1]["end"], 3)
    beats = beats_for(words, shots)
    mins = total / 60
    print(f"beats {len(beats) + len(shots) - 1} ({(len(beats) + len(shots) - 1) / mins:.1f}/min incl. setup changes), hard cuts 0")
    gaps = sorted(((b["t"] - a["t"], a["t"]) for a, b in zip(beats, beats[1:])), reverse=True)[:3]
    print("longest holds:", [(round(g, 2), t) for g, t in gaps])
    tags = [{"text": tx, "t": round(find(words, tn, wd)["t"], 3), "note": nt} for tn, wd, tx, nt in TAGS]
    print(f"{len(shots)} shots, {chunk_count(words)} caption chunks, {len(accent_words)} accent words, "
          f"{len(tags)} tags, {total:.2f} s")
    if len(accent_words) > max(1, total / 4):
        print("WARN too many accents: about one per sentence")
    if len(tags) > max(1, total / 15 + 1):
        print("WARN too many tags: about one per 15 s, key facts only")
    rows = [[w["w"], round(w["t"], 3), round(w["end"], 3)] for w in words]
    out.write_text(
        "// generated by plan/plan_src.py; do not edit\n"
        f"export const FPS = {FPS};\nexport const DURATION = {round(total * FPS)};\n"
        f"export const SHOTS = {json.dumps(shots)} as const;\n"
        "/** [text, onset s, end s] for makeChunks() in core/captions.tsx */\n"
        f"export const WORDS = {json.dumps(rows)} as const;\n"
        f"export const ACCENT_WORDS = {json.dumps(accent_words)} as const;\n"
        f"export const TAGS = {json.dumps(tags)} as const;\n"
        f"export const EVENTS = {json.dumps(events)} as const;\n"
        f"export const BEATS = {json.dumps(beats)} as const;\n", encoding="utf8")
    plan = out.parent.parent / "plan.json" if out.parent.name == "src" else out.with_suffix(".json")
    plan.write_text(json.dumps({"fps": FPS, "duration_s": round(total, 3), "shots": shots,
                                "accent_words": accent_words, "tags": tags, "events": events, "beats": beats}, indent=1), encoding="utf8")
    print("wrote", out, "and", plan)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "vo/timings.json", sys.argv[2] if len(sys.argv) > 2 else "src/plan.gen.ts")
