// "The Ben Franklin effect": a 1080x1920 two-character dialogue Short. Every setup, beat and event time comes from
// plan.gen.ts (plan/franklin_plan.py, anchored to the voice-over words). Talking is driven by each speaker's OWN words
// (TALK.MAYA / TALK.THEO): the mouth flaps only on that character's words, the head nods on stressed words and the
// hands move gently while they speak; the listener keeps a closed reacting mouth and looks at the speaker.
// Transitions: "cam" = a camera move inside a set, "whip" = a whip pan (pair: whoosh), "dissolve" = place/time change.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { EXPR, GESTURE, talkMouth } from "../../inkbeat/anim/acting";
import { Character3D, headOf } from "../../inkbeat/char/Character3D";
import type { CharacterSpec, FaceState, Pose } from "../../inkbeat/char/Character3D";
import { CLOTH, ELDER_BUILD, HAIR, SKIN } from "../../inkbeat/char/family";
import { Captions, makeChunks } from "../../inkbeat/core/captions";
import type { Word } from "../../inkbeat/core/captions";
import { CastLight } from "../../inkbeat/core/castLight";
import { subFrame, useFonts } from "../../inkbeat/core/frame";
import { handWorld } from "../../inkbeat/core/ik";
import { cylG, M } from "../../inkbeat/core/kit";
import { moodOf } from "../../inkbeat/core/moods";
import { aim, poseAt, withShake } from "../../inkbeat/core/rig";
import type { Beat, BeatPrm, Cam } from "../../inkbeat/core/rig";
import { View } from "../../inkbeat/core/View";
import type { V3 } from "../../inkbeat/types";
import { BEATS, DURATION, EVENTS, SHOTS, SPANS, TALK, WORDS } from "./plan.gen";
import { Book, Colonial, deskPt, GoldStar, Lab, Laptop, Note, Office, Parking, Stapler, THEO_DESK } from "./props";

export const FRANKLIN_FRAMES = DURATION;
const E = EVENTS;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ramp = (t: number, a: number, d = 0.3) => clamp((t - a) / d);
const smooth = (u: number) => u * u * (3 - 2 * u);
const mixV = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
const XF = 0.4; // dissolve length (s)
const WHIP = 0.16; // whip half-length (s)

// ------------------------------------------------------------------ cast (one family)
const THEO: CharacterSpec = {
  height: 1.76,
  build: { torso: "block", torsoWidth: 1.0 },
  look: { skin: SKIN.light, outfit: "vest", colors: { top: CLOTH.cobalt, inner: CLOTH.cream, bottom: CLOTH.charcoal, shoes: CLOTH.chestnut, accent: CLOTH.brass }, hair: "crop", hairColor: HAIR.espresso, glasses: true, face: { nose: "button", blush: 0.2, brow: 1.25, eyeColor: "#3a2a1a" }, seed: 31 },
};
const MAYA: CharacterSpec = {
  height: 1.66,
  build: { torso: "barrel", torsoWidth: 0.95 },
  look: { skin: SKIN.tan, outfit: "sweater", colors: { top: CLOTH.mustard, inner: CLOTH.cream, bottom: CLOTH.denim, shoes: CLOTH.brick, accent: CLOTH.rose }, hair: "bob", hairColor: HAIR.black, face: { nose: "button", blush: 0.4, lash: true, brow: 1.05, eyeColor: "#2a1d1a" }, seed: 32 },
};
const FRANKLIN: CharacterSpec = {
  height: 1.68,
  build: ELDER_BUILD,
  look: { skin: SKIN.fair, outfit: "jacket", colors: { top: CLOTH.chestnut, inner: CLOTH.cream, bottom: CLOTH.cocoa, shoes: "#2a1e18", accent: CLOTH.brass }, hair: "sides", hairColor: HAIR.snow, glasses: true, face: { nose: "button", blush: 0.35, lines: true, brow: 1.2, eyeColor: "#4a5a6a" }, seed: 33 },
};
const RIVAL: CharacterSpec = {
  height: 1.8,
  build: { torso: "block", torsoWidth: 1.05 },
  look: { skin: SKIN.light, outfit: "jacket", colors: { top: CLOTH.graphite, inner: CLOTH.cream, bottom: CLOTH.graphite, shoes: "#1e1a18", accent: CLOTH.brass }, hair: "swoop", hairColor: HAIR.silver, face: { nose: "hook", blush: 0.15, brow: 1.45, eyeColor: "#3a3a4a" }, seed: 34 },
};
const RESEARCHER: CharacterSpec = {
  height: 1.75,
  build: { torso: "block", torsoWidth: 0.98 },
  look: { skin: SKIN.medium, outfit: "jacket", colors: { top: "#f4f4f2", inner: CLOTH.sage, bottom: CLOTH.khaki, shoes: CLOTH.chestnut, accent: CLOTH.cream }, hair: "crop", hairColor: HAIR.black, glasses: true, face: { nose: "hook", blush: 0.2, brow: 1.15 }, seed: 35 },
};
const PSYCH2: CharacterSpec = {
  height: 1.72,
  build: { torso: "pear", torsoWidth: 1.02 },
  look: { skin: SKIN.fair, outfit: "vest", colors: { top: CLOTH.khaki, inner: CLOTH.cream, bottom: CLOTH.cocoa, shoes: CLOTH.oxblood, accent: CLOTH.brass }, hair: "sides", hairColor: HAIR.auburn, mustache: true, face: { nose: "button", blush: 0.25, brow: 1.2 }, seed: 37 },
};
const STUDENT: CharacterSpec = {
  height: 1.7,
  build: { torso: "barrel", torsoWidth: 0.95 },
  look: { skin: SKIN.brown, outfit: "sweater", colors: { top: CLOTH.rose, inner: CLOTH.cream, bottom: CLOTH.denim, shoes: CLOTH.brick, accent: CLOTH.mustard }, hair: "curly", hairColor: HAIR.honey, face: { nose: "button", blush: 0.4, brow: 1.1 }, seed: 36 },
};

