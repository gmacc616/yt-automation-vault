#!/usr/bin/env node
// Asset library CLI (run from the project root; Node >= 22.18 reads the .ts catalog directly).
//   node scripts/library.mjs catalog                       public/library/catalog.json + the browser page index.html
//   node scripts/library.mjs thumbs   [ids] [--quality q]  thumbnails (frame 0, 3/4 view) -> public/library/thumbs/<id>.jpg
//   node scripts/library.mjs export   [ids]                GLB per asset -> public/library/glb/<id>.glb
//   node scripts/library.mjs check    [ids]                validate each GLB + re-render it through GLBPreview
//                                                          -> out/library/check/<id>.jpg (side by side with the thumb)
//   node scripts/library.mjs turntable <ids> [--quality q] 4 s orbit MP4 -> out/library/turntables/<id>.mp4
//   node scripts/library.mjs web                           a publishable copy in out/library/web/ (models as embedded
//                                                          .gltf.json, since some hosts don't serve .glb)
//   node scripts/library.mjs all                           export, thumbs, check, catalog
// Options: --gl swangle|angle|egl (default swangle: CPU, works in the cloud; angle needs a GPU), --mood day,
//   --quality preview|standard|high|cinematic (thumbs default preview).
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bundle } from "@remotion/bundler";
import { openBrowser, renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { CATALOG, CATEGORIES } from "../src/inkbeat/lib/catalog.ts";
import { QUALITY } from "../src/inkbeat/lib/quality.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const LIB = path.join(ROOT, "public/library");
const OUT = path.join(ROOT, "out/library");

const argv = process.argv.slice(2);
const opt = (k, d) => {
  const i = argv.indexOf(`--${k}`);
  return i >= 0 ? argv[i + 1] : d;
};
const cmd = argv[0];
const ids = argv.slice(1).filter((a, i, all) => !a.startsWith("--") && !(i > 0 && all[i - 1].startsWith("--")));
const gl = opt("gl", "swangle");
const mood = opt("mood", "day");
const pick = () => {
  const list = ids.length ? CATALOG.filter((a) => ids.includes(a.id)) : CATALOG;
  const unknown = ids.filter((i) => !CATALOG.some((a) => a.id === i));
  if (unknown.length) throw new Error(`unknown ids: ${unknown.join(", ")}`);
  return list;
};
const mkdir = (d) => fs.mkdirSync(d, { recursive: true });
const chromiumOptions = { gl };
const timeoutInMilliseconds = 240000;

let serveUrl;
const getBundle = async () => {
  if (!serveUrl) {
    process.stdout.write("bundling... ");
    serveUrl = await bundle({ entryPoint: path.join(ROOT, "src/index.ts"), outDir: path.join(ROOT, "build/library"), publicDir: path.join(ROOT, "public") });
    console.log("ok");
  }
  return serveUrl;
};
let browser;
const getBrowser = async () => (browser ??= await openBrowser("chrome", { chromiumOptions }));
const still = async (compId, inputProps, output, scale) => {
  const url = await getBundle();
  const puppeteerInstance = await getBrowser();
  const composition = await selectComposition({ serveUrl: url, id: compId, inputProps, chromiumOptions, timeoutInMilliseconds, puppeteerInstance });
  await renderStill({ serveUrl: url, composition, inputProps, output, frame: 0, scale, imageFormat: "jpeg", jpegQuality: 88, chromiumOptions, timeoutInMilliseconds, overwrite: true, puppeteerInstance });
};

// ------------------------------------------------------------------ GLB checks (no browser needed)
export const inspectGLB = (file) => {
  const b = fs.readFileSync(file);
  if (b.readUInt32LE(0) !== 0x46546c67) throw new Error("not a GLB (bad magic)");
  if (b.readUInt32LE(4) !== 2) throw new Error("not glTF 2.0");
  if (b.readUInt32LE(8) !== b.length) throw new Error("length field does not match the file");
  const jsonLen = b.readUInt32LE(12);
  if (b.readUInt32LE(16) !== 0x4e4f534a) throw new Error("first chunk is not JSON");
  const j = JSON.parse(b.subarray(20, 20 + jsonLen).toString("utf8"));
  const n = (k) => (j[k] ?? []).length;
  const tris = (j.meshes ?? []).reduce((s, m) => s + m.primitives.reduce((t, p) => t + (p.indices !== undefined ? j.accessors[p.indices].count : j.accessors[p.attributes.POSITION].count) / 3, 0), 0);
  const instanced = (j.nodes ?? []).filter((nd) => nd.extensions?.EXT_mesh_gpu_instancing).length;
  const info = { bytes: b.length, nodes: n("nodes"), meshes: n("meshes"), materials: n("materials"), textures: n("textures"), images: n("images"), triangles: Math.round(tris), instanced, extensions: j.extensionsUsed ?? [] };
  if (!info.meshes) throw new Error("no meshes");
  return info;
};

// ------------------------------------------------------------------ commands
const thumbs = async () => {
  const q = QUALITY[opt("quality", "preview")];
  mkdir(path.join(LIB, "thumbs"));
  for (const a of pick()) {
    const t0 = Date.now();
    await still("AssetPreview", { id: a.id, mood, quality: opt("quality", "preview") }, path.join(LIB, "thumbs", `${a.id}.jpg`), q.renderScale);
    console.log(`thumb ${a.id} ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  }
};

const exportAll = async () => {
  mkdir(path.join(LIB, "glb"));
  mkdir(OUT);
  const got = new Map();
  const server = http.createServer((req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "*");
    res.setHeader("Access-Control-Allow-Private-Network", "true");
    if (req.method === "OPTIONS") return res.end();
    const m = req.url?.match(/^\/glb\/(.+)$/);
    if (req.method !== "POST" || !m) return res.writeHead(404).end();
    const id = decodeURIComponent(m[1]);
    const parts = [];
    req.on("data", (c) => parts.push(c));
    req.on("end", () => {
      const file = path.join(LIB, "glb", `${id}.glb`);
      fs.writeFileSync(file, Buffer.concat(parts));
      got.set(id, file);
      res.end("ok");
    });
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const port = server.address().port;
  try {
    for (const a of pick().filter((x) => x.exportable)) {
      const t0 = Date.now();
      await still("AssetPreview", { id: a.id, mood, quality: "preview", exportPort: port }, path.join(OUT, "export-frame.jpg"), 0.25);
      if (!got.has(a.id)) throw new Error(`export ${a.id}: no GLB received`);
      const info = inspectGLB(got.get(a.id));
      console.log(`glb ${a.id}: ${(info.bytes / 1024).toFixed(0)} KB, ${info.meshes} meshes, ${info.materials} materials, ${info.textures} textures, ${info.triangles} tris (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
    }
  } finally {
    server.close();
  }
};

const check = async () => {
  mkdir(path.join(OUT, "check"));
  let bad = 0;
  for (const a of pick().filter((x) => x.exportable)) {
    const file = path.join(LIB, "glb", `${a.id}.glb`);
    if (!fs.existsSync(file)) {
      console.log(`MISSING ${a.id} (run export first)`);
      bad++;
      continue;
    }
    try {
      inspectGLB(file);
      const img = path.join(OUT, "check", `${a.id}.jpg`);
      await still("GLBPreview", { src: `library/glb/${a.id}.glb`, mood, quality: "preview" }, img, 0.4);
      const thumb = path.join(LIB, "thumbs", `${a.id}.jpg`);
      if (fs.existsSync(thumb)) {
        execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", thumb, "-i", img, "-filter_complex", "[0][1]scale2ref[a][b];[a][b]hstack", path.join(OUT, "check", `${a.id}.pair.jpg`)]);
      }
      console.log(`ok ${a.id}`);
    } catch (e) {
      bad++;
      console.log(`FAIL ${a.id}: ${e.message}`);
    }
  }
  if (bad) process.exitCode = 1;
};

const turntable = async () => {
  const qid = opt("quality", "standard");
  const url = await getBundle();
  mkdir(path.join(OUT, "turntables"));
  for (const a of pick()) {
    const inputProps = { id: a.id, mood, quality: qid, turntable: true };
    const composition = await selectComposition({ serveUrl: url, id: "AssetPreview", inputProps, chromiumOptions, timeoutInMilliseconds });
    await renderMedia({ serveUrl: url, composition, inputProps, codec: "h264", crf: 18, scale: QUALITY[qid].renderScale, concurrency: 1, chromiumOptions, timeoutInMilliseconds, outputLocation: path.join(OUT, "turntables", `${a.id}.mp4`), overwrite: true });
    console.log(`turntable ${a.id}`);
  }
};

const vendorViewer = () => {
  const three = path.join(ROOT, "node_modules/three");
  const v = path.join(LIB, "vendor");
  const files = [
    ["build/three.module.js", "three.module.js"],
    ["build/three.core.js", "three.core.js"],
    ["examples/jsm/controls/OrbitControls.js", "addons/controls/OrbitControls.js"],
    ["examples/jsm/loaders/GLTFLoader.js", "addons/loaders/GLTFLoader.js"],
    ["examples/jsm/utils/BufferGeometryUtils.js", "addons/utils/BufferGeometryUtils.js"],
    ["examples/jsm/utils/SkeletonUtils.js", "addons/utils/SkeletonUtils.js"],
    ["examples/jsm/environments/RoomEnvironment.js", "addons/environments/RoomEnvironment.js"],
  ];
  for (const [from, to] of files) {
    mkdir(path.dirname(path.join(v, to)));
    fs.copyFileSync(path.join(three, from), path.join(v, to));
  }
};

const catalog = () => {
  mkdir(LIB);
  const entries = CATALOG.map((a) => {
    const thumb = `thumbs/${a.id}.jpg`;
    const glb = `glb/${a.id}.glb`;
    const has = (p) => fs.existsSync(path.join(LIB, p));
    return { ...a, thumbnail: has(thumb) ? thumb : null, glb: has(glb) ? glb : null, glbInfo: has(glb) ? inspectGLB(path.join(LIB, glb)) : null };
  });
  const data = { generated: new Date().toISOString().slice(0, 10), categories: CATEGORIES, assets: entries, quality: QUALITY };
  fs.writeFileSync(path.join(LIB, "catalog.json"), JSON.stringify(data, null, 2));
  vendorViewer();
  const tpl = fs.readFileSync(path.join(ROOT, "scripts/library-page.html"), "utf8");
  fs.writeFileSync(path.join(LIB, "index.html"), tpl.replace("/*CATALOG*/null", JSON.stringify(data)));
  console.log(`catalog: ${entries.length} assets, ${entries.filter((e) => e.thumbnail).length} thumbs, ${entries.filter((e) => e.glb).length} GLBs -> public/library/index.html`);
};

/** GLB -> embedded glTF JSON (same scene; the binary chunk becomes a base64 data URI) */
const glbToGltfJson = (file) => {
  const b = fs.readFileSync(file);
  const jsonLen = b.readUInt32LE(12);
  const j = JSON.parse(b.subarray(20, 20 + jsonLen).toString("utf8"));
  const binStart = 20 + jsonLen;
  if (binStart < b.length) {
    const binLen = b.readUInt32LE(binStart);
    const bin = b.subarray(binStart + 8, binStart + 8 + binLen);
    j.buffers[0].uri = `data:application/octet-stream;base64,${bin.toString("base64")}`;
  }
  return JSON.stringify(j);
};

const web = () => {
  catalog();
  const W = path.join(OUT, "web");
  fs.rmSync(W, { recursive: true, force: true });
  mkdir(path.join(W, "models"));
  fs.cpSync(path.join(LIB, "thumbs"), path.join(W, "thumbs"), { recursive: true });
  fs.cpSync(path.join(LIB, "vendor"), path.join(W, "vendor"), { recursive: true });
  const data = JSON.parse(fs.readFileSync(path.join(LIB, "catalog.json"), "utf8"));
  for (const a of data.assets) {
    if (!a.glb) continue;
    const rel = `models/${a.id}.gltf.json`;
    fs.writeFileSync(path.join(W, rel), glbToGltfJson(path.join(LIB, a.glb)));
    a.model = rel;
  }
  const tpl = fs.readFileSync(path.join(ROOT, "scripts/library-page.html"), "utf8");
  fs.writeFileSync(path.join(W, "index.html"), tpl.replace("/*CATALOG*/null", JSON.stringify(data)));
  console.log(`web: ${W}`);
};

const run = { web, catalog, thumbs, export: exportAll, check, turntable, // a bundle copies public/ when it is made: re-bundle after export so the new GLBs are served
  all: async () => (await exportAll(), (serveUrl = undefined), await thumbs(), await check(), catalog()) }[cmd];
if (!run) {
  console.log(fs.readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1, 13).join("\n"));
  process.exit(cmd ? 1 : 0);
}
try {
  await run();
} finally {
  await browser?.close({ silent: true });
}
