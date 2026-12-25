/**
 * What the buttons and the Enter key of `MarkdownEditor` (`@soroe/markdown`) promise for any text:
 *
 *   Bold on "a [b ]c"        → "a **b** c", with "b" still selected; Bold again → "a b c"
 *   Bulleted list on lines   → each line of the selection begins with "- "; again → as before
 *   Link on "a [b]] c"       → one link that shows "b]" and leads to `url`, which is selected
 *   Enter after "9. a"       → the list has one more item, "10. "; Enter on that empty item ends it
 *
 * The expected text is put together here from the rule in the guide, and the lists are counted in
 * what `Markdown` draws: whether "10. " really is the next item is asked of the reader, not of the
 * code that wrote it.
 *
 * Not covered: whether Markdown reads the marked words as bold. CommonMark does not, for one, when
 * a bracket is the first selected character and a letter stands before it.
 */
import { expect } from 'bun:test';

import { array, constantFrom, integer, nat, record, stringMatching, tuple } from 'fast-check';

import { setupDom } from '../../dom';
import { all, clear, draw } from '../../stage';
import { oracle } from '../oracle';

setupDom();
const { Markdown } = await import('../../../packages/markdown/src/index');
const { continued, editedText, led, linked, marked } =
  await import('../../../packages/markdown/src/edits');

const AUTHORITY = 'docs/ui/markdown-editor.md, "Buttons and keys"';
const MARKS = ['**', '*', '~~', '`'] as const;
type Mark = (typeof MARKS)[number];

const words = stringMatching(/^[ a-zあ-お漢。「」\n*~`_[\]-]{0,12}$/u);
type Marking = { before: string; chosen: string; after: string; mark: Mark };

/** Whether a sign of the mark touches the words: then the button may take a mark away instead. */
function touches({ before, chosen, after, mark }: Marking): boolean {
  const sign = mark.charAt(0);
  const inner = chosen.trim();
  const left = inner === '' ? before + chosen : before + chosen.slice(0, chosen.indexOf(inner));
  const right = inner === '' ? after : chosen.slice(chosen.indexOf(inner) + inner.length) + after;
  return (
    left.endsWith(sign) || right.startsWith(sign) || inner.startsWith(sign) || inner.endsWith(sign)
  );
}

oracle<Marking>({
  law: 'for every text and selection with no sign of the mark next to its words, a mark button writes the mark just around the words, keeps them selected, and takes it away when pressed again',
  authority: AUTHORITY,
  inputs: record({
    before: words,
    chosen: words,
    after: words,
    mark: constantFrom(...MARKS),
  }).filter((input) => !touches(input)),
  edges: [
    { before: 'a ', chosen: 'b', after: ' c', mark: '**' },
    { before: 'a', chosen: ' b ', after: 'c', mark: '*' },
    { before: '日本語の', chosen: '強調', after: 'です', mark: '**' },
    { before: 'a', chosen: '', after: '', mark: '~~' },
    { before: 'a', chosen: ' \n ', after: 'b', mark: '`' },
    { before: '**a** ', chosen: 'b', after: ' *c*', mark: '*' },
    { before: '', chosen: 'a*b', after: '', mark: '**' },
  ],
  check: ({ before, chosen, after, mark }) => {
    const text = before + chosen + after;
    const inner = chosen.trim();
    // Spaces at the ends stay outside; a selection of nothing but spaces counts as a caret after them
    const from =
      inner === '' ? before.length + chosen.length : before.length + chosen.indexOf(inner);
    const expected = text.slice(0, from) + mark + inner + mark + text.slice(from + inner.length);

    const once = marked({ text, start: before.length, end: before.length + chosen.length }, mark);
    const written = editedText(text, once);
    expect(written).toBe(expected);
    expect(written.slice(once.start, once.end)).toBe(inner);
    expect(once.start).toBe(from + mark.length);

    const twice = marked({ text: written, start: once.start, end: once.end }, mark);
    const back = editedText(written, twice);
    expect(back).toBe(text);
    expect(back.slice(twice.start, twice.end)).toBe(inner);
    return Promise.resolve();
  },
});

