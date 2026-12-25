/**
 * Where in a Word file a comment is, and where that place is now: the app may show a newer file, in which the
 * words moved or are gone. It goes by the text as it stands on the page.
 */
import { findQuote, quoteAt, type CommentPlace, type CommentThread } from '#soroe-ui';

import { breather } from './xml';

/**
 * A place in a Word file, to be saved as JSON. With `quote`, words of the text; without, the whole paragraph,
 * such as one with only a picture.
 */
export type DocxPlace = CommentPlace & {
  /** Which paragraph, table or note it is in, from 1 in the order of the file. Notes come after the text. */
  block: number;
};

export type Piece = { node: Text; start: number };

/** The text of a file that is on the page. */
export type DocxText = {
  text: string;
  pieces: readonly Piece[];
  /** The paragraphs, tables and notes, and where the text of each begins. */
  blocks: readonly { element: HTMLElement; start: number }[];
};

/** What is on the page and is not text of the file, such as the number of a list: it differs in a newer file. */
const ASIDE = '[data-aside]';
const LINES = 'p, li, h1, h2, h3, h4, h5, h6, td, th, br';
/** How much of a text goes along with a comment. */
const [MOST_WORDS, MOST_OF_A_LINE] = [1000, 200];

const isText = (node: Node): node is Text => node.nodeType === 3;

export function readText(paper: HTMLElement): DocxText {
  const blocks: DocxText['blocks'][number][] = [];
  const pieces: Piece[] = [];
  // Joined at the end: a long file has hundreds of thousands of them
  const parts: string[] = [];
  let length = 0;
  const add = (part: string): void => {
    parts.push(part);
    length += part.length;
  };
  paper.querySelectorAll<HTMLElement>('[data-block]').forEach((element) => {
    add('\n');
    blocks.push({ element, start: length });
    const walker = element.ownerDocument.createTreeWalker(
      element,
      NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
      (node) =>
        node instanceof Element && node.matches(ASIDE)
          ? NodeFilter.FILTER_REJECT
          : NodeFilter.FILTER_ACCEPT,
    );
    // oxlint-disable-next-line no-restricted-syntax -- a TreeWalker is read node by node
    for (let node = walker.nextNode(); node !== null; node = walker.nextNode())
      if (isText(node)) {
        pieces.push({ node, start: length });
        add(node.data);
      } else if (node instanceof Element && node.matches(LINES)) add('\n');
  });
  return { text: parts.join(''), pieces, blocks };
}

/** The number of the block that a place of the text is in, from 1. */
const blockAt = ({ blocks }: DocxText, at: number): number =>
  Math.max(
    0,
    blocks.findLastIndex(({ start }) => start <= at),
  ) + 1;

function placeOf(file: DocxText, from: number, to: number): DocxPlace | undefined {
  const quote = quoteAt(file.text, from, to);
  if (quote === undefined) return undefined;
  const words = file.text.slice(from, to);
  return { block: blockAt(file, from + words.length - words.trimStart().length), quote };
}

/** The place of what is selected. Of a long selection, its beginning. */
export function selectedPlace(selection: Selection | null, file: DocxText): DocxPlace | undefined {
  if (selection === null || selection.rangeCount === 0 || selection.isCollapsed) return undefined;
  const range = selection.getRangeAt(0);
  const first = file.pieces.findIndex(({ node }) => range.intersectsNode(node));
  if (first === -1) return undefined;
  let part: [number, number] | undefined;
  // oxlint-disable-next-line no-restricted-syntax -- a long file has very many pieces: stops at the end of the selection
  for (const { node, start } of file.pieces.slice(first)) {
    if (!range.intersectsNode(node) || start - (part?.[0] ?? start) > MOST_WORDS) break;
    const from = node === range.startContainer ? range.startOffset : 0;
    const to = node === range.endContainer ? range.endOffset : node.length;
    if (to > from) part = [part?.[0] ?? start + from, start + to];
  }
  return part === undefined
    ? undefined
    : placeOf(file, part[0], Math.min(part[1], part[0] + MOST_WORDS));
}

