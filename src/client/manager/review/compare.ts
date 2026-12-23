/**
 * Comparing a story with its version from before a change: the other catalog's own `iframe.html`,
 * with the same story, args and globals, over the canvas (a slider moves the border between the two)
 * or beside it.
 */
import { jsx, render } from '#preact';
import { toggleClass } from '#ui';

import { readScroll, sendScroll, type ScrollPosition } from '../../scroll';
import type { App } from '../app';
import { applyViewport } from '../layout';
import { COMPARE_VIEWS, type CompareView, state, store } from '../state';
import { waitsToRun } from '../toolbar/autoplay';
import { canvas, compareBar, compareLayer, iframe } from '../ui';
import { iframeUrl, syncUrl } from '../url';
import { canCompare, comparing, loadSource, source, sourceStatus } from './compareSource';
import { CompareBar, CompareLayer } from './compareView';

import s from './compare.module.css';

/** How long the args must stay the same before the other version, which has to load again, gets them. */
const SETTLE_MS = 300;
const MIDDLE = 50;

/** How much of the width shows the version from before, in percent. */
let position = MIDDLE;
/** What the other frame shows. */
let shown: { id: string | undefined; src: string } | undefined;
let settle: ReturnType<typeof setTimeout> | undefined;
let scroll: ScrollPosition | undefined;

const otherWindow = (): Window | null | undefined =>
  compareLayer.querySelector('iframe')?.contentWindow;

function scrollBoth(to: ScrollPosition): void {
  scroll = to;
  for (const win of [iframe.contentWindow, otherWindow()]) if (win) sendScroll(win, to);
}

function onMessage(ev: MessageEvent): void {
  const to = readScroll(ev.data);
  if (scroll === undefined || to === undefined || to === null) return;
  const other = otherWindow();
  const target = ev.source === other ? iframe.contentWindow : other;
  if (!target || (ev.source !== other && ev.source !== iframe.contentWindow)) return;
  scroll = to;
  sendScroll(target, to);
}

if (source !== undefined) {
  globalThis.addEventListener('message', onMessage);
  // Hot reloading may load the canvas again
  iframe.addEventListener('load', () => {
    if (scroll !== undefined && iframe.contentWindow !== null)
      sendScroll(iframe.contentWindow, scroll);
  });
  // A viewport size is drawn as large as fits twice into the canvas
  new ResizeObserver(() => {
    if (comparing() === 'side') applyViewport();
  }).observe(canvas);
}

/** The scroll position of the canvas, which is on this origin. */
function currentScroll(): ScrollPosition {
  const win = iframe.contentWindow;
  return { x: win?.scrollX ?? 0, y: win?.scrollY ?? 0 };
}

/** Decides what the other frame shows. Another story comes at once, changed args when they settle. */
function pointOther(app: App): void {
  clearTimeout(settle);
  // The globals are known once the canvas is ready
  if (source === undefined || (!state.previewReady && shown === undefined)) return;
  const src = `${source.url}/${iframeUrl()}${waitsToRun() ? '&embed=true' : ''}`;
  if (src === shown?.src) return;
  const id = state.selectedId;
  if (shown?.id === id) {
    settle = setTimeout(() => {
      shown = { id, src };
      renderCompare(app);
    }, SETTLE_MS);
    return;
  }
  const first = shown === undefined;
  shown = { id, src };
  scrollBoth(first ? currentScroll() : { x: 0, y: 0 });
}

function stop(): void {
  clearTimeout(settle);
  if (scroll !== undefined && iframe.contentWindow !== null) sendScroll(iframe.contentWindow, null);
  scroll = undefined;
  shown = undefined;
}

async function showOnceLoaded(app: App): Promise<void> {
  if (await loadSource()) renderCompare(app);
}

let drawn: CompareView | undefined;

/** Draws the comparison, or takes it away. Called whenever the toolbar or the panel is drawn. */
export function renderCompare(app: App): void {
  if (source === undefined) return;
  const on = canCompare() && state.compare !== undefined;
  if (on && sourceStatus() === 'loading') void showOnceLoaded(app);
  const view = comparing();
  if (view === undefined) stop();
  else pointOther(app);
  const move = (next: number): void => {
    position = next;
    renderCompare(app);
  };
  compareBar.hidden = !on;
  render(
    on
      ? jsx(CompareBar, {
          source,
          status: sourceStatus(),
          view: state.compare,
          position,
          onPosition: move,
          onView: (next: CompareView) => setView(app, next),
        })
      : null,
    compareBar,
  );
  compareLayer.hidden = view === undefined;
  toggleClass(compareLayer, s['is-diff'], view === 'diff');
  render(
    view === undefined
      ? null
      : jsx(CompareLayer, {
          source,
          view,
          src: shown?.src,
          position,
          onPosition: move,
          onLoad: (win: Window) => {
            if (scroll !== undefined) sendScroll(win, scroll);
          },
        }),
    compareLayer,
  );
  // The other frame is new, or the frames share the canvas in another way
  if (view !== undefined || view !== drawn) applyViewport();
  drawn = view;
}

function setView(app: App, view: CompareView | undefined): void {
  state.compare = view;
  if (view !== undefined) store.set('compareView', view);
  syncUrl();
  app.renderToolbar();
}

const lastView = (): CompareView =>
  COMPARE_VIEWS.find((v) => v === store.get('compareView')) ?? 'slider';

/** The next story opens in the comparison, when there is a catalog to compare with. */
export function startCompare(): void {
  if (source !== undefined) state.compare ??= lastView();
}

export function toggleCompare(app: App): void {
  position = MIDDLE;
  setView(app, state.compare === undefined ? lastView() : undefined);
}