const LEADS = ['quote', 'heading', 'bullet', 'ordered', 'task'] as const;
type Lead = (typeof LEADS)[number];
/** A line with no sign before it: empty, or words after spaces. */
const line = tuple(
  constantFrom('', '  ', '    ', '\t'),
  stringMatching(/^[a-zあ-お][ a-zあ-お*#>.-]{0,6}$/u),
  nat(4),
).map(([indent, body, blank]) => (blank === 0 ? '' : indent + body));
type Leading = { lines: string[]; from: number; length: number; lead: Lead };

/** The line as the guide says it is written. `count` is its number among the lines that get a sign. */
function withSign(written: string, lead: Lead, count: number): string {
  const indent = /^[\t ]*/u.exec(written)?.[0] ?? '';
  const body = written.slice(indent.length);
  if (lead === 'quote') return `> ${written}`;
  if (lead === 'heading') return `## ${written}`;
  if (lead === 'bullet') return `${indent}- ${body}`;
  if (lead === 'task') return `${indent}- [ ] ${body}`;
  return `${indent}${String(count)}. ${body}`;
}

oracle<Leading>({
  law: 'for every text of plain lines and every selection, a line button writes its sign before each line the selection touches and before no other, skips the empty ones, and takes the signs away when pressed again',
  authority: AUTHORITY,
  inputs: record({
    lines: array(line, { minLength: 1, maxLength: 6 }),
    from: nat(60),
    length: nat(60),
    lead: constantFrom(...LEADS),
  }),
  edges: [
    { lines: ['a', '', 'b', 'c'], from: 0, length: 4, lead: 'ordered' },
    // The selection ends at the start of "b": that line is not in it
    { lines: ['a', 'b'], from: 0, length: 2, lead: 'bullet' },
    { lines: ['a', 'b'], from: 1, length: 0, lead: 'task' },
    { lines: [''], from: 0, length: 0, lead: 'bullet' },
    { lines: ['a', '', ''], from: 2, length: 1, lead: 'quote' },
    { lines: ['  a - b', '\tc'], from: 3, length: 9, lead: 'heading' },
    // The caret at the very start, on an empty first line
    { lines: ['', ''], from: 0, length: 0, lead: 'quote' },
    { lines: ['', 'a'], from: 0, length: 3, lead: 'bullet' },
  ],
  check: ({ lines, from, length, lead }) => {
    const text = lines.join('\n');
    const start = Math.min(from, text.length);
    const end = Math.min(start + length, text.length);
    // Where each line begins and ends in the text
    let at = 0;
    const spans = lines.map((written) => {
      const span = { written, begin: at, stop: at + written.length };
      at = span.stop + 1;
      return span;
    });
    const touched = spans.filter(
      ({ begin, stop }) => stop >= start && (begin < end || begin === start),
    );
    const hasWords = touched.some(({ written }) => written.trim() !== '');
    const gets = new Set(touched.filter(({ written }) => !hasWords || written.trim() !== ''));
    let count = 0;
    const expected = spans
      .map((span) => {
        if (!gets.has(span)) return span.written;
        count += 1;
        return withSign(span.written, lead, count);
      })
      .join('\n');

    const once = led({ text, start, end }, lead);
    const written = editedText(text, once);
    expect(written).toBe(expected);
    const twice = led({ text: written, start: once.start, end: once.end }, lead);
    expect(editedText(written, twice)).toBe(text);
    return Promise.resolve();
  },
});

type Listing = { sign: string; first: number; items: string[] };
const item = stringMatching(/^[a-zあ-お漢]{1,6}$/u);

/** The lines of the list: numbers count up, the other signs repeat. */
function listed({ sign, first, items }: Listing): string {
  return items
    .map((body, i) => (sign.startsWith('#') ? `${String(first + i)}${sign.slice(1)}` : sign) + body)
    .join('\n');
}

oracle<Listing>({
  law: 'for every list, Enter at the end of its last item starts one more item of the same list, and Enter on that empty item ends the list where it was',
  authority: AUTHORITY,
  inputs: record({
    sign: constantFrom('- ', '* ', '+ ', '- [ ] ', '- [x] ', '#. ', '#) '),
    first: integer({ min: 0, max: 999_999_990 }),
    items: array(item, { minLength: 1, maxLength: 4 }),
  }),
  edges: [
    { sign: '- ', first: 1, items: ['a'] },
    { sign: '#. ', first: 9, items: ['a'] },
    { sign: '#) ', first: 0, items: ['a', 'b'] },
    { sign: '- [x] ', first: 1, items: ['a', 'b'] },
    // A number of ten digits is no item for Markdown
    { sign: '#. ', first: 999_999_999, items: ['a'] },
    { sign: '#. ', first: 999_999_998, items: ['a', 'b'] },
  ],
  check: (list) => {
    const text = listed(list);
    const count = (markdown: string): { items: number; lists: number } => {
      draw(Markdown, { text: markdown });
      const found = { items: all('li').length, lists: all('ul, ol').length };
      clear();
      return found;
    };
    expect(count(text)).toEqual({ items: list.items.length, lists: 1 });

    const once = continued({ text, start: text.length, end: text.length });
    if (once === undefined) throw new Error('Enter was left to the browser');
    const longer = editedText(text, once);
    expect(once.start).toBe(longer.length);
    expect(count(`${longer}new`)).toEqual({ items: list.items.length + 1, lists: 1 });

    const twice = continued({ text: longer, start: once.start, end: once.end });
    if (twice === undefined) throw new Error('Enter was left to the browser');
    expect(editedText(longer, twice)).toBe(`${text}\n`);
    return Promise.resolve();
  },
});

type Linking = { before: string; chosen: string; after: string };
const plain = stringMatching(/^[a-zあ-お漢 ]{0,6}$/u);
/** Four spaces at the start would make the line a block of code, where Markdown has no links at all. */
const lineBegin = stringMatching(/^(?:[a-zあ-お漢][a-zあ-お漢 ]{0,5})?$/u);
/** Words with brackets and backslashes in them, and no other sign: what they show is what the reader says. */
const bracketed = stringMatching(/^[a-cあ漢[\]\\]{1,8}$/u);

oracle<Linking>({
  law: 'for every selection in a paragraph, of words with brackets and backslashes in them, the link button makes one link that shows the same words as before and leads to the address that is then selected',
  authority: AUTHORITY,
  inputs: record({ before: lineBegin, chosen: bracketed, after: plain }),
  edges: [
    { before: 'see ', chosen: 'the guide', after: ' now' },
    { before: '', chosen: 'a]b', after: '' },
    { before: '', chosen: '[a', after: '' },
    { before: '', chosen: ']a[', after: '' },
    { before: '', chosen: '[a]', after: '' },
    { before: '', chosen: '[[[]]]', after: '' },
    { before: '', chosen: String.raw`a\]b`, after: '' },
    { before: '', chosen: 'a\\', after: '' },
    { before: '', chosen: String.raw`a\\]`, after: '' },
  ],
  check: ({ before, chosen, after }) => {
    const wordsOf = (markdown: string): string => {
      draw(Markdown, { text: markdown });
      const text = all('p')[0]?.textContent ?? '';
      clear();
      return text;
    };
    // The letter at each side keeps the reader from dropping spaces, and a backslash from the letter after it
    const shown = wordsOf(`x${chosen} x`).slice(1, -2);

    const text = before + chosen + after;
    const made = linked({ text, start: before.length, end: before.length + chosen.length });
    const written = editedText(text, made);
    expect(written.slice(made.start, made.end)).toBe('url');
    expect(written.startsWith(before)).toBe(true);
    expect(written.endsWith(after)).toBe(true);

    draw(Markdown, { text: written });
    const links = all('a').map((link) => [link.textContent, link.getAttribute('href')]);
    clear();
    expect(links).toEqual([[shown, 'url']]);
    return Promise.resolve();
  },
});
