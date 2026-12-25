/** One line of the document as Markdown: its letters, its marks, and the signs that must not be read as Markdown. */
import type { Mark, Node } from './pm';
import { address, code, escaped, lineSafe, PUNCT, SPACE } from './richSigns';

const SIGN = { strong: '**', em: '*', strike: '~~' } as const;

type Piece = {
  text: string;
  marks: readonly Mark[];
  kind: 'text' | 'break' | 'source';
  from?: Node;
};

const EMPHASIS = ['strong', 'em', 'strike'] as const;

const has = (piece: Piece | undefined, name: string): Mark | undefined =>
  piece?.kind === 'break' ? undefined : piece?.marks.find((mark) => mark.type.name === name);

const same = (a: Mark | undefined, b: Mark | undefined): boolean =>
  a === undefined || b === undefined ? a === b : a.eq(b);

const isSign = (piece: Piece): boolean =>
  piece.kind !== 'text' ||
  has(piece, 'code') !== undefined ||
  SPACE.test(piece.text) ||
  PUNCT.test(piece.text);

/** A mark is written again wherever a link begins or ends, so its ends are there too. */
const joined = (a: Piece | undefined, b: Piece, name: string): boolean =>
  same(has(a, 'link'), has(b, 'link')) && same(has(a, name), has(b, name));

/** Code is written between backticks, which are signs on both of its sides. */
const isWord = (side: Piece | undefined): boolean => side !== undefined && !isSign(side);

/** Takes the mark off the pieces at its ends that Markdown would not read it on. Whether any was taken off. */
function shrunk(all: Piece[], name: (typeof EMPHASIS)[number]): boolean {
  let changed = false;
  all.forEach((piece, at) => {
    const mark = has(piece, name);
    if (mark === undefined || piece.kind !== 'text') return;
    const first = !joined(all[at - 1], piece, name);
    const last = !joined(all[at + 1], piece, name);
    if (!first && !last) return;
    const isSpace = has(piece, 'code') === undefined && SPACE.test(piece.text);
    const touchesWord = (first && isWord(all[at - 1])) || (last && isWord(all[at + 1]));
    if (isSpace || (isSign(piece) && touchesWord)) {
      piece.marks = piece.marks.filter((each) => each !== mark);
      changed = true;
    }
  });
  return changed;
}

