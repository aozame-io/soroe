/**
 * Settings of the visual tests: `visual` in soroe.config (defaults for every story)
 * and `parameters.visual` on a meta / story (overrides). Both are read with visualModel.ts.
 *
 * Keys that Chromatic's `parameters.chromatic` also has use Chromatic's names (`modes`,
 * `diffThreshold`, `disableSnapshot`, `ignoreSelectors`, `cropToViewport`…), so stories written
 * for it keep their meaning: `parameters.chromatic` is read too, below `parameters.visual`.
 */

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

/**
 * Later layers win (config defaults, then meta, then story). Keys a layer leaves out are inherited;
 * `modes` are merged by name, as Storybook merges parameters, so a story can turn one mode off.
 */
export function mergeVisualSettings(...layers: VisualSettings[]): VisualSettings {
  const out: VisualSettings = {};
  layers.forEach((layer) => {
    const { modes, ...rest } = layer;
    Object.assign(out, rest);
    if (modes !== undefined) out.modes = { ...out.modes, ...modes };
  });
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
