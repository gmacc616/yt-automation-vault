// The asset library stage: any catalog asset (or an imported GLB) alone on a painted floor, framed from its bounds,
// in a mood and a quality preset. turntable = one full orbit over the composition; frame 0 is the 3/4 thumbnail view.
// exportPort: export the asset to GLB at frame 0 and POST it to scripts/library.mjs (http://127.0.0.1:<port>/glb/<id>).
import { useThree } from "@react-three/fiber";
import React, { useEffect, useRef, useState } from "react";
import { AbsoluteFill, cancelRender, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { useFonts } from "../inkbeat/core/frame";
import { M, cylG } from "../inkbeat/core/kit";
import { View } from "../inkbeat/core/View";
import type { Cam } from "../inkbeat/core/View";
import { assetMeta, paramsOf } from "../inkbeat/lib/catalog";
import { exportGLB, useGLB } from "../inkbeat/lib/glb";
import type { QualityId } from "../inkbeat/lib/quality";
import { RENDERERS } from "../inkbeat/lib/renderers";
import type { V3 } from "../inkbeat/types";

export type AssetPreviewProps = {
  id: string;
  params?: Record<string, unknown>;
  mood?: string;
  quality?: QualityId;
  turntable?: boolean;
  /** degrees, start angle of the orbit (0 = straight at the front) */
  angle?: number;
  /** degrees above the horizon */
  elevation?: number;
  exportPort?: number;
};

const D2R = Math.PI / 180;

/** a camera that fits a [w, h, d] box standing on y = 0 */
export const frameBox = (size: V3, angleDeg: number, elevDeg: number, fov = 30, aspect = 1, center?: V3): Cam => {
  const [w, h, d] = size;
  const r = 0.5 * Math.hypot(w, h, d);
  const vfov = fov * D2R;
  const hfov = 2 * Math.atan(Math.tan(vfov / 2) * aspect);
  const dist = (r / Math.sin(Math.min(vfov, hfov) / 2)) * 1.12;
  const look: V3 = center ?? [0, h * 0.45, 0];
  const a = angleDeg * D2R;
  const e = elevDeg * D2R;
  const pos: V3 = [look[0] + dist * Math.sin(a) * Math.cos(e), look[1] + dist * Math.sin(e), look[2] + dist * Math.cos(a) * Math.cos(e)];
  return { pos, look, fov };
};

/** measures the real bounds of the asset once (after it mounts) so framing never crops */
const Measure: React.FC<{ target: React.RefObject<THREE.Group | null>; onBox: (size: V3, center: V3) => void; fallback: V3 }> = ({ target, onBox, fallback }) => {
  React.useLayoutEffect(() => {
    const g = target.current;
    const b = new THREE.Box3();
    if (g) {
      g.updateMatrixWorld(true);
      b.setFromObject(g, true);
    }
    if (b.isEmpty()) onBox(fallback, [0, fallback[1] * 0.45, 0]);
    else {
      const s = b.getSize(new THREE.Vector3());
      const c = b.getCenter(new THREE.Vector3());
      onBox([s.x, s.y, s.z], [c.x, c.y, c.z]);
    }
  }, [target, onBox, fallback]);
  return null;
};

const Exporter: React.FC<{ target: React.RefObject<THREE.Group | null>; id: string; port: number }> = ({ target, id, port }) => {
  const [h] = useState(() => delayRender(`export ${id}`));
  const { invalidate } = useThree();
  useEffect(() => {
    invalidate();
    const go = async () => {
      await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
      if (!target.current) throw new Error("export: asset group missing");
      const glb = await exportGLB(target.current, id);
      const res = await fetch(`http://127.0.0.1:${port}/glb/${encodeURIComponent(id)}`, { method: "POST", body: glb });
      if (!res.ok) throw new Error(`export: upload ${res.status}`);
      continueRender(h);
    };
    go().catch((e) => cancelRender(e));
  }, [h, id, port, target, invalidate]);
  return null;
};

const Stage: React.FC<{ size: V3; center?: V3; mood: string; quality?: QualityId; turntable: boolean; angle: number; elevation: number; t: number; children: React.ReactNode }> = ({ size, center, mood, quality, turntable, angle, elevation, t, children }) => {
  const f = useCurrentFrame();
  const { durationInFrames, width, height } = useVideoConfig();
  const a = angle + (turntable ? (360 * f) / durationInFrames : 0);
  const cam = frameBox(size, a, elevation, 30, width / height, center);
  const r = 0.5 * Math.hypot(...size);
  const floor = Math.max(14, r * 5);
  return (
    <View mood={mood} cam={cam} t={t} focus={cam.look} blur={0.3} quality={quality} shadowExtent={Math.max(8, r * 2.6)} far={Math.max(600, floor * 4)} width={width} height={height}>
      <M g={cylG(floor, floor, 0.1, 72)} c="#cfc6b6" tex="plaster" ts={3} p={[0, -0.05, 0]} />
      {children}
    </View>
  );
};

export const AssetPreview: React.FC<AssetPreviewProps> = ({ id, params, mood = "day", quality, turntable = false, angle = -35, elevation = 16, exportPort }) => {
  const ready = useFonts();
  const f = useCurrentFrame();
  const ref = useRef<THREE.Group>(null);
  const [box, setBox] = useState<{ size: V3; center: V3 } | null>(null);
  const onBox = React.useCallback((size: V3, center: V3) => setBox({ size, center }), []);
  // hold the frame until the measured framing has been drawn (two animation frames after the box arrives)
  const [hold] = useState(() => delayRender("measure"));
  useEffect(() => {
    if (box) requestAnimationFrame(() => requestAnimationFrame(() => continueRender(hold)));
  }, [box, hold]);
  const meta = assetMeta(id);
  const R = RENDERERS[id];
  if (!meta || !R) throw new Error(`unknown asset id "${id}" (lib/catalog.ts + lib/renderers.tsx)`);
  if (!ready) return <AbsoluteFill style={{ background: "#1a1220" }} />;
  const P = paramsOf(meta, params);
  const size = box?.size ?? (R.size ? R.size(P) : meta.size);
  const t = exportPort ? 0 : f / 30;
  return (
    <AbsoluteFill style={{ background: "#1a1220" }}>
      <Stage size={size} center={box ? [box.center[0], box.center[1], box.center[2]] : undefined} mood={mood} quality={quality} turntable={turntable} angle={angle} elevation={elevation} t={t}>
        <group ref={ref} name={id}>
          {R.render(P, t)}
        </group>
        {box ? null : <Measure target={ref} onBox={onBox} fallback={size} />}
        {exportPort ? <Exporter target={ref} id={id} port={exportPort} /> : null}
      </Stage>
    </AbsoluteFill>
  );
};

/** an imported GLB (public/<src>) on the same stage: the round-trip check for exports, and the preview for bought or
 *  downloaded models */
export const GLBPreview: React.FC<{ src: string; mood?: string; quality?: QualityId; turntable?: boolean; angle?: number; elevation?: number }> = ({ src, mood = "day", quality, turntable = false, angle = -35, elevation = 16 }) => {
  const ready = useFonts();
  const f = useCurrentFrame();
  const scene = useGLB(src);
  const obj = React.useMemo(() => {
    if (!scene) return null;
    const c = scene.clone(true);
    c.traverse((o) => {
      o.castShadow = true;
      o.receiveShadow = true;
    });
    return c;
  }, [scene]);
  if (!ready || !obj) return <AbsoluteFill style={{ background: "#1a1220" }} />;
  const box = new THREE.Box3().setFromObject(obj);
  const s = box.getSize(new THREE.Vector3());
  const c = box.getCenter(new THREE.Vector3());
  return (
    <AbsoluteFill style={{ background: "#1a1220" }}>
      <Stage size={[s.x, s.y, s.z]} mood={mood} quality={quality} turntable={turntable} angle={angle} elevation={elevation} t={f / 30}>
        <primitive object={obj} position={[-c.x, -box.min.y, -c.z]} />
      </Stage>
    </AbsoluteFill>
  );
};
