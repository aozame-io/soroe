/**
 * What the buttons and the keys of the editor do to the text, as plain functions: each takes what is
 * typed and what is selected, and answers with one replacement. The field carries it out
 * (`field.ts`), so that the browser's undo knows it.
 */

/** What is in the field: the text, and where the selection begins and ends. */
export type Typed = { text: string; start: number; end: number };

/** `insert` takes the place of `from`–`to`; then `start`–`end` of the new text is selected. */
export type Edit = { from: number; to: number; insert: string; start: number; end: number };

/** The text after an edit. */
export const editedText = (text: string, { from, to, insert }: Edit): string =>
  text.slice(0, from) + insert + text.slice(to);

/** The signs around words: bold, italic, struck through, code. */
export type Mark = '**' | '*' | '~~' | '`';

/** How many of `sign` stand in a row before `at` (`step` -1) or from `at` on (`step` 1). */
function row(text: string, at: number, step: 1 | -1, sign: string): number {
  let count = 0;
  // oxlint-disable-next-line no-restricted-syntax -- steps from letter to letter up to the first other one
  for (let i = step === 1 ? at : at - 1; text[i] === sign; i += step) count += 1;
  return count;
}

/** Whether a row of `count` signs has the mark in it: `***` is bold and italic, `**` only bold. */
const holds = (mark: Mark, count: number): boolean =>
  mark === '*' ? count % 2 === 1 : count >= mark.length;

/**
 * Puts the mark around the selection, or takes it away where it is already there. Spaces at the ends
 * of the selection stay outside: `** a **` is not bold. With nothing selected, the pair is written
 * and the caret is between the two.
 */
export function marked({ text, start, end }: Typed, mark: Mark): Edit {
  const chosen = text.slice(start, end);
  const isBlank = chosen.trim() === '';
  const a = isBlank ? end : start + (chosen.length - chosen.trimStart().length);
  const b = isBlank ? end : end - (chosen.length - chosen.trimEnd().length);
  const size = mark.length;
  const sign = mark.charAt(0);
  const around = Math.min(row(text, a, -1, sign), row(text, b, 1, sign));
  if (holds(mark, around)) {
    return {
      from: a - size,
      to: b + size,
      insert: text.slice(a, b),
      start: a - size,
      end: b - size,
    };
  }
  const inner = text.slice(a, b);
  const within = Math.min(row(text, a, 1, sign), row(text, b, -1, sign));
  if (inner.length >= size * 2 && holds(mark, within)) {
    return { from: a, to: b, insert: inner.slice(size, -size), start: a, end: b - size * 2 };
  }
  return { from: a, to: b, insert: mark + inner + mark, start: a + size, end: b + size };
}

/** Where the line of `at` begins. At 0 nothing is looked for: `lastIndexOf` would begin at 0, not before it. */
const lineStart = (text: string, at: number): number =>
  at === 0 ? 0 : text.lastIndexOf('\n', at - 1) + 1;

/** What stands before a line: a quote, a heading, or an item of a list. */
export type Lead = 'quote' | 'heading' | 'bullet' | 'ordered' | 'task';

const ITEM =
  /^(?<indent>[\t ]*)(?:(?<bullet>[*+-]) (?<box>\[[ Xx]\] )?|(?<number>\d{1,9})(?<sign>[).]) )/u;
const HEADING = /^#{1,6} /u;
const QUOTE = /^> ?/u;
/** The heading the button writes: a page has its own `#`. */
const HEADING_SIGN = '## ';

/** What kind of item a line is. */
function itemOf(line: string): Lead | undefined {
  const groups = ITEM.exec(line)?.groups;
  if (groups === undefined) return undefined;
  if (groups['number'] !== undefined) return 'ordered';
  return groups['box'] === undefined ? 'bullet' : 'task';
}

function has(line: string, lead: Lead): boolean {
  if (lead === 'quote') return QUOTE.test(line);
  if (lead === 'heading') return line.startsWith(HEADING_SIGN);
  return itemOf(line) === lead;
}

const indentOf = (line: string): string => /^[\t ]*/u.exec(line)?.[0] ?? '';

/** The line without the sign of its kind. Another kind of item loses its sign too: a list changes kind. */
function without(line: string, lead: Lead): string {
  if (lead === 'quote') return line.replace(QUOTE, '');
  if (lead === 'heading') return line.replace(HEADING, '');
  const sign = ITEM.exec(line)?.[0];
  return sign === undefined ? line : indentOf(line) + line.slice(sign.length);
}

function withLead(line: string, lead: Lead, number: number): string {
  if (lead === 'quote') return has(line, lead) ? line : `> ${line}`;
  const bare = without(line, lead);
  if (lead === 'heading') return HEADING_SIGN + bare;
  const indent = indentOf(bare);
  const signs = { bullet: '- ', task: '- [ ] ', ordered: `${String(number)}. ` };
  return indent + signs[lead] + bare.slice(indent.length);
}

/**
 * Makes the lines of the selection a quote, a heading or items of a list, or plain lines again where
 * all of them already are that. Empty lines between them stay empty.
 */
