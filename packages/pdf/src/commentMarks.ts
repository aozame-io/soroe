/**
 * The marks of the comments on the painted pages: a color over the words, and a button for each comment.
 * Without a framework, as the pages themselves (viewer.ts).
 */
import { findQuote } from '#soroe-ui';

import { selectedPlace, type PdfPlace } from './commentPlaces';
import { piecesOf, rangeOf, reveal } from './marks';

/** The room between two buttons at the edge of a page, in CSS pixels. */
const GAP = 2;
/** How high a button is taken to be where it has no size, in a window that is not shown. */
const PIN = 24;

/** The id of the comment that is being written. */
export const DRAFT = '';

export type MarkClasses = {
  layer: string;
  mark: string;
  pin: string;
  /** On a button that points at a place, and not only at a line. */
  tip: string;
  selected: string;
};

export type Mark = {
  id: string;
  place: PdfPlace;
  /** The page it is on now, from 1. */
  page: number;
  /** For screen readers: `Comment by Ada: Is this right?` */
  name: string;
  isSelected: boolean;
};

type MarkOptions = {
  classes: MarkClasses;
  onPick: (id: string) => void;
  goTo: (page: number) => void;
};

export type CommentMarks = {
  set: (marks: readonly Mark[]) => void;
  shown: (index: number, text: HTMLElement) => void;
  gone: (index: number) => void;
  /** Brings the mark of a comment into the window. */
  show: (id: string) => void;
  /** The place of what is selected on the pages. */
  selected: () => PdfPlace | undefined;
  /** The place under the pointer: a point on a page. */
  under: (event: MouseEvent) => PdfPlace | undefined;
  destroy: () => void;
};

const percent = (part: number): string => `${(part * 100).toFixed(3)}%`;
const within = (part: number): number => Math.min(1, Math.max(0, part));

/** A length as a part of a whole, no finer than a hair on a large page. */
const partOf = (length: number, whole: number): number =>
  whole > 0 ? Number(within(length / whole).toFixed(4)) : 0;

const isSame = (a: Mark, b: Mark | undefined): boolean =>
  b !== undefined &&
  a.id === b.id &&
  a.page === b.page &&
  a.name === b.name &&
  a.isSelected === b.isSelected &&
  (a.place === b.place || JSON.stringify(a.place) === JSON.stringify(b.place));