// ------------------------------------------------------------------ places (two characters ~1 m apart, staggered in depth: a vertical frame holds both)
const THEO_P: V3 = [1.7, 0, -0.75];
const THEO_Y = -1.0; // faces Maya and, 3/4, the lens
const MAYA_P: V3 = [0.85, 0, -0.2];
const MAYA_Y = 1.1;
const MAYA_B: V3 = [0.4, 0, -2.95]; // beside the whiteboard
const thH = headOf(THEO_P, THEO.height, THEO.build);
const mH = headOf(MAYA_P, MAYA.height, MAYA.build);
const mBH = headOf(MAYA_B, MAYA.height, MAYA.build);
const STAPLER_DESK: V3 = deskPt(THEO_DESK, [0.48, 1.045, 0.05]);
const CHARGER_DESK: V3 = deskPt(THEO_DESK, [-0.45, 1.045, -0.05]);
const CHAIR_A: V3 = [3.1, 0, -2.3];
const CHAIR_B: V3 = [0.2, 0, -0.85];
const FR_P: V3 = [-0.55, 0, -0.35];
const FR_Y = 0.8;
const RV_P: V3 = [0.55, 0, -0.5];
const RV_Y = -0.8;
const frH = headOf(FR_P, FRANKLIN.height, FRANKLIN.build);
const rvH = headOf(RV_P, RIVAL.height, RIVAL.build);
const RS_A: V3 = [-0.8, 0, -2.3];
const P2_A: V3 = [0.25, 0, -2.3];
const RS_B: V3 = [0.6, 0, -0.5];
const ST_B: V3 = [-0.45, 0, -0.4];
const rsAH = headOf(RS_A, RESEARCHER.height, RESEARCHER.build);
const p2AH = headOf(P2_A, PSYCH2.height, PSYCH2.build);
const rsBH = headOf(RS_B, RESEARCHER.height, RESEARCHER.build);
const stBH = headOf(ST_B, STUDENT.height, STUDENT.build);
const mid = (a: V3, b: V3, dy = 0): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + dy, (a[2] + b[2]) / 2];
const M2 = mid(thH, mH, -0.15);
const FR2 = mid(frH, rvH, -0.15);
const LB2 = mid(rsBH, stBH, -0.15);
const down = (h: V3, d: number): V3 => [h[0], h[1] - d, h[2]];
/** a lens `dist` from the target, `deg` around it (0 = straight in front, + = toward +x), `dh` above it */
const from = (tg: V3, deg: number, dist: number, dh = 0): V3 => [tg[0] + Math.sin((deg * Math.PI) / 180) * dist, tg[1] + dh, tg[2] + Math.cos((deg * Math.PI) / 180) * dist];
const CU = (h: V3, deg: number): Cam => aim(from(h, deg, 3.0, -0.1), down(h, 0.12), 34, 0.36);
const MED = (h: V3, deg: number): Cam => aim(from(h, deg, 2.6, -0.1), down(h, 0.3), 38, 0.33);
const TWO = (tg: V3, deg: number, dist = 4.0, dh = 0.15, fov = 42): Cam => aim(from(tg, deg, dist, dh), tg, fov, 0.42);

