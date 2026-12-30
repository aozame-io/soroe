/** The text a reader sees on a Markdown or MDX page, by section, read from its source. */
import { compose } from './parts';

export type PageSection = { heading: string; text: string };

/** Marks a heading in the text the Markdown parser gives back. Private characters: no page has them. */
const HEADING_START = '\u{E000}';
const HEADING_END = '\u{E001}';
/** Code put aside while tags and expressions are taken out. */
const CODE = /\u{E002}(?<i>\d+)\u{E003}/gu;

const FRONT_MATTER = /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/u;
const CODE_BLOCK =
  /^(?<indent>[ \t]*)(?<fence>`{3,}|~{3,})[^\n]*\n[\s\S]*?(?:^[ \t]*\k<fence>[`~]*[ \t]*$|$(?![\s\S]))/gmu;
const CODE_SPAN = /(?<ticks>`+)(?!`)[^\n]*?[^`\n]\k<ticks>(?!`)/gu;

/** Without what matches, also where taking a match out leaves another (`<scr<b>ipt>`). */
export function removeAll(text: string, pattern: RegExp): string {
  const less = text.replaceAll(pattern, '');
  return less === text ? text : removeAll(less, pattern);
}

const squeeze = (text: string): string => compose(text.replaceAll(/\s+/gu, ' ').trim());

/** Tags inside a line: without them the words around stay together (`<b>色</b>の`). */
const INLINE = new Set(
  'a abbr b bdi bdo cite code del dfn em i ins kbd mark q s samp small span strong sub sup time u var wbr'.split(
    ' ',
  ),
);
const TAG =
  /<(?<close>\/?)(?<name>[A-Za-z][\w.:-]*)?(?<attrs>(?:\s(?:"[^"]*"|'[^']*'|[^>"'])*)?)\/?>/gu;
/** Attributes whose value components show (`<Callout title="…">`). */
const SHOWN =
  /\b(?:title|label|heading|subtitle|description|caption|alt|summary)=(?<q>["'])(?<v>.*?)\k<q>/gu;

function withoutTags(source: string): string {
  return source.replaceAll(TAG, (...m) => {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 名前付きのグループは replace の最後の引数
    const { close, name = '', attrs = '' } = m.at(-1) as Record<string, string | undefined>;
    if (INLINE.has(name)) return '';
    const level = /^h(?<n>[1-6])$/u.exec(name)?.groups?.['n'];
    if (level !== undefined) return close === '' ? `\n\n${'#'.repeat(Number(level))} ` : '\n\n';
    // `<Meta title>` is where the page is, which the search knows from the index
    const shown = name === 'Meta' ? [] : [...attrs.matchAll(SHOWN)].map((a) => a.groups?.['v']);
    return `\n${shown.join('\n')}\n`;
  });
}

/** MDX without its imports, exports and expressions. Strings (`{'text'}`) are text. */
function withoutJs(source: string): string {
  let s = source
    .replaceAll(/\{\s*\/\*[\s\S]*?\*\/\s*\}/gu, '')
    .replaceAll(/^import\s(?:[\s\S]*?\sfrom\s*)?(?<q>['"])[^'"\n]*\k<q>;?[ \t]*$/gmu, '')
    .replaceAll(/(?<!=)\{\s*(?<q>['"`])(?<text>[^'"`{}]*)\k<q>\s*\}/gu, '$<text>');
  // oxlint-disable-next-line no-restricted-syntax -- from the inside out: repeats until no braces are left
  for (let before = ''; before !== s;) {
    before = s;
    s = s.replaceAll(/\{[^{}]*\}/gu, '');
  }
  return s.replaceAll(/^export\s[\s\S]*?(?:\n[ \t]*\n|$(?![\s\S]))/gmu, '\n');
}

const line = (text: string): string => `${text}\n`;
const cell = (text: string): string => `${text} `;

/** Each section of a page, in order. Code blocks are text of the page too. */
export function pageSections(source: string, mdx: boolean): PageSection[] {
  const kept: string[] = [];
  const keep = (code: string): string => `\u{E002}${String(kept.push(code) - 1)}\u{E003}`;
  const prose = source
    .replace(FRONT_MATTER, '')
    .replaceAll(CODE_BLOCK, keep)
    .replaceAll(CODE_SPAN, keep);
  let s = removeAll(
    removeAll(prose, /<!--[\s\S]*?-->/gu),
    /<(?<tag>script|style)\b[\s\S]*?<\/\k<tag>>/gu,
  );
  if (mdx) s = withoutJs(s);
  s = withoutTags(s).replaceAll(CODE, (_m, i: string) => kept[Number(i)] ?? '');
  const text = Bun.markdown.render(s, {
    heading: (content) => `${HEADING_START}${content}${HEADING_END}`,
    paragraph: line,
    code: line,
    listItem: line,
    blockquote: line,
    tr: line,
    td: cell,
    th: cell,
    hr: () => '\n',
  });
  const [intro = '', ...rest] = text.split(HEADING_START);
  return [
    { heading: '', text: squeeze(intro) },
    ...rest.map((section) => {
      const [heading = '', body = ''] = section.split(HEADING_END);
      return { heading: squeeze(heading), text: squeeze(body) };
    }),
  ].filter((p) => p.heading !== '' || p.text !== '');
}

/** A description, written in Markdown (JSDoc), as one text. */
export const descriptionText = (markdown: string): string =>
  pageSections(markdown, false)
    .map((p) => `${p.heading} ${p.text}`)
    .join(' ')
    .trim();

const ENTITIES: Record<string, string> = { lt: '<', gt: '>', quot: '"', amp: '&' };

/** The text of the HTML that the index has for descriptions (made by `Bun.markdown.html`). */
export const htmlText = (html: string): string =>
  squeeze(
    withoutTags(html).replaceAll(
      /&(?<name>lt|gt|quot|amp);/gu,
      (_m, name: string) => ENTITIES[name] ?? '',
    ),
  );
