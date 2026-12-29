/**
 * The curated review of `soroe tools review create` (Storybook 11's review): the dev server holds
 * it, the manager shows it on its page (`?path=/review/`, ./reviewPage.tsx), and a story opened from
 * it gets a bar to go back and step through the others. A newer review waits until the person
 * takes it; one made before files changed is marked stale.
 *
 * A catalog built with `--review` has no server: its review is the list of the stories that the branch
 * changed (./changedStories.ts).
 */
import { jsx, render } from '#preact';
import { h, toggleClass } from '#ui';

import { readBody } from '../../../model/read';
import { ReviewState } from '../../../options/reviews';
import { t } from '../../i18n';
import { icon } from '../../icons';
import type { App } from '../app';
import { addPage, showPage } from '../settings/pages';
import { config, REVIEW_PATH, state } from '../state';
import { canvas, notify, sidebarHead } from '../ui';
import { previewGlobals, syncUrl } from '../url';
import { changedNow, changesOf, listFile, loadList, reviewOf, type Review } from './changedStories';
import { applyChanges, showOnlyChanged, showsOnlyChanged } from './changes';
import { ModeButton } from './changesSwitch';
import { showCompare, startCompare, stopCompare } from './compareMode';
import { chooseSource, hasComparedList, nameOf, source, sources } from './compareSource';
import { ReviewBar } from './reviewBar';
import { ReviewPage, type ReviewView } from './reviewPage';

import s from './review.module.css';

const ENDPOINT = '__soroe/review';

let review: ReviewState = { current: null, pending: null };
/** The file whose stories the sidebar marks. `null`: the chosen catalog has none, and nothing is marked. */
let marked: string | null | undefined;
/** The place in the review of the story opened from it. */
let slot: number | undefined;

function current(): Review | null {
  const changed = changedNow();
  const chosen = source();
  return changed === undefined
    ? review.current
    : reviewOf(changed, chosen === undefined ? '' : nameOf(chosen));
}

/** Every story of the current review in order (a story in two collections comes twice). */
function slots(): { storyId: string; collection: number }[] {
  return (current()?.collections ?? []).flatMap((c, collection) =>
    c.storyIds.map((storyId) => ({ storyId, collection })),
  );
}

const entryButton = h(
  'button',
  {
    class: s['review-entry'],
    hidden: true,
  },
  icon('eye'),
  h('span'),
);
sidebarHead.after(entryButton);
/** Beside the button of the grid: the way into the comparison and out of it. */
const mode = h('div', { hidden: sources.length === 0 });
sidebarHead.firstElementChild?.after(mode);

const bar = h('div', { class: s['review-bar'], role: 'toolbar', hidden: true });
// floats over the canvas so the toolbar and the canvas keep their place in the grid
canvas.after(bar);

async function post(path: string, failure: string): Promise<void> {
  try {
    const res = await fetch(`${ENDPOINT}/${path}`, { method: 'POST' });
    review = (await readBody(ReviewState, res)) ?? review;
  } catch {
    notify(failure);
  }
}

function openSlot(app: App, index: number): void {
  const target = slots()[index];
  if (target === undefined) return;
  slot = index;
  app.select(target.storyId);
}

/** Leaves the story it opened and shows the review page again. */
function openReview(app: App): void {
  slot = undefined;
  showPage(app, REVIEW_PATH);
  syncUrl(false);
}

/** From usual browsing to the comparison: what is on screen if it changed, else the list of those that did. */
function enterCompare(app: App): void {
  startCompare();
  if (!config.review) {
    showCompare(app);
    return;
  }
  const all = slots();
  showOnlyChanged(all.length > 0);
  if (state.page === undefined && all.some(({ storyId }) => storyId === state.selectedId))
    showCompare(app);
  else openReview(app);
}

/** Back to usual browsing, at the story that was looked at last. */
function leaveCompare(app: App): void {
  slot = undefined;
  stopCompare();
  if (state.page === REVIEW_PATH && state.selectedId !== undefined) app.select(state.selectedId);
  else showCompare(app);
}

function renderMode(app: App): void {
  if (sources.length === 0) return;
  // A link to the list opens the comparison
  if (config.review && state.page === REVIEW_PATH) startCompare();
  render(
    jsx(ModeButton, {
      comparing: state.compare !== undefined,
      onChange: (on) => (on ? enterCompare(app) : leaveCompare(app)),
    }),
    mode,
  );
}

/** While comparing, a story chosen in the sidebar has its place in the list, too. */
function placeOfSelected(all: { storyId: string }[]): number | undefined {
  const isHere = slot !== undefined && all[slot]?.storyId === state.selectedId;
  if (!hasComparedList() || isHere) return slot;
  const found = all.findIndex(({ storyId }) => storyId === state.selectedId);
  return found === -1 ? undefined : found;
}