export function createCommentMarks(scroller: HTMLElement, options: MarkOptions): CommentMarks {
  const { classes } = options;
  const doc = scroller.ownerDocument;
  const texts = new Map<number, HTMLElement>();
  const layers = new Map<number, HTMLElement>();
  /** What a comment has on the painted pages: the colored words, else its button. */
  const drawn = new Map<string, HTMLElement[]>();
  let marks: readonly Mark[] = [];
  /** The comment to bring into the window once its page is painted. */
  let awaited: string | undefined;

  /** The color over the words of a comment, line by line. */
  const wordsOf = (mark: Mark, text: HTMLElement, box: DOMRect): HTMLElement[] => {
    const { quote } = mark.place;
    if (quote === undefined) return [];
    const { text: whole, pieces } = piecesOf(text);
    const found = findQuote(whole, quote);
    const range = found === undefined ? undefined : rangeOf(text, pieces, found);
    return [...(range?.getClientRects() ?? [])]
      .filter((rect) => rect.width > 0 && rect.height > 0)
      .map((rect) => {
        const part = doc.createElement('span');
        part.className = classes.mark;
        part.classList.toggle(classes.selected, mark.isSelected);
        part.style.left = percent((rect.left - box.left) / box.width);
        part.style.top = percent((rect.top - box.top) / box.height);
        part.style.width = percent(rect.width / box.width);
        part.style.height = percent(rect.height / box.height);
        return part;
      });
  };

  const pinOf = (mark: Mark): HTMLElement => {
    const isDraft = mark.id === DRAFT;
    const pin = doc.createElement(isDraft ? 'span' : 'button');
    pin.className = classes.pin;
    pin.classList.toggle(classes.selected, mark.isSelected);
    if (isDraft) {
      pin.setAttribute('aria-hidden', 'true');
      return pin;
    }
    pin.setAttribute('type', 'button');
    pin.dataset['pin'] = mark.id;
    pin.title = mark.name;
    pin.setAttribute('aria-label', mark.name);
    pin.setAttribute('aria-pressed', String(mark.isSelected));
    pin.addEventListener('click', () => options.onPick(mark.id));
    return pin;
  };

  const bringIn = (id: string): boolean => {
    const [first] = drawn.get(id) ?? [];
    if (first === undefined) return false;
    awaited = undefined;
    reveal(scroller, first.getBoundingClientRect());
    return true;
  };

  const wipe = (index: number): void => {
    layers.get(index)?.remove();
    layers.delete(index);
    marks.forEach(({ id, page }) => {
      if (page === index + 1) drawn.delete(id);
    });
  };

  const draw = (index: number): void => {
    const text = texts.get(index);
    const page = text?.parentElement;
    const mine = marks.filter((mark) => mark.page === index + 1);
    if (text === undefined || page === null || page === undefined || mine.length === 0) return;
    const box = page.getBoundingClientRect();
    const layer = doc.createElement('div');
    layer.className = classes.layer;
    page.append(layer);
    layers.set(index, layer);
    const edge: { pin: HTMLElement; top: number }[] = [];
    mine.forEach((mark) => {
      const words = wordsOf(mark, text, box);
      const pin = pinOf(mark);
      const { x, y } = mark.place;
      if (x !== undefined && y !== undefined) {
        pin.classList.add(classes.tip);
        pin.style.setProperty('--x', percent(within(x)));
        pin.style.setProperty('--y', percent(within(y)));
      } else {
        const top = Number.parseFloat(words[0]?.style.top ?? '0') / 100;
        edge.push({ pin, top: top * box.height });
      }
      layer.append(...words, pin);
      drawn.set(mark.id, words.length > 0 ? words : [pin]);
    });
    // Two comments on one line: their buttons stand one below the other
    let free = GAP;
    const downward = edge.toSorted((a, b) => a.top - b.top);
    downward.forEach(({ pin, top }) => {
      const at = Math.max(free, top);
      pin.style.top = box.height > 0 ? percent(at / box.height) : '0';
      free = at + (pin.offsetHeight || PIN) + GAP;
    });
    if (awaited !== undefined) bringIn(awaited);
  };

  /** A press on the colored words is one on their button. The color itself lets the text be selected. */
  const onClick = (event: MouseEvent): void => {
    if (event.defaultPrevented || doc.getSelection()?.isCollapsed === false) return;
    if (event.target instanceof Element && event.target.closest('a, button') !== null) return;
    const hit = marks.find(
      ({ id }) =>
        id !== DRAFT &&
        (drawn.get(id) ?? []).some((part) => {
          const { left, right, top, bottom } = part.getBoundingClientRect();
          const [x, y] = [event.clientX, event.clientY];
          return x >= left && x < right && y >= top && y < bottom;
        }),
    );
    if (hit !== undefined) options.onPick(hit.id);
  };
  scroller.addEventListener('click', onClick);

  return {
    set(next) {
      if (next.length === marks.length && next.every((mark, i) => isSame(mark, marks[i]))) return;
      // The button that has the keyboard is made anew
      const held =
        doc.activeElement instanceof HTMLElement && scroller.contains(doc.activeElement)
          ? doc.activeElement.dataset['pin']
          : undefined;
      [...layers.keys()].forEach((index) => {
        wipe(index);
      });
      marks = next;
      [...texts.keys()].forEach((index) => {
        draw(index);
      });
      if (held === undefined) return;
      const again = [...scroller.querySelectorAll<HTMLElement>('[data-pin]')].find(
        (pin) => pin.dataset['pin'] === held,
      );
      again?.focus({ preventScroll: true });
    },
    shown(index, text) {
      wipe(index);
      texts.set(index, text);
      draw(index);
    },
    gone(index) {
      wipe(index);
      texts.delete(index);
    },
    show(id) {
      const mark = marks.find((one) => one.id === id);
      if (mark === undefined || bringIn(id)) return;
      awaited = id;
      options.goTo(mark.page);
    },
    selected: () => selectedPlace(doc.getSelection(), texts),
    under(event) {
      const page =
        event.target instanceof Element ? event.target.closest<HTMLElement>('[data-page]') : null;
      if (page === null) return undefined;
      const box = page.getBoundingClientRect();
      return {
        page: Number(page.dataset['page']),
        x: partOf(event.clientX - box.left, box.width),
        y: partOf(event.clientY - box.top, box.height),
      };
    },
    destroy() {
      scroller.removeEventListener('click', onClick);
      [...layers.keys()].forEach((index) => {
        wipe(index);
      });
    },
  };
}