/** the base lens and depth-of-field focus of each setup */
const SETUP: Record<string, { cam: Cam; focus: V3; blur: number }> = {
  S01: { cam: TWO(M2, -12, 3.8), focus: thH, blur: 1.0 },
  S02: { cam: MED(mH, 28), focus: mH, blur: 1.4 },
  S03: { cam: TWO(M2, 8), focus: M2, blur: 1.0 },
  S04: { cam: aim([1.9, 2.1, 4.9], [0.0, 1.3, -2.6], 44, 0.45), focus: [0.05, 1.0, -1.6], blur: 1.0 },
  S05: { cam: MED(mH, 42), focus: mH, blur: 1.4 },
  S06: { cam: TWO(M2, -8, 3.6, -0.1), focus: M2, blur: 1.0 },
  S07: { cam: TWO([M2[0], M2[1] + 0.15, M2[2]], -22, 4.2, 0.25, 44), focus: mH, blur: 0.9 },
  S08: { cam: CU(thH, 15), focus: thH, blur: 1.6 },
  S09: { cam: MED(mH, 35), focus: mH, blur: 1.4 },
  S10: { cam: TWO(M2, 16, 3.6), focus: M2, blur: 1.0 },
  S11: { cam: TWO([1.0, 1.2, -0.7], 0, 4.6, 0.4, 46), focus: thH, blur: 0.9 },
  S12: { cam: TWO(M2, 30, 3.8), focus: M2, blur: 1.0 },
  S13: { cam: aim([0.0, 1.7, 1.7], [-0.3, 1.6, -3.1], 48, 0.42), focus: mBH, blur: 1.0 },
  S14: { cam: aim([-0.4, 1.85, 0.6], [-0.55, 1.8, -3.4], 42, 0.45), focus: [-0.6, 1.85, -3.4], blur: 1.4 },
  S15: { cam: aim([0.55, 1.65, 1.4], [-0.1, 1.65, -3.1], 46, 0.42), focus: mBH, blur: 1.0 },
  S16: { cam: CU(thH, 12), focus: thH, blur: 1.6 },
  S17: { cam: CU(frH, 25), focus: frH, blur: 1.6 },
  S18: { cam: CU(rvH, -25), focus: rvH, blur: 1.6 },
  S19: { cam: TWO(FR2, 0, 3.8), focus: FR2, blur: 1.0 },
  S20: { cam: TWO(FR2, -20, 3.4), focus: frH, blur: 1.1 },
  S21: { cam: TWO(FR2, 6, 4.2, 0.25), focus: FR2, blur: 0.9 },
  S22: { cam: CU(thH, 18), focus: thH, blur: 1.6 },
  S23: { cam: TWO(mid(rsAH, p2AH, -0.1), 0, 3.9, 0.1, 44), focus: rsAH, blur: 1.0 },
  S24: { cam: TWO(LB2, 0, 3.8), focus: LB2, blur: 1.0 },
  S25: { cam: MED(thH, -35), focus: thH, blur: 1.4 },
  S26: { cam: TWO(M2, -15, 3.8, 0.2), focus: mH, blur: 1.0 },
  S27: { cam: TWO(M2, 20, 3.6), focus: thH, blur: 1.0 },
  S28: { cam: CU(mH, 30), focus: mH, blur: 1.6 },
};

const PRM: Record<string, BeatPrm> = {
  PUSH: { frac: 0.1 }, PULL: { frac: -0.09 }, ORBIT_L: { deg: 10 }, ORBIT_R: { deg: 10 }, DOLLY_L: { side: 0.3 }, DOLLY_R: { side: 0.3 },
  CRANE_UP: { up: 0.25, tilt: 0.5 }, TILT_UP: { deg: 5 },
};
type Shot = (typeof SHOTS)[number];
const yawOff = (c: Cam, deg: number): Cam => {
  const v: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const a = (deg * Math.PI) / 180;
  return { ...c, look: [c.pos[0] + v[0] * Math.cos(a) + v[2] * Math.sin(a), c.look[1], c.pos[2] - v[0] * Math.sin(a) + v[2] * Math.cos(a)] };
};
const eIn = (u: number) => u * u * u;
const eOut = (u: number) => 1 - Math.pow(1 - u, 3);

