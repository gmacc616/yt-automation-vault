// Sets and props for "The Ben Franklin effect": an open office (standing desks), a parking lot, a candlelit colonial
// Assembly room and a 1969 psychology lab. Every prop is a pure function of its props (no state, no randomness).
import React from "react";
import { boxG, coreMat, cylG, Flame, h1, Label, M, sphG, torG } from "../../inkbeat/core/kit";
import type { V3 } from "../../inkbeat/types";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const THEO_DESK = { p: [1.0, 0, -1.65] as V3, yaw: -0.3 };
export const MAYA_DESK = { p: [-1.4, 0, -1.75] as V3, yaw: 0.35 };
/** a point given in a desk's local frame, in world space */
export const deskPt = (d: { p: V3; yaw: number }, l: V3): V3 => [d.p[0] + l[0] * Math.cos(d.yaw) + l[2] * Math.sin(d.yaw), d.p[1] + l[1], d.p[2] - l[0] * Math.sin(d.yaw) + l[2] * Math.cos(d.yaw)];

// ------------------------------------------------------------------ small props
export const Plant: React.FC<{ p: V3; s?: number; pot?: string }> = ({ p, s = 1, pot = "#c8603a" }) => (
  <group position={p} scale={s}>
    <M g={cylG(0.16, 0.12, 0.3, 16)} c={pot} tex="plaster" p={[0, 0.15, 0]} />
    {[0, 1, 2, 3, 4].map((i) => (
      <M key={i} g={sphG(0.13 + h1(i) * 0.05, 12)} c={["#3a8a4a", "#4aa05a", "#2e7a40"][i % 3]} tex="fabric" p={[Math.sin(i * 1.3) * 0.1, 0.42 + (i % 3) * 0.1, Math.cos(i * 1.3) * 0.1]} />
    ))}
  </group>
);

export const Mug: React.FC<{ p: V3; c?: string }> = ({ p, c = "#e8e0d0" }) => (
  <group position={p}>
    <M g={cylG(0.045, 0.04, 0.11, 14)} c={c} p={[0, 0.055, 0]} />
    <M g={torG(0.03, 0.009)} c={c} p={[0.05, 0.06, 0]} />
  </group>
);

/** the stapler: Theo's is red with a THEO tag; Maya's is broken (top flipped up, spring out) */
export const Stapler: React.FC<{ p: V3; yaw?: number; c?: string; tag?: string; broken?: number }> = ({ p, yaw = 0, c = "#c8282e", tag, broken = 0 }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <M g={boxG(0.08, 0.03, 0.26)} c="#2a2a30" tex="metal" p={[0, 0.015, 0]} />
    <group position={[0, 0.035, 0.11]} rotation={[-0.9 * broken, 0, 0]}>
      <M g={boxG(0.075, 0.045, 0.25)} c={c} tex="metal" p={[0, 0.02, -0.11]} />
    </group>
    {broken > 0 ? <M g={cylG(0.012, 0.012, 0.12 * broken, 6)} c="#c8c8d0" tex="metal" p={[0.05, 0.05 + 0.04 * broken, -0.02]} r={[0, 0, -0.8]} /> : null}
    {tag ? <Label text={tag} p={[0.042, 0.04, -0.02]} r={[0, Math.PI / 2, 0]} w={0.16} h={0.04} fg="#ffffff" bg={c} font={0.7} /> : null}
  </group>
);

export const Charger: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <M g={boxG(0.07, 0.07, 0.05)} c="#f4f4f6" p={[0, 0.035, 0]} />
    <M g={torG(0.07, 0.008, Math.PI * 1.5)} c="#f4f4f6" p={[0.09, 0.01, 0.02]} r={[Math.PI / 2, 0, 0]} />
  </group>
);

export const Laptop: React.FC<{ p: V3; yaw?: number; open?: number; slide?: boolean; tilt?: number }> = ({ p, yaw = 0, open = 1, slide = true, tilt = 0 }) => (
  <group position={p} rotation={[tilt, yaw, 0]}>
    <M g={boxG(0.36, 0.02, 0.25)} c="#9aa0ac" tex="metal" p={[0, 0.01, 0]} />
    <group position={[0, 0.02, -0.12]} rotation={[-1.75 * open + Math.PI / 2, 0, 0]}>
      <M g={boxG(0.36, 0.24, 0.015)} c="#9aa0ac" tex="metal" p={[0, 0.12, 0]} />
      {slide ? (
        <group position={[0, 0.12, 0.009]}>
          <mesh geometry={boxG(0.33, 0.21, 0.002)} material={coreMat("#f4f6fa", 1.0)} />
          {[0.3, 0.55, 0.8].map((v, i) => (
            <mesh key={i} geometry={boxG(0.05, 0.13 * v, 0.003)} material={coreMat(["#3d5fbf", "#d6a137", "#2e8a86"][i], 1.0)} position={[-0.08 + i * 0.07, -0.08 + 0.065 * v, 0.002]} />
          ))}
          <Label text="Q3" p={[0.1, 0.06, 0.003]} w={0.08} h={0.04} fg="#1a1a2a" bg="#f4f6fa" font={0.8} />
        </group>
      ) : null}
    </group>
  </group>
);