export function led({ text, start, end }: Typed, lead: Lead): Edit {
  const from = lineStart(text, start);
  // A selection that ends at the start of a line does not have that line in it
  const last = end > start && text[end - 1] === '\n' ? end - 1 : end;
  const next = text.indexOf('\n', last);
  const to = next === -1 ? text.length : next;
  const lines = text.slice(from, to).split('\n');
  const isOnly = lines.every((line) => line.trim() === '');
  const isTarget = (line: string): boolean => isOnly || line.trim() !== '';
  const isOff = lines.filter(isTarget).every((line) => has(line, lead));
  let number = 0;
  const insert = lines
    .map((line) => {
      if (!isTarget(line)) return line;
      number += 1;
      return isOff ? without(line, lead) : withLead(line, lead, number);
    })
    .join('\n');
  if (start !== end) return { from, to, insert, start: from, end: from + insert.length };
  // The caret stays in its word: as far from the end of the line as it was
  const caret = Math.max(from, from + insert.length - (to - start));
  return { from, to, insert, start: caret, end: caret };
}

const URL = /^https?:\/\/\S+$/u;
/** Stands where the address goes, selected, so that typing or pasting replaces it. */
const ADDRESS = 'url';

/** Code between backticks, a sign behind a backslash, a backslash at the very end, or a bracket. */
const LINK_SIGN = /(?<fence>`+)(?!`)[^]*?(?<!`)\k<fence>(?!`)|\\[^]|\\$|[[\]]/gu;

/**
 * The words of a link. Markdown takes brackets in them that come in pairs; with one alone, the link
 * would end too early or not begin, and marked reads no pairs nested deep. Then each gets a backslash. One at the end gets another, or it
 * would take the closing bracket.
 */
function linkWords(chosen: string): string {
  const brackets = [...chosen.matchAll(LINK_SIGN)]
    .map(([sign]) => sign)
    .filter((sign) => sign === '[' || sign === ']');
  // In pairs, and none in another: they open and close in turn
  const isWhole =
    brackets.length % 2 === 0 && brackets.every((sign, i) => sign === (i % 2 === 0 ? '[' : ']'));
  return chosen.replaceAll(LINK_SIGN, (sign) =>
    sign === '\\' || (!isWhole && (sign === '[' || sign === ']')) ? `\\${sign}` : sign,
  );
}

/** A link around the selection. A selected address becomes the address, and the caret waits for the words. */
export function linked({ text, start, end }: Typed): Edit {
  const chosen = text.slice(start, end);
  if (URL.test(chosen)) {
    return { from: start, to: end, insert: `[](${chosen})`, start: start + 1, end: start + 1 };
  }
  const inner = linkWords(chosen);
  const insert = `[${inner}](${ADDRESS})`;
  if (chosen === '') return { from: start, to: end, insert, start: start + 1, end: start + 1 };
  const at = start + inner.length + 3;
  return { from: start, to: end, insert, start: at, end: at + ADDRESS.length };
}

/** Code: within a line the sign around the words, over several lines a block with a fence. */
export function coded(typed: Typed): Edit {
  const { text, start, end } = typed;
  const chosen = text.slice(start, end);
  if (!chosen.includes('\n')) return marked(typed, '`');
  // Longer than any row of the sign in the code, or the block would end there
  const longest = Math.max(2, ...Array.from(chosen.matchAll(/`+/gu), ([found]) => found.length));
  const fence = '`'.repeat(longest + 1);
  const before = start === 0 || text[start - 1] === '\n' ? '' : '\n';
  const after = end === text.length || text[end] === '\n' ? '' : '\n';
  const open = `${before}${fence}\n`;
  const insert = `${open}${chosen}${chosen.endsWith('\n') ? '' : '\n'}${fence}${after}`;
  const at = start + open.length;
  return { from: start, to: end, insert, start: at, end: at + chosen.length };
}

const QUOTED = /^(?:> ?)+/u;
/** Markdown reads no item with a longer number. The numbers after the first are not shown anyway. */
const LAST_NUMBER = 999_999_999;

/** The sign the next line of a list or a quote begins with, and whether this line has only its sign. */
function following(line: string): { sign: string; isEmpty: boolean } | undefined {
  const item = ITEM.exec(line);
  if (item?.groups !== undefined) {
    const { indent = '', bullet, box, number, sign = '.' } = item.groups;
    const lead =
      bullet === undefined
        ? `${String(Math.min(Number(number) + 1, LAST_NUMBER))}${sign} `
        : `${bullet} ${box === undefined ? '' : '[ ] '}`;
    return { sign: indent + lead, isEmpty: line.length === item[0].length };
  }
  const quote = QUOTED.exec(line)?.[0];
  if (quote === undefined) return undefined;
  return { sign: quote, isEmpty: line.length === quote.length };
}

/**
 * What Enter does in a list or a quote: the next line begins with the same sign (the next number, an
 * empty box). On an item with nothing in it, the sign goes and the list ends. Undefined anywhere
 * else: the browser breaks the line.
 */
export function continued({ text, start, end }: Typed): Edit | undefined {
  if (start !== end) return undefined;
  const from = lineStart(text, start);
  const found = following(text.slice(from, start));
  if (found === undefined) return undefined;
  const next = text.indexOf('\n', start);
  const isLast = text.slice(start, next === -1 ? text.length : next).trim() === '';
  if (found.isEmpty && isLast) return { from, to: start, insert: '', start: from, end: from };
  const insert = `\n${found.sign}`;
  return {
    from: start,
    to: start,
    insert,
    start: start + insert.length,
    end: start + insert.length,
  };
}
