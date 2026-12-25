/**
 * The pages of a PDF in an element that scrolls, without a framework: `pdfViewer.tsx` draws the bar
 * and the messages around it from the state this reports. The pages themselves are in `sheets.ts`.
 */
import { PdfError, type PdfFile } from './engine';
import { createFinder, NOTHING_FOUND } from './finder';
import { watchGestures, type Place } from './gestures';
import {
  anchorOf,
  clampPage,
  clampScale,
  GAP,
  scaleOf,
  seenOf,
  stepDown,
  stepUp,
  topOf,
  type PageSize,
  type PdfZoom,
} from './layout';
import { createSheets, middleOf } from './sheets';
import type { Viewer, ViewerOptions, ViewerState } from './viewerTypes';

export type { Viewer, ViewerOptions, ViewerState } from './viewerTypes';

/** How long the scale has to stand still before the pages are painted anew, in ms. */
const SETTLE = 120;

const KEYS = ['status', 'progress', 'error', 'pages', 'page', 'zoom', 'scale', 'found'] as const;

const wrap = (error: unknown): PdfError =>
  error instanceof PdfError ? error : new PdfError('unknown', error);

export function createViewer(scroller: HTMLElement, options: ViewerOptions): Viewer {
  const { engine, source, classes, onState } = options;
  const doc = scroller.ownerDocument;
  const view = doc.defaultView;
  const list = doc.createElement('div');
  list.className = classes.list;
  scroller.append(list);

  let { labels } = options;
  let state: ViewerState = {
    status: 'loading',
    progress: undefined,
    error: undefined,
    pages: 0,
    page: clampPage(options.page, Infinity),
    zoom: options.zoom,
    scale: 1,
    found: NOTHING_FOUND,
  };
  let destroyed = false;
  /** Counts the times the file was opened: what an earlier time still brings is dropped. */
  let round = 0;
  let opening: { cancel: () => void } | undefined;
  let file: PdfFile | undefined;
  let frame: number | undefined;
  let settle: ReturnType<typeof setTimeout> | undefined;

  const set = (change: Partial<ViewerState>): void => {
    const next = { ...state, ...change };
    if (KEYS.every((key) => state[key] === next[key])) return;
    state = next;
    onState(state);
  };

  const finder = createFinder(scroller, {
    onChange(found) {
      if (!destroyed) set({ found });
    },
    show(page) {
      goTo(page);
    },
    page: () => state.page,
  });
  const sheets = createSheets(scroller, list, {
    classes,
    labels: () => labels,
    onText(index, text) {
      finder.shown(index, text);
      options.onText?.(index, text);
    },
    onGone(index) {
      finder.gone(index);
      options.onGone?.(index);
    },
    onLink: options.links === false ? undefined : goTo,
  });

  const windowSize = (): PageSize => ({
    width: scroller.clientWidth,
    height: scroller.clientHeight,
  });

  /** Paints what is near the window, gives up what is far, and says which page is the current one. */
  const look = (): void => {
    if (destroyed || file === undefined || state.status !== 'ready') return;
    const seen = seenOf(sheets.tops(), scroller.scrollTop, scroller.clientHeight);
    sheets.show(seen);
    set({ page: seen.current });
  };

  /**
   * Sizes every box for the zoom of now. The place of the file that is at `at` in the window stays
   * there: at the top where nothing else is said, under the fingers in a pinch.
   */
  const layout = (held?: Place): void => {
    if (state.status !== 'ready') return;
    const at = held ?? { x: 0, y: 0 };
    const anchor = anchorOf(sheets.tops(), scroller.scrollTop + at.y);
    const [before, across] = [state.scale, scroller.scrollLeft + at.x];
    const scale = scaleOf(state.zoom, sheets.first(), windowSize());
    const changed = scale !== before;
    const isWide = scroller.scrollWidth > scroller.clientWidth;
    const aside = middleOf(list) - middleOf(scroller);
    set({ scale });
    sheets.setScale(scale);
    scroller.scrollTop = topOf(sheets.tops(), anchor) - at.y;
    if (at.x !== 0 && before > 0) scroller.scrollLeft = across * (scale / before) - at.x;
    else if (isWide && before > 0) {
      // A file with wider pages further down: what fits stands in the middle, else what was there stays there
      const next = typeof state.zoom === 'number' ? aside * (scale / before) : 0;
      scroller.scrollLeft += middleOf(list) - middleOf(scroller) - next;
    }
    if (!changed) {
      look();
      return;
    }
    // While the scale moves (a pinch, a window being resized) the painted pages are stretched
    clearTimeout(settle);
    settle = setTimeout(look, SETTLE);
  };

  function goTo(page: number): void {
    const to = clampPage(page, state.pages === 0 ? Infinity : state.pages);
    if (state.status !== 'ready') {
      set({ page: to });
      return;
    }
    // The gap above the page stays in sight: the page is seen to start there
    scroller.scrollTop = Math.max(0, (sheets.tops()[to - 1] ?? 0) - GAP);
    look();
  }

  const setZoom = (zoom: PdfZoom, at?: Place): void => {
    const next = typeof zoom === 'number' ? clampScale(zoom) : zoom;
    if (next === state.zoom) return;
    set({ zoom: next });
    layout(at);
  };

  const clear = (): void => {
    clearTimeout(settle);
    sheets.clear();
    finder.reset(undefined);
    opening?.cancel();
    file?.close();
    [opening, file] = [undefined, undefined];
  };

  const open = async (): Promise<void> => {
    round += 1;
    const mine = round;
    const stale = (): boolean => mine !== round || destroyed;
    clear();
    set({
      status: 'loading',
      progress: undefined,
      error: undefined,
      pages: 0,
      found: NOTHING_FOUND,
    });
    try {
      const task = engine.open(source, {
        password: options.password,
        withCredentials: options.withCredentials,
        onProgress(part) {
          if (!stale()) set({ progress: part });
        },
      });
      opening = task;
      const opened = await task.promise;
      if (stale()) {
        opened.close();
        return;
      }
      file = opened;
      const first = await sheets.pageAt(0, opened);
      if (stale()) return;
      const page = clampPage(state.page, opened.pages);
      const scale = scaleOf(state.zoom, first, windowSize());
      sheets.build(opened, first, scale);
      set({ status: 'ready', progress: 1, pages: opened.pages, scale, page });
      goTo(page);
      finder.reset(opened);
    } catch (error) {
      if (stale()) return;
      const failure = wrap(error);
      clear();
      set({ status: 'error', error: failure.kind });
      options.onError?.(failure);
    }
  };

  const onScroll = (): void => {
    if (frame !== undefined || view === null) return;
    frame = view.requestAnimationFrame(() => {
      frame = undefined;
      look();
    });
  };

  const onKey = (event: KeyboardEvent): void => {
    // With Ctrl or ⌘ these zoom the whole page of the browser, which people who need large text use
    if (event.ctrlKey || event.metaKey || event.altKey || event.target !== scroller) return;
    if (event.key === '+' || event.key === '=') setZoom(stepUp(state.scale));
    else if (event.key === '-') setZoom(stepDown(state.scale));
    else return;
    event.preventDefault();
  };

  /**
   * While text is selected with the pointer, the blank parts of a page are covered by something that
   * cannot be selected. Without it, a pointer that leaves a line would select up to the end of the page.
   */
  const onDown = (): void => {
    list.classList.add(classes.selecting);
  };
  const onUp = (): void => {
    list.classList.remove(classes.selecting);
  };

  const Observer = view?.ResizeObserver;
  const observer =
    Observer === undefined
      ? undefined
      : new Observer(() => {
          layout();
        });
  const unwatch = watchGestures(scroller, {
    scale: () => (state.status === 'ready' ? state.scale : undefined),
    onZoom: setZoom,
  });
  observer?.observe(scroller);
  scroller.addEventListener('scroll', onScroll, { passive: true });
  scroller.addEventListener('keydown', onKey);
  list.addEventListener('pointerdown', onDown);
  doc.addEventListener('pointerup', onUp);
  doc.addEventListener('pointercancel', onUp);
  void open();

  return {
    goTo,
    setZoom,
    zoomIn() {
      setZoom(stepUp(state.scale));
    },
    zoomOut() {
      setZoom(stepDown(state.scale));
    },
    setLabels(next) {
      labels = next;
      sheets.relabel();
    },
    opened: () => (file === undefined ? undefined : { file, first: sheets.first() }),
    find: finder.search,
    findStep: finder.step,
    retry() {
      if (!destroyed) void open();
    },
    data: () => (file === undefined ? Promise.reject(new Error('no file is open')) : file.data()),
    destroy() {
      destroyed = true;
      observer?.disconnect();
      scroller.removeEventListener('scroll', onScroll);
      scroller.removeEventListener('keydown', onKey);
      unwatch();
      doc.removeEventListener('pointerup', onUp);
      doc.removeEventListener('pointercancel', onUp);
      if (frame !== undefined) view?.cancelAnimationFrame(frame);
      clear();
      list.remove();
    },
  };
}
