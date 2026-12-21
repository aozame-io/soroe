/**
 * Settings of the visual tests: `visual` in web-catalog.config (defaults for every story)
 * and `parameters.visual` on a meta / story (overrides). Both are read without trusting their shape.
 */
import { isRecord, stringArray } from './guards';

export type Viewport = { width: number; height: number };

export type VisualSettings = {
  /** Skip the screenshot (the story still renders, plays and runs a11y). Same as the `!visual` tag. */
  disable?: boolean | undefined;
  /** Screenshot once per viewport. Default: one 1024×768 viewport. */
  viewports?: Viewport[] | undefined;
  /** Extra wait (ms) before the screenshot, after fonts and images are ready. */
  delay?: number | undefined;
  /** Per-pixel colour tolerance, 0 (exact) … 1. Default 0.1. */
  threshold?: number | undefined;
  /** How many differing pixels still pass. With no tolerance set, one differing pixel fails. */
  maxDiffPixels?: number | undefined;
  /** Share (0 … 1) of differing pixels that still passes. Both tolerances must hold when both are set. */
  maxDiffPixelRatio?: number | undefined;
  /** CSS selectors painted over before the screenshot (dates, random data, video…). */
  mask?: string[] | undefined;
};

export const DEFAULT_VIEWPORT: Viewport = { width: 1024, height: 768 };

function positive(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined;
}

function toViewport(value: unknown): Viewport | undefined {
  if (typeof value === 'number') return toViewport({ width: value });
  if (!isRecord(value)) return undefined;
  const width = positive(value['width']);
  if (width === undefined || width < 1) return undefined;
  const height = positive(value['height']) ?? DEFAULT_VIEWPORT.height;
  return { width: Math.round(width), height: Math.max(1, Math.round(height)) };
}

function toViewports(value: unknown): Viewport[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const list = value.map(toViewport).filter((v) => v !== undefined);
  return list.length > 0 ? list : undefined;
}

/** `{ … }` from a config file or `parameters.visual`. `false` means `{ disable: true }`. */
export function toVisualSettings(value: unknown): VisualSettings {
  if (value === false) return { disable: true };
  if (!isRecord(value)) return {};
  const out: VisualSettings = {};
  if (typeof value['disable'] === 'boolean') out.disable = value['disable'];
  const viewports = toViewports(value['viewports']);
  if (viewports !== undefined) out.viewports = viewports;
  const delay = positive(value['delay']);
  if (delay !== undefined) out.delay = delay;
  const threshold = positive(value['threshold']);
  if (threshold !== undefined) out.threshold = Math.min(threshold, 1);
  const maxDiffPixels = positive(value['maxDiffPixels']);
  if (maxDiffPixels !== undefined) out.maxDiffPixels = Math.round(maxDiffPixels);
  const ratio = positive(value['maxDiffPixelRatio']);
  if (ratio !== undefined) out.maxDiffPixelRatio = Math.min(ratio, 1);
  const mask = stringArray(value['mask']);
  if (mask !== undefined) out.mask = mask;
  return out;
}

/** Later layers win (config defaults, then meta, then story). Keys a layer leaves out are inherited. */
export function mergeVisualSettings(...layers: VisualSettings[]): VisualSettings {
  const out: VisualSettings = {};
  for (const layer of layers) Object.assign(out, layer);
  return out;
}
