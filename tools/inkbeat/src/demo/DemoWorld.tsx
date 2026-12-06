// DemoWorld: the cinematic-upgrade reference set. A country road through rolling fields, built from the reusable world
// kit in five depth layers (foreground verge and grass → the walker and the car → the hero oak, fence and sign →
// tree lines and fields → hills and sky), lit by a lighting preset and filmed by a camera preset. Compositions:
//   World-<shot>         one camera preset each (stills at frame 60, or render the 5 s move)
//   World-rain           the same road at night in the rain (wet road, glints, headlights, rain)
//   World-impact         a car hits the oak: debris, dust, a tree shake, an action camera with a shake
//   WorldSub-<shot>      the same at SUB × fps for motion blur (tmix, see core/frame.tsx)
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { CAST } from "../inkbeat/char/cast";
import { Character3D, headOf } from "../inkbeat/char/Character3D";
import { Captions, makeChunks } from "../inkbeat/core/captions";
import type { Word } from "../inkbeat/core/captions";
import { CastLight } from "../inkbeat/core/castLight";
import { subFrame, useFonts } from "../inkbeat/core/frame";
import { moodOf } from "../inkbeat/core/moods";
import { View } from "../inkbeat/core/View";
import type { V3 } from "../inkbeat/types";
import { EXPR, GESTURE } from "../inkbeat/anim/acting";
import { follow as followPath, gait, idle, startStop, walkPhase } from "../inkbeat/anim/motion";
import { PRESETS, blend } from "../inkbeat/cam/presets";
import type { CamPath } from "../inkbeat/cam/presets";
import { Burst, Rain } from "../inkbeat/fx/particles";
import { Flowers, GrassField } from "../inkbeat/world/grass";
import { Building, Fence, Rock, RoadSign, StreetLight } from "../inkbeat/world/props";
import { Road, roadZone, WetGlints } from "../inkbeat/world/road";
import { Hills, Terrain, heightAt } from "../inkbeat/world/terrain";
import type { TerrainSpec } from "../inkbeat/world/terrain";
import { Bush, scatter, Tree } from "../inkbeat/world/trees";
import type { TreeKind } from "../inkbeat/world/trees";
import { Beams, Car } from "../inkbeat/world/vehicle";

export const WORLD_FRAMES = 150;
export const WORLD_SHOTS = ["establish", "lowAngle", "follow", "sideTrack", "chase", "orbit", "overhead", "inCar", "reaction", "reveal"] as const;
export type WorldShot = (typeof WORLD_SHOTS)[number] | "rain" | "impact";

// ------------------------------------------------------------------ the set (layout data: change here, not in JSX)
const ROAD = { cx: 0, z0: 40, z1: -240, width: 6.5, shoulder: 1.2, marking: "double-yellow" as const };
const PATH_ZONE = { x0: 4.9, z0: -60, x1: 6.0, z1: 20, soft: 2 };
const T: TerrainSpec = { size: [560, 560], center: [0, -80], amp: 1.6, scale: 46, seed: 4, seg: 200, flat: [roadZone(ROAD), PATH_ZONE, { x0: 5, z0: -24, x1: 13, z1: -10, soft: 6 }] };
const H = (x: number, z: number) => heightAt(T, x, z);
const OAK: V3 = [8.6, H(8.6, -17), -17];
const AVOID = [roadZone(ROAD, 3), { x0: 3, z0: -30, x1: 16, z1: 0 }];
const TREES = [...scatter(14, { x0: 14, z0: -200, x1: 70, z1: 10 }, 21, 9, AVOID), ...scatter(14, { x0: -80, z0: -200, x1: -10, z1: 10 }, 22, 9, AVOID)];
const KINDS: TreeKind[] = ["round", "oak", "pine", "round", "birch"];
const ADULT = CAST.adult;
const AH = ADULT.height;
// the walker: along the footpath toward the oak, starting and stopping with weight
const WALK_PTS: V3[] = [[5.4, 0, -2], [5.5, 0, -8], [5.6, 0, -13.5]];
const WALK_KEYS = startStop(0.2, 4.4, 1.35, 0.7);
const walker = (t: number) => followPath(WALK_PTS, WALK_KEYS, t, H);
// the car: drives away down the right lane (or into the oak in the impact demo)
const CAR_PTS: V3[] = [[1.6, 0, 22], [1.6, 0, -40], [1.6, 0, -200]];
const CAR_KEYS: [number, number][] = [[0, 9], [3, 13], [5, 14]];
const car = (t: number) => followPath(CAR_PTS, CAR_KEYS, t);
const CRASH_PTS: V3[] = [[1.6, 0, 18], [2.2, 0, -6], [6.4, 0, -14.4]];
const CRASH_T = 2.0;
const crashCar = (t: number) => {
  const s = followPath(CRASH_PTS, [[0, 18], [CRASH_T, 18]], Math.min(t, CRASH_T)); // 18 m/s reaches the oak just before CRASH_T
  return t < CRASH_T ? s : { ...s, speed: 0, accel: -20 };
};

