// One renderer per catalog id (lib/catalog.ts): params (defaults merged) + t (seconds) -> the asset at the origin,
// standing on y = 0, front facing +z. Optional size(params) refines the framing bounds.
import React from "react";
import { Barrel, Crate, House, Planter } from "../../demo/Street";
import { EXPR, GESTURE } from "../anim/acting";
import { CAST } from "../char/cast";
import { Character3D } from "../char/Character3D";
import type { HandPropKind } from "../char/handProps";
import type { TexKind } from "../mat/materials";
import { Camel } from "../world/animals";
import { Building, Fence, RoadSign, Rock, StreetLight } from "../world/props";
import { Bush, Tree } from "../world/trees";
import type { TreeProps } from "../world/trees";
import { Car } from "../world/vehicle";
import type { CarKind } from "../world/vehicle";
import type { V3 } from "../types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type P = Record<string, any>;
export type AssetRenderer = { render: (p: P, t: number) => React.ReactNode; size?: (p: P) => V3 };

const O: V3 = [0, 0, 0];

const car = (kind: CarKind): AssetRenderer => ({
  render: (p) => <Car p={O} kind={kind} color={p.color} lights={p.lights} brake={p.brake} damage={p.damage} interior={p.interior} steer={p.steer} />,
});
const tree = (kind: NonNullable<TreeProps["kind"]>): AssetRenderer => ({
  render: (p, t) => <Tree p={O} kind={kind} height={p.height} seed={p.seed} windStrength={p.windStrength} t={t} />,
  size: (p) => [p.height * 0.6, p.height, p.height * 0.6],
});
const character = (key: keyof typeof CAST): AssetRenderer => ({
  render: (p, t) => {
    const E = EXPR[p.expression] ?? EXPR.neutral;
    return (
      <Character3D
        {...CAST[key]}
        position={O}
        t={t}
        face={E.face}
        pose={{ ...(GESTURE[p.gesture] ?? GESTURE.rest), ...E.body }}
        hold={p.hold === "none" ? null : (p.hold as HandPropKind)}
      />
    );
  },
});

export const RENDERERS: Record<string, AssetRenderer> = {
  "character.adult": character("adult"),
  "character.kid": character("kid"),
  "character.elder": character("elder"),
  "vehicle.sedan": car("sedan"),
  "vehicle.hatch": car("hatch"),
  "vehicle.pickup": car("pickup"),
  "vehicle.van": car("van"),
  "vehicle.vintage": car("vintage"),
  "vehicle.truck": car("truck"),
  "building.block": {
    render: (p) => (
      <Building
        p={[0, 0, -p.d / 2]}
        w={p.w}
        d={p.d}
        floors={p.floors}
        wall={p.wall}
        tex={p.tex as TexKind}
        trim={p.trim}
        roof={p.roof}
        roofColor={p.roofColor}
        lit={p.lit}
        shop={p.shopSign ? { awning: "#b8322a", sign: p.shopSign } : undefined}
        seed={p.seed}
      />
    ),
    size: (p) => [p.w, p.floors * 3.2 + (p.roof === "gable" ? p.d * 0.45 : 0.6), p.d],
  },
  "building.cottage": {
    render: (p) => <House p={O} w={p.w} h={p.h} d={p.d} wall={p.wall} tex={p.tex} roof={p.roof} windows={p.windows} lit={p.lit ? [0, 1, 2, 3] : []} />,
    size: (p) => [p.w, p.h + p.w * 0.45, p.d],
  },
  "vegetation.tree-oak": tree("oak"),
  "vegetation.tree-round": tree("round"),
  "vegetation.tree-pine": tree("pine"),
  "vegetation.tree-birch": tree("birch"),
  "vegetation.bush": { render: (p, t) => <Bush p={O} size={p.size} seed={p.seed} color={p.color} t={t} />, size: (p) => [1.6 * p.size, 1.2 * p.size, 1.6 * p.size] },
  "props.streetlight": { render: (p) => <StreetLight p={O} height={p.height} on={p.on} color={p.color} pole={p.pole} />, size: (p) => [1.6, p.height + 0.2, 0.6] },
  "props.roadsign": { render: (p) => <RoadSign p={O} text={p.text} sub={p.sub || undefined} bg={p.bg} fg={p.fg} /> },
  "props.rock": { render: (p) => <Rock p={O} size={p.size} seed={p.seed} color={p.color} />, size: (p) => [p.size * 2, p.size * 1.3, p.size * 2] },
  "props.fence": {
    render: (p) => <Fence from={[-p.length / 2, 0, 0]} to={[p.length / 2, 0, 0]} height={p.height} rails={p.rails} color={p.color} />,
    size: (p) => [p.length, p.height + 0.1, 0.3],
  },
  "props.crate": { render: (p) => <Crate p={O} s={p.s} />, size: (p) => [p.s * 1.15, p.s * 1.15, p.s * 1.15] },
  "props.barrel": { render: () => <Barrel p={O} /> },
  "props.planter": { render: () => <Planter p={O} /> },
  "animals.camel": { render: (p, t) => <Camel p={O} color={p.color} load={p.load} scale={p.scale} t={t} />, size: (p) => [1 * p.scale, 2.3 * p.scale, 3 * p.scale] },
};
