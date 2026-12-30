/**
 * The list of a catalog built with `--review` (./changedStories.ts) in its screens: the button that turns the
 * comparison on and off, the marks in the sidebar, and the bar that steps through the changed stories. All of
 * them side by side are on the grid page (../canvas/grid.ts, ./gridChanges.ts).
 */
import { jsx, render } from '#preact';
import { h } from '#ui';

import type { StoryIndex } from '../../../shared/types';
import type { App } from '../app';
import { addPage, showPage } from '../settings/pages';
import { rootRules } from '../sidebar/refs';
import { leafOrder } from '../sidebar/sidebarTree';
import { isMadeOfStories } from '../sidebar/statuses';
import { config, GRID_PATH, state } from '../state';
import { onGrid } from '../storyOnly';
import { canvas, sidebarHead } from '../ui';
import { syncUrl } from '../url';
import {
  changedNow,
  changesOf,
  type ChosenList,
  inOrder,
  isListLoading,
  listFile,
  loadList,
} from './changedStories';
import { applyChanges, showOnlyChanged } from './changes';
import { ModeButton } from './changesSwitch';
import { showCompare, startCompare, stopCompare } from './compareMode';
import { hasComparedList, sources } from './compareSource';
import { ReviewBar } from './reviewBar';

import s from './review.module.css';

/** The short address of what changed, for links from a pull request: it opens the grid page. */
const CHANGES_PATH = '/review/';

/** The file whose stories the sidebar marks. `null`: the chosen catalog has none, and nothing is marked. */
let marked: string | null | undefined;
/** Only the changed stories are to be listed, once it is known which ones those are. */
let narrowsLater = false;

/** Beside the button of the grid: the way into the comparison and out of it. */
const mode = h('div', { hidden: sources.length === 0 });
sidebarHead.firstElementChild?.after(mode);

const bar = h('div', { class: s['review-bar'], role: 'toolbar', hidden: true });
if (config.review) canvas.after(bar);

let ordered: { index: StoryIndex; list: ChosenList | undefined; ids: string[] } | undefined;

/** What changed, as far as this catalog has it, to go through one by one. */
function changedIds(): string[] {
  const { index } = state;
  const list = changedNow();
  if (ordered?.index !== index || ordered.list !== list) {
    const sidebar = leafOrder(index, rootRules()).map(({ id }) => id);
    ordered = { index, list, ids: list === undefined ? [] : inOrder(list, sidebar) };
  }
  return ordered.ids;
}

/** By the list alone: a link may open before the catalog's own index is there. */
function narrow(): void {
  narrowsLater = isListLoading();
  const list = changedNow();
  showOnlyChanged(list !== undefined && Object.keys(changesOf(list)).length > 0);
}

function openChanges(app: App): void {
  narrow();
  showPage(app, GRID_PATH);
  syncUrl(false);
}

/** On screen is the page that Soroe makes for a component, one of whose stories changed. */
function isPageOf(ids: readonly string[]): boolean {
  const { entries } = state.index;
  const here = entries[state.selectedId ?? ''];
  return (
    here !== undefined &&
    isMadeOfStories(here) &&
    ids.some((id) => entries[id]?.title === here.title)
  );
}

/**
 * From usual browsing to the comparison. What is on screen stays when it changed, and so does the grid. Else
 * the first story that changed opens, or the grid, which says why there is none.
 */
function enterCompare(app: App): void {
  startCompare();
  if (!config.review) {
    showCompare(app);
    return;
  }
  narrow();
  const ids = changedIds();
  const first = ids[0];
  const isHere =
    state.page === undefined && (ids.includes(state.selectedId ?? '') || isPageOf(ids));
  if (isHere || onGrid()) showCompare(app);
  else if (first === undefined) openChanges(app);
  else app.select(first);
}

/** Back to usual browsing, where the reader is. */
function leaveCompare(app: App): void {
  narrowsLater = false;
  stopCompare();
  showCompare(app);
}

function renderMode(app: App): void {
  if (sources.length === 0) return;
  render(
    jsx(ModeButton, {
      comparing: state.compare !== undefined,
      onChange: (on) => (on ? enterCompare(app) : leaveCompare(app)),
    }),
    mode,
  );
}

function renderBar(app: App): void {
  const ids = changedIds();
  const at = ids.indexOf(state.selectedId ?? '');
  const id = ids[at];
  bar.hidden =
    id === undefined ||
    state.page !== undefined ||
    state.compare === undefined ||
    !hasComparedList();
  if (bar.hidden || id === undefined) return;
  render(
    jsx(ReviewBar, {
      storyId: id,
      entry: state.index.entries[id],
      index: at,
      count: ids.length,
      comparing: true,
      onOpen: (index) => {
        const next = ids[index];
        if (next !== undefined) app.select(next);
      },
      onBack: () => openChanges(app),
      onExit: () => leaveCompare(app),
    }),
    bar,
  );
}

/** Loads the list of the chosen catalog when it is first asked for, and marks its stories in the sidebar. */
async function showChanged(app: App): Promise<void> {
  const file = listFile();
  if (file === undefined || file === marked) return;
  await loadList(file);
  // Another catalog may have been chosen, or this one shown, meanwhile
  if (file !== listFile() || file === marked || isListLoading()) return;
  marked = file;
  const changed = changedNow();
  if (changed !== undefined) applyChanges(changesOf(changed));
  if (narrowsLater) {
    narrow();
    syncUrl();
  }
  app.renderSidebar();
  // A docs page shows its lines from the list
  if (state.viewMode === 'docs') app.renderToolbar();
}

/** The address of the changes stands for the grid with only those, compared with the catalog from before. */
function followLink(): void {
  if (!config.review || state.page !== CHANGES_PATH) return;
  state.page = GRID_PATH;
  startCompare();
  narrow();
  syncUrl();
}

/** With the sidebar. */
export function renderCompared(app: App): void {
  followLink();
  if (config.review) void showChanged(app);
  renderMode(app);
  renderBar(app);
}

export function registerCompared(): void {
  if (!config.review) return;
  // Known as a page, and empty until the grid takes its place
  addPage('changes', { url: CHANGES_PATH, title: config.title, overCanvas: true }, () =>
    jsx('div', {}),
  );
}