const Monitor: React.FC<{ p: V3; yaw?: number; star?: number }> = ({ p, yaw = 0, star = 0 }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <M g={boxG(0.2, 0.02, 0.16)} c="#2a2a30" p={[0, 0.01, 0]} />
    <M g={boxG(0.04, 0.26, 0.04)} c="#2a2a30" p={[0, 0.14, -0.02]} />
    <M g={boxG(0.62, 0.38, 0.03)} c="#1e1e24" p={[0, 0.42, 0]} />
    <mesh geometry={boxG(0.58, 0.34, 0.002)} material={coreMat("#6a9ad8", 0.9)} position={[0, 0.42, 0.017]} />
    {star > 0 ? <GoldStar p={[0.24, 0.56, 0.02]} s={0.07 * clamp(star * 1.3)} /> : null}
  </group>
);

export const GoldStar: React.FC<{ p: V3; s?: number }> = ({ p, s = 0.07 }) => (
  <group position={p} scale={s}>
    {[0, 1, 2, 3, 4].map((i) => (
      <mesh key={i} geometry={boxG(0.35, 1.0, 0.05)} material={coreMat("#ffc830", 1.1)} rotation={[0, 0, (i * 2 * Math.PI) / 5]} position={[Math.sin((i * 2 * Math.PI) / 5) * 0.3, Math.cos((i * 2 * Math.PI) / 5) * 0.3, 0]} />
    ))}
    <mesh geometry={cylG(0.42, 0.42, 0.06, 5)} material={coreMat("#ffd84a", 1.1)} rotation={[Math.PI / 2, 0, 0]} />
  </group>
);

/** a standing desk with its dressing; tidy (Theo) or messy (Maya) */
export const Desk: React.FC<{ p: V3; yaw?: number; tidy?: boolean; name: string; stapler?: boolean; laptop?: boolean; star?: number; charger?: boolean; pen?: boolean }> = ({ p, yaw = 0, tidy, name, stapler, laptop, star = 0, charger, pen }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <M g={boxG(1.5, 0.05, 0.75)} c={tidy ? "#e8dcc4" : "#c89a6a"} tex="wood" p={[0, 1.02, 0]} />
    {[-0.68, 0.68].map((x) => (
      <M key={x} g={boxG(0.06, 1.0, 0.6)} c="#4a4a56" tex="metal" p={[x, 0.5, 0]} />
    ))}
    <Monitor p={[0, 1.045, -0.2]} star={star} />
    <M g={boxG(0.44, 0.02, 0.14)} c="#3a3a44" p={[0, 1.055, 0.1]} />
    <Label text={name} p={[0, 1.08, 0.34]} r={[-0.5, 0, 0]} w={0.36} h={0.08} fg="#f8f4ea" bg={tidy ? "#3d5fbf" : "#c46a78"} font={0.66} />
    {stapler ? <Stapler p={[0.48, 1.045, 0.05]} yaw={0.3} tag="THEO" /> : null}
    {charger ? <Charger p={[-0.45, 1.045, -0.05]} /> : null}
    {pen ? <M g={cylG(0.008, 0.008, 0.15, 8)} c="#2a4ac8" p={[-0.25, 1.055, 0.18]} r={[0, 0, Math.PI / 2]} /> : null}
    {tidy ? (
      <>
        <M g={cylG(0.05, 0.05, 0.1, 12)} c="#2a2a30" p={[-0.6, 1.095, -0.15]} />
        {[0, 1, 2].map((i) => (
          <M key={i} g={cylG(0.006, 0.006, 0.16, 6)} c={["#c8282e", "#2a4ac8", "#2a2a30"][i]} p={[-0.62 + i * 0.02, 1.17, -0.15]} r={[0.1 * (i - 1), 0, 0.15 * (i - 1)]} />
        ))}
        <Plant p={[0.62, 1.045, -0.25]} s={0.55} pot="#3d5fbf" />
      </>
    ) : (
      <>
        {[0, 1, 2, 3].map((i) => (
          <M key={i} g={boxG(0.21, 0.004, 0.29)} c={["#f4f0e6", "#f8e8a0", "#f4f0e6", "#c8e0f4"][i]} tex="paper" p={[-0.5 + i * 0.12, 1.048 + i * 0.004, 0.12 - (i % 2) * 0.08]} r={[0, 0.3 * (i - 1.5), 0]} />
        ))}
        <Mug p={[0.55, 1.045, 0.05]} c="#d6a137" />
        <Plant p={[0.6, 1.045, -0.25]} s={0.5} pot="#c46a78" />
      </>
    )}
    {laptop ? <Laptop p={[-0.35, 1.045, 0.0]} yaw={0.2} /> : null}
  </group>
);

