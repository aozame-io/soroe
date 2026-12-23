/**
 * Comparing a story with its version from before a change: the other catalog's own `iframe.html`,
 * with the same story, args and globals, over the canvas (a slider moves the border between the two)
 * or beside it.
 */
import { jsx, render } from '#preact';
import { toggleClass } from '#ui';

import { parseArgsParam } from '../../../csf/urlArgs';
import type { Args, Globals } from '../../../types';
import { listenToPreview, send } from '../../channel';
import { currentLocale } from '../../i18n';
import { readScroll, sendScroll, type ScrollPosition } from '../../scroll';
import type { App } from '../app';
import { applyViewport } from '../layout';
import { uiTheme } from '../settings/uiMode';
import { COMPARE_VIEWS, type CompareView, diffArgs, state, store } from '../state';
import { waitsToRun } from '../toolbar/autoplay';
import { canvas, compareBar, compareLayer, iframe, toolbar } from '../ui';
import { iframeUrl, syncUrl } from '../url';
import { scrollTogether } from './compareScroll';
import { canCompare, comparing, loadSource, source, sourceStatus } from './compareSource';
import { CompareBar, CompareLayer } from './compareView';

import s from './compare.module.css';

/** How long the args must stay the same before the other version gets them, when it has to load again for them. */
const SETTLE_MS = 300;
const MIDDLE = 50;

/** What the other frame was last asked to show. */
type Shown = {
  id: string | undefined;
  /** The address that shows it. */
  src: string;
  /** The address the frame loaded: it stays while the frame can be told what to show. */
  frame: string;
  /** The args that differ from the story's own, and the globals. */
  args: Args;
  globals: Globals;
  /** The story waits for the user before its play function. */
  held: boolean;
};

/** How much of the width shows the version from before, in percent. */
let position = MIDDLE;
let shown: Shown | undefined;
let settle: ReturnType<typeof setTimeout> | undefined;
let scroll: ScrollPosition | undefined;
/** The other frame, once its page said that it listens: it then shows another story without loading again. */
let listening: HTMLIFrameElement | undefined;
/** The pointer or the focus reached the button that opens the comparison: the other version loads ahead, unseen. */
let ahead = false;
/** Whoever drew the comparison last. */
let drawer: App | undefined;

const otherFrame = (): HTMLIFrameElement | null => compareLayer.querySelector('iframe');
const otherWindow = (): Window | null | undefined => otherFrame()?.contentWindow;

/**
 * A catalog on this origin is scrolled by this page itself, in the same frame of the screen as the
 * canvas. One on another origin can only be sent messages, which its own page follows.
 */
const together =
  source !== undefined && new URL(source.url, location.href).origin === location.origin
    ? scrollTogether(() => [iframe.contentWindow, otherWindow()])
    : undefined;

function scrollBoth(to: ScrollPosition): void {
  scroll = to;
  if (together === undefined) {
    for (const win of [iframe.contentWindow, otherWindow()]) if (win) sendScroll(win, to);
  } else {
    together.to(to);
  }
}

