/**
 * One story of `soroe test`, on one page: render and `play`, then the screenshots (visual tests)
 * or the story's other modes.
 */
import type { IndexEntry } from '../../shared/types';
import type { StoryResult } from '../../ui/preview/recorder';
import { isVisualFailure, type VisualResult } from '../visual/visual';
import type { VisualSettings } from '../visual/visualSettings';
import { located, type errorSource } from './errorSource';
import { checkModes, settingsOf } from './modeRuns';
import { isAborted } from './runnerAbort';
import { runStory } from './runnerPage';
import { checkVisual, type prepareVisual } from './visualRunner';

export type StoryCheck = {
  entry: IndexEntry;
  result: StoryResult;
  shots: VisualResult[];
  /** The story passed, so its screenshots were taken (or its modes were run). */
  shot: boolean;
};

export type CheckContext = {
  timeout: number;
  a11y: boolean;
  /** Only in a visual run. */
  visualRun: Awaited<ReturnType<typeof prepareVisual>> | undefined;
  /** `visual` of the config. */
  visual: VisualSettings;
  source: ReturnType<typeof errorSource>;
  signal: AbortSignal | undefined;
};

/** `undefined` when the run was stopped meanwhile: the story has no result then. */
export async function checkStory(
  view: Bun.WebView,
  entry: IndexEntry,
  ctx: CheckContext,
): Promise<StoryCheck | undefined> {
  const { timeout, a11y, visualRun, signal } = ctx;
  const flags = { visual: visualRun !== undefined, a11y };
  const ran = await runStory(view, entry, timeout, flags);
  if (isAborted(signal)) return undefined;
  let result = await located(ran, ctx.source);
  const shot = result.status === 'passed';
  let shots: VisualResult[] = [];
  if (shot) {
    const settings = await settingsOf(view, ctx.visual);
    if (visualRun !== undefined && settings.disable !== true) {
      shots = await checkVisual(view, entry, visualRun, settings, a11y);
    } else {
      const failed = await checkModes(view, entry, settings, timeout, flags);
      if (failed.length > 0)
        result = { ...result, status: 'failed', error: failed.join('\n      ') };
    }
    if (isAborted(signal)) return undefined;
  }
  const visualFailures = shots.filter((r) => isVisualFailure(r)).length;
  if (visualFailures > 0) {
    const error = `visual: ${String(visualFailures)} of ${String(shots.length)} screenshots failed`;
    result = { ...result, status: 'failed', error };
  }
  return { entry, result, shots, shot };
}