/** Code in a link that Markdown would not read so: a backtick in it, or the `]:` that gives an address to a name. */
const UNREAD = /`|\]:/u;

/**
 * The pieces of code in the links of a line that are written as plain words. Those next to each other
 * are taken together, also with other emphasis: emphasis on signs is not kept, and then they are one.
 */
function plainCode(node: Node): ReadonlySet<Node> {
  const plain = new Set<Node>();
  let run: Node[] = [];
  let href: Mark | undefined;
  const close = (): void => {
    if (UNREAD.test(run.map((child) => child.text ?? '').join('')))
      run.forEach((child) => {
        plain.add(child);
      });
    run = [];
  };
  node.forEach((child) => {
    const markOf = (name: string): Mark | undefined =>
      child.marks.find((mark) => mark.type.name === name);
    const link = markOf('code') === undefined ? undefined : markOf('link');
    if (!same(link, href)) close();
    href = link;
    if (link !== undefined) run.push(child);
  });
  close();
  return plain;
}

/**
 * The pieces of a line with their marks, so that Markdown can read them back: a sign of emphasis
 * must touch a word, so spaces at the ends of a mark go outside it, and so does punctuation that
 * has a word on its other side (`**「太字」**です` is not read as bold; `「**太字**」です` is).
 *
 * `care` 1 keeps emphasis on words only, and `care` 2 writes none: for the few lines that Markdown
 * does not read back as they were meant.
 */
function pieces(node: Node, care: 0 | 1 | 2): Piece[] {
  const out: Piece[] = [];
  const plain = plainCode(node);
  node.forEach((child) => {
    if (child.type.name === 'hard_break') out.push({ text: '', marks: [], kind: 'break' });
    else if (child.type.name === 'inline_source')
      out.push({ text: String(child.attrs['text']), marks: [], kind: 'source' });
    else if (child.isText && child.text !== undefined) {
      const marks = plain.has(child)
        ? child.marks.filter((mark) => mark.type.name !== 'code')
        : child.marks;
      // One by one: `push(...)` does not take the letters of a very long line (about 120,000 in Chrome)
      Array.from(child.text, (char): Piece => ({
        text: char === '\n' ? ' ' : char,
        marks,
        kind: 'text',
      })).forEach((piece) => {
        out.push(piece);
      });
    }
  });
  // Breaks at the end of a block say nothing in Markdown
  out.splice(out.findLastIndex(({ kind }) => kind !== 'break') + 1);
  if (care > 0) {
    out.forEach((piece) => {
      if (care === 2 || isSign(piece)) {
        piece.marks = piece.marks.filter(
          (mark) => !(EMPHASIS as readonly string[]).includes(mark.type.name),
        );
      }
    });
    return out;
  }
  // Until nothing changes: a mark that got shorter may have a sign at its new end
  // oxlint-disable-next-line no-restricted-syntax -- one pass can make the next one possible
  while (EMPHASIS.map((name) => shrunk(out, name)).includes(true));
  return out;
}

/** What is written where the mark begins, or where it ends. Code has its backticks around its letters. */
function sign(mark: Mark, opening: boolean): string {
  const { name } = mark.type;
  if (name === 'link') return opening ? '[' : `]${address(mark)}`;
  if (name === 'strong' || name === 'em' || name === 'strike') return SIGN[name];
  return '';
}

/** The ends of these marks, the one opened last first. */
const closed = (open: readonly Mark[]): string =>
  open
    .toReversed()
    .map((mark) => sign(mark, false))
    .join('');

/** How many pieces from this one on have the mark: the mark that lasts longer is opened first. */
function lasting(all: readonly Piece[], from: number, mark: Mark): number {
  const end = all.findIndex(
    (piece, at) =>
      at >= from && (piece.kind === 'break' || !piece.marks.some((each) => each.eq(mark))),
  );
  return (end === -1 ? all.length : end) - from;
}

function written(
  all: readonly Piece[],
  oneLine: boolean,
  order: readonly string[],
  stay: boolean,
): string {
  let out = '';
  let open: Mark[] = [];
  let run = '';
  const flush = (): void => {
    if (run === '') return;
    const names = new Set(open.map((mark) => mark.type.name));
    out += names.has('code') ? code(run) : escaped(run, names.has('link'));
    run = '';
  };
  all.forEach((piece, at) => {
    const marks = piece.kind === 'break' ? [] : piece.marks;
    const link = marks.filter((mark) => mark.type.name === 'link');
    const inner = marks.filter((mark) => mark.type.name === 'code');
    const emphasis = marks.filter((mark) =>
      (EMPHASIS as readonly string[]).includes(mark.type.name),
    );
    // Marks that are open stay in their order; new ones follow, the one that lasts longest first
    const kept = stay ? open.filter((mark) => emphasis.some((each) => each.eq(mark))) : [];
    const fresh = emphasis
      .filter((mark) => !kept.some((each) => each.eq(mark)))
      .map((mark) => ({ mark, length: stay ? lasting(all, at, mark) : 0 }))
      .toSorted(
        (a, b) =>
          b.length - a.length || order.indexOf(a.mark.type.name) - order.indexOf(b.mark.type.name),
      )
      .map(({ mark }) => mark);
    const wanted = [...link, ...kept, ...fresh, ...inner];
    const differs = open.findIndex((mark, i) => wanted[i]?.eq(mark) !== true);
    const keep = differs === -1 ? open.length : differs;
    if (keep < open.length) {
      flush();
      out += closed(open.slice(keep));
      open = open.slice(0, keep);
    }
    wanted.slice(keep).forEach((mark) => {
      flush();
      // `!` before a link would make a picture of it
      if (mark.type.name === 'link' && out.endsWith('!')) out = `${out.slice(0, -1)}\\!`;
      out += sign(mark, true);
      open.push(mark);
    });
    if (piece.kind === 'text') run += piece.text;
    else {
      flush();
      out += piece.kind === 'break' ? (oneLine ? ' ' : '\\\n') : piece.text;
    }
  });
  flush();
  out += closed(open);
  return out.split('\n').map(lineSafe).join('\n');
}

const named = (marks: readonly Mark[]): string =>
  marks
    .map((mark) => mark.type.name + (mark.type.name === 'link' ? JSON.stringify(mark.attrs) : ''))
    .toSorted()
    .join(' ');

/** Whether Markdown reads the line back as these pieces. */
function readsAs(text: string, all: readonly Piece[], oneLine: boolean, reader: Reader): boolean {
  const doc = reader(text);
  const only = doc.childCount === 1 ? doc.firstChild : null;
  if (only?.type.name !== 'paragraph') return all.length === 0 && text === '';
  const got: string[] = [];
  only.forEach((child) => {
    if (child.type.name === 'hard_break') got.push('\n');
    else if (child.isText && child.text !== undefined)
      Array.from(child.text, (char) => `${char} ${named(child.marks)}`).forEach((each) => {
        got.push(each);
      });
    else got.push(`<${String(child.attrs['text'])}>`);
  });
  const wanted = all.flatMap((piece): string[] => {
    if (piece.kind === 'break') return [oneLine ? '  ' : '\n'];
    if (piece.kind === 'source') return [`<${piece.text}>`];
    return [`${piece.text} ${named(piece.marks)}`];
  });
  return got.length === wanted.length && got.every((each, at) => each === wanted[at]);
}

export type Reader = (markdown: string) => Node;

/** What was written for a node: it does not change, and most of a document stays as it is between two changes. */
const lines = { one: new WeakMap<Node, string>(), more: new WeakMap<Node, string>() };

/**
 * marked does not read every nesting of emphasis that CommonMark allows (`*~~a**b**~~*`), so a line
 * that does not come back is written again with the marks nested in another order (`stay`: a mark that is
 * open stays open; otherwise marks are closed and opened again in `order`), then with less emphasis.
 */
const TRIES: readonly (readonly [care: 0 | 1 | 2, order: readonly string[], stay: boolean])[] = [
  [0, ['strong', 'em', 'strike'], true],
  [0, ['strike', 'strong', 'em'], true],
  [0, ['strong', 'em', 'strike'], false],
  [0, ['em', 'strong', 'strike'], false],
  [0, ['strike', 'strong', 'em'], false],
  [0, ['em', 'strong', 'strike'], true],
  [0, ['strike', 'em', 'strong'], true],
  [1, ['strong', 'em', 'strike'], true],
  [1, ['strong', 'em', 'strike'], false],
  [1, ['strike', 'strong', 'em'], false],
  [2, [], true],
];

export function line(node: Node, oneLine: boolean, reader: Reader): string {
  const kept = oneLine ? lines.one : lines.more;
  const known = kept.get(node);
  if (known !== undefined) return known;
  let text = '';
  // oxlint-disable-next-line no-restricted-syntax -- writing and reading back is slow: stops at the first writing that holds
  for (const [care, order, stay] of TRIES) {
    const all = pieces(node, care);
    text = written(all, oneLine, order, stay);
    if (readsAs(text, all, oneLine, reader)) break;
  }
  kept.set(node, text);
  return text;
}
