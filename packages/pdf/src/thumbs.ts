/**
 * Small pictures of the pages, in a column that scrolls: a button for every page from the start, and
 * the pictures of those in sight. A press goes to the page. Without a framework, as viewer.ts.
 */
import type { PdfFile, PdfTask } from './engine';
import type { PageSize } from './layout';

/** How wide a picture is painted, in CSS pixels. The column can show it smaller or larger. */
const WIDTH = 120;
/** How many buttons past the column have their picture, and how many keep it. */
const AHEAD = 2;
const KEPT = 12;
/** A screen with more pixels than this gets no more: the pictures are small. */
const MOST_RATIO = 2;

export type ThumbClasses = { list: string; item: string; picture: string; number: string };

export type ThumbOptions = {
  file: PdfFile;
  /** The size of the first page: every picture has its shape until its own page is read. */
  first: PageSize;
  classes: ThumbClasses;
  /** The name of a page for screen readers: `Page 3`. */
  label: (page: number) => string;
  /** The page the reader is on, from 1. */
  current: number;
  onPick: (page: number) => void;
};

export type Thumbs = {
  setCurrent: (page: number) => void;
  setLabel: (label: (page: number) => string) => void;
  destroy: () => void;
};

type Live = { task: PdfTask | undefined; canvas: HTMLCanvasElement | undefined };

/** Which key goes how far: by one, by a column of the window, or to an end. */
function targetOf(key: string, at: number, pages: number, perWindow: number): number | undefined {
  const moves: Record<string, number> = {
    ArrowDown: at + 1,
    ArrowUp: at - 1,
    PageDown: at + perWindow,
    PageUp: at - perWindow,
    Home: 0,
    End: pages - 1,
  };
  const to = moves[key];
  return to === undefined ? undefined : Math.max(0, Math.min(pages - 1, to));
}

/** Whether this is an element with a style: the sheet of a button. */
function isElement(node: Element | null | undefined): node is HTMLElement {
  return node !== null && node !== undefined && 'style' in node;
}

function isNode(target: EventTarget | null): target is Node {
  return target !== null && 'nodeType' in target;
}