export const Chair: React.FC<{ p: V3; yaw?: number }> = ({ p, yaw = 0 }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <M g={cylG(0.03, 0.03, 0.4, 8)} c="#2a2a30" tex="metal" p={[0, 0.25, 0]} />
    {[0, 1, 2, 3, 4].map((i) => (
      <M key={i} g={boxG(0.04, 0.03, 0.3)} c="#2a2a30" p={[Math.sin(i * 1.257) * 0.15, 0.04, Math.cos(i * 1.257) * 0.15]} r={[0, i * 1.257, 0]} />
    ))}
    <M g={boxG(0.5, 0.08, 0.48)} c="#2e8a86" tex="fabric" p={[0, 0.48, 0]} />
    <M g={boxG(0.48, 0.55, 0.07)} c="#2e8a86" tex="fabric" p={[0, 0.82, -0.23]} />
  </group>
);

/** the whiteboard: FAVOR, then an arrow and a ?, then LIKE + heart, each drawn in on its word */
export const Whiteboard: React.FC<{ p: V3; favor: number; arrow: number; like: number }> = ({ p, favor, arrow, like }) => (
  <group position={p}>
    <M g={boxG(1.9, 1.15, 0.05)} c="#c8ccd4" tex="metal" p={[0, 0, 0]} />
    <mesh geometry={boxG(1.8, 1.05, 0.01)} material={coreMat("#f8f8fa", 0.95)} position={[0, 0, 0.03]} />
    <M g={boxG(1.9, 0.05, 0.12)} c="#9aa0ac" tex="metal" p={[0, -0.6, 0.05]} />
    {favor > 0 ? <group position={[-0.5, 0.2, 0.04]} scale={0.5 + 0.5 * favor}><Label text="FAVOR" p={[0, 0, 0]} w={0.7} h={0.3} fg="#2a4ac8" bg="#f8f8fa" font={0.75} /></group> : null}
    {arrow > 0 ? <group position={[0.1, -0.2, 0.04]} scale={0.5 + 0.5 * arrow}><Label text="→ ?" p={[0, 0, 0]} w={0.5} h={0.3} fg="#1a1a2a" bg="#f8f8fa" font={0.75} /></group> : null}
    {like > 0 ? <group position={[0.45, 0.2, 0.04]} scale={0.5 + 0.5 * like}><Label text="LIKE ♥" p={[0, 0, 0]} w={0.75} h={0.3} fg="#d0283a" bg="#f8f8fa" font={0.75} /></group> : null}
  </group>
);

export const WallCalendar: React.FC<{ p: V3; day: string }> = ({ p, day }) => (
  <group position={p}>
    <M g={boxG(0.62, 0.72, 0.02)} c="#f4f0e6" tex="paper" p={[0, 0, 0]} />
    <Label text={day} p={[0, 0.14, 0.015]} w={0.56} h={0.28} fg="#ffffff" bg="#c8282e" font={0.8} />
    {Array.from({ length: 12 }, (_, i) => (
      <mesh key={i} geometry={boxG(0.1, 0.07, 0.003)} material={coreMat(i === 3 ? "#c8282e" : "#c8c0b0", 0.9)} position={[-0.21 + (i % 4) * 0.14, -0.1 - Math.floor(i / 4) * 0.1, 0.012]} />
    ))}
  </group>
);