const baseCam = (i: number, t: number): { cam: Cam; shake: number } => {
  const s = SHOTS[i];
  const base = SETUP[s.id];
  const own = BEATS.filter((b) => b.shot === s.id);
  const beats: Beat[] = own.map((b) => ({ t: b.t, move: b.move, dur: 0.63, word: b.word }));
  const prms: BeatPrm[] = own.map((b) => PRM[b.move] ?? {});
  if (s.id === "S16" || s.id === "S28") {
    // the comic punch-in on the outrage / the realisation, with a little shake
    beats.unshift({ t: s.t + 0.05, move: "PUNCH", dur: 0.25 });
    prms.unshift({ frac: 0.16 });
  }
  if (i > 0 && s.tr === "cam") {
    const from = baseCam(i - 1, s.t).cam;
    beats.unshift({ t: s.t, move: "TO", dur: 0.7 });
    prms.unshift({ to: base.cam, dur: 0.7 });
    const p = poseAt(from, beats, s.t, t, prms);
    return { cam: withShake(p, p.shake), shake: p.shake };
  }
  const p = poseAt(base.cam, beats, s.t, t, prms);
  const sh = s.id === "S16" ? Math.max(p.shake, 1.2 * (1 - ramp(t, s.t + 0.1, 0.35))) : p.shake;
  return { cam: withShake(p, sh), shake: sh };
};
/** the camera of setup i at t, with the whip pans into and out of it */
const camAt = (i: number, t: number): Cam => {
  let c = baseCam(i, t).cam;
  const s = SHOTS[i];
  const nx = SHOTS[i + 1];
  if (nx && nx.tr === "whip" && t > nx.t - WHIP) c = yawOff(c, -35 * eIn(clamp((t - (nx.t - WHIP)) / WHIP)));
  if (s.tr === "whip" && t < s.t + WHIP) c = yawOff(c, 35 * (1 - eOut(clamp((t - s.t) / WHIP))));
  return c;
};

// ------------------------------------------------------------------ talking
type Spk = "MAYA" | "THEO";
const speaking = (spk: Spk, t: number) => SPANS.some((s) => s.spk === spk && t >= s.t - 0.05 && t < s.end + 0.1);
/** head nods on stressed (longer) words: a 0.35 s dip after each onset, deterministic */
const nodOf = (spk: Spk, t: number) => {
  let n = 0;
  for (const [w, a] of TALK[spk]) {
    const d = t - a;
    if (d >= 0 && d < 0.35 && w.replace(/[^a-zA-Z]/g, "").length >= 4) n = Math.max(n, Math.sin((Math.PI * d) / 0.35));
  }
  return n * 6;
};
type Act = { e: keyof typeof EXPR; g?: keyof typeof GESTURE; pose?: Pose; face?: FaceState };
/** a character's face and pose at t: its acting for the setup, plus talking when it speaks */
const act = (spk: Spk | null, t: number, a: Act, talkHands = true): { face: FaceState; pose: Pose } => {
  const ex = EXPR[a.e];
  let face: FaceState = { ...ex.face, ...a.face };
  let pose: Pose = { ...(a.g ? GESTURE[a.g] : GESTURE.rest), ...ex.body, ...a.pose };
  if (spk && speaking(spk, t)) {
    face = { ...face, mouth: talkMouth(t, TALK[spk] as unknown as [string, number, number][], face.mouth === "yell" ? "open" : "flat") };
    const sway = Math.sin(t * Math.PI * 2 * 0.9); // 0.9 Hz: the hands "talk", well under the 2 Hz strobe limit
    pose = { ...pose, headNod: (pose.headNod ?? 0) + nodOf(spk, t) - 2, headTilt: (pose.headTilt ?? 0) + sway * 2 };
    if (talkHands && !a.g) pose = { ...pose, armL: [22 + sway * 6, 55 + sway * 10], armLFwd: 45, armR: [26 - sway * 6, 60 - sway * 10], armRFwd: 45 };
  } else if (spk) {
    // listening: the mouth stays closed in its expression (never flaps)
    face = { ...face, mouth: face.mouth === "open" || face.mouth === "yell" ? "flat" : face.mouth };
  }
  return { face, pose };
};

