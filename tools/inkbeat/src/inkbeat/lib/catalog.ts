// The asset catalog: metadata only (no imports, no JSX), so Node can read it directly
// (`node scripts/library.mjs catalog`) and the browser library page can list it.
// Every entry has a renderer with the same id in lib/renderers.tsx. Add an asset = one entry here + one renderer.
// Rules: ids are stable (category.name), never reused; params have defaults; sizes are meters [w, h, d] (framing).

export type ParamType = "number" | "color" | "select" | "bool" | "text";
export type ParamSpec = {
  key: string;
  type: ParamType;
  default: number | string | boolean;
  label?: string;
  min?: number;
  max?: number;
  step?: number;
  options?: string[];
};

export const CATEGORIES = [
  "characters",
  "vehicles",
  "vehicle-interiors",
  "buildings",
  "architecture",
  "environments",
  "furniture",
  "props",
  "vegetation",
  "roads",
  "animals",
  "materials",
  "effects",
  "animations",
  "camera-presets",
] as const;
export type Category = (typeof CATEGORIES)[number];

export type AssetMeta = {
  id: string;
  name: string;
  category: Category;
  description: string;
  tags: string[];
  /** approximate bounds at default params, meters [w, h, d]; renderers may compute their own from params */
  size: [number, number, number];
  params: ParamSpec[];
  /** source file of the underlying component (for humans and Claude) */
  source: string;
  /** can be exported to GLB (static geometry at t = 0) */
  exportable: boolean;
};

const seed: ParamSpec = { key: "seed", type: "number", default: 1, min: 1, max: 999, step: 1 };
const color = (d: string, key = "color", label?: string): ParamSpec => ({ key, type: "color", default: d, label });
const num = (key: string, d: number, min: number, max: number, step = 0.1): ParamSpec => ({ key, type: "number", default: d, min, max, step });
const sel = (key: string, d: string, options: string[]): ParamSpec => ({ key, type: "select", default: d, options });
const bool = (key: string, d: boolean): ParamSpec => ({ key, type: "bool", default: d });

const TEX = ["plaster", "planks", "wood", "stone", "brick", "metal", "none"];
const CAR_KINDS = ["sedan", "hatch", "pickup", "van", "vintage", "truck"];
const CAR_DIM: Record<string, [number, number, number]> = {
  sedan: [1.85, 1.45, 4.5],
  hatch: [1.75, 1.5, 3.9],
  pickup: [1.95, 1.8, 5.2],
  van: [1.95, 2.1, 4.9],
  vintage: [1.75, 1.6, 4.2],
  truck: [2.4, 3.2, 7.5],
};
const CAR_COLORS: Record<string, string> = { sedan: "#b8322a", hatch: "#2f6fb0", pickup: "#4a6a3a", van: "#e8e2d4", vintage: "#3a7a6a", truck: "#c8842a" };

const cars: AssetMeta[] = CAR_KINDS.map((k) => ({
  id: `vehicle.${k}`,
  name: `${k[0].toUpperCase()}${k.slice(1)}`,
  category: "vehicles",
  description: `A ${k} with rolling wheels, suspension pitch/roll, steering, brake lights and headlights. Set interior for in-car shots.`,
  tags: ["car", k, "road"],
  size: CAR_DIM[k],
  params: [color(CAR_COLORS[k]), num("lights", 0, 0, 1), bool("brake", false), num("damage", 0, 0, 1), bool("interior", false), num("steer", 0, -0.6, 0.6, 0.05)],
  source: "src/inkbeat/world/vehicle.tsx",
  exportable: true,
}));

const trees: AssetMeta[] = (["oak", "round", "pine", "birch"] as const).map((k) => ({
  id: `vegetation.tree-${k}`,
  name: `${k[0].toUpperCase()}${k.slice(1)} tree`,
  category: "vegetation",
  description: `A ${k} tree: branching trunk, foliage lobes, seeded shape, wind sway.`,
  tags: ["tree", k, "nature"],
  size: [6, 10, 6],
  params: [num("height", 10, 3, 20, 0.5), seed, num("windStrength", 1, 0, 3)],
  source: "src/inkbeat/world/trees.tsx",
  exportable: true,
}));

const characters: AssetMeta[] = (["adult", "kid", "elder"] as const).map((k) => ({
  id: `character.${k}`,
  name: `Example ${k}`,
  category: "characters",
  description: `The ${k} of the example cast (char/cast.ts): one character family, toon skin, outfit, hair and face style. Expressions and gestures from anim/acting.ts.`,
  tags: ["character", k, "cast"],
  size: k === "kid" ? [0.6, 1.2, 0.4] : [0.7, 1.8, 0.45],
  params: [
    sel("expression", "neutral", ["neutral", "happy", "excited", "surprised", "shocked", "scared", "angry", "annoyed", "sad", "confused", "thinking", "smug", "embarrassed", "tired", "asleep"]),
    sel("gesture", "rest", ["rest", "pointR", "pointL", "waveR", "handsUp", "shrug", "facepalm", "handsOnHips", "thinkChin", "armsCrossed", "reachR", "holdFront", "cheer", "cower"]),
    sel("hold", "none", ["none", "mug", "book"]),
  ],
  source: "src/inkbeat/char/Character3D.tsx",
  exportable: true,
}));