function renderBar(app: App): void {
  const all = slots();
  const comparing = hasComparedList();
  slot = comparing && state.compare === undefined ? undefined : placeOfSelected(all);
  const at = slot === undefined ? undefined : all[slot];
  const showing = at !== undefined && state.page === undefined && at.storyId === state.selectedId;
  bar.hidden = !showing;
  if (!showing || slot === undefined) return;
  render(
    jsx(ReviewBar, {
      storyId: at.storyId,
      entry: state.index.entries[at.storyId],
      index: slot,
      count: all.length,
      comparing,
      onOpen: (index) => openSlot(app, index),
      onBack: () => openReview(app),
      onExit: () => {
        if (comparing) {
          leaveCompare(app);
          return;
        }
        slot = undefined;
        renderBar(app);
      },
    }),
    bar,
  );
}

let appRef: App | undefined;

/** The sidebar button and the bar over a story opened from the review (with the sidebar). */
export function renderReviewChrome(app: App): void {
  if (config.review) void showChanged();
  renderMode(app);
  const count = slots().length;
  const inOtherMode = hasComparedList() && state.compare === undefined;
  entryButton.hidden = inOtherMode || (current() === null && review.pending === null);
  toggleClass(entryButton, s['is-active'], state.page === REVIEW_PATH);
  const label = t(hasComparedList() ? 'List of changes' : 'Review');
  entryButton.lastElementChild?.replaceChildren(count > 0 ? `${label} · ${String(count)}` : label);
  renderBar(app);
}

/** The review changed: show it again, the page too when it is open (which renders the rest). */
function renderReview(): void {
  const app = appRef;
  if (app === undefined) return;
  if (state.page === REVIEW_PATH) showPage(app, REVIEW_PATH);
  else renderReviewChrome(app);
}

function view(app: App): ReviewView {
  const changed = changedNow();
  return {
    review: current(),
    points:
      changed === undefined || sources.length < 2
        ? undefined
        : (id) => {
            chooseSource(id);
            syncUrl();
            renderReview();
          },
    changed:
      changed === undefined
        ? undefined
        : {
            shared: changed.shared,
            unreachable: changed.unreachable,
          },
    comparing: hasComparedList(),
    loading: config.review && changed === undefined,
    pending: review.pending !== null,
    index: state.index,
    globals: previewGlobals(),
    open: (index) => {
      // To see what changed, not only how it looks now
      if (changed !== undefined) startCompare();
      openSlot(app, index);
    },
    close: () => {
      if (hasComparedList()) {
        leaveCompare(app);
        return;
      }
      slot = undefined;
      const back = state.selectedId;
      if (back === undefined) return;
      app.select(back);
    },
    accept: async () => {
      await post('accept', t('Failed to accept pending review'));
      renderReview();
    },
    dismiss: async () => {
      await post('dismiss', t('Failed to dismiss review'));
      slot = undefined;
      app.select(state.selectedId ?? '');
      renderReview();
    },
  };
}

/** The review page, the sidebar button and the server's review (dev server only). */
export function registerReview(app: App): void {
  appRef = app;
  entryButton.title = config.review
    ? t('Look through the stories that changed')
    : t('Open the curated review to spot-check your changes');
  addPage('review', { url: REVIEW_PATH, title: t('Review') }, () =>
    jsx(ReviewPage, { view: view(app) }),
  );
  entryButton.addEventListener('click', () => openReview(app));
  if (config.dev) void loadReview();
  else if (config.review) void showChanged();
}

async function loadReview(): Promise<void> {
  try {
    const res = await fetch(ENDPOINT);
    review = (await readBody(ReviewState, res)) ?? review;
    renderReview();
  } catch {
    // no review endpoint (an older server): nothing to show
  }
}

/** Loads the list of the chosen catalog when it is first asked for, and marks its stories in the sidebar. */
async function showChanged(): Promise<void> {
  const file = listFile();
  if (file === undefined || file === marked) return;
  await loadList(file);
  const changed = changedNow();
  // Another catalog may have been chosen meanwhile
  if (changed === undefined || file !== listFile()) return;
  // A link that opens the list, not one that says what the sidebar shows
  if (marked === undefined && state.page === REVIEW_PATH && !showsOnlyChanged() && file !== null)
    showOnlyChanged(hasComparedList() && Object.keys(changesOf(changed)).length > 0);
  marked = file;
  // The story opened from the other list has another place in this one, or none
  slot = undefined;
  applyChanges(changesOf(changed));
  renderReview();
  // A docs page shows its lines from the list
  if (state.viewMode === 'docs') appRef?.renderToolbar();
}

/** A `review` message of the dev server: the review changed. */
export function onReviewMessage(next: ReviewState): void {
  const before = review.current?.createdAt;
  review = next;
  // a different review: the story opened from the old one is no longer part of it
  if (review.current?.createdAt !== before) slot = undefined;
  renderReview();
}
