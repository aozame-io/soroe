/**
 * Baselines and reports of the visual tests (`soroe test --visual`).
 *
 * Baselines are plain PNG files under `<dir>/<platform>/`, meant to be committed. The platform is
 * part of the path because fonts and anti-aliasing differ between macOS, Linux and Windows:
 * comparing across them would only report noise.
 */
import { mkdir, readdir, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import { compareImages, type Area } from './imageDiff';
import { decodePng, encodePng } from './png';
import { percent } from './visualReport';
import {
  DEFAULT_VIEWPORT,
  modeSlug,
  type MissingBaseline,
  type Viewport,
  type VisualSettings,
} from './visualSettings';

export type SnapshotOptions = {
  /** Folder that holds the baselines (already including the platform folder). */
  dir: string;
  /** Folder for the HTML report and the images of failed comparisons. */
  reportDir: string;
  /** Overwrite baselines with the new screenshots instead of comparing. */
  update: boolean;
  missing: MissingBaseline;
};

export type VisualStatus =
  | 'passed'
  | 'new'
  | 'updated'
  | 'changed'
  | 'missing'
  | 'error'
  | 'obsolete';

export type VisualResult = {
  id: string;
  /** `Title › Name`, for humans. */
  label: string;
  viewport: Viewport;
  /** Name of the mode (`parameters.visual.modes`), when the story has modes. */
  mode?: string | undefined;
  /** File name of the baseline inside the snapshot folder. */
  file: string;
  status: VisualStatus;
  diffPixels?: number | undefined;
  diffRatio?: number | undefined;
  message?: string | undefined;
  /** Where the images differ: the box around every changed pixel (only for `changed`). */
  area?: Area | undefined;
  /** Images copied into the report, relative to the report folder. */
  images: { baseline?: string; actual?: string; diff?: string };
};

export function isVisualFailure(r: Pick<VisualResult, 'status'>): boolean {
  return r.status === 'changed' || r.status === 'missing' || r.status === 'error';
}

/** Defaults to `CI` → fail (a forgotten baseline must not pass silently), elsewhere → write. */
export function defaultMissing(
  env: Record<string, string | undefined> = process.env,
): MissingBaseline {
  const ci = env['CI'];
  return ci !== undefined && ci !== '' && ci !== 'false' && ci !== '0' ? 'fail' : 'write';
}

export function platformDir(dir: string, platform: string = process.platform): string {
  return join(dir, platform);
}

/**
 * `button--primary.png`, `button--primary@375x667.png` for any other viewport, and
 * `button--primary.dark-mobile.png` for the mode "Dark mobile" (its viewport is part of the mode).
 */
export function snapshotFile(id: string, viewport: Viewport, mode?: string): string {
  if (mode !== undefined) return `${id}.${modeSlug(mode)}.png`;
  const isDefault =
    viewport.width === DEFAULT_VIEWPORT.width && viewport.height === DEFAULT_VIEWPORT.height;
  return isDefault ? `${id}.png` : `${id}@${String(viewport.width)}x${String(viewport.height)}.png`;
}

/** The baseline's bytes, or `undefined` when there is none yet. */
export async function readBaseline(
  o: SnapshotOptions,
  file: string,
): Promise<Uint8Array | undefined> {
  const f = Bun.file(join(o.dir, file));
  return (await f.exists()) ? f.bytes() : undefined;
}

/** Same bytes: Chrome encodes equal pixels to equal PNG files, so most passing stories stop here. */
export function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  return a.length === b.length && Buffer.compare(a, b) === 0;
}

/**
 * Baselines no story produced in this run (renamed or deleted stories, removed modes or
 * viewports). Only meaningful when every story ran. With `update` they are deleted.
 */
export async function obsoleteBaselines(
  o: SnapshotOptions,
  produced: Iterable<string>,
): Promise<string[]> {
  let files: string[];
  try {
    files = await readdir(o.dir);
  } catch {
    return [];
  }
  const keep = new Set(produced);
  const stale = files.filter((f) => f.endsWith('.png') && !keep.has(f)).toSorted();
  if (o.update)
    await Promise.all(
      stale.map(async (f) => {
        await rm(join(o.dir, f), { force: true });
      }),
    );
  return stale;
}

