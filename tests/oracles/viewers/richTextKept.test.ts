/**
 * What the rich text editor promises about a text that it did not write itself:
 *
 *   any Markdown → the editor's document → Markdown again: `Markdown` (the viewer) shows every
 *   letter in the same look (bold, italic, struck through, code) and with the same link, the same
 *   pictures, and as many headings, list items, quotes, tables, line breaks and boxes as before
 *
 * The text that comes in is put together from pieces as people write them, also the ones the
 * editor has no button for (a table, HTML, a picture, a link written apart). The viewer shares no
 * code with the editor's writer: it is asked what a reader sees, before and after.
 *
 * Stated limits (docs/ui/rich-text-editor.md, "What is kept"): how the text is spelled may change
 * (`*` lists become `-` lists, `Title\n===` becomes `# Title`), and the room between list items.
 */
import { expect } from 'bun:test';

import { array, constantFrom, tuple } from 'fast-check';

import { setupDom } from '../../dom';
import { clear, draw } from '../../stage';
import { oracle } from '../oracle';

setupDom();
const { Markdown } = await import('../../../packages/markdown/src/index');
const { read } = await import('../../../packages/markdown/src/richRead');
const { write } = await import('../../../packages/markdown/src/richWrite');

const AUTHORITY = 'docs/ui/rich-text-editor.md, "What is kept"';

const PIECES = [
  'Plain words.',
  'これは**太字**と*斜体*と~~取り消し~~です。',
  'A line\nthat goes on\nin the source.',
  '日本語の\n行です。',
  'Two spaces  \nmake a break\\\nand so does this.',
  '# Title',
  '### Smaller *title*',
  'Title\n=====',
  'Second\n------',
  '- one\n- two\n- three',
  '* star\n* list',
  '+ plus\n+ list',
  '1. first\n2. second',
  '7) seventh\n8) eighth',
  '- [ ] todo\n- [x] done',
  '- outer\n  - inner\n    - deepest\n- back',
  '- a\n\n  second paragraph\n\n- b',
  '1. step\n\n   ```sh\n   run\n   ```\n2. next',
  '> quoted\n> words',
  '> # in a quote\n>\n> - item\n> - item',
  '```ts\nconst a = `b`;\n```',
  '~~~\ntilde fence\n~~~',
  '    indented code',
  '---',
  '***',
  '| a | b |\n| - | :-: |\n| 1 | **2** |',
  '<div class="x">html block</div>',
  '<script>alert(1)</script>',
  'An <b>inline</b> tag and a <br> break.',
  '![picture](https://example.com/p.png "t")',
  'Words ![inline picture](/p.png) words.',
  '[a link](https://example.com "title") and <https://example.com/auto>.',
  'Bare https://example.com/x and www.example.com and a@example.com.',
  '[reference][ref] and [ref].\n\n[ref]: https://example.com/ref "Ref"',
  '[bad](javascript:alert(1)) link',
  '`code` and `` co`de `` and **`bold code`**.',
  String.raw`Escaped \*stars\* and \# and 1\. and &amp; &copy; &#35;.`,
  '**「かっこ」**の太字と**bold**text',
  '***both*** and **bold *nested* bold** and *it **in** it*.',
  '~~gone **bold**~~ after',
  'snake_case_name and 2 * 3 * 4 and a_b_.',
  '5 < 6 > 4 & 3',
  'Line with trailing backslash\\',
  '<!-- a comment -->',
  String.raw`1986\. A great year.`,
  '- \n- empty items\n-',
  '[link with `code`](https://example.com)',
  'Hard<br>break in html',
  // Found by this oracle: a heading of two lines, and code that ends with empty lines or touches a line
  'Two lines  \nin a heading\n------',
  '    indented code\nPlain words.',
  '```\na\n\n```',
] as const;

const SEPARATORS = ['\n\n', '\n\n\n', '\n'] as const;
const markdown = array(tuple(constantFrom(...PIECES), constantFrom(...SEPARATORS)), {
  minLength: 1,
  maxLength: 6,
}).map((parts) => parts.map(([piece, separator]) => piece + separator).join(''));

const COUNTED = [
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'li',
  'ul',
  'ol',
  'blockquote',
  'pre',
  'hr',
  'table',
  'td',
  'img',
  'br',
  'input',
  'input:checked',
] as const;

const LOOKS = [
  ['strong', 'B'],
  ['em', 'I'],
  ['del', 'S'],
  ['code', 'C'],
] as const;

/** Every letter with how it looks (bold, italic, struck through, code) and where it leads as a link. */
function letters(page: Element): string[] {
  const out: string[] = [];
  const walker = page.ownerDocument.createTreeWalker(page, NodeFilter.SHOW_TEXT);
  // oxlint-disable-next-line no-restricted-syntax -- a TreeWalker is read node by node
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    const within = node.parentElement;
    const look = LOOKS.map(([tag, sign]) => (within?.closest(tag) ? sign : '')).join('');
    const href = within?.closest('a')?.getAttribute('href') ?? '';
    const seen = [...(node.textContent ?? '').matchAll(/\S/gu)];
    out.push(...seen.map(([letter]) => `${letter}|${look}|${href}`));
  }
  return out;
}

/** What a reader gets of a text: its letters as they look, its pictures, and how many there are of each part. */
function reading(text: string): unknown {
  draw(Markdown, { text });
  try {
    const page = document.body;
    return {
      letters: letters(page),
      pictures: [...page.querySelectorAll('img')].map(
        (img) => `${img.getAttribute('alt') ?? ''} ← ${img.getAttribute('src') ?? ''}`,
      ),
      parts: Object.fromEntries(COUNTED.map((name) => [name, page.querySelectorAll(name).length])),
    };
  } finally {
    clear();
  }
}

oracle<string>({
  law: 'for every Markdown text, what the editor writes after reading it shows in the viewer with the same letters in the same look, the same links and pictures, and as many of each part',
  authority: AUTHORITY,
  inputs: markdown,
  edges: [...PIECES, '', '\n\n', PIECES.join('\n\n')],
  check: async (text) => {
    const written = write(read(text), read);
    expect(reading(written)).toEqual(reading(text));
    // And the editor's own text does not change when it goes through again
    expect(write(read(written), read)).toBe(written);
    await Promise.resolve();
  },
});
