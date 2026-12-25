/**
 * Where on a PDF a comment is, and where that place is now: the app may show a newer file, in which the
 * words moved or are gone.
 */
import { findQuote, quoteAt, type CommentPlace, type CommentThread } from '#soroe-ui';

import { piecesOf } from './marks';

/**
 * A place on a PDF, to be saved as JSON. With `quote`, words of the page. With `x` and `y`, a point on it.
 * With neither, the whole page.
 */
export type PdfPlace = CommentPlace & {
  /** From 1. */
  page: number;
  /** From the left and from the top of the page, each as a part of it: 0 to 1. */
  x?: number;
  y?: number;
};

/** The place of what is selected on the painted pages. Of a selection over several, the part on the first. */
export function selectedPlace(
  selection: Selection | null,
  texts: ReadonlyMap<number, HTMLElement>,
): PdfPlace | undefined {
  if (selection === null || selection.rangeCount === 0 || selection.isCollapsed) return undefined;
  const range = selection.getRangeAt(0);
  // oxlint-disable-next-line no-restricted-syntax -- reading a page is slow: stops at the first one with a quote
  for (const [index, element] of [...texts].toSorted(([a], [b]) => a - b)) {
    if (!range.intersectsNode(element)) continue;
    const { text, pieces } = piecesOf(element);
    let part: [number, number] | undefined;
    pieces.forEach(({ node, start }) => {
      if (!range.intersectsNode(node)) return;
      const from = node === range.startContainer ? range.startOffset : 0;
      const to = node === range.endContainer ? range.endOffset : node.length;
      if (to > from) part = [part?.[0] ?? start + from, start + to];
    });
    const quote = part === undefined ? undefined : quoteAt(text, ...part);
    if (quote !== undefined) return { page: index + 1, quote };
  }
  return undefined;
}

/** Where a place is now: the page, from 1, and how far down it, from 0 to 1. */
type Located = { page: number; down: number };
/** By the id of the thread. `lost`: not in the file. Not there yet: still being looked for. */
export type LocatedAll = ReadonlyMap<string, Located | 'lost'>;

type Source = { pages: number; text: (page: number) => Promise<string> };
type Thread = Pick<CommentThread<PdfPlace>, 'id' | 'place'>;

const downOf = (text: string, [start]: readonly [number, number]): number =>
  text.length === 0 ? 0 : start / text.length;

/**
 * Finds the places of the threads in the file. The words of a comment are looked for on its own page, and only
 * where they are not there on all the others: then the nearest page counts. `onFound` is told twice if some
 * have to be looked for like that. A page that cannot be read says nothing about what is on it.
 */
export async function locateAll(
  threads: readonly Thread[],
  file: Source,
  onFound: (located: LocatedAll) => void,
  isStale: () => boolean,
): Promise<void> {
  const located = new Map<string, Located | 'lost'>();
  const missing: Thread[] = [];
  const read = async (page: number): Promise<string | undefined> => {
    try {
      return await file.text(page);
    } catch {
      return undefined;
    }
  };
  const texts = new Map<number, Promise<string | undefined>>();
  await Promise.all(
    threads.map(async (thread) => {
      const { id, place } = thread;
      const isThere = place.page >= 1 && place.page <= file.pages;
      if (place.quote === undefined) {
        located.set(id, isThere ? { page: place.page, down: place.y ?? 0 } : 'lost');
        return;
      }
      if (isThere) {
        const reading = texts.get(place.page) ?? read(place.page);
        texts.set(place.page, reading);
        const text = await reading;
        const found = text === undefined ? undefined : findQuote(text, place.quote);
        if (found !== undefined || text === undefined) {
          const down = found === undefined || text === undefined ? 0 : downOf(text, found);
          located.set(id, { page: place.page, down });
          return;
        }
      }
      missing.push(thread);
    }),
  );
  if (isStale()) return;
  onFound(new Map(located));
  if (missing.length === 0) return;
  // oxlint-disable-next-line no-restricted-syntax -- one page after the other: a long file is not read all at once
  for (let page = 1; page <= file.pages; page += 1) {
    // oxlint-disable-next-line no-await-in-loop -- as above
    const text = await read(page);
    if (isStale()) return;
    missing.forEach(({ id, place }) => {
      const known = located.get(id);
      const isNearer =
        typeof known !== 'object' ||
        Math.abs(page - place.page) < Math.abs(known.page - place.page);
      if (text === undefined || place.quote === undefined || !isNearer) return;
      const found = findQuote(text, place.quote);
      if (found !== undefined) located.set(id, { page, down: downOf(text, found) });
    });
  }
  missing.forEach(({ id }) => {
    if (!located.has(id)) located.set(id, 'lost');
  });
  onFound(located);
}