export const Clock: React.FC<{ p: V3; hour: number }> = ({ p, hour }) => (
  <group position={p}>
    <M g={cylG(0.28, 0.28, 0.05, 32)} c="#2a2a30" p={[0, 0, 0]} r={[Math.PI / 2, 0, 0]} />
    <mesh geometry={cylG(0.25, 0.25, 0.01, 32)} material={coreMat("#f8f4ea", 0.95)} position={[0, 0, 0.03]} rotation={[Math.PI / 2, 0, 0]} />
    <M g={boxG(0.025, 0.14, 0.01)} c="#1a1a1a" p={[Math.sin((hour / 12) * 2 * Math.PI) * 0.06, Math.cos((hour / 12) * 2 * Math.PI) * 0.06, 0.04]} r={[0, 0, -(hour / 12) * 2 * Math.PI]} />
    <M g={boxG(0.018, 0.2, 0.01)} c="#1a1a1a" p={[Math.sin(hour * 2 * Math.PI) * 0.09, Math.cos(hour * 2 * Math.PI) * 0.09, 0.045]} r={[0, 0, -hour * 2 * Math.PI]} />
  </group>
);

/** the open office (standing desks), dressed in three depth layers */
export const Office: React.FC<{ day: string; hour: number; favor: number; arrow: number; like: number; star: number; stapler: boolean; charger: boolean; sky: string; chair: V3; pen: boolean }> = (o) => (
  <group>
    <M g={boxG(14, 0.2, 12)} c="#7a8a9a" tex="fabric" ts={2} p={[0, -0.1, 0]} cast={false} />
    <M g={boxG(14, 4, 0.3)} c="#e8dcc8" tex="plaster" p={[0, 2, -3.6]} />
    <M g={boxG(0.3, 4, 12)} c="#d8c8b0" tex="plaster" p={[-4.6, 2, 1.0]} />
    <M g={boxG(0.3, 4, 12)} c="#d8c8b0" tex="plaster" p={[4.6, 2, 1.0]} />
    <M g={boxG(14, 0.3, 12)} c="#f0ece4" tex="plaster" p={[0, 4.1, 1.0]} cast={false} />
    {/* windows to the city, in the back wall */}
    {[-3.0, 2.9].map((x) => (
      <group key={x} position={[x, 2.0, -3.44]}>
        <M g={boxG(1.6, 1.9, 0.06)} c="#4a4a56" tex="metal" p={[0, 0, 0]} />
        <mesh geometry={boxG(1.46, 1.76, 0.01)} material={coreMat(o.sky, 0.95)} position={[0, 0, 0.035]} />
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} geometry={boxG(0.28, 0.4 + h1(i + x * 3) * 0.8, 0.01)} material={coreMat(["#7a90b8", "#8aa0c8", "#9ab0d0", "#6a80a8"][i], 0.9)} position={[-0.52 + i * 0.35, -0.88 + (0.2 + h1(i + x * 3) * 0.4), 0.04]} />
        ))}
        <M g={boxG(0.05, 1.76, 0.03)} c="#4a4a56" p={[0, 0, 0.05]} />
      </group>
    ))}
    <M g={boxG(14.02, 0.14, 0.34)} c="#8a7a6a" tex="wood" p={[0, 0.07, -3.42]} />
    {/* the two standing desks: Maya left, Theo right */}
    <Desk p={MAYA_DESK.p} yaw={MAYA_DESK.yaw} name="MAYA" laptop={false} pen={o.pen} />
    <Desk p={THEO_DESK.p} yaw={THEO_DESK.yaw} tidy name="THEO" stapler={o.stapler} charger={o.charger} star={o.star} />
    <Chair p={o.chair} yaw={-0.6} />
    <Whiteboard p={[-0.6, 1.85, -3.42]} favor={o.favor} arrow={o.arrow} like={o.like} />
    <WallCalendar p={[1.0, 2.15, -3.43]} day={o.day} />
    <Clock p={[1.95, 2.85, -3.42]} hour={o.hour} />
    {/* back layer dressing */}
    <group position={[3.6, 0, -2.9]}>
      <M g={boxG(1.1, 2.2, 0.45)} c="#5a6a8a" tex="wood" p={[0, 1.1, 0]} />
      {[0.5, 1.15, 1.8].map((y, r) =>
        Array.from({ length: 6 }, (_, i) => (
          <M key={`${r}-${i}`} g={boxG(0.14, 0.4 + h1(i + r * 7) * 0.12, 0.3)} c={["#c8282e", "#3d5fbf", "#d6a137", "#2e8a86", "#f4f0e6"][(i + r) % 5]} tex="paper" p={[-0.4 + i * 0.16, y + 0.22, 0.05]} />
        )),
      )}
    </group>
    <group position={[-3.7, 0, -2.6]}>
      <M g={cylG(0.18, 0.2, 1.0, 16)} c="#e8e8ee" p={[0, 0.5, 0]} />
      <M g={cylG(0.16, 0.16, 0.5, 16)} c="#8ac8f0" op={0.8} p={[0, 1.25, 0]} />
    </group>
    <group position={[-2.6, 0, -3.0]}>
      <M g={boxG(0.8, 0.9, 0.55)} c="#e4e4ea" tex="metal" p={[0, 0.45, 0]} />
      <M g={boxG(0.6, 0.06, 0.3)} c="#f4f0e6" tex="paper" p={[0, 0.93, 0.05]} />
    </group>
    <Plant p={[-4.0, 0, -0.6]} s={1.6} />
    <Plant p={[4.0, 0, -0.9]} s={1.5} pot="#d6a137" />
    <Plant p={[2.2, 0, -3.1]} s={1.2} pot="#2e8a86" />
    {[-1.5, 1.5].map((x) => (
      <group key={x} position={[x, 3.6, -0.8]}>
        <M g={boxG(1.2, 0.06, 0.3)} c="#f4f4f6" p={[0, 0, 0]} />
        <mesh geometry={boxG(1.1, 0.01, 0.24)} material={coreMat("#fff4dc", 1.1)} position={[0, -0.035, 0]} />
      </group>
    ))}
    <pointLight position={[0, 3.2, -0.5]} color="#fff0d8" intensity={3} distance={10} decay={2} />
  </group>
);

