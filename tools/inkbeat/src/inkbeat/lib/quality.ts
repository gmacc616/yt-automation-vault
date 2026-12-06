// Render quality presets. `standard` is the classic inkbeat look (no overrides); the others trade speed for fidelity.
// Used by View (shadow map, DOF, bloom, ink buffers) and by scripts/library.mjs (render scale, motion-blur sub-frames).
export type QualityId = "preview" | "standard" | "high" | "cinematic";

export type QualityPreset = {
  label: string;
  /** --scale for stills/renders, relative to the composition size (1080 wide) */
  renderScale: number;
  /** key-light shadow map override; undefined = the mood's own */
  shadowMap?: number;
  dof: boolean;
  bloom: boolean;
  /** ink depth/normal buffer resolution; undefined = the mood's own (2) */
  inkSupersample?: 1 | 2;
  /** sub-frames per output frame for motion blur (1 = off; render-and-qa.md) */
  motionBlurSub: number;
};

export const QUALITY: Record<QualityId, QualityPreset> = {
  preview: { label: "Preview (fast iteration)", renderScale: 0.4, shadowMap: 1024, dof: false, bloom: false, inkSupersample: 1, motionBlurSub: 1 },
  standard: { label: "Standard", renderScale: 1, dof: true, bloom: true, motionBlurSub: 1 },
  high: { label: "High quality", renderScale: 1.3333333333333333, shadowMap: 4096, dof: true, bloom: true, inkSupersample: 2, motionBlurSub: 4 },
  cinematic: { label: "Cinematic", renderScale: 2, shadowMap: 4096, dof: true, bloom: true, inkSupersample: 2, motionBlurSub: 8 },
};

export const QUALITY_IDS = Object.keys(QUALITY) as QualityId[];
