/**
 * What the keys of a code field do (./codeField.ts): Tab puts in two spaces, a new line keeps the
 * indentation, a closing bracket goes back under the line that opened it. Only text and positions, so
 * that the same rules hold for every field.
 */

/** The text of a field and what is selected in it. */
export type Typed = { text: string; start: number; end: number };
/** Puts `text` in place of `from`–`to`, then selects `start`–`end`. */
export type Edit = { from: number; to: number; text: string; start: number; end: number };

const INDENT = '  ';
const CLOSING: Record<string, string> = { '{': '}', '(': ')', '[': ']' };

const lineStart = (text: string, at: number): number => text.lastIndexOf('\n', at - 1) + 1;

/** Changes the indentation of every line that the selection touches. */
function shiftLines({ text, start, end }: Typed, change: (line: string) => string): Edit {
  const from = lineStart(text, start);
  // A selection that ends at the start of a line does not touch that line
  const last = end > start && text[end - 1] === '\n' ? end - 1 : end;
  const next = text.indexOf('\n', last);
  const to = next === -1 ? text.length : next;
  const before = text.slice(from, to).split('\n');
  const after = before.map((line) => change(line));
  const moved = (after[0]?.length ?? 0) - (before[0]?.length ?? 0);
  const replaced = after.join('\n');
  const grown = replaced.length - (to - from);
  const newStart = Math.max(from, start + moved);
  return {
    from,
    to,
    text: replaced,
    start: newStart,
    end: start === end ? newStart : Math.max(newStart, end + grown),
  };
}

function newLine({ text, start, end }: Typed): Edit {
  const before = text.slice(lineStart(text, start), start);
  const indent = /^[ \t]*/u.exec(before)?.[0] ?? '';
  const closing = CLOSING[before.trimEnd().at(-1) ?? ''];
  const first = `\n${indent}${closing === undefined ? '' : INDENT}`;
  // Between two brackets: the closing one goes to a line of its own, below the caret
  const rest = closing !== undefined && text[end] === closing ? `\n${indent}` : '';
  const caret = start + first.length;
  return { from: start, to: end, text: first + rest, start: caret, end: caret };
}

/** What a key does in the field, or `undefined` when the browser should handle it as always. */
export function editFor(key: string, shift: boolean, typed: Typed): Edit | undefined {
  const { text, start, end } = typed;
  if (key === 'Enter') return newLine(typed);
  if (key === 'Tab') {
    if (shift) return shiftLines(typed, (line) => line.replace(/^(?: {1,2}|\t)/u, ''));
    if (text.slice(start, end).includes('\n'))
      return shiftLines(typed, (line) => (line === '' ? line : INDENT + line));
    const caret = start + INDENT.length;
    return { from: start, to: end, text: INDENT, start: caret, end: caret };
  }
  if (Object.values(CLOSING).includes(key)) {
    const from = lineStart(text, start);
    const before = text.slice(from, start);
    if (before.trim() !== '' || !before.endsWith(INDENT)) return undefined;
    const caret = start - INDENT.length + 1;
    return { from: caret - 1, to: end, text: key, start: caret, end: caret };
  }
  return undefined;
}
