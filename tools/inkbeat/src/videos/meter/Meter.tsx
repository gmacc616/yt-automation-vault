// "The first parking meter": a ~18 s 1080x1920 test clip of the asset library (lib/catalog + world/ components):
// a 1930s main street (Road, Building, Car vintage/sedan/truck, StreetLight, Tree, RoadSign, Character3D) plus one new
// prop, the meter. One setup per clause; every time comes from plan.gen.ts (plan/meter_plan.py, anchored to the VO).
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { EXPR, GESTURE } from "../../inkbeat/anim/acting";
import { EASE, follow, startStop, walkPhase } from "../../inkbeat/anim/motion";
import { PRESETS } from "../../inkbeat/cam/presets";
import type { CamPath } from "../../inkbeat/cam/presets";
import { CAST } from "../../inkbeat/char/cast";
import { Character3D } from "../../inkbeat/char/Character3D";
import type { CharacterSpec } from "../../inkbeat/char/Character3D";
import { CLOTH } from "../../inkbeat/char/family";
import { Captions, makeChunks } from "../../inkbeat/core/captions";
import type { Word } from "../../inkbeat/core/captions";
import { CastLight } from "../../inkbeat/core/castLight";
import { subFrame, useFonts } from "../../inkbeat/core/frame";
import { Label, M, boxG, cylG, sphG } from "../../inkbeat/core/kit";
import { moodOf } from "../../inkbeat/core/moods";
import { poseAt } from "../../inkbeat/core/rig";
import type { Beat, Cam } from "../../inkbeat/core/rig";
import { View } from "../../inkbeat/core/View";
import type { V3 } from "../../inkbeat/types";
import { Building, RoadSign, StreetLight } from "../../inkbeat/world/props";
import { Road } from "../../inkbeat/world/road";
import { Tree } from "../../inkbeat/world/trees";
import { Car } from "../../inkbeat/world/vehicle";
import { BEATS, DURATION, EVENTS, SHOTS, WORDS } from "./plan.gen";

export const METER_FRAMES = DURATION;
const E = EVENTS;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const XF = 0.3; // dissolve between setups (s)
type Shot = (typeof SHOTS)[number];
const S = (id: string) => SHOTS.find((s) => s.id === id)!;

// ------------------------------------------------------------------ cast (one family)
const WORKER: CharacterSpec = { ...CAST.adult, look: { ...CAST.adult.look, outfit: "jacket", colors: { top: "#4a5a7a", inner: "#efe8da", bottom: "#3a3a48", shoes: CLOTH.oxblood, accent: CLOTH.brass }, hat: "flat", hatColor: "#3a3a48", seed: 51 } };
const SHOPPER: CharacterSpec = { ...CAST.elder, look: { ...CAST.elder.look, outfit: "sweater", colors: { top: "#b84a5a", inner: "#f0e6d0", bottom: "#6a5a7a", shoes: CLOTH.oxblood, accent: CLOTH.horn }, seed: 52 } };
const EDITOR: CharacterSpec = { ...CAST.adult, look: { ...CAST.adult.look, outfit: "vest", colors: { top: "#7a5a3a", inner: "#f4efe4", bottom: "#4a4038", shoes: CLOTH.oxblood, accent: CLOTH.brass }, hat: "flat", hatColor: "#5a4030", glasses: true, mustache: true, seed: 53 } };

