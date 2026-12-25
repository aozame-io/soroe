/**
 * What the rich text editor (`@soroe/markdown/…/rich`) promises about the Markdown it gives the app:
 *
 *   any document  → Markdown → read again: the same blocks, words, links and code
 *   any document  → Markdown → `Markdown` (the viewer) shows the same words
 *   any Markdown  → document → Markdown: the viewer shows the same as for the text that came in
 *
 * The expected blocks and words are put together here from the description of the document, not
 * from what the writer wrote; and the third law asks the viewer, which shares no code with the
 * writer, whether a text still reads the same after it went through the editor.
 *
 * Stated limits, which the expected values follow (docs/ui/rich-text-editor.md, "What is kept"):
 * emphasis is promised on letters and digits, not on spaces, signs and code at the ends of a mark
 * (`**「a」**b` is not bold in CommonMark); code with a backtick in it inside a link is plain words;
 * line breaks at the end of a block and empty paragraphs are not written.
 */
import { expect } from 'bun:test';

import type { Node } from '../../../packages/markdown/src/pm';
import { setupDom } from '../../dom';
import { clear, draw } from '../../stage';
import { oracle } from '../oracle';
import {
  anyDocument,
  docOf,
  expected,
  shown,
  SIGN,
  type Block,
  type Inline,
  type Run,
} from './richTextModel';

setupDom();
const { Markdown } = await import('../../../packages/markdown/src/index');
const { read } = await import('../../../packages/markdown/src/richRead');
const { schema } = await import('../../../packages/markdown/src/richSchema');
const { write } = await import('../../../packages/markdown/src/richWrite');

const AUTHORITY = 'docs/ui/rich-text-editor.md, "What is kept"';
const { nodes, marks } = schema;

/** The children of a node, in their order. */
function childrenOf(node: Node): Node[] {
  const children: Node[] = [];
  node.forEach((child) => {
    children.push(child);
  });
  return children;
}

/** The same of a document as it is. */
function found(node: Node): unknown {
  const children = childrenOf(node);
  const { name } = node.type;
  if (node.isTextblock && name !== 'code_block') {
    const letters = children.flatMap((child): string[] => {
      if (child.type === nodes.hard_break) return ['<br>'];
      const names = new Set(child.marks.map((mark) => mark.type.name));
      const link = child.marks.find((mark) => mark.type === marks.link);
      return (child.text ?? '').split(/(?:)/u).map((letter) => {
        const kept = names.has('code') || SIGN.test(letter);
        const emphasis = kept
          ? ''
          : `${names.has('strong') ? 'B' : ''}${names.has('em') ? 'I' : ''}${names.has('strike') ? 'S' : ''}`;
        return `${letter}|${link === undefined ? '' : String(link.attrs['href'])}|${names.has('code') ? 'C' : ''}|${emphasis}`;
      });
    });
    return name === 'heading' ? ['heading', node.attrs['level'], letters] : ['paragraph', letters];
  }
  if (name === 'code_block') return ['code', node.attrs['language'], node.textContent];
  if (name === 'horizontal_rule') return ['rule'];
  if (name === 'blockquote') return ['quote', children.map(found)];
  return [
    name === 'ordered_list' ? 'ordered' : 'bullet',
    name === 'ordered_list' ? node.attrs['start'] : 1,
    children.map((item): unknown[] => {
      const within: unknown[] = childrenOf(item).map(found);
      within.unshift(item.attrs['checked']);
      return within;
    }),
  ];
}
const blocksOf = (doc: Node): unknown[] => childrenOf(doc).map(found);

const plain = (inlineParts: Inline[]): Run[] =>
  inlineParts.filter((each): each is Run => each !== 'break');
const text = (words: string, more: Partial<Run> = {}): Run => ({
  text: words,
  strong: false,
  em: false,
  strike: false,
  code: false,
  href: null,
  ...more,
});
const paragraph = (...parts: Inline[]): Block => ({ kind: 'paragraph', inline: parts });

