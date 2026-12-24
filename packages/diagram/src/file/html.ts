/**
 * The text of a cell, which a `.drawio` file keeps as a piece of HTML. Only what a text can look like is read out of
 * it: bold, italic, colors, sizes, line breaks. Nothing of the HTML itself gets to the page, so a file from anybody is
 * safe to open.
 */
import type { RichText, Run } from '../model';
import { colorOf } from './color';
import { decoded } from './xml';

const ENTITIES: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: '\u{A0}',
  copy: '©',
  reg: '®',
  trade: '™',
  hellip: '…',
  mdash: '—',
  ndash: '–',
  laquo: '«',
  raquo: '»',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  bull: '•',
  middot: '·',
  times: '×',
  divide: '÷',
  deg: '°',
  plusmn: '±',
  micro: 'µ',
  euro: '€',
  pound: '£',
  yen: '¥',
  rarr: '→',
  larr: '←',
  uarr: '↑',
  darr: '↓',
  harr: '↔',
};

type Style = Omit<Run, 'text'>;
type Open = { tag: string; style: Style; block: boolean };

const TOKEN =
  /<!--[\s\S]*?-->|<(?<close>\/?)(?<tag>[a-zA-Z][\w:-]*)(?<attrs>(?:"[^"]*"|'[^']*'|[^>"'])*)>|(?<text>[^<]+|<)/gu;
const BLOCKS = new Set(
  'address article blockquote dd div dl dt figure footer h1 h2 h3 h4 h5 h6 header hr li ol p pre section table tr ul'.split(
    ' ',
  ),
);
/** What is inside these is no text for people. */
const SILENT = new Set(['script', 'style', 'title', 'template', 'noscript']);
/** `<font size="4">` in pixels. */
const FONT_SIZES = [10, 13, 16, 18, 24, 32, 48];

const attrOf = (attrs: string, name: string): string | undefined => {
  const found = new RegExp(
    `(?:^|\\s)${name}\\s*=\\s*(?:"(?<double>[^"]*)"|'(?<single>[^']*)'|(?<bare>[^\\s"'>]+))`,
    'iu',
  ).exec(attrs)?.groups;
  const value = found?.['double'] ?? found?.['single'] ?? found?.['bare'];
  return value === undefined ? undefined : decoded(value, ENTITIES);
};

function styleOf(tag: string, attrs: string): Style {
  const style: { -readonly [K in keyof Style]: Style[K] } = {};
  if (tag === 'b' || tag === 'strong' || /^h[1-6]$/u.test(tag)) style.bold = true;
  if (tag === 'i' || tag === 'em') style.italic = true;
  if (tag === 'u') style.underline = true;
  if (tag === 's' || tag === 'strike' || tag === 'del') style.strike = true;
  if (tag === 'font') {
    const [color, size] = [attrOf(attrs, 'color'), Number(attrOf(attrs, 'size'))];
    if (color !== undefined) style.color = colorOf(color);
    if (size >= 1 && size <= 7) style.size = FONT_SIZES[size - 1];
  }
  for (const part of (attrOf(attrs, 'style') ?? '').split(';')) {
    const at = part.indexOf(':');
    const [name, value] = [part.slice(0, at).trim().toLowerCase(), part.slice(at + 1).trim()];
    if (at === -1 || value === '') continue;
    if (name === 'color') style.color = colorOf(value) ?? style.color;
    if (name === 'font-weight') style.bold = /^(?:bold|[6-9]00)/u.test(value);
    if (name === 'font-style') style.italic = value.startsWith('italic');
    if (name.startsWith('text-decoration')) {
      if (value.includes('underline')) style.underline = true;
      if (value.includes('line-through')) style.strike = true;
    }
    if (name === 'font-size') {
      const size = /^(?<size>[\d.]+)px/u.exec(value)?.groups?.['size'];
      if (size !== undefined) style.size = Number(size);
    }
  }
  return style;
}

const KEYS = ['bold', 'italic', 'underline', 'strike', 'color', 'size'] as const;
const alike = (a: Style, b: Style): boolean =>
  KEYS.every((key) => (a[key] ?? false) === (b[key] ?? false));

/** Runs with the same look as one, and none that are empty. */
function joined(runs: readonly Run[]): RichText {
  const out: Run[] = [];
  for (const run of runs) {
    if (run.text === '') continue;
    const last = out.at(-1);
    if (last !== undefined && alike(last, run))
      out[out.length - 1] = { ...last, text: last.text + run.text };
    else out.push(run);
  }
  return out;
}

export function readHtml(html: string): RichText {
  const runs: Run[] = [];
  const open: Open[] = [];
  let silent: string | undefined;
  /** A line break that is owed: written when more text comes, so that a last `</div>` adds no line. */
  let isOwed = false;
  let isLineEmpty = true;
  const write = (text: string): void => {
    if (isOwed) runs.push({ text: '\n' });
    isOwed = false;
    runs.push(open.reduce<Run>((run, { style }) => Object.assign(run, style), { text }));
  };
  const block = (): void => {
    if (!isLineEmpty) isOwed = true;
    isLineEmpty = true;
  };
  for (const { groups = {} } of html.matchAll(TOKEN)) {
    const tag = groups['tag']?.toLowerCase();
    if (silent !== undefined) {
      if (tag === silent && groups['close'] === '/') silent = undefined;
      continue;
    }
    if (tag === undefined) {
      // White space in HTML is one space, and none at the start of a line
      const words = decoded((groups['text'] ?? '').replaceAll(/[ \t\r\n]+/gu, ' '), ENTITIES);
      const text = isLineEmpty ? words.replace(/^ +/u, '') : words;
      if (text === '') continue;
      write(text);
      isLineEmpty = false;
    } else if (groups['close'] === '/') {
      const at = open.findLastIndex((one) => one.tag === tag);
      if (at !== -1) open.splice(at);
      if (BLOCKS.has(tag)) block();
    } else if (tag === 'br') {
      write('\n');
      isLineEmpty = true;
    } else if (SILENT.has(tag)) silent = tag;
    else {
      if (BLOCKS.has(tag)) block();
      if (tag === 'hr' || /\/\s*$/u.test(groups['attrs'] ?? '')) continue;
      open.push({ tag, style: styleOf(tag, groups['attrs'] ?? ''), block: BLOCKS.has(tag) });
      if (tag === 'li') {
        write('• ');
        isLineEmpty = false;
      }
    }
  }
  const text = joined(runs);
  // A `<br>` at the very end is how an editor holds an empty line open, and is not seen
  const last = text.at(-1);
  return last?.text.endsWith('\n') === true
    ? joined([...text.slice(0, -1), { ...last, text: last.text.slice(0, -1) }])
    : text;
}

/** `before` is what stands before the text: a space there, or nothing at the start, says how its own is kept. */
const inHtml = (text: string, before: string): string =>
  text
    // Several spaces, or one where a line begins, would be lost
    .replaceAll(' ', (space, at: number) =>
      /^$|[\n ]/u.test(at === 0 ? before : text.charAt(at - 1)) ? '\u{A0}' : space,
    )
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('\u{A0}', '&nbsp;')
    .replaceAll('\n', '<br>');

const css = (run: Run): string =>
  [
    run.color === undefined ? '' : `color: ${run.color};`,
    run.size === undefined ? '' : `font-size: ${String(run.size)}px;`,
  ]
    .filter((part) => part !== '')
    .join(' ');

export const writeHtml = (text: RichText): string => {
  const last = plainEnd(text) ? '<br>' : '';
  const html = text
    .map((run, i) => {
      let inside = inHtml(run.text, text[i - 1]?.text.slice(-1) ?? '');
      if (run.strike === true) inside = `<s>${inside}</s>`;
      if (run.underline === true) inside = `<u>${inside}</u>`;
      if (run.italic === true) inside = `<i>${inside}</i>`;
      if (run.bold === true) inside = `<b>${inside}</b>`;
      const style = css(run);
      return style === '' ? inside : `<span style="${style}">${inside}</span>`;
    })
    .join('');
  return html + last;
};
/** Whether the text ends with a line break, which HTML would not show without another one. */
const plainEnd = (text: RichText): boolean => text.at(-1)?.text.endsWith('\n') === true;