/** the parking lot: Maya's little yellow car in the THEO spot, three chalk tallies on the sign */
export const Parking: React.FC<{ tally: number }> = ({ tally }) => (
  <group>
    <M g={boxG(40, 0.2, 40)} c="#5a5a64" tex="stone" ts={2} p={[0, -0.1, 0]} cast={false} />
    {[-2.4, 0, 2.4].map((x) => (
      <M key={x} g={boxG(0.1, 0.01, 4.5)} c="#f4f0e6" p={[x + 1.2, 0.005, -1.5]} cast={false} />
    ))}
    <M g={boxG(14, 0.25, 0.4)} c="#b8b0a4" tex="stone" p={[0, 0.12, -3.8]} />
    <M g={boxG(14, 3.5, 0.3)} c="#c8a080" tex="brick" p={[0, 1.75, -4.5]} />
    {[-3.6, 0, 3.6].map((x) => (
      <group key={x} position={[x, 0, -4.3]}>
        <mesh geometry={boxG(1.4, 1.0, 0.02)} material={coreMat("#8ab0d8", 0.95)} position={[0, 2.2, 0.17]} />
      </group>
    ))}
    {/* the THEO sign on a post */}
    <M g={cylG(0.04, 0.04, 2.0, 8)} c="#4a4a56" tex="metal" p={[0, 1.0, -3.55]} />
    <Label text="THEO" p={[0, 1.75, -3.52]} w={0.9} h={0.4} fg="#ffffff" bg="#3d5fbf" font={0.75} />
    {tally > 0 ? <Label text={"I".repeat(Math.max(1, Math.round(tally)))} p={[0, 2.25, -3.51]} w={0.6} h={0.28} fg="#ffffff" bg="#c8282e" font={0.8} /> : null}
    {/* the little yellow car, nosed into the spot */}
    <group position={[0.05, 0, -1.6]} rotation={[0, 0.05, 0]}>
      <M g={boxG(1.5, 0.6, 2.6)} c="#f4c020" tex="metal" p={[0, 0.55, 0]} />
      <M g={boxG(1.3, 0.55, 1.4)} c="#f4c020" tex="metal" p={[0, 1.1, -0.15]} />
      <mesh geometry={boxG(1.2, 0.42, 0.02)} material={coreMat("#a8d0f0", 0.9)} position={[0, 1.12, 0.56]} rotation={[-0.25, 0, 0]} />
      {[[-0.72, 0.85], [0.72, 0.85], [-0.72, -0.85], [0.72, -0.85]].map(([x, z], i) => (
        <M key={i} g={cylG(0.28, 0.28, 0.2, 18)} c="#1e1e24" p={[x, 0.28, z]} r={[0, 0, Math.PI / 2]} />
      ))}
      {[-0.5, 0.5].map((x) => (
        <mesh key={x} geometry={sphG(0.11, 12)} material={coreMat("#fff4c0", 1.1)} position={[x, 0.6, 1.3]} />
      ))}
      <Label text="MAYA" p={[0, 0.5, 1.31]} w={0.5} h={0.14} fg="#1a1a1a" bg="#f8f4ea" font={0.75} />
    </group>
    {/* a grey car in the next spot and cones for depth */}
    <group position={[2.5, 0, -1.8]}>
      <M g={boxG(1.5, 0.6, 2.6)} c="#8a9ab0" tex="metal" p={[0, 0.55, 0]} />
      <M g={boxG(1.3, 0.55, 1.4)} c="#8a9ab0" tex="metal" p={[0, 1.1, -0.15]} />
    </group>
    {[-2.0, -2.6].map((x, i) => (
      <M key={i} g={cylG(0.03, 0.16, 0.45, 12)} c="#f06a20" p={[x, 0.22, -0.6 + i * 0.4]} />
    ))}
    <Plant p={[-3.4, 0.25, -3.75]} s={1.4} />
    <Plant p={[3.6, 0.25, -3.75]} s={1.3} pot="#d6a137" />
  </group>
);

