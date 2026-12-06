"""Plan for "The Ben Franklin effect" (a two-character dialogue Short), from plan_src.py: setups, events and beats
anchored to WORDS of the voice-over (vo/franklin), never to seconds. Re-run after every VO change.

    python3 plan/franklin_plan.py vo/franklin src/videos/franklin/plan.gen.ts

Dialogue extras over plan_src.py: every word carries its turn's SPEAKER (MAYA / THEO) so each character's mouth
moves only on its own words (talkMouth), caption punctuation comes from the script (dialogue.txt), and each setup
names its transition in (cam = camera move inside the office, whip = whip pan + whoosh, dissolve = flashback/time).
"""
import difflib, json, re, sys
from pathlib import Path

FPS = 30
# id, anchor (turn, word, nth), mood, set, transition in, what is on screen (the picture follows the words)
SHOTS = [
    ("S01", (1, "Okay", 1), "day", "office", "cut", "Maya reaches for Theo's labelled stapler; Theo guards it"),
    ("S02", (2, "Because", 1), "day", "office", "cam", "Maya shows her broken stapler, spring sprung"),
    ("S03", (2, "and", 1), "day", "office", "cam", "'not enemies': Maya's open-palm shrug, Theo squints"),
    ("S04", (3, "You", 1), "day", "parking", "whip", "Maya's little car parked in the THEO spot; tally marks"),
    ("S05", (4, "Twice", 1), "day", "office", "whip", "Maya corrects him, palm out for the stapler"),
    ("S06", (5, "Fine", 1), "day", "office", "cam", "Theo hands the stapler over"),
    ("S07", (6, "Morning", 1), "sunny", "office", "whip", "next day (TUE on the calendar): Maya waves with a mug"),
    ("S08", (7, "Again", 1), "sunny", "office", "cam", "Theo slumps and hands over his charger"),
    ("S09", (8, "Last", 1), "cloudy", "office", "whip", "day 3 (WED): Maya holds up her laptop with slides"),
    ("S10", (8, "You're", 1), "cloudy", "office", "cam", "flattery: Maya points at Theo, Theo blushes"),
    ("S11", (9, "I", 1), "cloudy", "office", "cam", "Theo, smug, pulls up a chair; Maya sits by him"),
    ("S12", (10, "Wait", 1), "golden", "office", "dissolve", "hours later, both laughing at his desk; Theo stops"),
    ("S13", (11, "Because", 1), "golden", "office", "cam", "Maya at the whiteboard writes FAVOR"),
    ("S14", (11, "so", 1), "golden", "office", "cam", "an arrow and a ?: the brain looks for a reason"),
    ("S15", (11, "And", 1), "golden", "office", "cam", "she writes LIKE + a heart; Theo stares"),
    ("S16", (12, "That's", 1), "golden", "office", "cam", "Theo points, outraged (punch-in)"),
    ("S17", (13, "That's", 1), "lamp", "colonial", "dissolve", "flashback: Ben Franklin by candlelight"),
    ("S18", (13, "He", 1), "lamp", "colonial", "cam", "his rival glares across the Assembly table"),
    ("S19", (13, "so", 1), "lamp", "colonial", "cam", "Franklin asks; the rival hands him a RARE BOOK"),
    ("S20", (13, "A", 2), "lamp", "colonial", "cam", "a week later: the book back with a THANK YOU note"),
    ("S21", (13, "They", 1), "lamp", "colonial", "cam", "friends for life: both laughing"),
    ("S22", (14, "That's", 1), "golden", "office", "dissolve", "back in the office: Theo, arms crossed"),
    ("S23", (15, "In", 1), "cold", "lab", "dissolve", "1969: two psychologists at a chalkboard"),
    ("S24", (15, "People", 1), "cold", "lab", "cam", "a student hands the prize money back; stars rise"),
    ("S25", (16, "So", 1), "golden", "office", "dissolve", "Theo holds the stapler up: TRAP?"),
    ("S26", (17, "The", 1), "golden", "office", "cam", "Maya: TEST; a gold star on his monitor"),
    ("S27", (18, "Hey", 1), "golden", "office", "cam", "Theo leans in, eyeing Maya's pen"),
    ("S28", (19, "Oh", 1), "golden", "office", "cam", "Maya realises; push in"),
]
EVENTS = {
    "three": (3, "three", 1), "bring": (5, "bring", 1), "charger": (6, "charger", 1), "fine2": (7, "fine", 1),
    "slides": (8, "slides", 1), "chair": (9, "Pull", 1), "favor": (11, "favor", 1), "reason": (11, "reason", 1),
    "like": (11, "like", 1), "rival": (13, "rival", 1), "books": (13, "books", 1), "week": (13, "week", 1),
    "note": (13, "note", 1), "friends": (13, "friends", 1), "tested": (15, "tested", 1), "favor2": (15, "favor", 1),
    "more": (15, "more", 1), "didnt": (15, "didn't", 1), "trap": (16, "trap", 1), "test": (17, "test", 1),
    "passed": (17, "passed", 1), "pen": (18, "pen", 1), "doing": (19, "doing", 1),
}
MOVES = ["PUSH", "ORBIT_L", "PUSH", "DOLLY_R", "PULL", "ORBIT_R", "PUSH", "CRANE_UP", "PUSH", "DOLLY_L", "PULL", "TILT_UP"]
norm = lambda w: re.sub(r"[^a-z0-9'-]", "", w.lower())


