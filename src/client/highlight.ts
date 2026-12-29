/**
 * Tiny syntax highlighter for the Code panel and the docs "Show code" blocks.
 * One regex pass, no grammar: good enough for TS/JSX/HTML/CSS/JSON snippets, a few hundred bytes
 * instead of a highlighting library. Output is built with text nodes only (no innerHTML).
 */

import s from './highlight.module.css';

type TokenKind = 'comment' | 'string' | 'keyword' | 'number' | 'tag' | 'attr' | 'prop' | 'plain';

export type Token = { kind: TokenKind; text: string };

const KEYWORDS = String.raw`\b(?:as|async|await|break|case|catch|class|const|continue|default|delete|do|else|enum|export|extends|false|finally|for|from|function|if|implements|import|in|instanceof|interface|let|new|null|of|private|protected|public|readonly|return|satisfies|static|super|switch|this|throw|true|try|type|typeof|undefined|var|void|while|yield)\b`;

/** A backtick can't be escaped inside String.raw without the escape reaching the regex (invalid with the u flag). */
const TICK = '`';

/** What a snippet is colored as. In `js` a `<` compares and a `>` ends an arrow: there are no tags. */
export type CodeLanguage = 'tsx' | 'js';

const PATTERNS: Record<Exclude<TokenKind, 'plain'>, string> = {
  comment: String.raw`(?<comment>\/\/[^\n]*|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->)`,
  string: String.raw`(?<string>'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|${TICK}(?:\\.|[^${TICK}\\])*${TICK})`,
  tag: String.raw`(?<tag><\/?[A-Za-z][\w.:-]*|\/?>)`,
  attr: String.raw`(?<attr>[A-Za-z_:][\w:.-]*(?==[{"']))`,
  prop: String.raw`(?<prop>[A-Za-z_$][\w$-]*(?=\s*:(?!:)))`,
  keyword: `(?<keyword>${KEYWORDS})`,
  number: String.raw`(?<number>\b(?:0x[\da-fA-F]+|\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?n?)\b|#[\da-fA-F]{3,8}\b)`,
};

const KINDS = ['comment', 'string', 'tag', 'attr', 'prop', 'keyword', 'number'] as const;

const patternOf = (kinds: readonly (typeof KINDS)[number][]): RegExp =>
  new RegExp(kinds.map((kind) => PATTERNS[kind]).join('|'), 'gu');

const LANGUAGES: Record<CodeLanguage, RegExp> = {
  tsx: patternOf(KINDS),
  js: patternOf(KINDS.filter((kind) => kind !== 'tag' && kind !== 'attr')),
};

export function tokenize(code: string, language: CodeLanguage = 'tsx'): Token[] {
  const tokens: Token[] = [];
  let last = 0;
  [...code.matchAll(LANGUAGES[language])].forEach((m) => {
    const kind = KINDS.find((k) => m.groups?.[k] !== undefined) ?? 'plain';
    if (m.index > last) tokens.push({ kind: 'plain', text: code.slice(last, m.index) });
    tokens.push({ kind, text: m[0] });
    last = m.index + m[0].length;
  });
  if (last < code.length) tokens.push({ kind: 'plain', text: code.slice(last) });
  return tokens;
}

/** Characters that get colors. An element for each word of megabytes would keep the page still. */
const COLORED = 100_000;

/** Fills `target` (usually a `<code>`) with highlighted spans. What comes after `COLORED` is plain. */
export function highlightInto(
  target: HTMLElement,
  code: string,
  language: CodeLanguage = 'tsx',
): HTMLElement {
  const nodes = document.createDocumentFragment();
  tokenize(code.slice(0, COLORED), language).forEach((t) => {
    if (t.kind === 'plain') {
      nodes.append(t.text);
      return;
    }
    const span = document.createElement('span');
    span.className = s[`tk-${t.kind}`] ?? '';
    span.textContent = t.text;
    nodes.append(span);
  });
  if (code.length > COLORED) nodes.append(code.slice(COLORED));
  // One argument: a browser takes only so many (`...nodes` of long code overflows its stack)
  target.replaceChildren(nodes);
  return target;
}

/** Removes the indentation every non-empty line shares (sources cut out of a file keep theirs). */
export function dedent(code: string): string {
  const lines = code.replaceAll('\t', '  ').split('\n');
  const indents = lines.filter((l) => l.trim() !== '').map((l) => /^ */u.exec(l)?.[0].length ?? 0);
  const min = indents.length === 0 ? 0 : indents.reduce((least, one) => Math.min(least, one));
  return lines
    .map((l) => l.slice(min))
    .join('\n')
    .trim();
}