/** a book (the RARE BOOK) and a note (THANK YOU) */
export const Book: React.FC<{ p: V3; r?: V3; s?: number; tag?: boolean }> = ({ p, r, s = 1, tag }) => (
  <group position={p} rotation={r} scale={s}>
    <M g={boxG(0.22, 0.05, 0.3)} c="#7a2a3a" tex="fabric" p={[0, 0, 0]} />
    <M g={boxG(0.2, 0.04, 0.29)} c="#f4ead6" tex="paper" p={[0.012, 0, 0]} />
    <M g={boxG(0.02, 0.055, 0.3)} c="#c89a3a" p={[-0.11, 0, 0]} />
    {tag ? <Label text="RARE BOOK" p={[0, 0.03, 0]} r={[-Math.PI / 2, 0, 0]} w={0.18} h={0.06} fg="#f4d890" bg="#7a2a3a" font={0.6} /> : null}
  </group>
);

export const Note: React.FC<{ p: V3; r?: V3 }> = ({ p, r }) => (
  <group position={p} rotation={r}>
    <M g={boxG(0.18, 0.004, 0.12)} c="#f8f0d8" tex="paper" p={[0, 0, 0]} />
    <Label text="THANK YOU" p={[0, 0.004, 0]} r={[-Math.PI / 2, 0, 0]} w={0.16} h={0.05} fg="#3a2a1a" bg="#f8f0d8" font={0.6} />
  </group>
);

