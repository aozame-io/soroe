/**
 * The documents the oracles of the rich text editor (richText.test.ts) are run with: how one is
 * described, how any one is made, and what is promised of it. Nothing here asks the writer or the
 * reader: what is expected comes from the description alone.
 */
import {
  array,
  boolean,
  constantFrom,
  integer,
  letrec,
  oneof,
  option,
  record,
  type Arbitrary,
} from 'fast-check';

import type { Mark, Node } from '../../../packages/markdown/src/pm';
import { schema } from '../../../packages/markdown/src/richSchema';

const { nodes, marks } = schema;

export type Run = {
  text: string;
  strong: boolean;
  em: boolean;
  strike: boolean;
  code: boolean;
  /** `null`: no link. */
  href: string | null;
};
export type Inline = Run | 'break';
export type Block =
  | { kind: 'paragraph'; inline: Inline[] }
  | { kind: 'heading'; level: number; inline: Run[] }
  | { kind: 'code'; language: string; lines: string[] }
  | { kind: 'rule' }
  | { kind: 'quote'; blocks: Block[] }
  | { kind: 'list'; ordered: boolean; start: number; items: Item[] };
type Item = { checked: boolean | null; first: Inline[]; rest: Block[] };

/** Letters, and every sign that Markdown reads somewhere. */
const LETTERS = 'ab 太字「」。、*_#-1.`[]<&\\~>+=!()|:/w@;x"\'$^{}?,あ0)'.split(/(?:)/u);
const piece = oneof(
  array(constantFrom(...LETTERS), {
    minLength: 1,
    maxLength: 6,
  }).map((chars) => chars.join('')),
  constantFrom(
    'http://a.b',
    'www.a.b',
    'a@b.c',
    '&amp;',
    '&#35;',
    '***',
    '___',
    '1. ',
    '- ',
    '# ',
    '> ',
    '```',
    '~~~',
    '---',
    '===',
    '    ',
    '<b>',
    '[x]',
    '![a](b)',
    ']:a',
    '-|',
    '|---|',
    ':-:',
    '\\',
    '  ',
  ),
);
const run: Arbitrary<Run> = record({
  text: piece,
  strong: boolean(),
  em: boolean(),
  strike: boolean(),
  code: boolean(),
  href: option(
    constantFrom('https://a.b/c', '/p q', 'x(y)', 'a<b>', '?a=1&amp;b&c', String.raw`a\b`),
    {
      nil: null,
    },
  ),
});
const hasWords = (inline: readonly Inline[]): boolean =>
  inline.some((each) => each !== 'break' && each.text.trim() !== '');
const inline: Arbitrary<Inline[]> = array(
  oneof({ weight: 8, arbitrary: run }, { weight: 1, arbitrary: constantFrom<Inline>('break') }),
  { minLength: 1, maxLength: 6 },
).filter(hasWords);

const { block } = letrec<{ block: Block; item: Item }>((tie) => ({
  block: oneof(
    { depthSize: 'small' },
    { weight: 6, arbitrary: record({ kind: constantFrom('paragraph' as const), inline }) },
    {
      weight: 2,
      arbitrary: record({
        kind: constantFrom('heading' as const),
        level: integer({ min: 1, max: 6 }),
        inline: array(run, { minLength: 1, maxLength: 4 }),
      }),
    },
    {
      weight: 1,
      arbitrary: record({
        kind: constantFrom('code' as const),
        language: constantFrom('', 'ts', 'a b'),
        lines: array(piece, { maxLength: 4 }),
      }),
    },
    { weight: 1, arbitrary: record({ kind: constantFrom('rule' as const) }) },
    {
      weight: 1,
      arbitrary: record({
        kind: constantFrom('quote' as const),
        blocks: array(tie('block'), { minLength: 1, maxLength: 3 }),
      }),
    },
    {
      weight: 2,
      arbitrary: record({
        kind: constantFrom('list' as const),
        ordered: boolean(),
        start: integer({ min: 0, max: 12 }),
        items: array(tie('item'), { minLength: 1, maxLength: 3 }),
      }),
    },
  ),
  item: record({
    checked: constantFrom(null, true, false),
    first: inline,
    rest: array(tie('block'), { maxLength: 2 }),
  }),
}));
export const anyDocument = array(block, { minLength: 1, maxLength: 4 });