// per-setup acting [theo, maya] in the office
const OFFICE_ACT: Record<string, [Act, Act]> = {
  S01: [{ e: "annoyed", g: "armsCrossed", face: { look: -0.4 } }, { e: "happy", g: "reachR", pose: { lean: 8 } }],
  S02: [{ e: "annoyed", g: "armsCrossed" }, { e: "happy", g: "holdFront" }],
  S03: [{ e: "confused", g: "armsCrossed" }, { e: "happy", g: "shrug" }],
  S05: [{ e: "annoyed", g: "handsOnHips" }, { e: "smug", g: "reachR" }],
  S06: [{ e: "tired" }, { e: "happy" }],
  S07: [{ e: "neutral", g: "armsCrossed" }, { e: "excited", g: "waveR" }],
  S08: [{ e: "tired" }, { e: "happy", g: "holdFront" }],
  S09: [{ e: "thinking", g: "armsCrossed" }, { e: "happy" }],
  S10: [{ e: "embarrassed", face: { eyes: "half" } }, { e: "happy", g: "pointR" }],
  S11: [{ e: "smug", g: "handsOnHips" }, { e: "excited" }],
  S12: [{ e: "confused", g: "thinkChin" }, { e: "happy" }],
  S13: [{ e: "neutral" }, { e: "happy", g: "pointR" }],
  S14: [{ e: "neutral" }, { e: "thinking", g: "pointR" }],
  S15: [{ e: "surprised" }, { e: "smug", g: "pointR" }],
  S16: [{ e: "angry", g: "pointR" }, { e: "smug", g: "armsCrossed" }],
  S22: [{ e: "smug", g: "armsCrossed", face: { eyes: "half" } }, { e: "smug" }],
  S25: [{ e: "confused" }, { e: "smug", g: "armsCrossed" }],
  S26: [{ e: "embarrassed" }, { e: "smug", g: "armsCrossed" }],
  S27: [{ e: "smug", g: "reachR", pose: { lean: 7 } }, { e: "neutral" }],
  S28: [{ e: "smug" }, { e: "surprised", g: "facepalm" }],
};