// ------------------------------------------------------------------ the street (along z; sidewalks x = ±4..±8)
const CURB = 4;
const METER_P: V3 = [CURB + 0.45, 0.15, 0];
const PARKED: { z: number; side: 1 | -1; kind: "vintage" | "sedan"; color: string }[] = [
  { z: -36, side: 1, kind: "vintage", color: "#2a4a3a" }, { z: -29, side: 1, kind: "sedan", color: "#8a2a2a" },
  { z: -22, side: 1, kind: "vintage", color: "#2a2a34" }, { z: -15, side: 1, kind: "vintage", color: "#c8a040" },
  { z: -8, side: 1, kind: "vintage", color: "#3a5a8a" }, { z: 7.5, side: 1, kind: "vintage", color: "#6a2a3a" },
  { z: 14, side: 1, kind: "sedan", color: "#2a2a34" }, { z: 21, side: 1, kind: "vintage", color: "#4a7a5a" },
  { z: -33, side: -1, kind: "sedan", color: "#c8b080" }, { z: -26, side: -1, kind: "vintage", color: "#2a2a34" },
  { z: -19, side: -1, kind: "sedan", color: "#7a8a9a" }, { z: -12, side: -1, kind: "vintage", color: "#8a3a2a" },
  { z: -5, side: -1, kind: "vintage", color: "#3a4a6a" }, { z: 2, side: -1, kind: "sedan", color: "#5a6a3a" },
  { z: 9, side: -1, kind: "vintage", color: "#2a2a34" }, { z: 16, side: -1, kind: "vintage", color: "#a86a3a" },
];
// the worker's car: the empty spot at z = -1 fills as S03 starts (it is parked when the worker gets out)
const WORKER_CAR = { z: -2.2, color: "#3a3a48" };
// traffic in the lanes (x = ±1.1: 2 cm clear of the parked rows at ±3.05), crawling, ≥ 2.5 m between bumpers
const LANE: { x: number; z0: number; kind: "vintage" | "sedan"; color: string }[] = [
  { x: -1.1, z0: -29, kind: "vintage", color: "#5a6a7a" }, { x: -1.1, z0: -22, kind: "vintage", color: "#2a2a34" }, { x: -1.1, z0: -15, kind: "sedan", color: "#a83a2a" },
  { x: -1.1, z0: -8, kind: "vintage", color: "#3a6a5a" }, { x: 1.1, z0: -12, kind: "vintage", color: "#8a6a2a" }, { x: 1.1, z0: -4, kind: "sedan", color: "#2a3a5a" },
];
const laneCar = (k: number, t: number) => {
  const c = LANE[k];
  const dir = c.x > 0 ? -1 : 1; // right lane drives -z, left lane +z
  return { p: [c.x, 0, c.z0 + dir * 0.9 * t] as V3, yaw: dir > 0 ? 0 : Math.PI, speed: 0.9 };
};
// the shopper's search car (S04): crawls up the right lane past the full curb
const SEARCH = (t: number) => follow([[1.1, 0, 18], [1.1, 0, 2]], startStop(S("S04").t - 1, S("S04").end + 2, 2.2, 1), t);

// the worker walks from his car door along the sidewalk to the office (-z)
const WALK_PTS: V3[] = [[4.6, 0.15, -3.6], [5.6, 0.15, -2.6], [5.6, 0.15, 8]];
const WALK_KEYS = startStop(S("S03").t + 0.2, S("S03").end + 1, 1.25, 1.2);
const worker = (t: number) => follow(WALK_PTS, WALK_KEYS, t);

const SHOPPER_P: V3 = [6.0, 0.15, 3.4];
const EDITOR_P: V3 = [5.9, 0.15, 1.2];
// meters along both curbs in the payoff (between parked cars)
const ROW = [-32.5, -25.5, -18.5, -11.5, -4.5, 9, 16];