const WORDS: Word[] = [["one", 0.3, 0.55], ["tree,", 0.6, 1.0], ["one", 1.3, 1.5], ["road", 1.55, 2.0]];
const CHUNKS = makeChunks(WORDS, WORLD_FRAMES / 30);

const camFor = (shot: WorldShot): CamPath => {
  const head = (t: number) => headOf(walker(t).pos, AH, ADULT.build);
  const w = (t: number) => walker(t).pos;
  switch (shot) {
    case "establish":
      return PRESETS.establish({ target: [6, 0, -14], dur: 5, from: { dist: 46, h: 20 }, to: { dist: 15, h: 3.4 }, ang: 0.35, arc: 18, power: 2 });
    case "lowAngle":
      return PRESETS.lowAngle({ target: OAK, ang: 2.6, dist: 9, lensH: 0.3, aimH: 4.5, dur: 5, mm: 18, face: 0.5 });
    case "follow":
      return PRESETS.follow({ subject: w, dist: 4.5, h: 1.9, aimH: 1.1, mm: 30 });
    case "sideTrack":
      return PRESETS.sideTrack({ subject: w, offset: 4.2, side: 1, h: 1.2, aimH: 1.0, mm: 32 });
    case "chase":
      return PRESETS.chase({ subject: (t) => car(t).pos, dist: 8, h: 1.6 });
    case "orbit":
      return PRESETS.orbit({ target: OAK, dist: 17, h: 2.5, from: 120, deg: 70, dur: 5, mm: 26, face: 0.5 });
    case "overhead":
      return PRESETS.overhead({ target: [4, 0, -12], h: [34, 24], tilt: 14, spin: 20, ang: Math.PI, dur: 5 });
    case "inCar":
      return PRESETS.inCar({ car: (t) => car(t), mm: 22 });
    case "reaction":
      return (t) => PRESETS.reaction({ head: head(4.5), facing: walker(4.3).yaw, side: 30, t0: 4.45, dur: 0.5, mm: 70 })(t);
    case "reveal":
      return PRESETS.reveal({ target: OAK, ang: 2.9, dist: 13, rise: [0.35, 3.2], lookDrop: 1.6, dur: 5, mm: 26 });
    case "rain":
      return blend(PRESETS.chase({ subject: (t) => car(t).pos, dist: 9, h: 1.8 }), PRESETS.inCar({ car: (t) => car(t) }), 2.4, 1.2);
    case "impact":
      return PRESETS.action({ target: [6, 0, -14], ang: -0.9, dist: 8, slide: 26, dur: 5, impact: CRASH_T, shake: 1.2, mm: 20 });
  }
};

