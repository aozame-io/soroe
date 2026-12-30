/**
 * Taking the screenshots of `soroe test --visual` through the Chrome DevTools Protocol:
 * viewport and media emulation, what to capture (modes, viewports, the story's box), and retaking
 * until the page holds still.
 */
import { isRecord } from '../../shared/guards';
import type { Area } from './imageDiff';
import { sameBytes } from './visual';
import { toColorScheme, toViewport } from './visualModel';
import {
  DEFAULT_VIEWPORT,
  type ColorScheme,
  type Viewport,
  type VisualSettings,
} from './visualSettings';

/** Screenshots taken until two in a row are the same (an animation or late data still moving). */
const MAX_SHOTS = 5;

function isArea(value: unknown): value is Area {
  return (
    isRecord(value) &&
    ['x', 'y', 'width', 'height'].every((k) => typeof value[k] === 'number' && value[k] >= 0)
  );
}

function isRelativeArea(value: unknown): value is Area {
  return (
    isRecord(value) && ['x', 'y', 'width', 'height'].every((k) => typeof value[k] === 'number')
  );
}

export async function setViewport(view: Bun.WebView, v: Viewport): Promise<void> {
  await view.cdp('Emulation.setDeviceMetricsOverride', {
    width: v.width,
    height: v.height,
    deviceScaleFactor: 1,
    mobile: false,
  });
}

/**
 * `prefers-color-scheme`, `prefers-reduced-motion`, `forced-colors` and the media type; empty values
 * reset them. The color scheme is light unless set (as Playwright's), not the one of the OS: headless
 * Chrome on a dark desktop would test and draw every story dark.
 */
export async function setMedia(view: Bun.WebView, s: VisualSettings): Promise<void> {
  await view.cdp('Emulation.setEmulatedMedia', {
    media: s.media ?? '',
    features: [
      { name: 'prefers-color-scheme', value: s.prefersColorScheme ?? 'light' },
      { name: 'prefers-reduced-motion', value: s.prefersReducedMotion ?? '' },
      { name: 'forced-colors', value: s.forcedColors ?? '' },
    ],
  });
}

export const hasMedia = (s: VisualSettings): boolean =>
  s.media !== undefined ||
  s.prefersColorScheme !== undefined ||
  s.prefersReducedMotion !== undefined ||
  s.forcedColors !== undefined;

type Frame = { area: Area; ignore: Area[]; busy: boolean };

/** Freeze the page and measure what to capture: the story's box (or the viewport) and ignored areas. */
export async function prepare(view: Bun.WebView, s: VisualSettings): Promise<Frame> {
  const options = { mask: s.mask, ignore: s.ignoreSelectors, cropToViewport: s.cropToViewport };
  const raw: unknown = await view.evaluate(
    `globalThis.__SOROE__.prepareCapture(${JSON.stringify(options)})`,
  );
  const ignore: unknown = isRecord(raw) ? raw['ignore'] : undefined;
  if (!isArea(raw)) throw new Error('the preview did not report the area to capture');
  if (s.delay !== undefined) await Bun.sleep(s.delay);
  return {
    area: { x: raw.x, y: raw.y, width: raw.width, height: raw.height },
    ignore: Array.isArray(ignore) ? ignore.filter((a) => isRelativeArea(a)) : [],
    busy: Reflect.get(raw, 'busy') === true,
  };
}

export async function capture(
  view: Bun.WebView,
  area: Area,
  viewport: Viewport,
  scale = 1,
): Promise<Uint8Array> {
  const beyond = area.x + area.width > viewport.width || area.y + area.height > viewport.height;
  const shot: unknown = await view.cdp('Page.captureScreenshot', {
    format: 'png',
    // Only when the content is taller / wider than the viewport: it costs a relayout.
    captureBeyondViewport: beyond,
    clip: { ...area, scale },
  });
  if (!isRecord(shot) || typeof shot['data'] !== 'string')
    throw new Error('Chrome returned no screenshot');
  return Uint8Array.fromBase64(shot['data']);
}