// ------------------------------------------------------------------ the parking meter (a new library prop)
const Meter: React.FC<{ p: V3; yaw?: number; rise?: number; needle?: number; coin?: number; flag?: boolean }> = ({ p, yaw = 0, rise = 1, needle = 0, coin = -1, flag = false }) => {
  const s = Math.max(0.001, rise);
  return (
    <group position={p} rotation={[0, yaw, 0]}>
      <group scale={[1, s, 1]}>
        <M g={cylG(0.045, 0.05, 1.05, 14)} c="#3a4a44" tex="metal" p={[0, 0.525, 0]} />
        <M g={cylG(0.11, 0.13, 0.05, 18)} c="#3a4a44" tex="metal" p={[0, 0.025, 0]} />
      </group>
      <group position={[0, 1.05 * s, 0]} scale={s}>
        {/* the head: a cast box with a dome, a round window facing +z (the road), a coin slot on top */}
        <M g={boxG(0.3, 0.34, 0.2)} c="#5a7a6a" tex="metal" p={[0, 0.17, 0]} />
        <M g={sphG(0.15, 20)} c="#5a7a6a" tex="metal" p={[0, 0.34, 0]} s={[1, 0.55, 0.66]} />
        <M g={cylG(0.115, 0.115, 0.02, 28)} c="#f4efe2" p={[0, 0.19, 0.101]} r={[Math.PI / 2, 0, 0]} />
        <M g={cylG(0.13, 0.13, 0.016, 28)} c="#c8a040" tex="metal" p={[0, 0.19, 0.096]} r={[Math.PI / 2, 0, 0]} />
        {/* dial: green (time left) and red (expired) quarters, and the needle */}
        <M g={boxG(0.07, 0.012, 0.004)} c="#3a8a4a" p={[-0.05, 0.215, 0.113]} cast={false} />
        <M g={boxG(0.07, 0.012, 0.004)} c="#c83a2a" p={[0.05, 0.215, 0.113]} cast={false} />
        <group position={[0, 0.16, 0.116]} rotation={[0, 0, (0.75 - 1.5 * needle) * Math.PI / 2]}>
          <M g={boxG(0.012, 0.09, 0.006)} c="#1a1416" p={[0, 0.045, 0]} cast={false} />
        </group>
        <M g={boxG(0.07, 0.012, 0.03)} c="#1a1416" p={[0, 0.425, 0]} cast={false} />
        {flag ? <M g={boxG(0.05, 0.12, 0.01)} c="#c83a2a" p={[0.1, 0.3, 0.105]} cast={false} /> : null}
        {/* the nickel: falls into the slot */}
        {coin >= 0 && coin < 1 ? <M g={cylG(0.03, 0.03, 0.006, 20)} c="#d8c8a0" tex="metal" e="#d8c8a0" ei={0.15} p={[0, 0.72 - 0.3 * EASE.in(coin, 2), 0]} r={[Math.PI / 2, 0, 0]} /> : null}
      </group>
    </group>
  );
};

