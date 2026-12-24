/**
 * AsciiMath as TeX: `sum_(i=1)^n i/2` → `\sum_{i=1}^{n} \frac{i}{2}`. MathJax 3 has a reader of its own, which needs
 * global variables of the page and does not start in a bundle for the browser.
 *
 * The grammar is the one of https://asciimath.org: a simple thing, maybe with something below and above it, maybe
 * over another one with `/`. Brackets around what stands below, above or in a fraction are not drawn.
 */
import { symbolAt } from './asciiSymbols';

/** A piece of TeX, and what is in its brackets when it is nothing but a pair of them. */
type Piece = { readonly tex: string; readonly inside?: string | undefined };

/** Brackets as high as what is in them, with no space between a function and them. */
const fence = (left: string, inside: string, right: string): string =>
  `\\mathopen{}\\left${left} ${inside}\\right${right} `;
const bare = ({ tex, inside }: Piece): string => `{${inside ?? tex}}`;
/** Letters that mean something in TeX stand outside of `\text`. */
const said = (text: string): string =>
  text
    .split(/(?<sign>[\\{}$])/u)
    .map((part) => {
      if (part === '') return '';
      if (part === '\\') return String.raw`\backslash `;
      return /^[{}$]$/u.test(part) ? `\\${part}` : `\\text{${part}}`;
    })
    .join('');

/** What the readers of one formula have together: the whole and each cell of its tables have one. */
type Shared = {
  /** The cells that were read. A table in a table is met once for each one around it. */
  readonly cells: Map<string, string>;
  /** How often the text was looked at. */
  looks: number;
};
/** A formula as long as a book page needs a few thousand. One that needs more was made to keep the page busy. */
const MOST_LOOKS = 100_000;

class Reader {
  readonly #text: string;
  #at = 0;
  /** Bars that were tried as the left one of a pair, and have no right one. */
  readonly #alone = new Set<number>();
  readonly #all: Shared;

  constructor(text: string, all: Shared) {
    this.#text = text;
    this.#all = all;
  }