export const CATALOG: AssetMeta[] = [
  ...characters,
  ...cars,
  {
    id: "building.block",
    name: "Facade block",
    category: "buildings",
    description: "A configurable building block: floors, wall texture, trim, flat or gable roof, lit windows, optional shop front with sign.",
    tags: ["building", "city", "town"],
    size: [8, 8, 7],
    params: [
      num("w", 8, 3, 30, 0.5),
      num("d", 7, 3, 30, 0.5),
      num("floors", 2, 1, 12, 1),
      color("#c8a07a", "wall"),
      sel("tex", "brick", TEX),
      color("#efe4d0", "trim"),
      sel("roof", "flat", ["flat", "gable"]),
      color("#7a4a3a", "roofColor"),
      num("lit", 0, 0, 1),
      { key: "shopSign", type: "text", default: "" },
      seed,
    ],
    source: "src/inkbeat/world/props.tsx",
    exportable: true,
  },
  {
    id: "building.cottage",
    name: "Cottage",
    category: "buildings",
    description: "A small village house with windows and a pitched roof (the original street-corner house).",
    tags: ["house", "village", "residential"],
    size: [5, 6, 5],
    params: [num("w", 4.5, 3, 10, 0.5), num("h", 3.4, 2.5, 8, 0.1), num("d", 4, 3, 10, 0.5), color("#e8d8b8", "wall"), sel("tex", "plaster", ["plaster", "brick", "planks"]), color("#a04a32", "roof"), num("windows", 2, 0, 4, 1), bool("lit", false)],
    source: "src/demo/Street.tsx",
    exportable: true,
  },
  ...trees,
  {
    id: "vegetation.bush",
    name: "Bush",
    category: "vegetation",
    description: "A seeded leafy bush with wind sway.",
    tags: ["bush", "garden", "nature"],
    size: [1.6, 1.2, 1.6],
    params: [num("size", 1, 0.3, 3), seed, color("#4f9a34")],
    source: "src/inkbeat/world/trees.tsx",
    exportable: true,
  },
  {
    id: "props.streetlight",
    name: "Street light",
    category: "props",
    description: "A street lamp on a pole; `on` lights the lamp core and a real point light.",
    tags: ["street", "light", "city"],
    size: [1.6, 6.2, 0.6],
    params: [num("height", 6, 3, 10, 0.5), num("on", 0, 0, 1), color("#ffd9a0"), color("#3a3a42", "pole")],
    source: "src/inkbeat/world/props.tsx",
    exportable: true,
  },
  {
    id: "props.roadsign",
    name: "Road sign",
    category: "props",
    description: "A painted road sign on a post with a title and a subtitle.",
    tags: ["street", "sign", "road"],
    size: [1.8, 2.8, 0.2],
    params: [{ key: "text", type: "text", default: "MAIN ST" }, { key: "sub", type: "text", default: "" }, color("#2f6a4a", "bg"), color("#f4f0e4", "fg")],
    source: "src/inkbeat/world/props.tsx",
    exportable: true,
  },
  {
    id: "props.rock",
    name: "Rock",
    category: "props",
    description: "A seeded boulder.",
    tags: ["rock", "nature"],
    size: [1.2, 0.8, 1.2],
    params: [num("size", 0.6, 0.1, 4), seed, color("#8a8478")],
    source: "src/inkbeat/world/props.tsx",
    exportable: true,
  },
  {
    id: "props.fence",
    name: "Fence",
    category: "props",
    description: "A post-and-rail fence segment (follows terrain when placed on a world).",
    tags: ["fence", "garden", "farm"],
    size: [6, 1.2, 0.3],
    params: [num("length", 6, 1, 20, 0.5), num("height", 1.1, 0.5, 2.5), num("rails", 2, 1, 4, 1), color("#a08060")],
    source: "src/inkbeat/world/props.tsx",
    exportable: true,
  },
  { id: "props.crate", name: "Crate", category: "props", description: "A wooden crate.", tags: ["box", "street", "warehouse"], size: [0.7, 0.7, 0.7], params: [num("s", 0.6, 0.2, 2)], source: "src/demo/Street.tsx", exportable: true },
  { id: "props.barrel", name: "Barrel", category: "props", description: "A banded wooden barrel.", tags: ["barrel", "street", "warehouse"], size: [0.7, 1, 0.7], params: [], source: "src/demo/Street.tsx", exportable: true },
  { id: "props.planter", name: "Planter", category: "props", description: "A street planter with a shrub.", tags: ["plant", "street"], size: [1, 1.1, 0.6], params: [], source: "src/demo/Street.tsx", exportable: true },
  {
    id: "animals.camel",
    name: "Camel",
    category: "animals",
    description: "A dromedary with an optional load; walks with a gait when animated.",
    tags: ["animal", "desert"],
    size: [1, 2.3, 3],
    params: [color("#c9a06a"), sel("load", "none", ["none", "bags", "salt"]), num("scale", 1, 0.5, 1.5)],
    source: "src/inkbeat/world/animals.tsx",
    exportable: true,
  },
];

export const assetMeta = (id: string): AssetMeta | undefined => CATALOG.find((a) => a.id === id);

/** the defaults of an asset merged with overrides */
export const paramsOf = (meta: AssetMeta, over: Record<string, unknown> = {}): Record<string, unknown> => {
  const out: Record<string, unknown> = {};
  for (const p of meta.params) out[p.key] = over[p.key] ?? p.default;
  return { ...out, ...over };
};