/** the colonial Assembly room: panelled walls, a long table, candles, a window, a banner */
export const Colonial: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <M g={boxG(14, 0.2, 12)} c="#7a4a2a" tex="planks" p={[0, -0.1, 0]} cast={false} />
    <M g={boxG(14, 4.5, 0.3)} c="#c8a878" tex="plaster" p={[0, 2.25, -3.6]} />
    <M g={boxG(14, 1.1, 0.34)} c="#6a3a22" tex="wood" p={[0, 0.55, -3.42]} />
    <M g={boxG(0.3, 4.5, 12)} c="#b89868" tex="plaster" p={[-4.6, 2.25, 1]} />
    <M g={boxG(0.3, 4.5, 12)} c="#b89868" tex="plaster" p={[4.6, 2.25, 1]} />
    <M g={boxG(14, 0.3, 12)} c="#5a3a22" tex="wood" p={[0, 4.6, 1]} cast={false} />
    <Label text="PENNSYLVANIA ASSEMBLY" p={[0, 3.3, -3.43]} w={3.2} h={0.42} fg="#f4e4c0" bg="#2a3a6a" font={0.5} />
    {[-3.0, 3.0].map((x) => (
      <group key={x} position={[x, 2.2, -3.44]}>
        <M g={boxG(1.2, 1.7, 0.06)} c="#5a3a22" tex="wood" p={[0, 0, 0]} />
        <mesh geometry={boxG(1.06, 1.56, 0.01)} material={coreMat("#2a3a7a", 0.85)} position={[0, 0, 0.035]} />
        <M g={boxG(0.04, 1.56, 0.03)} c="#5a3a22" p={[0, 0, 0.05]} />
        <M g={boxG(1.06, 0.04, 0.03)} c="#5a3a22" p={[0, 0, 0.05]} />
      </group>
    ))}
    {/* the long table, green baize */}
    <M g={boxG(3.2, 0.08, 1.1)} c="#2a6a3a" tex="fabric" p={[0, 0.82, -1.3]} />
    {[[-1.5, -0.5], [1.5, -0.5], [-1.5, 0.45], [1.5, 0.45]].map(([x, z], i) => (
      <M key={i} g={boxG(0.08, 0.8, 0.08)} c="#5a3a22" tex="wood" p={[x, 0.4, -1.3 + z]} />
    ))}
    {[-1.1, 1.1].map((x, i) => (
      <group key={x} position={[x, 0.86, -1.5]}>
        <M g={cylG(0.05, 0.07, 0.04, 12)} c="#c89a3a" tex="metal" p={[0, 0.02, 0]} />
        <M g={cylG(0.025, 0.025, 0.22, 10)} c="#f4ead6" p={[0, 0.15, 0]} />
        <Flame p={[0, 0.3, 0]} s={0.16} t={t} seed={i} />
        <pointLight position={[0, 0.4, 0]} color="#ffb060" intensity={1.6} distance={4} decay={2} />
      </group>
    ))}
    {/* papers, quill and inkwell, a stack of books */}
    <M g={boxG(0.3, 0.004, 0.22)} c="#f4ead6" tex="paper" p={[0.4, 0.865, -1.1]} r={[0, 0.3, 0]} />
    <M g={cylG(0.04, 0.045, 0.06, 12)} c="#1e1e2a" p={[0.65, 0.89, -1.4]} />
    <M g={boxG(0.01, 0.01, 0.28)} c="#f8f4ea" p={[0.66, 0.98, -1.4]} r={[0.9, 0, 0.2]} />
    {[0, 1, 2].map((i) => (
      <M key={i} g={boxG(0.26, 0.06, 0.34)} c={["#3a5a3a", "#5a2a2a", "#2a3a5a"][i]} tex="fabric" p={[-0.6, 0.89 + i * 0.06, -1.55]} r={[0, 0.1 * i, 0]} />
    ))}
    {/* bookshelves in the back corners */}
    {[-3.6, 3.6].map((x, k) => (
      <group key={x} position={[x, 0, -3.0]}>
        <M g={boxG(1.2, 3.0, 0.45)} c="#5a3a22" tex="wood" p={[0, 1.5, 0]} />
        {[0.5, 1.25, 2.0, 2.7].map((y, r) =>
          Array.from({ length: 6 }, (_, i) => (
            <M key={`${r}-${i}`} g={boxG(0.16, 0.42 + h1(i + r * 5 + k) * 0.12, 0.32)} c={["#7a2a3a", "#2a4a7a", "#3a6a3a", "#b88a3a", "#5a3a6a"][(i + r + k) % 5]} tex="fabric" p={[-0.42 + i * 0.17, y + 0.2, 0.05]} />
          )),
        )}
      </group>
    ))}
    <M g={boxG(4, 0.02, 2.6)} c="#8a2a3a" tex="fabric" p={[0, 0.01, -0.3]} cast={false} />
    {/* chandelier */}
    <M g={cylG(0.01, 0.01, 1.2, 6)} c="#2a2a30" p={[0, 4.0, -0.8]} />
    <M g={torG(0.4, 0.03)} c="#c89a3a" p={[0, 3.4, -0.8]} r={[Math.PI / 2, 0, 0]} />
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <Flame key={i} p={[Math.sin(i * 1.047) * 0.4, 3.5, -0.8 + Math.cos(i * 1.047) * 0.4]} s={0.12} t={t} seed={i + 4} />
    ))}
    <pointLight position={[0, 3.3, -0.8]} color="#ffb060" intensity={4} distance={9} decay={2} />
  </group>
);