/** Every tolerance that is set must hold; with none set, any differing pixel fails. */
function within(diffPixels: number, diffRatio: number, s: VisualSettings): boolean {
  const { maxDiffPixels, maxDiffPixelRatio } = s;
  if (maxDiffPixels === undefined && maxDiffPixelRatio === undefined) return diffPixels === 0;
  return (
    (maxDiffPixels === undefined || diffPixels <= maxDiffPixels) &&
    (maxDiffPixelRatio === undefined || diffRatio <= maxDiffPixelRatio)
  );
}

async function save(path: string, data: Uint8Array): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await Bun.write(path, data);
}

/** Compare one screenshot with its baseline (or write the baseline), copying evidence into the report. */
export type CheckExtras = {
  /** Areas left out of the comparison (`ignoreSelectors`), in screenshot pixels. */
  ignore?: Area[] | undefined;
  /** Baseline bytes when the caller already read them (`null` = there is none). */
  baseline?: Uint8Array | null | undefined;
  /** Note added to a failure, e.g. that the screenshots never settled. */
  note?: string | undefined;
};

export async function checkSnapshot(
  o: SnapshotOptions,
  file: string,
  png: Uint8Array,
  settings: VisualSettings,
  extras: CheckExtras = {},
): Promise<
  Pick<VisualResult, 'status' | 'diffPixels' | 'diffRatio' | 'message' | 'area' | 'images'>
> {
  const baselinePath = join(o.dir, file);
  const stem = file.replace(/\.png$/u, '');
  const evidence = (kind: 'baseline' | 'actual' | 'diff'): string => `images/${stem}.${kind}.png`;
  const baselineBytes =
    extras.baseline === undefined ? await readBaseline(o, file) : (extras.baseline ?? undefined);

  if (baselineBytes === undefined) {
    if (o.update || o.missing === 'write') {
      await save(baselinePath, png);
      return { status: 'new', message: extras.note, images: {} };
    }
    await save(join(o.reportDir, evidence('actual')), png);
    return o.missing === 'fail'
      ? {
          status: 'missing',
          message: `no baseline at ${baselinePath} (run with --update and commit it)`,
          images: { actual: evidence('actual') },
        }
      : { status: 'new', images: { actual: evidence('actual') } };
  }

  if (sameBytes(baselineBytes, png))
    return { status: 'passed', diffPixels: 0, diffRatio: 0, images: {} };
  const [baseline, actual] = await Promise.all([
    // `--update` is how a baseline that no longer reads (a merge conflict, a cut-off download) is replaced
    o.update ? decodePng(baselineBytes).catch(() => undefined) : decodePng(baselineBytes),
    decodePng(png),
  ]);
  if (baseline === undefined) {
    await save(baselinePath, png);
    return { status: 'updated', message: extras.note, images: {} };
  }
  const options = {
    threshold: settings.threshold,
    includeAntiAliasing: settings.diffIncludeAntiAliasing,
    // A threshold of the project's own says how much a color may differ
    faintAreas: settings.threshold === undefined,
    ignore: extras.ignore,
  };
  const result = compareImages(baseline, actual, options);
  const { diffPixels, diffRatio } = result;
  if (result.sameSize && within(diffPixels, diffRatio, settings))
    return { status: 'passed', diffPixels, diffRatio, images: {} };
  if (o.update) {
    await save(baselinePath, png);
    return { status: 'updated', diffPixels, diffRatio, images: {} };
  }
  const { diff } = compareImages(baseline, actual, { ...options, diffImage: true });
  await Promise.all([
    save(join(o.reportDir, evidence('baseline')), baselineBytes),
    save(join(o.reportDir, evidence('actual')), png),
    diff === undefined
      ? undefined
      : save(join(o.reportDir, evidence('diff')), await encodePng(diff)),
  ]);
  const size = result.sameSize
    ? ''
    : ` (baseline ${String(baseline.width)}×${String(baseline.height)}, screenshot ${String(actual.width)}×${String(actual.height)})`;
  const faint =
    result.faintPixels > 0 && result.faintPixels === diffPixels ? ': a faint color change' : '';
  const note = extras.note === undefined ? '' : `; ${extras.note}`;
  return {
    status: 'changed',
    diffPixels,
    diffRatio,
    message: `${String(diffPixels)} px differ (${percent(diffRatio)})${size}${faint}${note}`,
    area: result.area,
    images: {
      baseline: evidence('baseline'),
      actual: evidence('actual'),
      diff: evidence('diff'),
    },
  };
}