// ------------------------------------------------------------------ one setup's world at time t
const World: React.FC<{ i: number; t: number; cam: Cam }> = ({ i, t, cam }) => {
  const s = SHOTS[i];
  const id = s.id;
  const m = moodOf(s.mood);
  const actors: React.ReactNode[] = [];

  if (s.set === "parking") {
    const tally = t < E.three ? 0 : 1 + Math.min(2, Math.floor((t - E.three) / 0.22));
    return (
      <>
        <Parking tally={tally} />
        <CastLight at={[0.05, 1.2, -1.6]} cam={cam.pos} mood={m} />
      </>
    );
  }

  if (s.set === "colonial") {
    const fr = act(null, t, id === "S21" ? { e: "excited", pose: { bob: Math.abs(Math.sin(t * 3)) * 4 } } : id === "S20" ? { e: "happy", g: "holdFront" } : id === "S19" ? { e: "happy", g: "reachR", pose: { lean: 5 } } : { e: "happy", g: "thinkChin" });
    const rv = act(null, t, id === "S18" ? { e: "angry", g: "armsCrossed" } : id === "S19" ? { e: "annoyed", g: "holdFront" } : id === "S20" ? { e: t > E.note ? "surprised" : "neutral", g: "holdFront" } : id === "S21" ? { e: "excited", pose: { bob: Math.abs(Math.sin(t * 3 + 1)) * 4 } } : { e: "annoyed", g: "armsCrossed" });
    const frHand = handWorld({ position: FR_P, yaw: FR_Y, pose: fr.pose, side: "R", height: FRANKLIN.height, build: FRANKLIN.build });
    const rvHand = handWorld({ position: RV_P, yaw: RV_Y, pose: rv.pose, side: "R", height: RIVAL.height, build: RIVAL.build });
    // the book: in the rival's hands, lent on "books", returned on "week", the note on "note"
    let book: V3 | null = null;
    if (id === "S19") book = mixV(rvHand, frHand, smooth(ramp(t, E.books, 0.6)));
    if (id === "S20") book = mixV(frHand, rvHand, smooth(ramp(t, E.week, 0.6)));
    actors.push(<Character3D key="fr" {...FRANKLIN} position={FR_P} yaw={FR_Y} t={t} face={fr.face} pose={fr.pose} faceCamera={cam.pos} faceCameraAmount={0} />);
    actors.push(<Character3D key="rv" {...RIVAL} position={RV_P} yaw={RV_Y} t={t} face={rv.face} pose={rv.pose} faceCamera={cam.pos} faceCameraAmount={0} />);
    return (
      <>
        <Colonial t={t} />
        {book ? <Book p={[book[0], book[1] + 0.03, book[2]]} r={[0.2, 0.3, 0]} s={0.9} tag /> : null}
        {id === "S20" && t > E.note - 0.1 ? <Note p={[rvHand[0], rvHand[1] + 0.07, rvHand[2]]} r={[0.25, -0.4, 0]} /> : null}
        {id === "S17" ? <Book p={[-1.3, 0.9, -0.95]} r={[0, 0.2, 0]} tag /> : null}
        {actors}
        <CastLight at={id === "S18" ? rvH : id === "S17" ? frH : mid(frH, rvH)} cam={cam.pos} mood={m} />
      </>
    );
  }

  if (s.set === "lab") {
    if (id === "S23") {
      const tested = t > E.tested;
      const rs = act(null, t, { e: tested ? "excited" : "thinking", g: tested ? "pointL" : "thinkChin" });
      const p2 = act(null, t, { e: tested ? "happy" : "thinking", g: "armsCrossed" });
      actors.push(<Character3D key="rs" {...RESEARCHER} position={RS_A} yaw={0.35} t={t} face={rs.face} pose={rs.pose} faceCamera={cam.pos} faceCameraAmount={0} />);
      actors.push(<Character3D key="p2" {...PSYCH2} position={P2_A} yaw={-0.35} t={t} face={p2.face} pose={p2.pose} faceCamera={cam.pos} faceCameraAmount={0} />);
      return (
        <>
          <Lab money={1} stars={2} />
          {actors}
          <CastLight at={mid(rsAH, p2AH)} cam={cam.pos} mood={m} />
        </>
      );
    }
    // S24: the researcher asks for the prize money back; the student hands it over smiling; liking stars rise
    const give = smooth(ramp(t, E.favor2, 0.7));
    const rs = act(null, t, { e: "happy", g: give < 1 ? "reachR" : "rest" });
    const st = act(null, t, { e: t > E.more ? "excited" : "happy", g: give > 0 && give < 1 ? "reachR" : "rest" });
    const rsHand = handWorld({ position: RS_B, yaw: -0.8, pose: rs.pose, side: "R", height: RESEARCHER.height, build: RESEARCHER.build });
    const stHand = handWorld({ position: ST_B, yaw: 0.8, pose: st.pose, side: "R", height: STUDENT.height, build: STUDENT.build });
    const bills = give > 0 && give < 1 ? mixV(stHand, rsHand, give) : null;
    actors.push(<Character3D key="rs" {...RESEARCHER} position={RS_B} yaw={-0.8} t={t} face={rs.face} pose={rs.pose} faceCamera={cam.pos} faceCameraAmount={0} />);
    actors.push(<Character3D key="st" {...STUDENT} position={ST_B} yaw={0.8} t={t} face={st.face} pose={st.pose} faceCamera={cam.pos} faceCameraAmount={0} />);
    const stars = t < E.more ? 2 : 2 + Math.min(3, (t - E.more) / 0.2);
    return (
      <>
        <Lab money={give >= 1 ? 1 : 0.0001} stars={stars} />
        {bills ? (
          <group position={bills}>
            <mesh position={[0, 0.02, 0]}>
              <boxGeometry args={[0.16, 0.01, 0.07]} />
              <meshBasicMaterial color="#8ac08a" />
            </mesh>
          </group>
        ) : null}
        {t > E.more ? <GoldStar p={[stBH[0], stBH[1] + 0.32 + 0.05 * Math.sin(t * 2), stBH[2]]} s={0.08} /> : null}
        {actors}
        <CastLight at={mid(rsBH, stBH)} cam={cam.pos} mood={m} />
      </>
    );
  }

  // ---- the office
  const [aT, aM] = OFFICE_ACT[id] ?? [{ e: "neutral" }, { e: "neutral" }];
  const atBoard = ["S13", "S14", "S15"].includes(id);
  const mPos = atBoard ? MAYA_B : MAYA_P;
  const mYaw = atBoard ? -0.2 : MAYA_Y;
  const th = act("THEO", t, aT);
  const ma = act("MAYA", t, aM);
  // the listener looks at the speaker: Theo's head turns toward Maya (and back) on her turns
  if (!speaking("THEO", t)) th.pose = { ...th.pose, headYaw: (th.pose.headYaw ?? 0) + (atBoard ? 25 : 8) };
  if (!speaking("MAYA", t) && !atBoard) ma.pose = { ...ma.pose, headYaw: (ma.pose.headYaw ?? 0) - 8 };
  const thSpeaks = speaking("THEO", t);
  const maSpeaks = speaking("MAYA", t);
  const thHandR = handWorld({ position: THEO_P, yaw: THEO_Y, pose: th.pose, side: "R", height: THEO.height, build: THEO.build });
  const thHandL = handWorld({ position: THEO_P, yaw: THEO_Y, pose: th.pose, side: "L", height: THEO.height, build: THEO.build });
  const maHandR = handWorld({ position: mPos, yaw: mYaw, pose: ma.pose, side: "R", height: MAYA.height, build: MAYA.build });
  const maHandL = handWorld({ position: mPos, yaw: mYaw, pose: ma.pose, side: "L", height: MAYA.height, build: MAYA.build });
  // the hand nearer the other character holds/hands things over
  const near = (a: V3, b: V3, to: V3) => (Math.hypot(a[0] - to[0], a[2] - to[2]) < Math.hypot(b[0] - to[0], b[2] - to[2]) ? a : b);
  const thHand = near(thHandR, thHandL, MAYA_P);
  const maHand = near(maHandR, maHandL, THEO_P);

  const order = ["S01", "S02", "S03", "S04", "S05", "S06"];
  const day = order.includes(id) ? "MON" : ["S07", "S08"].includes(id) ? "TUE" : ["S09", "S10", "S11"].includes(id) ? "WED" : "WED";
  const hour = ["S12", "S13", "S14", "S15", "S16", "S22", "S25", "S26", "S27", "S28"].includes(id) ? 17 : ["S07", "S08"].includes(id) ? 9 : 10;
  const sky = s.mood === "golden" ? "#f0b070" : s.mood === "cloudy" ? "#b8c4d4" : "#a8d0f0";
  // the stapler: on Theo's desk; handed over on "bring"; in Theo's hand (S25) with its TRAP? / TEST tag
  let stapler: React.ReactNode = null;
  let staplerOnDesk = true;
  if (id === "S02") {
    stapler = <Stapler p={[maHand[0], maHand[1] - 0.02, maHand[2]]} yaw={0.6} c="#3d5fbf" broken={smooth(ramp(t, s.t + 0.3, 0.4))} />;
  } else if (id === "S06") {
    const u = smooth(ramp(t, E.bring - 0.2, 0.7));
    staplerOnDesk = false;
    const p0 = u <= 0 ? STAPLER_DESK : mixV(thHand, maHand, u);
    stapler = <Stapler p={[p0[0], p0[1] - 0.02, p0[2]]} yaw={0.3} tag="THEO" />;
  } else if (id === "S25") {
    staplerOnDesk = false;
    stapler = <Stapler p={[thHandR[0], thHandR[1] + 0.02, thHandR[2]]} yaw={1.2} tag={t > E.trap - 0.1 ? "TRAP?" : "THEO"} />;
  } else if (["S07", "S08", "S09", "S10", "S11"].includes(id)) {
    staplerOnDesk = false; // Maya still has it
  }
  if (id === "S26") staplerOnDesk = true;
  let extra: React.ReactNode = null;
  if (id === "S08") {
    const u = smooth(ramp(t, E.fine2, 0.6));
    const p0 = mixV(CHARGER_DESK, maHand, u);
    extra = (
      <group position={[p0[0], p0[1], p0[2]]}>
        <M g={cylG(0.035, 0.035, 0.07, 10)} c="#f4f4f6" />
      </group>
    );
  }
  if (id === "S09" || id === "S10") {
    extra = <Laptop p={[maHand[0] + 0.02, maHand[1] - 0.05, maHand[2] + 0.02]} yaw={MAYA_Y + 0.6} open={1} tilt={-0.2} />;
  }
  if (id === "S26" && t > E.test - 0.1) {
    extra = <Stapler p={[STAPLER_DESK[0], STAPLER_DESK[1] + 0.001, STAPLER_DESK[2]]} yaw={0.3} tag="TEST ✓" />;
    staplerOnDesk = false;
  }
  if (id === "S27" || id === "S28") {
    extra = <M g={cylG(0.009, 0.009, 0.16, 8)} c="#2a4ac8" p={[maHandR[0], maHandR[1] + 0.03, maHandR[2]]} r={[0.6, 0, 0.4]} />;
  }
  const chair = id === "S11" ? mixV(CHAIR_A, CHAIR_B, smooth(ramp(t, E.chair, 0.8))) : ["S12", "S16", "S22", "S25", "S26", "S27", "S28"].includes(id) ? CHAIR_B : CHAIR_A;
  const star = id === "S26" ? ramp(t, E.passed, 0.3) : ["S27", "S28"].includes(id) ? 1 : 0;
  const favor = id === "S13" ? ramp(t, E.favor - 0.1, 0.35) : ["S14", "S15", "S16"].includes(id) ? 1 : 0;
  const arrow = id === "S14" ? ramp(t, E.reason - 0.1, 0.35) : ["S15", "S16"].includes(id) ? 1 : 0;
  const like = id === "S15" ? ramp(t, E.like - 0.1, 0.35) : id === "S16" ? 1 : 0;
  actors.push(<Character3D key="theo" {...THEO} position={THEO_P} yaw={THEO_Y} t={t} face={th.face} pose={th.pose} faceCamera={thSpeaks ? cam.pos : undefined} faceCameraAmount={0} />);
  actors.push(<Character3D key="maya" {...MAYA} position={mPos} yaw={mYaw} t={t} face={ma.face} pose={ma.pose} faceCamera={maSpeaks || atBoard ? cam.pos : undefined} faceCameraAmount={0} hold={id === "S07" ? "mug" : null} holdSide="L" />);
  const focusHead = thSpeaks ? thH : atBoard ? mBH : mH;
  return (
    <>
      <Office day={day} hour={hour} favor={favor} arrow={arrow} like={like} star={star} stapler={staplerOnDesk} charger={id < "S08"} sky={sky} chair={chair} pen={false} />
      {stapler}
      {extra}
      {actors}
      <CastLight at={focusHead} cam={cam.pos} mood={m} />
    </>
  );
};

