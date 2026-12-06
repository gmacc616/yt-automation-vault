// GLB/glTF in and out of the inkbeat look.
// - toExportable(root): a copy of an asset's subtree with toon/custom materials converted to MeshStandardMaterial
//   (color, painted map, emissive, opacity kept), lights and helpers removed, ready for GLTFExporter.
// - exportGLB(root, name): a binary GLB (ArrayBuffer).
// - <GLBModel src=...>: load a GLB from public/ (staticFile) deterministically (delayRender), bounded cache, cloned per
//   use, so imported assets mix with procedural ones in any scene.
import React, { useEffect, useState } from "react";
import { cancelRender, continueRender, delayRender, staticFile } from "remotion";
import * as THREE from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { V3 } from "../types";

type AnyMat = THREE.Material & {
  color?: THREE.Color;
  map?: THREE.Texture | null;
  emissive?: THREE.Color;
  emissiveMap?: THREE.Texture | null;
  emissiveIntensity?: number;
  roughness?: number;
  metalness?: number;
};

const toStandard = (m: AnyMat, cache: Map<THREE.Material, THREE.Material>): THREE.Material => {
  const hit = cache.get(m);
  if (hit) return hit;
  let out: THREE.Material;
  if (m instanceof THREE.MeshStandardMaterial) out = m;
  else {
    out = new THREE.MeshStandardMaterial({
      name: m.name || m.type,
      color: m.color ? m.color.clone() : new THREE.Color("#ffffff"),
      map: m.map ?? null,
      emissive: m.emissive ? m.emissive.clone() : new THREE.Color("#000000"),
      emissiveMap: m.emissiveMap ?? null,
      emissiveIntensity: m.emissiveIntensity ?? 1,
      transparent: m.transparent,
      opacity: m.opacity,
      side: m.side,
      roughness: m.roughness ?? 0.85,
      metalness: m.metalness ?? 0,
      vertexColors: m.vertexColors,
    });
  }
  cache.set(m, out);
  return out;
};

export const toExportable = (root: THREE.Object3D, name: string): THREE.Object3D => {
  root.updateMatrixWorld(true);
  const copy = root.clone(true);
  copy.name = name;
  copy.position.set(0, 0, 0);
  copy.rotation.set(0, 0, 0);
  copy.scale.set(1, 1, 1);
  const drop: THREE.Object3D[] = [];
  const cache = new Map<THREE.Material, THREE.Material>();
  copy.traverse((o) => {
    if ((o as THREE.Light).isLight || (o as THREE.Camera).isCamera) drop.push(o);
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh || (o as THREE.Points).isPoints || (o as THREE.Line).isLine) {
      const m = mesh.material as AnyMat | AnyMat[];
      mesh.material = Array.isArray(m) ? m.map((x) => toStandard(x, cache)) : toStandard(m, cache);
    }
  });
  drop.forEach((o) => o.parent?.remove(o));
  return copy;
};

export const exportGLB = async (root: THREE.Object3D, name: string): Promise<ArrayBuffer> => {
  const out = await new GLTFExporter().parseAsync(toExportable(root, name), { binary: true, onlyVisible: true, maxTextureSize: 1024 });
  return out as ArrayBuffer;
};

// ------------------------------------------------------------------ import
const cache = new Map<string, Promise<THREE.Group>>();
const load = (url: string) => {
  let p = cache.get(url);
  if (!p) {
    if (cache.size > 24) cache.clear();
    p = new GLTFLoader().loadAsync(url).then((g) => g.scene);
    cache.set(url, p);
  }
  return p;
};

/** a GLB from public/ (path relative to public/, e.g. "library/glb/vehicle.sedan.glb") */
export const useGLB = (src: string): THREE.Group | null => {
  const [scene, setScene] = useState<THREE.Group | null>(null);
  const [h] = useState(() => delayRender(`glb ${src}`));
  useEffect(() => {
    load(staticFile(src))
      .then((s) => {
        setScene(s);
        continueRender(h);
      })
      .catch((e) => cancelRender(e));
  }, [src, h]);
  return scene;
};

export const GLBModel: React.FC<{ src: string; p?: V3; yaw?: number; scale?: number; shadows?: boolean }> = ({ src, p = [0, 0, 0], yaw = 0, scale = 1, shadows = true }) => {
  const scene = useGLB(src);
  const obj = React.useMemo(() => {
    if (!scene) return null;
    const c = scene.clone(true);
    c.traverse((o) => {
      o.castShadow = shadows;
      o.receiveShadow = shadows;
    });
    return c;
  }, [scene, shadows]);
  if (!obj) return null;
  return <primitive object={obj} position={p} rotation={[0, yaw, 0]} scale={scale} />;
};