const Street: React.FC<{ t: number; s: Shot }> = ({ t, s }) => {
  const id = s.id;
  const late = s.t >= S("S03").t; // the worker's car is parked from S03 on
  const searching = id === "S04";
  const sc = SEARCH(t);
  const rise = id === "S06" ? EASE.back(clamp((t - (E.pole - 1.1)) / 0.9)) : id === "S07" || id === "S08" ? 1 : 0;
  const needle = id === "S07" || id === "S08" ? EASE.inOut(clamp((t - E.nickel - 0.25) / 0.6), 3) : 0;
  const coin = id === "S07" ? clamp((t - (E.nickel - 0.35)) / 0.45) : -1;
  const shopperWalk = 0;
  return (
    <>
      {/* ground: the road, two raised sidewalks, a big ground plane under everything */}
      <M g={boxG(400, 0.1, 400)} c="#b8ab94" tex="stone" ts={8} p={[0, -0.06, 0]} />
      <Road spec={{ cx: 0, z0: 60, z1: -120, width: 8, shoulder: 0.05, surface: "asphalt", marking: "double-yellow", y: 0 }} />
      {[1, -1].map((k) => (
        <React.Fragment key={k}>
          <M g={boxG(4.4, 0.15, 180)} c="#cfc4b2" tex="stone" ts={2} p={[k * (CURB + 2.2), 0.075, -30]} />
          <M g={boxG(0.18, 0.16, 180)} c="#e4dccc" p={[k * (CURB + 0.09), 0.08, -30]} />
        </React.Fragment>
      ))}
      {/* buildings: brick downtown blocks, shop fronts on the ground floor */}
      {[
        [1, 12, 14, 3, "#b8644a", "brick", "DRUGS", "#2a6a5a"], [1, -4, 12, 4, "#d8c4a0", "plaster", "THE DAILY NEWS", "#8a2a2a"],
        [1, -19, 14, 3, "#9a5a44", "brick", "HARDWARE", "#c89a3a"], [1, -35, 14, 5, "#c8b898", "stone", "HOTEL", "#3a4a7a"],
        [-1, 10, 14, 2, "#c87a5a", "brick", "CAFE", "#3a7a4a"], [-1, -5, 12, 4, "#b8a888", "stone", "BANK", "#2a3a5a"],
        [-1, -20, 14, 3, "#a86a4a", "brick", "DRY GOODS", "#8a3a5a"], [-1, -36, 14, 3, "#d0b890", "plaster", "THEATER", "#a83a2a"],
      ].map(([k, z, w, fl, wall, tex, sign, aw], i) => (
        <Building key={i} p={[(k as number) * 13, 0.15, z as number]} yaw={(k as number) > 0 ? -Math.PI / 2 : Math.PI / 2} w={(w as number) - 0.4} d={9} floors={fl as number} wall={wall as string} tex={tex as "brick"} trim="#efe4d0" roof="flat" shop={{ awning: aw as string, sign: sign as string }} seed={i + 3} />
      ))}
      {/* the date banner across the street (S01) and the city name on a roof (S02) */}
      <M g={cylG(0.08, 0.1, 8, 12)} c="#3a3a40" tex="metal" p={[-CURB - 0.5, 4, -9]} />
      <M g={cylG(0.08, 0.1, 8, 12)} c="#3a3a40" tex="metal" p={[CURB + 0.5, 4, -9]} />
      <Label text="JULY 16, 1935" p={[0, 6.6, -9]} w={8.2} h={1.5} bg="#f4ead6" fg="#a8261a" font={0.7} stamp />
      <Label text="OKLAHOMA CITY" p={[-13, 0.15 + 4 * 3.2 + 0.05, -5]} r={[-Math.PI / 2, 0, 0]} w={10} h={2.6} bg="#2a3a5a" fg="#ffffff" font={0.62} />
      {/* street lights and trees on both sidewalks */}
      {[-30, -16, -2, 12].map((z) => [1, -1].map((k) => <StreetLight key={`${z}${k}`} p={[k * (CURB + 0.6), 0.15, z + (k > 0 ? -4 : 0)]} yaw={k > 0 ? -Math.PI / 2 : Math.PI / 2} height={5.2} on={s.mood === "golden" ? 0.6 : 0} />))}
      {[-26, -10, 8].map((z, i) => <Tree key={z} p={[-(CURB + 1.6), 0.15, z]} kind="round" height={5.5} seed={i + 4} t={t} windStrength={0.4} />)}
      {/* parked cars, both curbs, no gaps (the problem) */}
      {PARKED.map((c, i) => <Car key={i} p={[c.side * 3.05, 0, c.z]} yaw={c.side > 0 ? Math.PI : 0} kind={c.kind} color={c.color} />)}
      {late ? <Car p={[3.05, 0, WORKER_CAR.z]} yaw={Math.PI} kind="vintage" color={WORKER_CAR.color} /> : null}
      {/* the jam: lane traffic crawling */}
      {LANE.map((_, k) => {
        const c = laneCar(k, t - s.t);
        return <Car key={k} p={c.p} yaw={c.yaw} kind={LANE[k].kind} color={LANE[k].color} speed={c.speed} dist={0.9 * t} />;
      })}
      {searching ? <Car p={sc.pos} yaw={sc.yaw} kind="sedan" color="#c8a040" speed={sc.speed} dist={sc.dist} brake /> : null}
      {/* the meters: the hero at the newspaper office, the row in the payoff */}
      <Meter p={METER_P} yaw={-Math.PI / 2} rise={rise} needle={needle} coin={coin} />
      {id === "S08"
        ? ROW.map((z, i) => <Meter key={i} p={[CURB + 0.45, 0.15, z]} yaw={-Math.PI / 2} needle={((i * 37) % 10) / 10} flag={i % 3 === 1} />)
        : null}
      {id === "S08" ? <RoadSign p={[CURB + 1.0, 0.15, -2.2]} yaw={-Math.PI / 2} text="PARK-O-METER" sub="No. 1" w={1.5} h={0.8} bg="#2a5a3a" fg="#ffffff" postH={1.9} /> : null}
      {id === "S03" ? <RoadSign p={[CURB + 0.55, 0.15, 3.2]} yaw={-Math.PI / 2} text="ALL DAY" sub="9 TO 5" w={1.2} h={0.8} bg="#f4f2e8" fg="#a8261a" /> : null}
      {id === "S07" ? <Label text="5¢" p={[CURB + 0.4, 1.1, 0]} r={[0, -Math.PI / 2, 0]} w={0.2} h={0.13} bg="#f4ead6" fg="#a8261a" font={0.8} stamp /> : null}
      {/* people */}
      {id === "S03" ? (() => {
        const w = worker(t);
        return <Character3D {...WORKER} position={w.pos} yaw={w.yaw} t={t} hold="book" holdSide="R" pose={{ walk: walkPhase(w.dist, WORKER.height) }} face={EXPR.neutral.face} />;
      })() : null}
      {id === "S04" ? <Character3D {...SHOPPER} position={SHOPPER_P} yaw={-0.4} t={t} hold="book" holdSide="L" face={EXPR.annoyed.face} pose={{ ...GESTURE.handsOnHips, ...EXPR.annoyed.body, walk: shopperWalk }} /> : null}
      {id === "S05" || id === "S06" ? (
        <Character3D {...EDITOR} position={EDITOR_P} yaw={-0.75} t={t} hold={id === "S05" ? "book" : null} holdSide="R" face={(id === "S05" ? EXPR.thinking : EXPR.happy).face} pose={id === "S05" ? { ...EXPR.thinking.body } : { ...GESTURE.pointR, ...EXPR.happy.body }} />
      ) : null}
    </>
  );
};