const Shot1: React.FC<{ i: number; t: number }> = ({ i, t }) => {
  const s = SHOTS[i];
  const cam = camAt(i, t);
  const base = SETUP[s.id];
  const indoor = s.set !== "parking";
  return (
    <View mood={moodOf(s.mood)} cam={cam} t={t} focus={base.focus} blur={base.blur} sky={!indoor}>
      <World i={i} t={t} cam={cam} />
    </View>
  );
};

const CHUNKS = makeChunks(WORDS as unknown as Word[], DURATION / 30);
const LAST = E.end;
const shotIndex = (t: number) => {
  let i = SHOTS.findIndex((s) => t >= s.t && t < s.end);
  return i < 0 ? SHOTS.length - 1 : i;
};

/** the picture at time t (a dissolve keeps the previous setup on top, fading out over XF) */
const Frame: React.FC<{ t: number; tc: number }> = ({ t, tc }) => {
  const i = shotIndex(t);
  const s = SHOTS[i] as Shot;
  const prevFade = i > 0 && s.tr === "dissolve" && t < s.t + XF ? 1 - (t - s.t) / XF : 0;
  // a soft warm flash at the peak of each flashback dissolve (paired with a shimmer SFX)
  const flash = s.tr === "dissolve" && (s.set === "colonial" || s.set === "lab") ? Math.max(0, 1 - Math.abs(t - s.t - XF * 0.4) / (XF * 0.5)) * 0.35 : 0;
  const memory = s.set === "colonial" || s.set === "lab";
  return (
    <AbsoluteFill style={{ background: "#1a1220" }}>
      <Shot1 i={i} t={t} />
      {prevFade > 0 ? (
        <AbsoluteFill style={{ opacity: prevFade }}>
          <Shot1 i={i - 1} t={t} />
        </AbsoluteFill>
      ) : null}
      {memory ? <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) 55%, rgba(40,22,10,0.45) 100%)" }} /> : null}
      {flash > 0 ? <AbsoluteFill style={{ background: "#fff4dc", opacity: flash }} /> : null}
      <Captions chunks={CHUNKS} t={tc} until={LAST + 0.35} />
    </AbsoluteFill>
  );
};