/** A frame has loaded while the two scroll together. */
function scrollWith(win: Window): void {
  if (scroll === undefined) return;
  if (together === undefined) {
    sendScroll(win, scroll);
  } else {
    together.watch(win);
  }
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

/** The pointer or the focus is on the button that opens the comparison. */
function loadAhead(e: Event): void {
  const button = e.target instanceof Element ? e.target.closest('[data-slot="compare"]') : null;
  if (button === null || ahead || state.compare !== undefined) return;
  ahead = true;
  if (drawer !== undefined) renderCompare(drawer);
}

if (source !== undefined) {
  if (together === undefined) globalThis.addEventListener('message', onMessage);
  // The channel only hears this origin: a catalog on another one never says that it listens
  listenToPreview((msg, ev) => {
    const frame = otherFrame();
    if (msg.type === 'previewReady' && frame !== null && ev.source === frame.contentWindow)
      listening = frame;
  });
  toolbar.addEventListener('pointerover', loadAhead);
  toolbar.addEventListener('focusin', loadAhead);
  // Hot reloading may load the canvas again
  iframe.addEventListener('load', () => {
    if (iframe.contentWindow !== null) scrollWith(iframe.contentWindow);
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

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

/** The entries of `now` that `before` does not have with the same value. */
const changed = (before: Args, now: Args): Args =>
  Object.fromEntries(Object.entries(now).filter(([key, value]) => !same(before[key], value)));

/**
 * Tells the other frame what to show, as the canvas is told, and says whether it could: both then
 * change at the same moment. Loading the frame again for each story and each arg showed it later.
 */
function tell(next: Pick<Shown, 'id' | 'src'>): boolean {
  const frame = otherFrame();
  const win = frame?.contentWindow;
  if (shown === undefined || next.id === undefined || !win || frame !== listening) return false;
  const now = { args: diffArgs(), globals: { ...state.globals }, held: waitsToRun() };
  if (next.id !== shown.id || now.held !== shown.held) {
    send(win, {
      type: 'selectStory',
      id: next.id,
      viewMode: 'story',
      args: now.args,
      ...(now.held ? { autoplay: false } : {}),
      globals: now.globals,
      locale: currentLocale(),
      colorMode: uiTheme().mode,
    });
  } else {
    const reset = Object.keys(shown.args).filter((key) => !(key in now.args));
    const args = changed(shown.args, now.args);
    const globals = changed(shown.globals, now.globals);
    if (reset.length > 0) send(win, { type: 'resetArgs', keys: reset });
    if (Object.keys(args).length > 0) send(win, { type: 'updateArgs', args });
    if (Object.keys(globals).length > 0) send(win, { type: 'setGlobals', globals });
  }
  if (next.id !== shown.id) scrollBoth({ x: 0, y: 0 });
  shown = { ...shown, ...next, ...now };
  return true;
}

/** Loads the other frame with what it shows in its address. */
function load({ id, src }: Pick<Shown, 'id' | 'src'>): void {
  const params = new URL(src, location.href).searchParams;
  shown = {
    id,
    src,
    frame: src,
    args: parseArgsParam(params.get('args')),
    globals: { ...state.globals },
    held: params.get('embed') === 'true',
  };
}

/** Decides what the other frame shows. Another story comes at once; changed args too, unless it has to load again for them. */
function pointOther(app: App): void {
  clearTimeout(settle);
  // The globals are known once the canvas is ready
  if (source === undefined || (!state.previewReady && shown === undefined)) return;
  const src = `${source.url}/${iframeUrl()}${waitsToRun() ? '&embed=true' : ''}`;
  if (src === shown?.src) return;
  const next = { id: state.selectedId, src };
  if (tell(next)) return;
  if (shown?.id === next.id) {
    settle = setTimeout(() => {
      if (!tell(next)) load(next);
      renderCompare(app);
    }, SETTLE_MS);
    return;
  }
  const first = shown === undefined;
  load(next);
  if (first && iframe.contentWindow !== null) together?.watch(iframe.contentWindow);
  scrollBoth(first ? currentScroll() : { x: 0, y: 0 });
}

function stop(): void {
  clearTimeout(settle);
  if (together !== undefined) together.stop();
  else if (scroll !== undefined && iframe.contentWindow !== null)
    sendScroll(iframe.contentWindow, null);
  scroll = undefined;
  shown = undefined;
  listening = undefined;
}

async function showOnceLoaded(app: App): Promise<void> {
  if (await loadSource()) renderCompare(app);
}

let drawn: CompareView | undefined;

/** Whether the other version loads before the comparison opens: for the story the button was reached on, not for each one after it. */
function loadsAhead(): boolean {
  if (!ahead || state.compare !== undefined) return false;
  if (!canCompare() || (shown !== undefined && shown.id !== state.selectedId)) ahead = false;
  return ahead && sourceStatus() === 'ready';
}

/** Draws the comparison, or takes it away. Called whenever the toolbar or the panel is drawn. */
export function renderCompare(app: App): void {
  if (source === undefined) return;
  drawer = app;
  const on = canCompare() && state.compare !== undefined;
  const view = comparing();
  const unseen = view === undefined && loadsAhead();
  if ((on || ahead) && sourceStatus() === 'loading') void showOnceLoaded(app);
  if (view === undefined && !unseen) stop();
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
  compareLayer.hidden = view === undefined && !unseen;
  toggleClass(compareLayer, s['is-unseen'], unseen);
  toggleClass(compareLayer, s['is-diff'], view === 'diff');
  render(
    view === undefined && !unseen
      ? null
      : jsx(CompareLayer, {
          source,
          view: view ?? lastView(),
          src: shown?.frame,
          position,
          onPosition: move,
          onLoad: scrollWith,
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
  ahead = false;
  setView(app, state.compare === undefined ? lastView() : undefined);
}