def load(vo):
    vo = Path(vo)
    turns = json.loads((vo / "timings.json").read_text())["turns"]
    chunks = json.loads((vo / "chunks.json").read_text())
    lines = [l.split(":", 1)[1].strip() for l in (vo / "dialogue.txt").read_text().splitlines() if l.strip()]
    assert len(turns) == len(chunks) == len(lines), (len(turns), len(chunks), len(lines))
    words, spans = [], []
    for tr, ch, line in zip(turns, chunks, lines):
        ws = tr["words"]
        # caption text and punctuation from the script where the words match (whisper adds its own commas)
        sw = line.split()
        sm = difflib.SequenceMatcher(None, [norm(w["w"]) for w in ws], [norm(w) for w in sw])
        for op, a0, a1, b0, b1 in sm.get_opcodes():
            if op == "equal":
                for k in range(a1 - a0):
                    ws[a0 + k]["w"] = sw[b0 + k]
        for w in ws:
            words.append({"turn": tr["turn"], "spk": ch["speaker"], "w": w["w"], "t": w["t"], "end": w["end"]})
        spans.append({"turn": tr["turn"], "spk": ch["speaker"], "t": ws[0]["t"], "end": ws[-1]["end"]})
    return words, spans


def find(words, turn, word, nth=1):
    k = 0
    for w in words:
        if w["turn"] == turn and norm(w["w"]) == norm(word):
            k += 1
            if k == nth:
                return w
    raise SystemExit(f"anchor not found: turn {turn} {word!r} #{nth}")


def beats_for(words, shots):
    out = []
    for si, s in enumerate(shots):
        last, k = s["t"], si * 5
        ws = [w for w in words if s["t"] + 0.5 <= w["t"] < s["end"] - 0.35]
        for i, w in enumerate(ws):
            start = i == 0 or re.search(r"[.?!,]$", ws[i - 1]["w"]) is not None
            gap = w["t"] - last
            if (start and gap >= 0.7) or gap >= 0.85:
                out.append({"shot": s["id"], "t": round(max(s["t"] + 0.4, w["t"] - 0.2), 3), "move": MOVES[k % len(MOVES)], "word": w["w"]})
                k += 1
                last = w["t"]
        ts = [s["t"]] + [b["t"] for b in out if b["shot"] == s["id"]] + [s["end"] - 0.3]
        for a, b in zip(ts, ts[1:]):
            m = int((b - a) / 0.85)
            if b - a > 1.1:
                for j in range(1, m):
                    out.append({"shot": s["id"], "t": round(a + j * (b - a) / m, 3), "move": MOVES[k % len(MOVES)], "word": ""})
                    k += 1
    return sorted(out, key=lambda b: b["t"])


def main(vo, out):
    out = Path(out)
    words, spans = load(vo)
    total = words[-1]["end"] + 0.7
    shots = []
    for i, (sid, (tn, wd, nth), mood, setn, tr, note) in enumerate(SHOTS):
        t0 = 0.0 if i == 0 else find(words, tn, wd, nth)["t"]
        shots.append({"id": sid, "t": round(max(0, t0 - 0.05), 3), "mood": mood, "set": setn, "tr": tr, "note": note})
    for a, b in zip(shots, shots[1:] + [{"t": total}]):
        a["end"] = round(b["t"], 3)
        if a["end"] - a["t"] < 1.0:
            print(f"WARN {a['id']} is only {a['end'] - a['t']:.2f} s")
    events = {k: round(find(words, *a)["t"], 3) for k, a in EVENTS.items()}
    events["end"] = round(words[-1]["end"], 3)
    beats = beats_for(words, shots)
    n = len(beats) + len(shots) - 1
    print(f"beats {n} ({n / (total / 60):.1f}/min incl. setup changes), {len(shots)} setups, {total:.2f} s")
    print("transitions:", {k: sum(1 for s in shots if s["tr"] == k) for k in ("cam", "whip", "dissolve")})
    rows = [[w["w"], round(w["t"], 3), round(w["end"], 3)] for w in words]
    talk = {sp: [[w["w"], round(w["t"], 3), round(w["end"], 3)] for w in words if w["spk"] == sp] for sp in ("MAYA", "THEO")}
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(
        "// generated by plan/franklin_plan.py; do not edit\n"
        f"export const FPS = {FPS};\nexport const DURATION = {round(total * FPS)};\n"
        f"export const SHOTS = {json.dumps(shots)} as const;\n"
        f"export const WORDS = {json.dumps(rows)} as const;\n"
        "/** each speaker's own words [text, onset, end]: drives that character's mouth and talk gestures */\n"
        f"export const TALK = {json.dumps(talk)} as const;\n"
        f"export const SPANS = {json.dumps(spans)} as const;\n"
        f"export const EVENTS = {json.dumps(events)} as const;\n"
        f"export const BEATS = {json.dumps(beats)} as const;\n")
    (out.parent / "plan.gen.json").write_text(json.dumps({"duration_s": round(total, 3), "shots": shots, "events": events, "beats": beats, "spans": spans}, indent=1))
    print("wrote", out)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