// ------------------------------------------------------------------ the camera of each setup
const METER_HEAD: V3 = [METER_P[0], METER_P[1] + 1.25, METER_P[2]];
const CAMS: Record<string, CamPath> = {
  S01: PRESETS.lowAngle({ target: [0, 0, 2], ang: 0, dist: 8, lensH: 2.6, aimH: 4.2, mm: 24, face: 0.42, t0: 0, dur: S("S01").end + 0.5, creep: 0.22 }),
  S02: PRESETS.overhead({ target: [-4, 0, -6], h: [34, 26], tilt: 22, spin: 14, ang: 0.4, mm: 26, t0: S("S02").t, dur: S("S02").end - S("S02").t + 0.4 }),
  S03: PRESETS.push({ target: (t) => worker(t).pos, ang: -0.35, h: 0.5, from: 6.0, to: 4.6, aimH: 1.15, mm: 30, face: 0.42, t0: S("S03").t, dur: S("S03").end - S("S03").t + 0.3 }),
  S04: PRESETS.push({ target: [SHOPPER_P[0], 1.25, SHOPPER_P[2]], ang: 0.35, h: 0.25, from: 4.4, to: 3.5, mm: 32, face: 0.44, t0: S("S04").t, dur: S("S04").end - S("S04").t + 0.3 }),
  S05: PRESETS.lowAngle({ target: EDITOR_P, ang: -0.55, dist: 3.0, lensH: 0.8, aimH: 1.45, mm: 30, face: 0.42, t0: S("S05").t, dur: S("S05").end - S("S05").t, creep: 0.2 }),
  S06: PRESETS.fastPush({ target: [METER_P[0], 1.0, METER_P[2] + 0.4], ang: -0.45, h: 0.35, from: 4.5, to: 2.8, mm: 30, face: 0.45, t0: S("S06").t, dur: 0.8 }),
  S07: PRESETS.slowPush({ target: METER_HEAD, ang: -1.15, h: 0.12, from: 1.5, to: 1.05, mm: 40, face: 0.45, t0: S("S07").t, dur: S("S07").end - S("S07").t }),
  S08: PRESETS.pullBack({ target: [METER_P[0], 1.1, METER_P[2] - 2], ang: -1.05, from: 2.6, to: 15, h: [0.4, 4.6], mm: 26, t0: S("S08").t, dur: DURATION / 30 - S("S08").t }),
};

