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
import { h, icon, toggleClass } from '#ui';

import { isRecord } from '../../../guards';
import { t } from '../../i18n';
import type { App } from '../app';
import { addPage, showPage } from '../settings/pages';
import { config, state } from '../state';
import { canvas, notify, sidebarHead } from '../ui';
import { syncUrl } from '../url';
import {
  type ChangedStories,
  changesOf,
  loadChangedStories,
  markSeen,
  reviewOf,
  seenStories,
} from './changedStories';
import { applyChanges } from './changes';
import { startCompare } from './compare';
import { ReviewBar } from './reviewBar';
import { ReviewPage, type ReviewView } from './reviewPage';

import s from './review.module.css';

const REVIEW_PATH = '/review/';
const ENDPOINT = '__soroe/review';

type Collection = { title: string; rationale: string; storyIds: string[] };
type Review = {
  title: string;
  description: string;
  collections: Collection[];
  changedFiles: string[];
  createdAt?: number;
  stale?: boolean;
};
type ReviewState = { current: Review | null; pending: Review | null };

let review: ReviewState = { current: null, pending: null };
/** The list of a catalog built with `--review`. */
let changed: ChangedStories | undefined;
/** The place in the review of the story opened from it. */
let slot: number | undefined;

function isReviewState(v: unknown): v is ReviewState {
  return isRecord(v) && 'current' in v && 'pending' in v;
}

const current = (): Review | null => (changed === undefined ? review.current : reviewOf(changed));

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

const bar = h('div', { class: s['review-bar'], role: 'toolbar', hidden: true });
// floats over the canvas so the toolbar and the canvas keep their place in the grid
canvas.after(bar);

async function post(path: string, failure: string): Promise<void> {
  try {
    const res = await fetch(`${ENDPOINT}/${path}`, { method: 'POST' });
    const body: unknown = await res.json();
    if (isReviewState(body)) review = body;
  } catch {
    notify(failure);
  }
}

function openSlot(app: App, index: number): void {
  const target = slots()[index];
  if (target === undefined) return;
  slot = index;
  if (changed !== undefined) markSeen(changed, target.storyId);
  app.select(target.storyId);
}

/** Leaves the story it opened and shows the review page again. */
function openReview(app: App): void {
  slot = undefined;
  showPage(app, REVIEW_PATH);
  syncUrl(false);
}

function renderBar(app: App): void {
  const all = slots();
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
      onOpen: (index) => openSlot(app, index),
      onBack: () => openReview(app),
      onExit: () => {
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
  const count = slots().length;
  entryButton.hidden = current() === null && review.pending === null;
  toggleClass(entryButton, s['is-active'], state.page === REVIEW_PATH);
  entryButton.lastElementChild?.replaceChildren(
    count > 0 ? `${t('Review')} · ${String(count)}` : t('Review'),
  );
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
  return {
    review: current(),
    changed:
      changed === undefined
        ? undefined
        : {
            shared: changed.shared,
            unreachable: changed.unreachable,
            seen: seenStories(changed),
          },
    loading: config.review && changed === undefined,
    pending: review.pending !== null,
    index: state.index,
    open: (index) => {
      // To see what changed, not only how it looks now
      if (changed !== undefined) startCompare();
      openSlot(app, index);
    },
    close: () => {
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
  else if (config.review) void loadChanged();
}

async function loadReview(): Promise<void> {
  try {
    const res = await fetch(ENDPOINT);
    const body: unknown = await res.json();
    if (isReviewState(body)) review = body;
    renderReview();
  } catch {
    // no review endpoint (an older server): nothing to show
  }
}

async function loadChanged(): Promise<void> {
  changed = await loadChangedStories();
  if (changed !== undefined) applyChanges(changesOf(changed));
  renderReview();
}

/** A `review` message of the dev server: the review changed. */
export function onReviewMessage(msg: Record<string, unknown>): void {
  const { review: next } = msg;
  if (!isReviewState(next)) return;
  const before = review.current?.createdAt;
  review = next;
  // a different review: the story opened from the old one is no longer part of it
  if (review.current?.createdAt !== before) slot = undefined;
  renderReview();
}