  #next(): ReturnType<typeof symbolAt> {
    this.#all.looks += 1;
    if (this.#all.looks > MOST_LOOKS) throw new RangeError('the formula is too deep');
    while (/\s/u.test(this.#text[this.#at] ?? '')) this.#at += 1;
    return symbolAt(this.#text, this.#at);
  }
  #is(name: string): boolean {
    if (this.#next()?.name !== name) return false;
    this.#at += name.length;
    return true;
  }

  /** Everything up to a closing bracket, or to a bar when the text is between two of them. */
  all(inBars = false): string {
    const pieces: string[] = [];
    for (;;) {
      const next = this.#next();
      if (this.#at >= this.#text.length || next?.kind === 'close') break;
      if (inBars && next?.name === '|') break;
      const piece = this.#scripted();
      pieces.push(this.#is('/') ? `\\frac${bare(piece)}${bare(this.#scripted())}` : piece.tex);
    }
    return pieces.join(' ');
  }
  /** Closing brackets without an opening one are drawn as they are. */
  whole(): string {
    const pieces: string[] = [];
    while (this.#at < this.#text.length) {
      pieces.push(this.all());
      const next = this.#next();
      if (next === undefined) continue;
      this.#at += next.name.length;
      if (next.tex !== '.') pieces.push(next.tex);
    }
    return pieces.join(' ');
  }

  #script(): string {
    // `x^-1`: the sign belongs to what comes after it
    this.#next();
    const isMinus = this.#text[this.#at] === '-' && symbolAt(this.#text, this.#at) === undefined;
    if (isMinus) this.#at += 1;
    const minus = isMinus ? '-' : '';
    return minus + bare(this.#simple());
  }
  #scripts(): string {
    const below = this.#is('_') ? `_{${this.#script()}}` : '';
    const above = this.#is('^') ? `^{${this.#script()}}` : '';
    return below + above;
  }
  #scripted(): Piece {
    const next = this.#next();
    if (next?.kind === 'function') {
      this.#at += next.name.length;
      const name = next.tex + this.#scripts();
      const after = this.#next();
      // f and g are letters, unless they have a bracket
      const takes = next.name.length > 1 ? after?.kind !== 'close' : after?.kind === 'open';
      const isOver = after?.kind === 'other' && after.name !== 'text' && after.name !== '|';
      if (!takes || isOver || this.#at >= this.#text.length) return { tex: name };
      return { tex: `${name} ${this.#scripted().tex}` };
    }
    const piece = this.#simple();
    const scripts = this.#scripts();
    if (scripts === '') return piece;
    return { tex: `${piece.tex}${scripts}` };
  }

  #simple(): Piece {
    const symbol = this.#next();
    const start = this.#at;
    if (symbol === undefined) {
      const [taken = ''] =
        /^(?:\d+(?:\.\d+)?|.|$)/su.exec(this.#text.slice(start, start + 400)) ?? [];
      this.#at += taken.length;
      return { tex: /^[\da-z.]*$/iu.test(taken) ? taken : plain(taken) };
    }
    this.#at += symbol.name.length;
    switch (symbol.kind) {
      case 'open': {
        return this.#fenced(symbol.tex);
      }
      case 'one': {
        const [left = '', right] = symbol.tex.split(' ');
        const of = bare(this.#simple());
        return { tex: right === undefined ? left + of : fence(left, of, right) };
      }
      case 'two': {
        return { tex: this.#two(symbol.name) };
      }
      case 'other': {
        if (symbol.name === '|') return this.#bars(start);
        if (symbol.tex === 'text') return { tex: this.#words(symbol.name) };
        // Nothing stands before it
        return { tex: said(symbol.name) };
      }
      case 'close': {
        // What should come here is missing
        this.#at = start;
        return { tex: '{}' };
      }
      case 'function':
      case 'sign': {
        break;
      }
    }
    return { tex: symbol.tex };
  }

  #two(name: string): string {
    // The name of a color is no formula, and there are no colors in one
    const first = bare(this.#simple());
    const second = bare(this.#simple());
    if (name === 'color') return second;
    if (name === 'root') return `\\sqrt[${first}]${second}`;
    return `\\${name}${first}${second}`;
  }
  #words(name: string): string {
    let end = '"';
    if (name !== '"') {
      const open = this.#next()?.name ?? '';
      end = { '(': ')', '[': ']', '{': '}' }[open] ?? '';
      if (end === '') return said(name);
      this.#at += 1;
    }
    const found = this.#text.indexOf(end, this.#at);
    const stop = found === -1 ? this.#text.length : found;
    const text = this.#text.slice(this.#at, stop);
    this.#at = stop + 1;
    return `{${said(text)}}`;
  }
  #bars(start: number): Piece {
    if (!this.#alone.has(start)) {
      const inside = this.all(true);
      if (inside !== '' && this.#is('|')) return { tex: fence('|', inside, '|') };
      this.#alone.add(start);
      this.#at = start + 1;
    }
    return { tex: String.raw`\mid` };
  }
  #fenced(left: string): Piece {
    const start = this.#at;
    const inside = this.all();
    const end = this.#at;
    const close = this.#next();
    this.#at = Math.min(this.#at + (close?.name.length ?? 0), this.#text.length);
    const right = close?.tex ?? '.';
    const rows = rowsOf(this.#text.slice(start, end));
    // Cases, without a bracket at the end, begin at the left
    const table = rows && this.#table(rows, right === '.' ? 'l' : 'c');
    const tex = fence(left, table ?? inside, right);
    return { tex, inside: table === undefined && left !== String.raw`\{` ? inside : undefined };
  }
  #table(rows: readonly (readonly string[])[], align: string): string {
    const lines = rows.map((row) => row.map((cell) => this.#cell(cell)).join(' & '));
    const columns = align.repeat(rows[0]?.length ?? 0);
    return `\\begin{array}{${columns}}${lines.join(String.raw` \\ `)}\\end{array}`;
  }
  #cell(text: string): string {
    const known = this.#all.cells.get(text);
    if (known !== undefined) return known;
    const tex = new Reader(text, this.#all).whole();
    this.#all.cells.set(text, tex);
    return tex;
  }
}

const plain = (sign: string): string => (/[\\{}$&#%^_~]/u.test(sign) ? said(sign) : sign);

/** `[a,b],[c,d]` as the rows of a table: more than one, of the same length. */
function rowsOf(text: string): string[][] | undefined {
  const rows = cut(text.trim());
  if (rows.length < 2) return undefined;
  const cells = rows.map((row) => {
    const [first, last] = [row.at(0), row.at(-1)];
    const isRow = (first === '[' && last === ']') || (first === '(' && last === ')');
    return isRow ? cut(row.slice(1, -1)) : [];
  });
  const length = cells[0]?.length ?? 0;
  // `(1, 2), (3, 4)` with one cell in each is a list of brackets
  return length === 0 || cells.some((row) => row.length !== length) ? undefined : cells;
}
/** The parts between the commas that are in no bracket. */
function cut(text: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < text.length; i += 1) {
    const sign = text.charAt(i);
    if ('([{'.includes(sign)) depth += 1;
    else if (')]}'.includes(sign)) depth -= 1;
    else if (sign === ',' && depth === 0) {
      parts.push(text.slice(from, i).trim());
      from = i + 1;
    }
  }
  parts.push(text.slice(from).trim());
  return parts;
}

/** AsciiMath as TeX. What is no name is drawn as it is. Throws for a formula that would take too long. */
export const texOf = (ascii: string): string =>
  `\\displaystyle ${new Reader(ascii, { cells: new Map(), looks: 0 }).whole()}`;
