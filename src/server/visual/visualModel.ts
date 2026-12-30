/**
 * The model of the visual settings, for a config file, `parameters.visual` and `parameters.chromatic`
 * alike (docs/DATA.md). The types that users see are in visualSettings.ts.
 */
import {
  boolean,
  fallback,
  guard,
  literal,
  looseObject,
  optional,
  picklist,
  pipe,
  transform,
  union,
  unknown,
} from '#vendor/valibot.js';

import { fieldsOf, itemsOf, Table, tableOf } from '../../shared/model/lists';
import { Path, Word } from '../../shared/model/names';
import { read } from '../../shared/model/read';
import { amount, text } from '../../shared/model/text';
import {
  type ColorScheme,
  DEFAULT_VIEWPORT,
  type Viewport,
  type VisualSettings,
} from './visualSettings';

const Width = amount('Width', { min: 1, max: 100_000, whole: false });
const Height = amount('Height', { min: 0, max: 100_000, whole: false });

/** `375` and `'375x667'` as `{ width, height }`. */
function toSides(value: unknown): unknown {
  if (typeof value === 'number') return { width: value };
  const sides = typeof value === 'string' ? /^(\d+)x(\d+)$/u.exec(value.trim()) : null;
  return sides === null ? value : { width: Number(sides[1]), height: Number(sides[2]) };
}

export const ViewportModel = pipe(
  unknown(),
  transform(toSides),
  fieldsOf({ width: Width, height: Height }),
  guard((v): v is typeof v & { width: number } => v.width !== undefined, 'it has no `width`'),
  transform(({ width, height }): Viewport => ({
    width: Math.round(width),
    height: Math.max(1, Math.round(height ?? DEFAULT_VIEWPORT.height)),
  })),
);

const ColorSchemeModel = picklist(['light', 'dark']);

/** A mode is globals of any name; the two settings among them are ours. */
const Mode = pipe(
  Table,
  looseObject({
    disable: fallback(optional(boolean()), undefined),
    prefersColorScheme: fallback(optional(ColorSchemeModel), undefined),
  }),
);

/** An hour is far more than a story waits. */
const Delay = amount('Delay', { min: 0, max: 3_600_000, whole: false });
const Pixels = pipe(
  amount('Pixels', { min: 0, max: 1_000_000_000, whole: false }),
  transform((count) => Math.round(count)),
);
/** 0 … 1. More than 1 is as much as 1, as it always was. */
const Share = pipe(
  amount('Share', { min: 0, max: 1_000_000, whole: false }),
  transform((share) => Math.min(share, 1)),
);
const Selectors = itemsOf(text('Selector', { min: 1, max: 10_000 }));

const FIELDS = {
  disable: boolean(),
  disableSnapshot: boolean(),
  viewports: itemsOf(ViewportModel),
  modes: tableOf(Word, Mode),
  delay: Delay,
  threshold: Share,
  diffThreshold: Share,
  diffIncludeAntiAliasing: boolean(),
  maxDiffPixels: Pixels,
  maxDiffPixelRatio: Share,
  mask: Selectors,
  ignoreSelectors: Selectors,
  cropToViewport: boolean(),
  prefersColorScheme: ColorSchemeModel,
  prefersReducedMotion: picklist(['reduce', 'no-preference']),
  forcedColors: picklist(['active', 'none']),
  media: picklist(['print', 'screen']),
};

export const VISUAL_FIELDS = Object.keys(FIELDS);

const Settings = pipe(
  fieldsOf(FIELDS),
  transform(({ disableSnapshot, diffThreshold, viewports, modes, ...settings }): VisualSettings => {
    const all: VisualSettings = {
      ...settings,
      disable: settings.disable ?? disableSnapshot,
      threshold: settings.threshold ?? diffThreshold,
      viewports: viewports?.length === 0 ? undefined : viewports,
      modes: Object.keys(modes ?? {}).length === 0 ? undefined : modes,
    };
    // A key that is there wins over the layer below (mergeVisualSettings), also with `undefined`
    return Object.fromEntries(Object.entries(all).filter(([, v]) => v !== undefined));
  }),
);

const Off = pipe(
  literal(false),
  transform((): VisualSettings => ({ disable: true })),
);

export const VisualModel = union([Off, Settings]);

/** Where the files of the visual tests go: in the config only, beside the settings. */
export const VisualFolders = fieldsOf({ dir: Path, reportDir: Path });

/** A width, `{ width, height? }`, or `'375x667'`. */
export const toViewport = (value: unknown): Viewport | undefined => read(ViewportModel, value);

export const toColorScheme = (value: unknown): ColorScheme | undefined =>
  read(ColorSchemeModel, value);

/** `{ … }` from a config file, `parameters.visual` or `parameters.chromatic`. `false` = `{ disable: true }`. */
export const toVisualSettings = (value: unknown): VisualSettings => read(VisualModel, value) ?? {};
