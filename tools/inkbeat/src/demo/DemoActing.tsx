// DemoActing: the acting presets as a sheet: seven adults in a row, each with one expression (anim/acting.ts EXPR)
// and one gesture (GESTURE). Acting-1 and Acting-2 cover the common pairs; check new presets here before using them.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { CAST } from "../inkbeat/char/cast";
import { Character3D } from "../inkbeat/char/Character3D";
import { useFonts } from "../inkbeat/core/frame";
import { Label, M, boxG } from "../inkbeat/core/kit";
import { moodOf } from "../inkbeat/core/moods";
import { aim } from "../inkbeat/core/rig";
import { View } from "../inkbeat/core/View";
import { EXPR, GESTURE } from "../inkbeat/anim/acting";

export const ACTING_SETS: [string, string][][] = [
  [["happy", "waveR"], ["surprised", "handsUp"], ["confused", "shrug"], ["thinking", "thinkChin"], ["angry", "pointR"], ["sad", "rest"], ["excited", "cheer"]],
  [["annoyed", "armsCrossed"], ["smug", "handsOnHips"], ["scared", "cower"], ["embarrassed", "facepalm"], ["shocked", "reachR"], ["tired", "holdFront"], ["neutral", "pointL"]],
];

export const DemoActing: React.FC<{ set?: number }> = ({ set = 0 }) => {
  const ready = useFonts();
  const f = useCurrentFrame();
  if (!ready) return <AbsoluteFill style={{ background: "#1a1220" }} />;
  const t = 1.2 + f / 30;
  const m = moodOf("indoor");
  const cam = aim([0, 1.15, 7.4], [0, 0.95, 0], 30, 0.42);
  const row = ACTING_SETS[set];
  return (
    <AbsoluteFill style={{ background: "#1a1220" }}>
      <View mood={m} cam={cam} t={t} blur={0} width={1920} height={1080} sky={false}>
        <M g={boxG(18, 0.1, 8)} c="#c9b89c" tex="planks" p={[0, -0.05, -1]} />
        <M g={boxG(18, 4, 0.2)} c="#a8c0d0" tex="plaster" p={[0, 2, -3.2]} />
        {row.map(([e, g], i) => {
          const x = (i - (row.length - 1) / 2) * 1.25;
          const E = EXPR[e];
          return (
            <React.Fragment key={i}>
              <Character3D {...CAST.adult} position={[x, 0, 0]} yaw={0} t={t} face={{ ...E.face, blink: false }} pose={{ ...GESTURE[g], ...E.body }} faceCamera={cam.pos} faceCameraAmount={0.2} />
              <Label text={`${e} · ${g}`} p={[x, 0.01, 0.9]} r={[-Math.PI / 2, 0, 0]} w={1.15} h={0.22} bg="#2a2030" fg="#ffffff" font={0.5} />
            </React.Fragment>
          );
        })}
      </View>
    </AbsoluteFill>
  );
};
