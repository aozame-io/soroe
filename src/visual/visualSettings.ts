/**
 * Settings of the visual tests: `visual` in soroe.config (defaults for every story)
 * and `parameters.visual` on a meta / story (overrides). Both are read without trusting their shape.
 *
 * Keys that Chromatic's `parameters.chromatic` also has use Chromatic's names (`modes`,
 * `diffThreshold`, `disableSnapshot`, `ignoreSelectors`, `cropToViewport`…), so stories written
 * for it keep their meaning: `parameters.chromatic` is read too, below `parameters.visual`.
 */
import { isRecord, stringArray } from '../guards';

/** What to do when a story has no baseline yet. */
export type MissingBaseline = 'write' | 'fail' | 'skip';
export const MISSING_MODES: readonly MissingBaseline[] = ['write', 'fail', 'skip'];

export type Viewport = { width: number; height: number };

export type ColorScheme = 'light' | 'dark';

/**
 * One mode: globals to render the story with (`theme`, `locale`, `viewport`…), as in Chromatic.
 * `prefersColorScheme` is not a global: the browser itself reports that color scheme, so the media
 * query and `matchMedia` follow. `disable: true` turns off a mode inherited from the preview or the meta.
 */
export type VisualMode = Record<string, unknown> & {
  disable?: boolean | undefined;
  prefersColorScheme?: ColorScheme | undefined;
};

export type VisualSettings = {
  /** Skip the screenshot (the story still renders, plays and runs a11y). Same as the `!visual` tag. */
  disable?: boolean | undefined;
  /** Screenshot once per viewport. Default: one 1024×768 viewport. Ignored when `modes` are set. */
  viewports?: Viewport[] | undefined;
  /** One screenshot per mode (globals such as theme, locale or viewport), named after the mode. */
  modes?: Record<string, VisualMode> | undefined;
  /** Extra wait (ms) before the screenshot, after fonts and images are ready. */
  delay?: number | undefined;
  /**
   * Per-pixel colour tolerance, 0 (exact) … 1. Default 0.1, and fainter changes count too where they
   * fill an area.
   */
  threshold?: number | undefined;
  /** Count anti-aliased edge pixels as changes. Default false: they are ignored. */
  diffIncludeAntiAliasing?: boolean | undefined;
  /** How many differing pixels still pass. With no tolerance set, one differing pixel fails. */
  maxDiffPixels?: number | undefined;
  /** Share (0 … 1) of differing pixels that still passes. Both tolerances must hold when both are set. */
  maxDiffPixelRatio?: number | undefined;
  /** CSS selectors painted over before the screenshot (dates, random data, video…). */
  mask?: string[] | undefined;
  /** CSS selectors whose area is left out of the comparison (still visible in the images). */
  ignoreSelectors?: string[] | undefined;
  /** Capture the viewport as is instead of the story's content plus a margin. */
  cropToViewport?: boolean | undefined;
  /** Emulated `prefers-color-scheme`. A mode's own wins. */
  prefersColorScheme?: ColorScheme | undefined;
  /** Emulated `prefers-reduced-motion`. */
  prefersReducedMotion?: 'reduce' | 'no-preference' | undefined;
  /** Emulated `forced-colors`. */
  forcedColors?: 'active' | 'none' | undefined;
  /** Emulated CSS media type. */
  media?: 'print' | 'screen' | undefined;
};

export const DEFAULT_VIEWPORT: Viewport = { width: 1024, height: 768 };

function positive(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined;
}

/** A width, `{ width, height? }`, or `'375x667'`. */
export function toViewport(value: unknown): Viewport | undefined {
  if (typeof value === 'number') return toViewport({ width: value });
  if (typeof value === 'string') {
    const m = /^(?<w>\d+)x(?<h>\d+)$/u.exec(value.trim());
    return m?.groups === undefined
      ? undefined
      : toViewport({ width: Number(m.groups['w']), height: Number(m.groups['h']) });
  }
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

function toModes(value: unknown): Record<string, VisualMode> | undefined {
  if (!isRecord(value)) return undefined;
  const entries = Object.entries(value).filter((e): e is [string, VisualMode] => isRecord(e[1]));
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[]): T | undefined {
  return allowed.find((a) => a === value);
}

export const toColorScheme = (value: unknown): ColorScheme | undefined =>
  oneOf(value, ['light', 'dark']);

function bool(value: unknown): boolean | undefined {
  return typeof value === 'boolean' ? value : undefined;
}

/** `{ … }` from a config file, `parameters.visual` or `parameters.chromatic`. `false` = `{ disable: true }`. */
export function toVisualSettings(value: unknown): VisualSettings {
  if (value === false) return { disable: true };
  if (!isRecord(value)) return {};
  const raw: Partial<Record<keyof VisualSettings, unknown>> = {
    disable: value['disable'] ?? value['disableSnapshot'],
    viewports: toViewports(value['viewports']),
    modes: toModes(value['modes']),
    delay: positive(value['delay']),
    threshold: (() => {
      const t = positive(value['threshold'] ?? value['diffThreshold']);
      return t === undefined ? undefined : Math.min(t, 1);
    })(),
    diffIncludeAntiAliasing: bool(value['diffIncludeAntiAliasing']),
    maxDiffPixels: (() => {
      const n = positive(value['maxDiffPixels']);
      return n === undefined ? undefined : Math.round(n);
    })(),
    maxDiffPixelRatio: (() => {
      const r = positive(value['maxDiffPixelRatio']);
      return r === undefined ? undefined : Math.min(r, 1);
    })(),
    mask: stringArray(value['mask']),
    ignoreSelectors: stringArray(value['ignoreSelectors']),
    cropToViewport: bool(value['cropToViewport']),
    prefersColorScheme: toColorScheme(value['prefersColorScheme']),
    prefersReducedMotion: oneOf(value['prefersReducedMotion'], ['reduce', 'no-preference']),
    forcedColors: oneOf(value['forcedColors'], ['active', 'none']),
    media: oneOf(value['media'], ['print', 'screen']),
  };
  if (typeof raw.disable !== 'boolean') delete raw.disable;
  return Object.fromEntries(Object.entries(raw).filter(([, v]) => v !== undefined));
}

/**
 * Later layers win (config defaults, then meta, then story). Keys a layer leaves out are inherited;
 * `modes` are merged by name, as Storybook merges parameters, so a story can turn one mode off.
 */
export function mergeVisualSettings(...layers: VisualSettings[]): VisualSettings {
  const out: VisualSettings = {};
  for (const layer of layers) {
    const { modes, ...rest } = layer;
    Object.assign(out, rest);
    if (modes !== undefined) out.modes = { ...out.modes, ...modes };
  }
  return out;
}

/**
 * Folder-safe name of a mode: `Dark mobile` → `dark-mobile`. Letters and digits of every script are
 * kept: with ASCII only, `ライト` and `ダーク` both became `mode` and shared one baseline file.
 */
export function modeSlug(name: string): string {
  return (
    name
      .toLowerCase()
      .replaceAll(/[^\p{L}\p{N}]+/gu, '-')
      .replaceAll(/^-|-$/gu, '') || 'mode'
  );
}