export const Franklin: React.FC<{ sub?: boolean }> = ({ sub = false }) => {
  const ready = useFonts();
  const g = useCurrentFrame();
  if (!ready) return <AbsoluteFill style={{ background: "#1a1220" }} />;
  const { n, fp } = sub ? subFrame(g) : { n: g, fp: g };
  return <Frame t={fp / 30} tc={n / 30} />;
};

/** look-dev: one frame of a setup (its middle, or `at` seconds into it) */
export const FranklinLook: React.FC<{ shot: string; at?: number }> = ({ shot, at }) => {
  const ready = useFonts();
  if (!ready) return <AbsoluteFill style={{ background: "#1a1220" }} />;
  const s = SHOTS.find((x) => x.id === shot) ?? SHOTS[0];
  const t = at !== undefined ? s.t + at : (s.t + s.end) / 2;
  return <Frame t={t} tc={t} />;
};

/** look-dev sheet: frame k = the middle of setup k (render with --sequence) */
export const FranklinLookAll: React.FC = () => {
  const ready = useFonts();
  const k = useCurrentFrame();
  if (!ready) return <AbsoluteFill style={{ background: "#1a1220" }} />;
  const s = SHOTS[Math.min(k, SHOTS.length - 1)];
  const t = (s.t + s.end) / 2;
  return <Frame t={t} tc={t} />;
};