export function createThumbs(panel: HTMLElement, options: ThumbOptions): Thumbs {
  const { file, first, classes, onPick } = options;
  const doc = panel.ownerDocument;
  const view = doc.defaultView;
  const list = doc.createElement('div');
  list.className = classes.list;
  const lives = new Map<number, Live>();
  let current = Math.max(0, Math.min(file.pages - 1, options.current - 1));
  let gone = false;
  let frame: number | undefined;

  const buttons = Array.from({ length: file.pages }, (_, index) => {
    const button = doc.createElement('button');
    button.type = 'button';
    button.className = classes.item;
    button.tabIndex = -1;
    button.dataset['thumb'] = String(index + 1);
    button.setAttribute('aria-label', options.label(index + 1));
    const picture = doc.createElement('span');
    picture.className = classes.picture;
    picture.style.aspectRatio = `${first.width} / ${first.height}`;
    const number = doc.createElement('span');
    number.className = classes.number;
    number.setAttribute('aria-hidden', 'true');
    number.textContent = String(index + 1);
    button.append(picture, number);
    return button;
  });
  list.append(...buttons);
  panel.append(list);

  /** From one button to the next, in pixels; where nothing is laid out, a guess from the shape. */
  const step = (): number => {
    const measured = (buttons[1]?.offsetTop ?? 0) - (buttons[0]?.offsetTop ?? 0);
    return measured > 0 ? measured : (WIDTH * first.height) / Math.max(1, first.width) + 28;
  };

  const drop = (index: number): void => {
    const live = lives.get(index);
    if (live === undefined) return;
    live.task?.cancel();
    if (live.canvas !== undefined) [live.canvas.width, live.canvas.height] = [0, 0];
    live.canvas?.remove();
    lives.delete(index);
  };

  const paint = async (index: number): Promise<void> => {
    if (lives.has(index)) return;
    const live: Live = { task: undefined, canvas: undefined };
    lives.set(index, live);
    try {
      const page = await file.page(index + 1);
      const picture = buttons[index]?.firstElementChild;
      if (gone || lives.get(index) !== live || !isElement(picture)) return;
      picture.style.aspectRatio = `${page.width} / ${page.height}`;
      const canvas = doc.createElement('canvas');
      const pixelRatio = Math.min(MOST_RATIO, view?.devicePixelRatio ?? 1);
      live.task = page.draw(canvas, { scale: WIDTH / Math.max(1, page.width), pixelRatio });
      await live.task.promise;
      if (!lives.has(index)) return;
      live.canvas = canvas;
      picture.replaceChildren(canvas);
    } catch {
      // A page that cannot be painted keeps its empty sheet and its number
      lives.delete(index);
    }
  };

  /** Paints the pictures in the column and near it, and gives up those far away. */
  const look = (): void => {
    if (gone) return;
    const each = step();
    const from = Math.floor(panel.scrollTop / each);
    const to = Math.ceil((panel.scrollTop + Math.max(1, panel.clientHeight)) / each);
    const begin = Math.max(0, from - AHEAD);
    const ahead = Math.max(0, Math.min(file.pages, to + AHEAD) - begin);
    Array.from({ length: ahead }, (_, i) => begin + i).forEach((index) => void paint(index));
    [...lives.keys()].forEach((index) => {
      if (index < from - KEPT || index >= to + KEPT) drop(index);
    });
  };

  /** Brings a button into the column when it is not wholly there. */
  const reveal = (index: number): void => {
    const button = buttons[index];
    if (button === undefined) return;
    const [top, bottom] = [button.offsetTop, button.offsetTop + button.offsetHeight];
    if (top < panel.scrollTop) panel.scrollTop = Math.max(0, top - 8);
    else if (bottom > panel.scrollTop + panel.clientHeight)
      panel.scrollTop = bottom - panel.clientHeight + 8;
  };

  const mark = (): void => {
    buttons.forEach((button, index) => {
      // One stop for the Tab key: the arrow keys go through the pages
      button.tabIndex = index === current ? 0 : -1;
      if (index === current) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
  };

  const onScroll = (): void => {
    if (frame !== undefined || view === null) return;
    frame = view.requestAnimationFrame(() => {
      frame = undefined;
      look();
    });
  };
  const indexOf = (target: EventTarget | null): number =>
    buttons.findIndex((button) => isNode(target) && button.contains(target));
  const onClick = (event: Event): void => {
    const index = indexOf(event.target);
    if (index !== -1) onPick(index + 1);
  };
  const onKey = (event: KeyboardEvent): void => {
    const at = indexOf(event.target);
    if (at === -1 || event.ctrlKey || event.metaKey || event.altKey) return;
    const perWindow = Math.max(1, Math.floor(panel.clientHeight / step()));
    const to = targetOf(event.key, at, file.pages, perWindow);
    if (to === undefined) return;
    event.preventDefault();
    reveal(to);
    buttons[to]?.focus();
    look();
  };

  panel.addEventListener('scroll', onScroll, { passive: true });
  list.addEventListener('click', onClick);
  list.addEventListener('keydown', onKey);
  mark();
  reveal(current);
  look();

  return {
    setCurrent(page) {
      const next = Math.max(0, Math.min(file.pages - 1, page - 1));
      if (next === current) return;
      // The keyboard stays in the column when it is there
      const held = list.contains(doc.activeElement);
      current = next;
      mark();
      reveal(current);
      if (held) buttons[current]?.focus();
      look();
    },
    setLabel(label) {
      buttons.forEach((button, index) => {
        button.setAttribute('aria-label', label(index + 1));
      });
    },
    destroy() {
      gone = true;
      if (frame !== undefined) view?.cancelAnimationFrame(frame);
      panel.removeEventListener('scroll', onScroll);
      [...lives.keys()].forEach((index) => {
        drop(index);
      });
      list.remove();
    },
  };
}
