/**
 * The live stories of the grid page. Only the cells near the visible part have a preview (an
 * `iframe.html` each, so that stories cannot disturb each other). A preview whose cell has been scrolled
 * away shows the story of another cell next, which takes a few milliseconds instead of a new page.
 */
import { isRecord } from '../../../guards';
import type { Globals, Parameters } from '../../../types';
import { viewportSize } from '../../addons';
import { listenToPreview, send, type ToManager, type ToPreview } from '../../channel';
import { type Fit, fitContent, fitViewport } from './gridFit';
import { type Ink, inkOf } from './gridInk';

import s from './componentGrid.module.css';

/** So many previews may load at the same time: the page must stay smooth meanwhile. */
const MAX_LOADING = 4;
/** One that has not answered by then is broken, and keeps the others waiting no more. */
const LOADING_MS = 10_000;
const SETTLE_MS = 80;

/** Moves a story that starts in the corner to the middle of its page. */
function centered(ink: Ink, { w, h }: Fit): string {
  const x = Math.max(0, (w - ink.left - ink.right) / 2);
  const y = Math.max(0, (h - ink.top - ink.bottom) / 2);
  return `${String(Math.round(x))}px ${String(Math.round(y))}px`;
}

type Preview = {
  box: HTMLElement;
  frame: HTMLIFrameElement;
  isReady: boolean;
  isLoading: boolean;
  cell: HTMLElement | undefined;
  /** The story it was last asked for. */
  id: string | undefined;
  parameters: Parameters;
  storyGlobals: Globals;
  /** Watches the story's size: fonts, pictures and data come later. */
  watcher: ResizeObserver | undefined;
  settle: ReturnType<typeof setTimeout> | undefined;
};

export type GridFramesOptions = {
  /** What scrolls. */
  root: HTMLElement;
  /** Lies over the cells and scrolls with them. */
  layer: HTMLElement;
  src: string;
  /** The message that shows a story, or `undefined` while the globals are not known. */
  request: (id: string) => ToPreview | undefined;
  globals: () => Globals;
};

export type GridFrames = {
  /** The cells (`[data-story]`) have changed. */
  update: (cells: readonly HTMLElement[]) => void;
  /** Shows every story again from its start. */
  restart: () => void;
  /** Passes a message on to every preview. */
  post: (msg: ToPreview) => void;
  stop: () => void;
};

