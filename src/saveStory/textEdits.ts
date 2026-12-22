/** Text edits of a tokenized CSF file: what changes is replaced, the rest stays as written. */
import type { Args } from '../types';
import { SaveStoryError } from './error';
import type { StoryDeclaration } from './find';
import { textOf, type ObjectLiteral } from './objects';
import { MAX_WIDTH, printKey, printLines, printValue, type Style } from './print';
import { reads, SyntaxNotUnderstoodError, tokenize, type Tokens } from './tokens';

export type Edit = { start: number; end: number; text: string };

export function apply(code: string, edits: Edit[]): string {
  let out = code;
  for (const { start, end, text } of edits.toSorted((a, b) => b.start - a.start))
    out = out.slice(0, start) + text + out.slice(end);
  return out;
}

export function read(code: string, jsx: boolean): Tokens {
  try {
    return tokenize(code, jsx);
  } catch (error) {
    if (!(error instanceof SyntaxNotUnderstoodError)) throw error;
    throw new SaveStoryError(
      `Cannot save the story: the file could not be read (${error.message}).`,
    );
  }
}

export const startOf = ({ list }: Tokens, i: number): number => list[i]?.start ?? 0;
export const endOf = ({ list }: Tokens, i: number): number => list[i]?.end ?? 0;

/** Indentation of the line `at` is on. */
export function indentAt(code: string, at: number): string {
  const line = code.lastIndexOf('\n', at - 1) + 1;
  return /^[ \t]*/u.exec(code.slice(line, at))?.[0] ?? '';
}

export const printProp = (key: string, value: unknown, style: Style, indent: string): string =>
  `${printKey(key, style)}: ${printValue(value, style, indent)}`;

/** `{ label: 'Hi' }` over several lines, for an object that starts on a line with `indent`. */
export function printArgs(args: Args, style: Style, indent: string, first: string[] = []): string {
  const inner = indent + style.indent;
  const props = Object.entries(args).map(([k, v]) => printProp(k, v, style, inner));
  return printLines([...first, ...props], ['{', '}'], indent, style);
}

/** Adds members to a one-line object: on that line, or over several lines when it gets too long. */
function addInline(
  tokens: Tokens,
  object: ObjectLiteral,
  style: Style,
  print: (indent: string) => string[],
): Edit {
  const { code } = tokens;
  const start = startOf(tokens, object.open);
  const end = endOf(tokens, object.close);
  const outer = indentAt(code, start);
  const items = print(outer).join(', ');
  const last = object.members.at(-1);
  const inside = code.slice(start + 1, end - 1);
  const [line = ''] = code.slice(code.lastIndexOf('\n', start) + 1).split('\n', 1);
  const fits = !items.includes('\n') && line.length + items.length <= MAX_WIDTH;
  if (last !== undefined && !fits && !/\/[/*]/u.test(inside)) {
    const members = object.members.map((m) => textOf(tokens, m));
    const all = [...members, ...print(outer + style.indent)];
    return { start, end, text: printLines(all, ['{', '}'], outer, style) };
  }
  const comma = last !== undefined && reads(tokens, last.to, ',');
  const at =
    last === undefined
      ? start + 1 + inside.trimEnd().length
      : endOf(tokens, comma ? last.to : last.to - 1);
  const before = last === undefined || comma ? ' ' : ', ';
  return { start: at, end: at, text: `${before}${items}` };
}

/** Adds members (printed for a given indentation) at the end of an object literal. */
export function addMembers(
  tokens: Tokens,
  object: ObjectLiteral,
  style: Style,
  print: (indent: string) => string[],
): Edit[] {
  const { code } = tokens;
  const openEnd = endOf(tokens, object.open);
  const close = startOf(tokens, object.close);
  const outer = indentAt(code, openEnd - 1);
  const inside = code.slice(openEnd, close);
  if (inside.trim() === '') {
    const text = printLines(print(outer + style.indent), ['{', '}'], outer, style);
    return [{ start: openEnd - 1, end: close + 1, text }];
  }
  if (!inside.includes('\n')) return [addInline(tokens, object, style, print)];
  const last = object.members.at(-1);
  const indent =
    last === undefined ? outer + style.indent : indentAt(code, startOf(tokens, last.from));
  // After everything in the object, its last comment included
  const at = openEnd + inside.trimEnd().length;
  const lines = print(indent).map((p) => `\n${indent}${p},`);
  const edits = [{ start: at, end: at, text: lines.join('') }];
  if (last === undefined || reads(tokens, last.to, ',')) return edits;
  const lastEnd = endOf(tokens, last.to - 1);
  return lastEnd === at
    ? [{ start: at, end: at, text: `,${lines.join('')}` }]
    : [{ start: lastEnd, end: lastEnd, text: ',' }, ...edits];
}

/** Writes an `args` the story does not have yet. */
export function insertArgs(
  tokens: Tokens,
  story: StoryDeclaration,
  args: (indent: string) => string,
  style: Style,
): Edit[] {
  if (story.object !== undefined)
    return addMembers(tokens, story.object, style, (indent) => [`args: ${args(indent)}`]);
  if (story.emptyCall !== undefined) {
    const at = endOf(tokens, story.emptyCall);
    const text = printLines([`args: ${args(style.indent)}`], ['{', '}'], '', style);
    return [{ start: at, end: at, text }];
  }
  const at = endOf(tokens, story.end - 1);
  return [{ start: at, end: at, text: `\n${story.local}.args = ${args('')};` }];
}
