/**
 * Searching a file: every page is read for the query, one after the other, and the found words of the
 * painted pages are marked. Reading goes on while the reader already steps through what is found.
 */
import { createPainter, rangesOf } from './marks';
import { findAll } from './search';

export type Found = {
  query: string;
  /** How many places are found so far. */
  count: number;
  /** The place the reader is at, from 1; 0 while there is none. */
  current: number;
  /** Pages are still being read. */
  searching: boolean;
};

export const NOTHING_FOUND: Found = { query: '', count: 0, current: 0, searching: false };

type Source = { pages: number; text: (page: number) => Promise<string> };

type FinderOptions = {
  onChange: (found: Found) => void;
  /** Brings a page into sight, by its number from 1. */
  show: (page: number) => void;
  /** The page the reader is on, from 1. */
  page: () => number;
};

export type Finder = {
  /** The file to search, or none. What was found is forgotten. */
  reset: (source: Source | undefined) => void;
  search: (query: string) => void;
  /** To the next found place, or with -1 to the one before; after the last comes the first. */
  step: (by: 1 | -1) => void;
  /** A page was painted: its text is in this element. */
  shown: (index: number, text: HTMLElement) => void;
  /** A page was given up. */
  gone: (index: number) => void;
};

type Place = { index: number; nth: number };

export function createFinder(scroller: HTMLElement, options: FinderOptions): Finder {
  const painter = createPainter(scroller.ownerDocument.defaultView);
  const texts = new Map<number, HTMLElement>();
  const ranges = new Map<number, Range[]>();
  let source: Source | undefined;
  let query = '';
  /** Counts the searches: what an earlier one still reads is dropped. */
  let round = 0;
  /** How many places each page has, for the pages read so far. */
  let counts: number[] = [];
  let searching = false;
  let place: Place | undefined;

  const sum = (to: number): number => counts.slice(0, to).reduce((all, one) => all + one, 0);

  const tell = (): void => {
    options.onChange({
      query,
      count: sum(counts.length),
      current: place === undefined ? 0 : sum(place.index) + place.nth + 1,
      searching,
    });
  };

  /** Brings a range into the window when it is not wholly there. */
  const reveal = (range: Range): void => {
    const [box, frame] = [range.getBoundingClientRect(), scroller.getBoundingClientRect()];
    if (box.top >= frame.top && box.bottom <= frame.bottom) return;
    scroller.scrollTop += box.top - frame.top - scroller.clientHeight / 3;
    scroller.scrollLeft +=
      Math.min(0, box.left - frame.left) + Math.max(0, box.right - frame.right);
  };

  /** Marks the place the reader is at, where its page is painted. */
  const point = (): boolean => {
    const range = place === undefined ? undefined : ranges.get(place.index)?.[place.nth];
    painter.point(range);
    if (range !== undefined) reveal(range);
    return range !== undefined;
  };

  const goTo = (next: Place): void => {
    place = next;
    // A page that is not painted is brought into sight first: `shown` marks the place then
    if (!point()) options.show(next.index + 1);
    tell();
  };

  const mark = (index: number): void => {
    const text = texts.get(index);
    const found = text === undefined || query === '' ? [] : rangesOf(text, query);
    ranges.set(index, found);
    painter.set(index, found);
  };

  const read = async (from: Source, mine: number): Promise<void> => {
    const start = options.page() - 1;
    for (let index = 0; index < from.pages; index += 1) {
      // oxlint-disable-next-line no-await-in-loop -- one page after the other: a long file is not read all at once
      const text = await from.text(index + 1);
      if (mine !== round) return;
      counts.push(findAll(text, query).length);
      if (place === undefined && index >= start && (counts[index] ?? 0) > 0)
        goTo({ index, nth: 0 });
      else tell();
    }
    searching = false;
    const first = counts.findIndex((count) => count > 0);
    if (place === undefined && first !== -1) goTo({ index: first, nth: 0 });
    else tell();
  };

  const search = (next: string): void => {
    round += 1;
    [query, counts, place] = [next, [], undefined];
    for (const index of texts.keys()) mark(index);
    painter.point(undefined);
    searching = source !== undefined && next.trim() !== '';
    tell();
    if (source !== undefined && searching) void read(source, round);
  };

  const step = (by: 1 | -1): void => {
    const pages = counts.length;
    if (sum(pages) === 0) return;
    const from = place ?? { index: options.page() - 1, nth: by === 1 ? -1 : 0 };
    const within = from.nth + by;
    if (place !== undefined && within >= 0 && within < (counts[from.index] ?? 0)) {
      goTo({ index: from.index, nth: within });
      return;
    }
    // The next page that has a place, around the end of the file
    for (let away = place === undefined ? 0 : 1; away <= pages; away += 1) {
      const index = (((from.index + by * away) % pages) + pages) % pages;
      const count = counts[index] ?? 0;
      if (count === 0) continue;
      goTo({ index, nth: by === 1 ? 0 : count - 1 });
      return;
    }
  };

  return {
    reset(next) {
      source = next;
      round += 1;
      [counts, place, searching] = [[], undefined, false];
      if (next === undefined) {
        painter.clear();
        texts.clear();
        ranges.clear();
        return;
      }
      if (query !== '') search(query);
    },
    search,
    step,
    shown(index, text) {
      texts.set(index, text);
      mark(index);
      if (place?.index === index) point();
    },
    gone(index) {
      texts.delete(index);
      ranges.delete(index);
      painter.set(index, []);
      if (place?.index === index) painter.point(undefined);
    },
  };
}