const camAt = (i: number, t: number): Cam => {
  const s = SHOTS[i];
  const beats = (BEATS as unknown as (Beat & { shot: string })[]).filter((b) => b.shot === s.id);
  const base = CAMS[s.id](t);
  const prm = beats.map((b) => {
    const d = Math.hypot(base.pos[0] - base.look[0], base.pos[1] - base.look[1], base.pos[2] - base.look[2]);
    if (b.move === "PUSH") return { frac: 0.05 };
    if (b.move === "PULL") return { frac: -0.05 };
    if (b.move.startsWith("ORBIT")) return { deg: 6 };
    if (b.move.startsWith("DOLLY")) return { side: 0.04 * d };
    if (b.move.startsWith("TILT")) return { deg: 3 };
    if (b.move.startsWith("CRANE")) return { up: 0.05 * d };
    return undefined;
  });
  return poseAt(base, beats, s.t, t, prm) as Cam;
};

const Setup: React.FC<{ i: number; t: number }> = ({ i, t }) => {
  const s = SHOTS[i];
  const cam = camAt(i, t);
  const m = moodOf(s.mood);
  const close = s.id === "S07";
  const people: V3 | null = s.id === "S03" ? worker(t).pos : s.id === "S04" ? SHOPPER_P : s.id === "S05" || s.id === "S06" ? EDITOR_P : null;
  return (
    <View mood={m} cam={cam} t={t} focus={cam.look} blur={close ? 1.0 : s.id === "S02" ? 0.3 : 0.6} shadowExtent={s.id === "S02" ? 50 : close ? 6 : 24} far={800}>
      <Street t={t} s={s} />
      {people ? <CastLight at={[people[0], people[1] + 1.5, people[2]]} cam={cam.pos} mood={m} /> : null}
    </View>
  );
};

const CHUNKS = makeChunks(WORDS as unknown as Word[], DURATION / 30);
const LAST = WORDS[WORDS.length - 1][2];

const Frame: React.FC<{ n: number; fp: number }> = ({ n, fp }) => {
  const t = fp / 30;
  let i = SHOTS.findIndex((s) => t >= s.t && t < s.end);
  if (i < 0) i = SHOTS.length - 1;
  const prevFade = i > 0 && t < SHOTS[i].t + XF ? 1 - (t - SHOTS[i].t) / XF : 0;
  return (
    <AbsoluteFill style={{ background: "#1a1220" }}>
      <Setup i={i} t={t} />
      {prevFade > 0 ? (
        <AbsoluteFill style={{ opacity: prevFade }}>
          <Setup i={i - 1} t={t} />
        </AbsoluteFill>
      ) : null}
      <Captions chunks={CHUNKS} t={n / 30} until={LAST + 0.35} />
    </AbsoluteFill>
  );
};

export const MeterShort: React.FC<{ sub?: boolean }> = ({ sub = false }) => {
  const ready = useFonts();
  const g = useCurrentFrame();
  if (!ready) return <AbsoluteFill style={{ background: "#1a1220" }} />;
  const { n, fp } = sub ? subFrame(g) : { n: g, fp: g };
  return <Frame n={n} fp={fp} />;
};

/** look-dev: one setup at its middle (or `at` s into it) */
export const MeterLook: React.FC<{ shot: string; at?: number }> = ({ shot, at }) => {
  const ready = useFonts();
  if (!ready) return <AbsoluteFill style={{ background: "#1a1220" }} />;
  const i = SHOTS.findIndex((s) => s.id === shot);
  const s = SHOTS[i];
  const t = at !== undefined ? s.t + at : (s.t + s.end) / 2;
  return (
    <AbsoluteFill style={{ background: "#1a1220" }}>
      <Setup i={i} t={t} />
      <Captions chunks={CHUNKS} t={t} until={LAST + 0.35} />
    </AbsoluteFill>
  );
};