const EDGES: Block[][] = [
  [paragraph(text('これは'), text('太字', { strong: true }), text('です'))],
  // A bracket at the end of a mark with a letter behind it: CommonMark reads no bold there
  [paragraph(text('前'), text('「かっこ」', { strong: true }), text('後'))],
  [
    paragraph(
      text('a'),
      text('b', { em: true, strike: true }),
      text('c', { strong: true, em: true, strike: true }),
    ),
  ],
  [
    paragraph(
      text('http://a.b', { strike: true }),
      text('a', { em: true, strike: true }),
      text('a'),
    ),
  ],
  [paragraph(text('!'), text('a', { href: 'https://a.b/c' }))],
  [paragraph(text('`a', { code: true, strike: true, href: 'https://a.b/c' }), text('a'))],
  [paragraph(text('&#35;', { code: true }), text(' 1. # - > ', {}), text('x'))],
  [paragraph(text(' a '), 'break', text('  b'), 'break')],
  // A line below another that looks like the one under the head of a table
  [paragraph(text('名前'), 'break', text('-|'))],
  [paragraph(text('name'), 'break', text('|---|'))],
  [paragraph(text('name'), 'break', text(':-:'))],
  [paragraph(text('a|b'), 'break', text('-|-'))],
  // Code in a link that looks like the line that gives an address to a name
  [paragraph(text(']:a', { code: true, href: 'https://a.b/c' }))],
  [paragraph(text('a]: b', { code: true, href: 'https://a.b/c' }))],
  // Emphasis is not kept on signs, so these two are one piece of code when they are written
  [
    paragraph(
      text(']', { code: true, strong: true, href: 'https://a.b/c' }),
      text(':a', { code: true, href: 'https://a.b/c' }),
    ),
  ],
  [
    {
      kind: 'list',
      ordered: false,
      start: 1,
      items: [
        {
          checked: null,
          first: [text('a')],
          rest: [
            {
              kind: 'list',
              ordered: true,
              start: 0,
              items: [{ checked: null, first: [text('b')], rest: [] }],
            },
          ],
        },
        { checked: true, first: [text('c')], rest: [paragraph(text('d'))] },
      ],
    },
    {
      kind: 'list',
      ordered: false,
      start: 1,
      items: [{ checked: false, first: [text('e')], rest: [] }],
    },
  ],
  [
    {
      kind: 'quote',
      blocks: [{ kind: 'code', language: 'a b', lines: ['```', '~~~'] }, paragraph(text('a'))],
    },
    { kind: 'heading', level: 6, inline: plain([text('#'), text('b', { strong: true })]) },
    { kind: 'rule' },
  ],
];

oracle<Block[]>({
  law: 'for every document, the Markdown that is written reads back as the same blocks with the same words, links and code, and with the emphasis on every letter and digit; and written again it is the same text',
  authority: AUTHORITY,
  inputs: anyDocument,
  edges: EDGES,
  check: async (blocks) => {
    const markdown = write(docOf(blocks), read);
    const back = read(markdown);
    expect(blocksOf(back)).toEqual(blocks.map(expected));
    expect(write(back, read)).toBe(markdown);
    await Promise.resolve();
  },
});
/** The words a reader sees, without the room between them. */
const seen = (el: Element): string => el.textContent.replaceAll(/\s+/gu, '');
oracle<Block[]>({
  law: 'for every document, the viewer shows the Markdown that is written with the same words, and runs nothing of it',
  authority: AUTHORITY,
  inputs: anyDocument,
  edges: EDGES,
  check: async (blocks) => {
    const markdown = write(docOf(blocks), read);
    draw(Markdown, { text: markdown });
    try {
      expect(seen(document.body)).toBe(blocks.map(shown).join('').replaceAll(/\s+/gu, ''));
      expect(document.body.querySelector('script, img, b')).toBeNull();
    } finally {
      clear();
    }
    await Promise.resolve();
  },
});
