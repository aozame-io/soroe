/**
 * Modes (`parameters.visual.modes`: a theme, a locale, dark, a phone) in `soroe test`: the story runs
 * again in each one, play function and accessibility check included. With `--visual` the screenshots
 * go through the same runs (./visualRunner.ts).
 */
import { isRecord } from '../../shared/guards';
import type { IndexEntry } from '../../shared/types';
import type { StoryResult } from '../../ui/preview/recorder';
import { hasMedia, planShots, setMedia, setViewport, type Shot } from '../visual/visualCapture';
import { toVisualSettings } from '../visual/visualModel';
import {
  DEFAULT_VIEWPORT,
  mergeVisualSettings,
  type VisualSettings,
} from '../visual/visualSettings';
import { isHeld, runStory, type RunFlags } from './runnerPage';

/** The settings of the story on screen: the config's, then its `chromatic` and `visual` parameters. */
export async function settingsOf(
  view: Bun.WebView,
  defaults: VisualSettings,
): Promise<VisualSettings> {
  const fromStory: unknown = await view.evaluate('globalThis.__SOROE__.visualParameters()');
  const layers = isRecord(fromStory) ? fromStory : {};
  return mergeVisualSettings(
    defaults,
    toVisualSettings(layers['chromatic']),
    toVisualSettings(layers['visual']),
  );
}

/** Why a story failed, in one line. */
function reasonOf(result: StoryResult): string {
  if (result.error !== undefined) return result.error;
  const violations = result.a11yMode === 'error' ? result.a11y : [];
  return violations.length === 0
    ? 'the story failed'
    : violations.map((v) => `a11y ${v.impact}: ${v.help} (${v.id})`).join('; ');
}

/** Whether the story on screen, which ran without a mode, already looks as this shot wants it. */
const isPlain = ({ globals = {}, prefersColorScheme, viewport }: Shot): boolean =>
  Object.keys(globals).length === 0 &&
  prefersColorScheme === undefined &&
  viewport.width === DEFAULT_VIEWPORT.width &&
  viewport.height === DEFAULT_VIEWPORT.height;

/** Makes the page a shot's size and color scheme, and runs the story in its mode. Throws when it fails. */
export async function enterShot(
  view: Bun.WebView,
  entry: IndexEntry,
  shot: Shot,
  first: boolean,
  settings: VisualSettings,
  timeout: number,
  flags: RunFlags,
): Promise<void> {
  await setViewport(view, shot.viewport);
  if (shot.mode === undefined || (first && isPlain(shot))) return;
  const { prefersColorScheme = settings.prefersColorScheme, globals } = shot;
  await setMedia(view, { ...settings, prefersColorScheme });
  const result = await runStory(view, entry, timeout, { ...flags, globals });
  if (result.status === 'failed')
    throw new Error(`the story failed in this mode: ${reasonOf(result)}`);
}

/** Back to what a story without modes expects. */
export async function leaveShots(
  view: Bun.WebView,
  shots: Shot[],
  settings: VisualSettings,
): Promise<void> {
  await setViewport(view, DEFAULT_VIEWPORT);
  if (hasMedia(settings) || shots.some((s) => s.mode !== undefined)) await setMedia(view, {});
}

/** Runs the story that is on screen in each of its modes. The modes it failed in, as lines to print. */
export async function checkModes(
  view: Bun.WebView,
  entry: IndexEntry,
  settings: VisualSettings,
  timeout: number,
  flags: RunFlags,
): Promise<string[]> {
  if (settings.modes === undefined) return [];
  const planned = await planShots(view, settings);
  const shots = planned.filter((s) => s.mode !== undefined);
  if (shots.length === 0) return [];
  const failures: string[] = [];
  // oxlint-disable-next-line no-restricted-syntax -- 同じページでモードを順に切り替える
  for (const [i, shot] of shots.entries()) {
    try {
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await enterShot(view, entry, shot, i === 0, settings, timeout, flags);
    } catch (error) {
      failures.push(
        `${String(shot.mode)}: ${error instanceof Error ? error.message : String(error)}`,
      );
      // oxlint-disable-next-line no-await-in-loop -- 同上
      if (await isHeld(view)) break;
    }
  }
  await leaveShots(view, shots, settings);
  return failures;
}