export function gridFrames({ root, layer, src, request, globals }: GridFramesOptions): GridFrames {
  const previews: Preview[] = [];
  const near = new Set<HTMLElement>();
  let cells: ReadonlySet<HTMLElement> = new Set();

  const tell = ({ frame, isReady }: Preview, msg: ToPreview): void => {
    if (isReady && frame.contentWindow !== null) send(frame.contentWindow, msg);
  };

  function hide(p: Preview): void {
    p.box.style.visibility = 'hidden';
    p.watcher?.disconnect();
    clearTimeout(p.settle);
  }

  function ask(p: Preview): void {
    const id = p.cell?.dataset['story'];
    if (!p.isReady || id === undefined) return;
    const msg = request(id);
    if (msg === undefined) return;
    p.id = id;
    tell(p, msg);
  }

  /** Puts the box over the cell. */
  function place({ box, cell }: Preview): void {
    if (cell === undefined) return;
    const from = layer.getBoundingClientRect();
    const to = cell.getBoundingClientRect();
    Object.assign(box.style, {
      left: `${String(to.left - from.left)}px`,
      top: `${String(to.top - from.top)}px`,
      width: `${String(to.width)}px`,
      height: `${String(to.height)}px`,
    });
  }

  function applyFit({ frame }: Preview, { w, h, scale, x, y }: Fit): void {
    frame.style.width = `${String(w)}px`;
    frame.style.height = `${String(h)}px`;
    frame.style.transform = `translate(${String(x)}px, ${String(y)}px) scale(${String(scale)})`;
  }

  /**
   * Before the story is drawn it gets the size it will most likely keep, `drawn` finds the one it needs.
   */
  function fit(p: Preview, drawn = true): void {
    const { box, frame, parameters, storyGlobals } = p;
    const cell = { w: box.clientWidth, h: box.clientHeight };
    if (cell.w === 0 || cell.h === 0) return;
    const size = viewportSize({ ...globals(), ...storyGlobals }, parameters);
    if (size !== undefined) {
      applyFit(p, fitViewport(cell, size));
      return;
    }
    const page = frame.contentDocument?.documentElement;
    const story = page?.querySelector<HTMLElement>('#storybook-root') ?? undefined;
    const { layout } = parameters;
    const within = (isPage: boolean): Fit =>
      fitContent(cell, isPage, ({ w, h }) => {
        if (!drawn) return { w: 0, h: 0 };
        frame.style.width = `${String(w)}px`;
        frame.style.height = `${String(h)}px`;
        return { w: page?.scrollWidth ?? 0, h: page?.scrollHeight ?? 0 };
      });
    if (story !== undefined) story.style.translate = '';
    let found = within(layout === 'fullscreen');
    if (drawn && story !== undefined) {
      const ink = inkOf(story, found.h);
      // Not a page after all, only a component that has the whole page for itself
      if (layout === 'fullscreen' && ink !== undefined && ink.bottom <= cell.h)
        found = within(false);
      if (ink !== undefined && (layout === undefined || layout === 'padded'))
        story.style.translate = centered(ink, found);
    }
    applyFit(p, found);
  }

  /** The story is drawn: fits it, and again when its size changes. */
  function show(p: Preview): void {
    fit(p);
    p.box.style.visibility = '';
    p.watcher?.disconnect();
    const doc = p.frame.contentDocument;
    const story = doc?.querySelector('#storybook-root');
    const Observer = doc?.defaultView?.ResizeObserver;
    if (!story || Observer === undefined) return;
    p.watcher = new Observer(() => {
      clearTimeout(p.settle);
      p.settle = setTimeout(() => fit(p), SETTLE_MS);
    });
    p.watcher.observe(story);
  }

  function give(p: Preview, cell: HTMLElement): void {
    hide(p);
    p.cell = cell;
    p.parameters = {};
    p.storyGlobals = {};
    place(p);
    ask(p);
  }

  function loaded(p: Preview): void {
    if (!p.isLoading) return;
    p.isLoading = false;
    assign();
  }

  function create(cell: HTMLElement): void {
    const frame = document.createElement('iframe');
    frame.className = s['grid-frame'] ?? '';
    frame.tabIndex = -1;
    const box = document.createElement('div');
    box.className = s['grid-preview'] ?? '';
    box.append(frame);
    const p: Preview = {
      box,
      frame,
      isReady: false,
      isLoading: true,
      cell: undefined,
      id: undefined,
      parameters: {},
      storyGlobals: {},
      watcher: undefined,
      settle: undefined,
    };
    previews.push(p);
    give(p, cell);
    frame.src = src;
    layer.append(box);
    setTimeout(() => loaded(p), LOADING_MS);
  }

  /** How far the cell is from the middle of the visible part. */
  function distance(cell: HTMLElement): number {
    const { top, height } = cell.getBoundingClientRect();
    const view = root.getBoundingClientRect();
    return Math.abs(top + height / 2 - (view.top + view.height / 2));
  }

  /** Gives the cells near the visible part a preview, the nearest ones first. */
  function assign(): void {
    const shown = new Set(previews.map(({ cell }) => cell));
    const free = previews.filter(({ cell }) => cell === undefined || !near.has(cell));
    const waiting = [...near]
      .filter((cell) => !shown.has(cell))
      .map((cell) => ({ cell, far: distance(cell) }))
      .toSorted((a, b) => a.far - b.far);
    for (const { cell } of waiting) {
      const p = free.shift();
      if (p !== undefined) give(p, cell);
      else if (previews.filter(({ isLoading }) => isLoading).length < MAX_LOADING) create(cell);
      else break; // `loaded` goes on
    }
  }

  const seen = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!(target instanceof HTMLElement)) continue;
        if (isIntersecting) near.add(target);
        else near.delete(target);
      }
      assign();
    },
    { root, rootMargin: '50% 0px' },
  );

  const sized = new ResizeObserver(() => {
    for (const p of previews) {
      place(p);
      if (p.box.style.visibility === '') fit(p);
    }
  });
  sized.observe(layer);

  function onMessage(p: Preview, msg: ToManager): void {
    if (msg.type === 'previewReady') {
      p.isReady = true;
      ask(p);
      loaded(p);
    } else if (msg.type === 'storiesUpdated') ask(p);
    else if (msg.type === 'storyPrepared' && msg.id === p.id) {
      p.parameters = isRecord(msg.parameters) ? msg.parameters : {};
      p.storyGlobals = msg.storyGlobals;
      fit(p, false);
    } else if (
      (msg.type === 'storyRendered' || msg.type === 'storyError') &&
      msg.id === p.id &&
      p.cell?.dataset['story'] === p.id
    )
      show(p);
  }
  const deafen = listenToPreview((msg, { source }) => {
    const p = previews.find(({ frame }) => frame.contentWindow === source);
    if (p !== undefined) onMessage(p, msg);
  });

  return {
    update(list) {
      const next = new Set(list);
      for (const cell of cells)
        if (!next.has(cell)) {
          seen.unobserve(cell);
          near.delete(cell);
        }
      for (const cell of next) if (!cells.has(cell)) seen.observe(cell);
      cells = next;
      for (const p of previews) {
        if (p.cell === undefined) continue;
        if (!p.cell.isConnected) {
          p.cell = undefined;
          hide(p);
        } else if (p.cell.dataset['story'] === p.id) place(p);
        else give(p, p.cell);
      }
      assign();
    },
    restart() {
      for (const p of previews) ask(p);
    },
    post(msg) {
      for (const p of previews) tell(p, msg);
    },
    stop() {
      deafen();
      seen.disconnect();
      sized.disconnect();
      for (const p of previews) hide(p);
      previews.length = 0;
      layer.replaceChildren();
    },
  };
}