/**
 * The screenshot to check. When it equals the baseline it is used at once. Otherwise more are
 * taken until two in a row are the same, so an animation or a late request does not decide the
 * result (`note` says when the page never settled).
 */
export async function stableShot(
  take: () => Promise<Uint8Array>,
  baseline: Uint8Array | undefined,
): Promise<{ png: Uint8Array; note?: string | undefined }> {
  let png = await take();
  if (baseline !== undefined && sameBytes(png, baseline)) return { png };
  // oxlint-disable-next-line no-restricted-syntax -- 前の 1 枚と比べながら順に撮り直す
  for (let shots = 1; shots < MAX_SHOTS; shots += 1) {
    // oxlint-disable-next-line no-await-in-loop -- 同上
    const next = await take();
    if (sameBytes(next, png)) return { png: next };
    if (baseline !== undefined && sameBytes(next, baseline)) return { png: next };
    png = next;
  }
  return {
    png,
    note: `the screenshot kept changing over ${String(MAX_SHOTS)} captures (animation or late data?)`,
  };
}

/**
 * How long (ms) a page that is loading (`aria-busy`) may take. Stories that always show their loading
 * state wait this long too, but only while their screenshot differs from the baseline.
 */
const MAX_LOADING = 1000;

/** The screenshot of the story on screen, once it has loaded and holds still. */
export async function shoot(
  view: Bun.WebView,
  s: VisualSettings,
  viewport: Viewport,
  baseline: Uint8Array | undefined,
  /** Pixels of the picture for each one of the page. */
  scale = 1,
): Promise<{ png: Uint8Array; note?: string | undefined; ignore: Area[] }> {
  let frame = await prepare(view, s);
  if (frame.busy) {
    const png = await capture(view, frame.area, viewport, scale);
    if (baseline !== undefined && sameBytes(png, baseline)) return { png, ignore: frame.ignore };
    await view.evaluate(`globalThis.__SOROE__.untilLoaded(${String(MAX_LOADING)})`);
    frame = await prepare(view, s);
  }
  const { area, ignore } = frame;
  return { ...(await stableShot(() => capture(view, area, viewport, scale), baseline)), ignore };
}

export type Shot = {
  mode?: string | undefined;
  globals?: Record<string, unknown> | undefined;
  prefersColorScheme?: ColorScheme | undefined;
  viewport: Viewport;
};

async function pageViewport(
  view: Bun.WebView,
  globals: Record<string, unknown> = {},
  own?: Viewport,
): Promise<Viewport | undefined> {
  const raw: unknown = await view.evaluate(
    `globalThis.__SOROE__.visualViewport(${[globals, own ?? null, DEFAULT_VIEWPORT].map((v) => JSON.stringify(v)).join(', ')})`,
  );
  return toViewport(raw);
}

/**
 * What to capture for the story on screen: one shot per enabled mode, else one per viewport.
 * A mode's `viewport` global may be a key of `parameters.viewport.options`, `'375x667'`, a width
 * or `{ width, height }`. Without one, the story's own viewport global, then 1024×768, is used.
 */
export async function planShots(view: Bun.WebView, s: VisualSettings): Promise<Shot[]> {
  const storyViewport = (await pageViewport(view)) ?? DEFAULT_VIEWPORT;
  const modes = Object.entries(s.modes ?? {}).filter(([, m]) => m.disable !== true);
  if (modes.length === 0) return (s.viewports ?? [storyViewport]).map((viewport) => ({ viewport }));
  const shots: Shot[] = [];
  // oxlint-disable-next-line no-restricted-syntax -- モードごとにプレビューへ問い合わせる
  for (const [mode, { disable: _disable, prefersColorScheme: scheme, ...globals }] of modes) {
    const prefersColorScheme = toColorScheme(scheme);
    const own = toViewport(globals['viewport']);
    if (own !== undefined) delete globals['viewport'];
    // oxlint-disable-next-line no-await-in-loop -- 同上
    const viewport = (await pageViewport(view, globals, own)) ?? storyViewport;
    shots.push({ mode, globals, prefersColorScheme, viewport });
  }
  return shots;
}