/** the 1969 lab: green-grey walls, a chalkboard 1969, a table with the prize money, a reel-to-reel and files */
export const Lab: React.FC<{ money: number; stars: number }> = ({ money, stars }) => (
  <group>
    <M g={boxG(14, 0.2, 12)} c="#9a8a6a" tex="planks" p={[0, -0.1, 0]} cast={false} />
    <M g={boxG(14, 4, 0.3)} c="#9ab0a0" tex="plaster" p={[0, 2, -3.6]} />
    <M g={boxG(14, 1.0, 0.34)} c="#6a8a7a" tex="plaster" p={[0, 0.5, -3.42]} />
    <M g={boxG(0.3, 4, 12)} c="#8aa090" tex="plaster" p={[-4.6, 2, 1]} />
    <M g={boxG(0.3, 4, 12)} c="#8aa090" tex="plaster" p={[4.6, 2, 1]} />
    <M g={boxG(14, 0.3, 12)} c="#e8e4d8" tex="plaster" p={[0, 4.1, 1]} cast={false} />
    {/* chalkboard */}
    <group position={[-0.4, 2.2, -3.43]}>
      <M g={boxG(2.6, 1.3, 0.05)} c="#6a4a2a" tex="wood" p={[0, 0, 0]} />
      <mesh geometry={boxG(2.45, 1.15, 0.01)} material={coreMat("#2a4a3a", 0.9)} position={[0, 0, 0.03]} />
      <Label text="1969" p={[-0.6, 0.2, 0.04]} w={0.9} h={0.4} fg="#f4f4ea" bg="#2a4a3a" font={0.85} />
      <Label text="FAVOR → LIKING?" p={[0.4, -0.25, 0.04]} w={1.5} h={0.3} fg="#f4f4ea" bg="#2a4a3a" font={0.6} />
    </group>
    <Label text="PSYCHOLOGY DEPT" p={[2.6, 2.9, -3.43]} w={1.6} h={0.3} fg="#1a1a1a" bg="#e8e0c8" font={0.55} />
    {/* the table with the prize money */}
    <M g={boxG(2.0, 0.06, 0.9)} c="#c8b088" tex="wood" p={[0.2, 0.78, -1.2]} />
    {[[-0.9, -0.38], [1.3, -0.38], [-0.9, 0.38], [1.3, 0.38]].map(([x, z], i) => (
      <M key={i} g={boxG(0.06, 0.76, 0.06)} c="#4a4a56" tex="metal" p={[x, 0.38, -1.2 + z]} />
    ))}
    {money > 0
      ? Array.from({ length: 4 }, (_, i) => (
          <group key={i} position={[0.6 - money * 0.5 + i * 0.06, 0.815 + i * 0.004, -1.1]} rotation={[0, 0.2 * i, 0]}>
            <mesh geometry={boxG(0.16, 0.003, 0.07)} material={coreMat("#8ac08a", 0.95)} />
          </group>
        ))
      : null}
    <Label text="$" p={[0.2, 0.83, -0.95]} r={[-Math.PI / 2, 0, 0]} w={0.1} h={0.1} fg="#1a5a2a" bg="#c8b088" font={0.9} />
    {/* star rating board: stars rise on "more" */}
    <group position={[2.4, 1.7, -3.42]}>
      <M g={boxG(1.2, 0.8, 0.04)} c="#f4f0e6" tex="paper" p={[0, 0, 0]} />
      <Label text="LIKING" p={[0, 0.27, 0.03]} w={0.8} h={0.18} fg="#1a1a1a" bg="#f4f0e6" font={0.7} />
      {Array.from({ length: 5 }, (_, i) => (i < Math.round(stars) ? <GoldStar key={i} p={[-0.44 + i * 0.22, -0.08, 0.04]} s={0.09} /> : (
        <mesh key={i} geometry={cylG(0.06, 0.06, 0.01, 5)} material={coreMat("#c8c0b0", 0.9)} position={[-0.44 + i * 0.22, -0.08, 0.03]} rotation={[Math.PI / 2, 0, 0]} />
      )))}
    </group>
    {/* reel-to-reel recorder, filing cabinets, a plant, a lamp */}
    <group position={[-0.5, 0.81, -1.4]}>
      <M g={boxG(0.4, 0.16, 0.3)} c="#5a5a64" tex="metal" p={[0, 0.08, 0]} />
      {[-0.1, 0.1].map((x) => (
        <M key={x} g={cylG(0.08, 0.08, 0.02, 18)} c="#2a2a30" p={[x, 0.17, -0.02]} />
      ))}
    </group>
    {[-3.6, -2.9].map((x) => (
      <group key={x} position={[x, 0, -3.1]}>
        <M g={boxG(0.6, 1.4, 0.6)} c="#7a8a7a" tex="metal" p={[0, 0.7, 0]} />
        {[0.35, 0.75, 1.15].map((y) => (
          <M key={y} g={boxG(0.2, 0.04, 0.02)} c="#c8c8d0" tex="metal" p={[0, y, 0.31]} />
        ))}
      </group>
    ))}
    <Plant p={[3.8, 0, -2.8]} s={1.5} pot="#c89a3a" />
    <Plant p={[-3.9, 0, -0.5]} s={1.3} />
    <M g={cylG(0.01, 0.01, 1.0, 6)} c="#2a2a30" p={[0.2, 3.5, -1.2]} />
    <M g={coneGLamp()} c="#3a5a4a" p={[0.2, 2.95, -1.2]} />
    <mesh geometry={sphG(0.08, 12)} material={coreMat("#fff0c8", 1.1)} position={[0.2, 2.82, -1.2]} />
    <pointLight position={[0.2, 2.7, -1.2]} color="#fff0d0" intensity={3} distance={7} decay={2} />
  </group>
);
const coneGLamp = () => cylG(0.08, 0.32, 0.25, 18, true);
