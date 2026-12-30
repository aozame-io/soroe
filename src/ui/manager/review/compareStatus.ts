/** Whether what is on screen can be compared as it looks, a story or a docs page, and how far that got. */
import { refEntryOf } from '../sidebar/refs';
import { type CompareView, state } from '../state';
import { isListLoading } from './changedStories';
import { sources, storiesBefore } from './compareSource';
import { docsPage, hasDocsDiff, isWritten } from './docsChanges';

/** The build wrote the changed lines of this page into its list: they say more than two pictures of it. */
const isText = (): boolean =>
  state.viewMode === 'docs' && (docsPage() !== undefined || (isWritten() && isListLoading()));

/** Only what this catalog has: stories and pages of composed ones have no earlier version there. */
export const canCompare = (): boolean =>
  sources.length > 0 &&
  state.selectedId !== undefined &&
  refEntryOf(state.selectedId) === undefined &&
  !isText();

/** `unfit`: what is on screen has no other version to compare with, such as a story of another catalog. */
export type SourceStatus = 'loading' | 'failed' | 'missing' | 'unfit' | 'ready';

export function sourceStatus(): SourceStatus {
  if (!canCompare()) return isText() && docsPage() === undefined ? 'loading' : 'unfit';
  const stories = storiesBefore();
  if (typeof stories === 'string') return stories;
  return state.selectedId !== undefined && stories.has(state.selectedId) ? 'ready' : 'missing';
}

let wantsLines = false;
/** Chooses the changed lines of the pages that Soroe makes, or their looks. It stays from page to page. */
export function chooseLines(on: boolean): void {
  wantsLines = on;
}

/** The page on screen is one that Soroe makes, in both catalogs, and its lines can be drawn. */
export const canShowLines = (): boolean =>
  hasDocsDiff() && state.viewMode === 'docs' && !isWritten() && sourceStatus() === 'ready';

export const showsLines = (): boolean =>
  wantsLines && state.compare !== undefined && canShowLines();

/** The view on screen now: nothing while the other catalog has no such story, or the changed lines are shown. */
export const comparing = (): CompareView | undefined =>
  canCompare() && state.compare !== undefined && sourceStatus() === 'ready' && !showsLines()
    ? state.compare
    : undefined;