export const DemoWorld: React.FC<{ shot?: WorldShot; mood?: string; sub?: boolean }> = ({ shot = "establish", mood, sub = false }) => {
  const ready = useFonts();
  const g = useCurrentFrame();
  if (!ready) return <AbsoluteFill style={{ background: "#1a1220" }} />;
  const { n, fp } = sub ? subFrame(g) : { n: g, fp: g };
  const t = fp / 30;
  const wet = shot === "rain";
  const m = moodOf(mood ?? (wet ? "rain" : "sunny"));
  const cam = camFor(shot)(t);
  const night = wet;
  // the walker: walk phase from distance (no foot slide), lean into the start, stop with weight, then idle + react
  const ws = walker(t);
  const moving = ws.speed > 0.05;
  const react = shot === "reaction" && t > 4.45;
  const e = react ? EXPR.surprised : EXPR.happy;
  const body = moving ? { ...gait(ws.speed, ws.accel, AH), ...GESTURE.rest } : { ...idle(t), ...(react ? GESTURE.handsUp : GESTURE.rest), ...e.body };
  const head = headOf(ws.pos, AH, ADULT.build);
  const cs = shot === "impact" ? crashCar(t) : car(t);
  const crashed = shot === "impact" && t >= CRASH_T;
  const lightsOn = night ? 1 : 0;
  const grassCenter: V3 = [cam.look[0] * 0.5 + cam.pos[0] * 0.5, 0, cam.look[2] * 0.5 + cam.pos[2] * 0.5];
  const wide = shot === "establish" || shot === "overhead" || shot === "orbit";
  return (
    <AbsoluteFill style={{ background: "#1a1220" }}>
      <View mood={m} cam={cam} t={t} focus={shot === "reaction" ? head : cam.look} blur={wide ? 0.4 : shot === "reaction" ? 2.2 : 1.0} shadowExtent={wide ? 48 : 28} far={900}>
        {/* layer 5: distant hills (aerial perspective) */}
        <Hills spec={{ radius: 250, height: [14, 42], facing: Math.PI, center: [0, -60], color: night ? "#2a3448" : "#5f8f6a", haze: night ? "#3a4458" : "#b8d0ec", hazeAmt: 0.55, seed: 5 }} />
        <Hills spec={{ radius: 420, height: [26, 58], facing: Math.PI, center: [0, -60], color: night ? "#262c3c" : "#7a8fb0", haze: night ? "#3a4458" : "#c8daf0", hazeAmt: 0.65, kind: "peaks", seed: 9 }} />
        {/* layer 4-3: fields, tree lines, the road */}
        <Terrain spec={T} />
        <Road spec={{ ...ROAD, wet }} />
        {/* the walker's footpath: a worn dirt track (feet on dirt kick small dust) */}
        <Road spec={{ cx: 5.45, z0: 20, z1: -60, width: 1.0, shoulder: 0.05, surface: "dirt", marking: "none", y: 0, wet }} />
        {TREES.map(([x, z, s], i) => (
          <Tree key={i} p={[x, H(x, z), z]} kind={KINDS[i % KINDS.length]} height={7 + (s % 7)} seed={s} t={t} />
        ))}
        <Fence from={[-6, 0, 16]} to={[-6, 0, -110]} heightAt={H} gaps={[9]} />
        <Fence from={[11.5, 0, 6]} to={[11.5, 0, -40]} heightAt={H} kind="wire" rails={3} color="#7a6048" />
        <Building p={[-22, H(-22, -70), -70]} w={9} d={7} floors={2} roof="gable" wall="#e8d8c0" tex="planks" yaw={0.5} lit={night ? 0.6 : 0} seed={3} />
        <Building p={[24, H(24, -95), -95]} w={12} d={8} floors={1} roof="flat" wall="#c86a4a" tex="brick" yaw={-0.4} shop={{ awning: "#2a8a6a", sign: "DINER" }} lit={night ? 0.8 : 0} />
        {/* layer 3: the hero oak and the key props near the action */}
        <Tree p={OAK} kind="oak" height={11} seed={7} t={t} hitAt={shot === "impact" ? CRASH_T : undefined} windStrength={1.2} />
        <RoadSign p={[4.9, 0, -9]} yaw={-0.25} text="OAK ROAD" sub="1 MI" w={1.1} h={0.8} bg="#2f7a3f" fg="#ffffff" />
        <StreetLight p={[-4.6, 0, -24]} yaw={Math.PI / 2} on={night ? 1 : 0} light={night} />
        <StreetLight p={[-4.6, 0, -58]} yaw={Math.PI / 2} on={night ? 1 : 0} light={night} />
        {[[6.8, -6, 0.6, 1], [12, -12, 0.9, 2], [3.9, -22, 0.4, 3], [10.5, -20, 0.5, 4]].map(([x, z, s, sd], i) => (
          <Rock key={i} p={[x, H(x, z), z]} size={s} seed={sd} />
        ))}
        {[[7.2, -3, 1.1, 1], [11.6, -7, 1.4, 2], [-7.5, -14, 1.2, 3], [-8, -30, 1.5, 4], [10.8, -26, 1.2, 5]].map(([x, z, s, sd], i) => (
          <Bush key={i} p={[x, H(x, z), z]} size={s} seed={sd} t={t} />
        ))}
        {/* layer 2: action — the walker and the car */}
        <Character3D
          {...ADULT}
          position={ws.pos}
          yaw={ws.yaw}
          t={t}
          face={{ ...e.face }}
          pose={{ ...body, walk: moving ? walkPhase(ws.dist, AH) : undefined }}
          faceCamera={moving ? undefined : cam.pos}
          faceCameraAmount={0.3}
        />
        <CastLight at={head} cam={cam.pos} mood={m} />
        <Car p={cs.pos} yaw={cs.yaw} dist={cs.dist} speed={cs.speed} accel={cs.accel} yawRate={cs.yawRate} lights={lightsOn} color={shot === "impact" ? "#2f5ac0" : "#b8322a"} interior={shot === "inCar" || shot === "rain"} damage={crashed ? 1 : 0} kind={shot === "impact" ? "hatch" : "sedan"} />
        {night ? <Beams p={cs.pos} yaw={cs.yaw} /> : null}
        {/* layer 1: foreground grass and flowers near the lens */}
        <GrassField center={grassCenter} radius={wide ? 26 : 18} cell={wide ? 0.6 : 0.42} height={0.5} exclude={[roadZone(ROAD, -0.4), PATH_ZONE]} heightAt={H} t={t} />
        <Flowers center={[8, 0, -10]} radius={9} count={140} exclude={[roadZone(ROAD, 0), PATH_ZONE]} heightAt={H} />
        {/* weather and physics */}
        {wet ? (
          <>
            <Rain cam={cam.pos} t={t} n={4500} />
            <WetGlints cam={cam.pos} lights={[{ p: [-3.3, 5.6, -24], color: "#ffd08a" }, { p: [-3.3, 5.6, -58], color: "#ffd08a" }, { p: [cs.pos[0], 0.7, cs.pos[2] - 2.2], color: "#ff3a2a", k: 0.8 }]} />
          </>
        ) : null}
        {shot === "impact" ? (
          <>
            <Burst kind="debris" t0={CRASH_T} t={t} at={[6.6, 0.6, -15]} dir={[0.2, 1, 0.6]} spread={0.8} groundY={0} />
            <Burst kind="dust" t0={CRASH_T} t={t} at={[6.6, 0.2, -15]} dir={[0, 0.4, 1]} n={18} size={[0.18, 0.4]} colors={["#a8957a", "#8f7e68", "#bcab90"]} groundY={0} seed={4} />
            <Burst kind="leaves" t0={CRASH_T + 0.05} t={t} at={[OAK[0], 7, OAK[2]]} dir={[0, -0.2, 1]} n={40} groundY={0} seed={6} />
            <Burst kind="sparks" t0={CRASH_T} t={t} at={[6.4, 0.5, -14.6]} dir={[-0.3, 0.6, 1]} seed={8} />
          </>
        ) : null}
      </View>
      <Captions chunks={CHUNKS} t={n / 30} />
    </AbsoluteFill>
  );
};

