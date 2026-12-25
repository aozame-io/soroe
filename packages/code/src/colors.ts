/** Reads a text in a language with highlight.js, and gives its lines in pieces, each with what it is. */
import type { Emitter, HLJSApi } from 'highlight.js';

import { LANGUAGES } from './languages';

/** What a piece of code is. Each has a color of its own (code.module.css). */
export type Role = 'attr' | 'comment' | 'keyword' | 'number' | 'string' | 'tag';
type Piece = { text: string; role?: Role | undefined };
export type Line = readonly Piece[];

/** A longer text is shown in one color: reading it would hold the page up for a moment. */
export const MOST_COLORED = 200_000;

/** By the names of highlight.js: https://highlightjs.readthedocs.io/en/latest/css-classes-reference.html */
const SCOPES: Readonly<Record<string, Role | null>> = {
  keyword: 'keyword',
  literal: 'keyword',
  built_in: 'keyword',
  meta: 'keyword',
  'template-tag': 'keyword',
  type: 'number',
  number: 'number',
  symbol: 'number',
  bullet: 'number',
  string: 'string',
  regexp: 'string',
  code: 'string',
  link: 'string',
  addition: 'string',
  comment: 'comment',
  quote: 'comment',
  doctag: 'comment',
  name: 'tag',
  'selector-tag': 'tag',
  deletion: 'tag',
  attr: 'attr',
  attribute: 'attr',
  title: 'attr',
  section: 'attr',
  variable: 'attr',
  'template-variable': 'attr',
  'selector-class': 'attr',
  'selector-id': 'attr',
  'selector-attr': 'attr',
  'selector-pseudo': 'attr',
  // The code inside `${…}` is no part of the string
  subst: null,
};

/** Takes what highlight.js reads, piece by piece, in place of its HTML. */
class Lines implements Emitter {
  lines: Piece[][] = [[]];
  readonly #roles: (Role | undefined)[] = [];

  addText(text: string): void {
    const role = this.#roles.at(-1);
    text.split('\n').forEach((part, at) => {
      if (at > 0) this.lines.push([]);
      if (part !== '') this.#put({ text: part, role });
    });
  }
  startScope(name: string): void {
    // `title.function` is a sort of `title`
    const role = SCOPES[name.split('.')[0] ?? ''];
    this.#roles.push(role === undefined ? this.#roles.at(-1) : (role ?? undefined));
  }
  endScope(): void {
    this.#roles.pop();
  }
  /** The two names highlight.js also calls these by, which its types leave out. */
  openNode(name: string): void {
    this.startScope(name);
  }
  closeNode(): void {
    this.endScope();
  }
  __addSublanguage(inside: Emitter): void {
    if (!(inside instanceof Lines)) return;
    inside.lines.forEach((line, at) => {
      if (at > 0) this.lines.push([]);
      line.forEach((piece) => {
        this.#put(piece);
      });
    });
  }
  /** Neighbors of one color are one piece: fewer elements in the page. */
  #put(piece: Piece): void {
    const line = this.lines.at(-1);
    const last = line?.at(-1);
    if (last !== undefined && last.role === piece.role)
      line?.splice(-1, 1, { text: last.text + piece.text, role: piece.role });
    else line?.push(piece);
  }
  toHTML(): string {
    return '';
  }
  finalize(): void {
    // Nothing is left open: the lines are there already
  }
}

let engine: HLJSApi | undefined;

/** True once `loadLanguage` has brought it: from then on `colorsOf` answers at once. */
export const isLoaded = (language: string): boolean => engine?.getLanguage(language) !== undefined;

/** Fetches a language and those that can stand inside of it. */
export async function loadLanguage(language: string): Promise<void> {
  const names = [language, ...(LANGUAGES[language]?.inside ?? [])];
  const [core, ...found] = await Promise.all([
    import('highlight.js/lib/core'),
    ...names.map((name) => LANGUAGES[name]?.load()),
  ]);
  if (engine === undefined) {
    engine = core.default.newInstance();
    engine.configure({ __emitter: Lines });
  }
  // The language itself comes last, so that `isLoaded` is true only when all are there
  const highlighter = engine;
  [...names.entries()].toReversed().forEach(([at, name]) => {
    const each = found[at];
    if (each !== undefined && !isLoaded(name)) highlighter.registerLanguage(name, each.default);
  });
}

const isWhole = (lines: readonly Line[], text: string): boolean =>
  lines.map((line) => line.map((piece) => piece.text).join('')).join('\n') === text;

/** The lines of a text in colors. Undefined while its language is not there, and for a text that is too long. */
export function colorsOf(text: string, language: string | undefined): readonly Line[] | undefined {
  if (engine === undefined || language === undefined || !isLoaded(language)) return undefined;
  if (text.length > MOST_COLORED) return undefined;
  const { _emitter: read } = engine.highlight(text, { language, ignoreIllegals: true });
  // A text that it gave up on in the middle is shown whole, in one color
  return read instanceof Lines && isWhole(read.lines, text) ? read.lines : undefined;
}