/** The place of a paragraph, or of the cell of a table, that something in it was pressed. */
export function placeUnder(target: Element, file: DocxText): DocxPlace | undefined {
  const element = target.closest<HTMLElement>('[data-block]');
  const block = file.blocks.findIndex((one) => one.element === element) + 1;
  if (block === 0 || element === null) return undefined;
  const line = target.closest('p, li, h1, h2, h3, h4, h5, h6, td, th') ?? element;
  const inside = file.pieces.filter(({ node }) => line.contains(node));
  const [first, last] = [inside[0], inside.at(-1)];
  const place =
    first === undefined || last === undefined
      ? undefined
      : placeOf(
          file,
          first.start,
          Math.min(last.start + last.node.length, first.start + MOST_OF_A_LINE),
        );
  return place ?? { block };
}

/** Where a place is now: its block, from 1, and the part of the text if it has words. */
export type Located = { block: number; at: number; part?: readonly [number, number] };
/** By the id of the thread. `lost`: not in the file. Not there yet: still being looked for. */
export type LocatedAll = ReadonlyMap<string, Located | 'lost'>;

type Thread = Pick<CommentThread<DocxPlace>, 'id' | 'place'>;

/** The text without its white space, which differs from one file to the next, and where each unit of it was. */
function squeezed(text: string): { units: string; places: Uint32Array } {
  const places = new Uint32Array(text.length);
  let count = 0;
  // oxlint-disable-next-line no-restricted-syntax -- reads the words one by one: a list of them all takes much more memory for a long file
  for (const { 0: word, index } of text.matchAll(/\S+/gu))
    // oxlint-disable-next-line no-restricted-syntax -- runs once for every letter of the file
    for (let i = 0; i < word.length; i += 1) {
      places[count] = index + i;
      count += 1;
    }
  return { units: text.replaceAll(/\s+/gu, ''), places };
}

const bare = (part = ''): string => part.replaceAll(/\s+/gu, '');

/** More than `quoteAt` keeps on each side. */
const AROUND = 64;

/** Looks for quotes in a long text: `findQuote` reads only the part where the words stand. */
function finderOf(text: string): (place: DocxPlace) => [number, number] | undefined {
  const { units, places } = squeezed(text);
  return ({ quote }) => {
    if (quote === undefined) return undefined;
    const [words, before, after] = [bare(quote.text), bare(quote.before), bare(quote.after)];
    if (words === '') return undefined;
    // With the same text around it there is no better one
    const same = units.indexOf(before + words + after);
    const [first, last] =
      same === -1
        ? [units.indexOf(words), units.lastIndexOf(words)]
        : [same + before.length, same + before.length];
    if (first === -1) return undefined;
    const from = places[Math.max(0, first - AROUND)] ?? 0;
    const to = places[Math.min(units.length, last + words.length + AROUND) - 1] ?? text.length;
    const found = findQuote(text.slice(from, to + 1), quote);
    return found === undefined ? undefined : [from + found[0], from + found[1]];
  };
}

const finders = new WeakMap<DocxText, ReturnType<typeof finderOf>>();

/** Finds the places of the threads in the file, a few at a time so that the page stays alive. */
export async function locateAll(
  threads: readonly Thread[],
  file: DocxText,
  signal: AbortSignal,
): Promise<LocatedAll> {
  const breathe = breather(signal);
  const find = finders.get(file) ?? finderOf(file.text);
  finders.set(file, find);
  const located = new Map<string, Located | 'lost'>();
  // oxlint-disable-next-line no-restricted-syntax -- lets the page draw between two of them
  for (const { id, place } of threads) {
    // oxlint-disable-next-line no-await-in-loop -- as above
    if (breathe.isDue()) await breathe.pause();
    if (place.quote === undefined) {
      const start = file.blocks[place.block - 1]?.start;
      located.set(id, start === undefined ? 'lost' : { block: place.block, at: start });
      continue;
    }
    const part = find(place);
    located.set(
      id,
      part === undefined ? 'lost' : { block: blockAt(file, part[0]), at: part[0], part },
    );
  }
  return located;
}
