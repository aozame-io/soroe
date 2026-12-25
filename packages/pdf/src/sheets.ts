/**
 * The sheets of a file: a box for every page from the start, as large as the page will be, and the
 * painting of those near the window. Pages far from it are given up again, so that a file of a
 * thousand pages holds as many canvases as one of five.
 */
import type { PdfFile, PdfPage, PdfTask } from './engine';
import {
  anchorOf,
  GAP,
  keptOf,
  pixelRatioOf,
  scaled,
  topOf,
  topsOf,
  type PageSize,
  type Seen,
} from './layout';
import { linksLayer } from './links';
import type { ViewerClasses, ViewerLabels } from './viewerTypes';

/** How many pages past the window are painted ahead, and how many are kept before they are given up. */
const AHEAD = 1;
const KEPT = 3;

/** A page that is painted, or being painted. */
type Live = {
  /** The scale it is painted at, or about to be. */
  scale: number;
  tasks: PdfTask[];
  canvas: HTMLCanvasElement | undefined;
  text: HTMLElement | undefined;
};

export type Sheets = {
  /** Where each page starts, at the scale of now. */
  tops: () => readonly number[];
  /** The size of the first page, which a zoom that fits goes by. */
  first: () => PageSize;
  /** The first page of an opened file, read once. */
  pageAt: (index: number, from: PdfFile) => Promise<PdfPage>;
  /** Makes a box for every page of a file, all of the first page's size for now. */
  build: (file: PdfFile, first: PageSize, scale: number) => void;
  /** Sizes every box anew. The painted pages are stretched until `show` paints them again. */
  setScale: (scale: number) => void;
  /** Paints what is near the pages in sight and gives up what is far. */
  show: (seen: Seen) => void;
  /** Writes the names of the pages again, in other words. */
  relabel: () => void;
  /** Gives everything up: the boxes, the canvases and the pages that were read. */
  clear: () => void;
};

type SheetOptions = {
  classes: ViewerClasses;
  labels: () => ViewerLabels;
  /** The text of a page is on the page, in this element. */
  onText: (index: number, text: HTMLElement) => void;
  /** What a page showed is gone: it was given up, or is painted anew. */
  onGone: (index: number) => void;
  /** A link on a page leads to a page of the file, from 1. Left out, the pages get no links. */
  onLink: ((page: number) => void) | undefined;
};

/** How many viewers were made on this page: the ids of their pages must differ. */
let made = 0;

/** Where the middle of what an element holds is, from the left of the window: its scroll bar is not part of it. */
export const middleOf = (element: HTMLElement): number =>
  element.getBoundingClientRect().left + element.clientLeft + element.clientWidth / 2;

const emptied = (canvas: HTMLCanvasElement | undefined): void => {
  // A canvas keeps its memory until it is collected, unless it is made empty
  if (canvas !== undefined) [canvas.width, canvas.height] = [0, 0];
};

const release = async (page: Promise<PdfPage> | undefined): Promise<void> => {
  try {
    const read = await page;
    read?.release();
  } catch {
    // It never arrived: there is nothing to give back
  }
};

