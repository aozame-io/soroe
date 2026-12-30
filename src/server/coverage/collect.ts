/**
 * Collects coverage from the test pages: Chrome's precise coverage (V8), started before the page
 * loads, and taken once the page has run its stories.
 */
import { join } from 'node:path';

import { log } from '../../shared/log';
import { withTimeout } from '../../shared/timeout';
import { coverageFilter, writeCoverage, type CoverageFilter, type CoverageResult } from './report';
import { inlineSourceMap, type DecodedMap } from './sourceMap';
import { addScript, mergeCoverage, type CoverageMap, type V8Function } from './v8';

const ANSWER_WITHIN = 15_000;

type ScriptCoverage = { url: string; functions: V8Function[] };

/** Starts recording; call before the page loads the catalog. */
export async function startCoverage(view: Bun.WebView): Promise<void> {
  await view.cdp('Profiler.enable');
  await view.cdp('Profiler.startPreciseCoverage', { callCount: true, detailed: true });
}

/**
 * Adds what `view` ran to `into`. Scripts are read back from the build output (`outDir`, served at
 * `baseUrl`); `pathOf` decides which original files count.
 */
async function takeCoverage(
  view: Bun.WebView,
  into: CoverageMap,
  { outDir, baseUrl, pathOf, maps }: {
    outDir: string;
    baseUrl: string;
    pathOf: (source: string) => string | undefined;
    /** Decoded maps by script URL, shared by the pages (they load the same chunks). */
    maps: Map<string, DecodedMap | undefined>;
  },
): Promise<void> {
  // A page whose story loops forever never answers
  const { result } = await withTimeout(
    view.cdp<{ result: ScriptCoverage[] }>('Profiler.takePreciseCoverage'),
    ANSWER_WITHIN,
    'the coverage of a page',
  );
  const page: CoverageMap = new Map();
  // oxlint-disable-next-line no-restricted-syntax -- 1 チャンクずつ読む（初回だけ）
for (const script of result) {
    if (!script.url.startsWith(baseUrl)) continue;
    if (!maps.has(script.url)) {
      const file = Bun.file(join(outDir, new URL(script.url).pathname));
      // oxlint-disable-next-line no-await-in-loop -- 同上
      maps.set(script.url, (await file.exists()) ? inlineSourceMap(await file.text()) : undefined);
    }
    const map = maps.get(script.url);
    if (map !== undefined) addScript(page, map, script.functions, pathOf);
  }
  mergeCoverage(into, page);
}

/**
 * Takes the coverage of every page, writes the reports to `dir` (with `html`, pages to browse
 * too) and returns the summary.
 */
export async function collectCoverage(
  views: Bun.WebView[],
  outDir: string,
  baseUrl: string,
  built: { root: string; coverage: CoverageFilter },
  dir: string,
  html = false,
): Promise<CoverageResult> {
  const map: CoverageMap = new Map();
  const options = {
    outDir,
    baseUrl,
    pathOf: coverageFilter(built.root, built.coverage),
    maps: new Map<string, DecodedMap | undefined>(),
  };
  // oxlint-disable-next-line no-restricted-syntax -- ページを順に読む（同じチャンクの地図を共有する）
for (const view of views) {
    try {
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await takeCoverage(view, map, options);
    } catch (error) {
      log.warn(`${error instanceof Error ? error.message : String(error)}: it is left out`);
    }
  }
  return writeCoverage(map, dir, built.root, html);
}