function marksOf(each: Run): Mark[] {
  return [
    ...(each.href === null ? [] : [marks.link.create({ href: each.href, title: '' })]),
    ...(each.strong ? [marks.strong.create()] : []),
    ...(each.em ? [marks.em.create()] : []),
    ...(each.strike ? [marks.strike.create()] : []),
    ...(each.code ? [marks.code.create()] : []),
  ];
}
const inlineOf = (all: readonly Inline[]): Node[] =>
  all.map((each) =>
    each === 'break' ? nodes.hard_break.create() : schema.text(each.text, marksOf(each)),
  );
function nodeOf(each: Block): Node {
  if (each.kind === 'paragraph') return nodes.paragraph.create(null, inlineOf(each.inline));
  if (each.kind === 'heading')
    return nodes.heading.create({ level: each.level }, inlineOf(each.inline));
  if (each.kind === 'code')
    return nodes.code_block.create(
      { language: each.language },
      each.lines.length === 0 ? [] : schema.text(each.lines.join('\n')),
    );
  if (each.kind === 'rule') return nodes.horizontal_rule.create();
  if (each.kind === 'quote') return nodes.blockquote.create(null, each.blocks.map(nodeOf));
  const items = each.items.map((item) =>
    nodes.list_item.create({ checked: item.checked }, [
      nodes.paragraph.create(null, inlineOf(item.first)),
      ...item.rest.map(nodeOf),
    ]),
  );
  return each.ordered
    ? nodes.ordered_list.create({ start: each.start }, items)
    : nodes.bullet_list.create(null, items);
}
export const docOf = (blocks: readonly Block[]): Node => nodes.doc.create(null, blocks.map(nodeOf));

export const SIGN = /[\s\p{P}\p{S}]/u;

/** The letters of a line with what is promised of each: its link and its code always, its emphasis on letters and digits. */
function lettersOf(all: readonly Inline[]): string[] {
  // Emphasis is not kept on signs, so it does not part one piece of code from the next
  const looks = (each: Inline): string =>
    each === 'break' ? 'break' : JSON.stringify([each.href, each.code]);
  const out = all.flatMap((each, at): string[] => {
    if (each === 'break') return ['<br>'];
    // The stretch of code in the same link is one piece of code, however it was put together
    let from = at;
    // oxlint-disable-next-line no-restricted-syntax -- steps back as long as the look is the same
    while (from > 0 && looks(all[from - 1] ?? 'break') === looks(each)) from -= 1;
    let to = at;
    // oxlint-disable-next-line no-restricted-syntax -- steps on as long as the look is the same
    while (to < all.length - 1 && looks(all[to + 1] ?? 'break') === looks(each)) to += 1;
    const stretch = all.slice(from, to + 1).map((one) => (one === 'break' ? '' : one.text));
    const isPlain = each.href !== null && /`|\]:/u.test(stretch.join(''));
    const isCode = each.code && !isPlain;
    return each.text.split(/(?:)/u).map((letter) => {
      const kept = isCode || SIGN.test(letter);
      const emphasis = kept
        ? ''
        : `${each.strong ? 'B' : ''}${each.em ? 'I' : ''}${each.strike ? 'S' : ''}`;
      return `${letter}|${each.href ?? ''}|${isCode ? 'C' : ''}|${emphasis}`;
    });
  });
  return out.slice(0, out.findLastIndex((one) => one !== '<br>') + 1);
}
/** What is expected of the document that is read back: made from the description alone. */
export function expected(each: Block): unknown {
  if (each.kind === 'paragraph') return ['paragraph', lettersOf(each.inline)];
  if (each.kind === 'heading') return ['heading', each.level, lettersOf(each.inline)];
  if (each.kind === 'code') return ['code', each.language, each.lines.join('\n')];
  if (each.kind === 'rule') return ['rule'];
  if (each.kind === 'quote') return ['quote', each.blocks.map(expected)];
  return [
    each.ordered ? 'ordered' : 'bullet',
    each.ordered ? each.start : 1,
    each.items.map((item) => [
      item.checked,
      ['paragraph', lettersOf(item.first)],
      ...item.rest.map(expected),
    ]),
  ];
}

/** The words of a line as a reader sees them. */
const wordsOf = (all: readonly Inline[]): string =>
  all.map((each) => (each === 'break' ? '' : each.text)).join('');
export function shown(each: Block): string {
  if (each.kind === 'paragraph' || each.kind === 'heading') return wordsOf(each.inline);
  if (each.kind === 'code') return each.lines.join('\n');
  if (each.kind === 'rule') return '';
  if (each.kind === 'quote') return each.blocks.map(shown).join('');
  return each.items.map((item) => wordsOf(item.first) + item.rest.map(shown).join('')).join('');
}