export function createSheets(
  scroller: HTMLElement,
  list: HTMLElement,
  options: SheetOptions,
): Sheets {
  const { classes, labels } = options;
  const doc = scroller.ownerDocument;
  let file: PdfFile | undefined;
  let scale = 1;
  let sizes: PageSize[] = [];
  let tops: number[] = [GAP];
  let boxes: HTMLElement[] = [];
  made += 1;
  const prefix = `soroe-pdf-${made}-page-`;
  const idOf = (page: number): string => `${prefix}${page}`;
  const loaded = new Map<number, Promise<PdfPage>>();
  const lives = new Map<number, Live>();

  const pageAt = (index: number, from: PdfFile): Promise<PdfPage> => {
    const known = loaded.get(index);
    if (known !== undefined) return known;
    const page = from.page(index + 1);
    loaded.set(index, page);
    return page;
  };

  const stop = (live: Live): void => {
    live.tasks.forEach((task) => {
      task.cancel();
    });
    live.tasks = [];
  };

  /** Gives a page's canvas and text up; its box stays. */
  const drop = (index: number): void => {
    const live = lives.get(index);
    if (live === undefined) return;
    stop(live);
    emptied(live.canvas);
    options.onGone(index);
    boxes[index]?.replaceChildren();
    lives.delete(index);
    void release(loaded.get(index));
  };

  const place = (index: number): void => {
    const [box, size] = [boxes[index], sizes[index]];
    if (box === undefined || size === undefined) return;
    box.style.width = `${scaled(size.width, scale)}px`;
    box.style.height = `${scaled(size.height, scale)}px`;
  };

  const fail = (index: number, live: Live): void => {
    if (lives.get(index) !== live) return;
    const note = doc.createElement('div');
    note.className = classes.failed;
    const [said, again] = [doc.createElement('p'), doc.createElement('button')];
    said.textContent = labels().failed;
    again.type = 'button';
    again.textContent = labels().retry;
    // The file itself is open: only this page is tried again
    again.addEventListener('click', () => {
      if (lives.get(index) !== live || file === undefined) return;
      lives.delete(index);
      void paint(index, file);
    });
    note.append(said, again);
    options.onGone(index);
    boxes[index]?.replaceChildren(note);
    [live.canvas, live.text] = [undefined, undefined];
  };

  /**
   * Takes the real size of a page that had the first page's. The scale does not change: a zoom that
   * fits, fits the first page, so that the pages do not jump when a wider one turns up far down.
   */
  const resized = (index: number, page: PdfPage): void => {
    const size = sizes[index];
    if (size === undefined || (size.width === page.width && size.height === page.height)) return;
    const anchor = anchorOf(tops, scroller.scrollTop);
    const middle = middleOf(list);
    sizes[index] = { width: page.width, height: page.height };
    tops = topsOf(sizes, scale);
    place(index);
    scroller.scrollTop = topOf(tops, anchor);
    // The pages stand on one middle line. A page wider than the window moves it, and the others must not go with it
    scroller.scrollLeft += middleOf(list) - middle;
  };

  /** Paints a page at the scale of now. What was painted before stays until the new is ready. */
  async function paint(index: number, from: PdfFile): Promise<void> {
    const before = lives.get(index);
    if (before?.scale === scale) return;
    const live: Live = before ?? { scale: 0, tasks: [], canvas: undefined, text: undefined };
    stop(live);
    live.scale = scale;
    lives.set(index, live);
    const current = (): boolean =>
      file === from && lives.get(index) === live && live.scale === scale;
    try {
      const page = await pageAt(index, from);
      if (!current()) return;
      // The size was that of the first page until now
      resized(index, page);
      const [width, height] = [scaled(page.width, live.scale), scaled(page.height, live.scale)];
      const canvas = doc.createElement('canvas');
      canvas.className = classes.canvas;
      canvas.setAttribute('aria-hidden', 'true');
      const text = doc.createElement('div');
      text.className = classes.text;
      const pixelRatio = pixelRatioOf(width, height, doc.defaultView?.devicePixelRatio ?? 1);
      const drawing = page.draw(canvas, { scale: live.scale, pixelRatio });
      live.tasks.push(drawing);
      await drawing.promise;
      if (!current()) return;
      emptied(live.canvas);
      options.onGone(index);
      boxes[index]?.replaceChildren(canvas, text);
      [live.canvas, live.text] = [canvas, text];
      const writing = page.text(text, { scale: live.scale });
      live.tasks.push(writing);
      await writing.promise;
      if (!current()) return;
      const end = doc.createElement('div');
      end.className = classes.end;
      text.append(end);
      options.onText(index, text);
      const { onLink } = options;
      if (onLink === undefined) return;
      const links = await page.links();
      if (!current()) return;
      const layer = linksLayer(doc, links, {
        classes,
        scale: live.scale,
        pages: from.pages,
        idOf,
        label: labels().link,
        onPage: onLink,
      });
      if (layer !== undefined) boxes[index]?.append(layer);
    } catch {
      fail(index, live);
    }
  }

  return {
    tops: () => tops,
    first: () => sizes[0] ?? { width: 0, height: 0 },
    pageAt,
    build(opened, first, at) {
      file = opened;
      scale = at;
      sizes = Array.from({ length: opened.pages }, () => ({
        width: first.width,
        height: first.height,
      }));
      tops = topsOf(sizes, scale);
      boxes = sizes.map((_, index) => {
        const box = doc.createElement('div');
        box.className = classes.page;
        box.setAttribute('role', 'group');
        box.setAttribute('aria-label', labels().page(index + 1));
        box.dataset['page'] = String(index + 1);
        box.id = idOf(index + 1);
        return box;
      });
      list.replaceChildren(...boxes);
      [...boxes.keys()].forEach((index) => {
        place(index);
      });
    },
    setScale(next) {
      const changed = next !== scale;
      scale = next;
      tops = topsOf(sizes, scale);
      if (changed)
        [...boxes.keys()].forEach((index) => {
          place(index);
        });
    },
    show(seen) {
      if (file === undefined) return;
      const [first, end] = keptOf(seen, sizes.length, AHEAD);
      const shown = file;
      sizes.slice(first, end).forEach((_, i) => void paint(first + i, shown));
      const [keptFirst, keptEnd] = keptOf(seen, sizes.length, KEPT);
      [...lives.keys()].forEach((index) => {
        if (index < keptFirst || index >= keptEnd) drop(index);
      });
    },
    relabel() {
      boxes.forEach((box, index) => {
        box.setAttribute('aria-label', labels().page(index + 1));
      });
      list.querySelectorAll(`.${classes.failed}`).forEach((note) => {
        const [said, again] = [note.firstElementChild, note.lastElementChild];
        if (said !== null) said.textContent = labels().failed;
        if (again !== null) again.textContent = labels().retry;
      });
      list.querySelectorAll<HTMLElement>('a[data-to]').forEach((link) => {
        link.setAttribute('aria-label', labels().link(Number(link.dataset['to'])));
      });
    },
    clear() {
      [...lives.keys()].forEach((index) => {
        drop(index);
      });
      loaded.clear();
      list.replaceChildren();
      [file, sizes, boxes, tops] = [undefined, [], [], [GAP]];
    },
  };
}
