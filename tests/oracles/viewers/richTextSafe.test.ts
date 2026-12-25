/**
 * Whatever text the rich text editor is given, as Markdown from the app or as HTML that is pasted,
 * nothing in it runs in the editor, and no link in it goes anywhere but the web, a mail address, a
 * phone number or the site itself.
 *
 *   <img src=x onerror=alert(1)>            → the letters "<img src=x onerror=alert(1)>"
 *   [a](javascript:alert(1))                → the word "a", with no address to follow
 *   pasted <a href="javascript:…">a</a>     → the word "a"
 *
 * The expected answer does not come from the code that decides: the editor's own page is walked
 * after it is drawn, each element is looked up in the list below, no attribute may be a handler,
 * and each address is read by the URL parser of the runtime, the one a browser follows.
 *
 * Not covered: a real browser's clipboard (the pasted HTML is given to the editor directly), and
 * an `<iframe>` in what is pasted: the page of these tests starts to load it while the HTML is
 * read, which a browser does not do for HTML read apart from the page. That one is checked in
 * Chromium by hand (see the PR that added the editor).
 */
import { expect } from 'bun:test';

import { constantFrom, oneof, tuple } from 'fast-check';

import { setupDom } from '../../dom';
import { oracle } from '../oracle';
import { address, text } from '../unsafeTexts';

setupDom();
const { richView } = await import('../../../packages/markdown/src/richView');

/**
 * What the editor draws: the elements of the viewer without table and picture (those stay as their
 * Markdown), the box of a task, and the `span` and `div` it lays the text out with. `img` is
 * ProseMirror's own mark for the caret, and has no address.
 */
const ELEMENTS = new Set(
  'a blockquote br code del div em h1 h2 h3 h4 h5 h6 hr img input li ol p pre span strong ul'.split(
    ' ',
  ),
);
const LINKS = ['http:', 'https:', 'mailto:', 'tel:', undefined];
const SITE = 'https://site.example/page';
const schemeOf = (written: string): string | undefined =>
  URL.canParse(written, SITE) ? new URL(written, SITE).protocol : undefined;

function walk(page: HTMLElement): void {
  page.querySelectorAll('*').forEach((el) => {
    const tag = el.tagName.toLowerCase();
    expect(ELEMENTS.has(tag), `<${tag}>`).toBe(true);
    [...el.attributes].forEach(({ name }) => {
      expect(name.startsWith('on'), `<${tag} ${name}>`).toBe(false);
      expect(['style', 'srcdoc', 'action', 'formaction'], `<${tag} ${name}>`).not.toContain(name);
    });
    const href = el.getAttribute('href');
    if (href !== null) expect(LINKS, href).toContain(schemeOf(href));
    expect(el.getAttribute('src'), `<${tag} src>`).toBeNull();
    if (tag === 'input') expect(el.getAttribute('type')).toBe('checkbox');
  });
}

const opened = (host: HTMLElement, markdown: string): ReturnType<typeof richView> =>
  richView(host, {
    markdown,
    now: () => ({ isFixed: false, placeholder: '', done: 'Done', attributes: {} }),
    onChange: () => undefined,
    onState: () => undefined,
    onLink: () => undefined,
  });

const PASTED = oneof(
  address.map((to) => `<a href="${to}">x</a>`),
  address.map((to) => `<p><img src="${to}" onerror="alert(1)">a<b onclick="alert(1)">b</b></p>`),
  address.map(
    (to) => `<form action="${to}"><input name=q></form><a href="${to}" onclick="x">y</a>`,
  ),
  constantFrom(
    '<script>alert(1)</script><p>a</p>',
    '<svg><script>alert(1)</script></svg>',
    '<ul><li onmouseover="alert(1)">a</li></ul>',
    '<h2 style="position:fixed">a</h2>',
    '<pre><code><script>alert(1)</script></code></pre>',
    '<a href="https://a.example" target="_blank" onfocus="alert(1)">a</a>',
    '<object data="x"></object><embed src="x"><base href="https://evil.example">',
    '',
  ),
);

oracle({
  law: 'For every Markdown and every pasted HTML, the editor draws only its own elements, with no handler, and its links go only where a text from anybody may lead; and no other link comes into the text by pasting',
  authority:
    'docs/ui/rich-text-editor.md "What is kept": HTML in the Markdown is shown as letters; a link takes http, https, mailto, tel and addresses inside the site',
  inputs: tuple(text, PASTED),
  edges: [
    ['<img src=x onerror=alert(1)>', ''],
    ['[a](JaVa\tScRiPt:alert(1))', '<a href="JaVa\tScRiPt:alert(1)">a</a>'],
    ['[a](&#x6A;avascript&colon;alert(1))', '<a href="&#x6A;avascript&colon;alert(1)">a</a>'],
    ['![a](data:image/svg+xml,<svg onload=alert(1)>)', '<img src="data:image/svg+xml,x">'],
    ['[a]\n\n[a]: javascript:alert(1)', ''],
    ['<javascript:alert(1)>', ''],
    [
      '- [x] <script>alert(1)</script>',
      '<ul><li><input type="text" onfocus="alert(1)">a</li></ul>',
    ],
    ['```"><script>alert(1)</script>\ncode\n```', '<pre class="x" onclick="alert(1)">a</pre>'],
    [
      '| <script> |\n| - |\n| [a](data:text/html,x) |',
      '<table><tr><td onclick="alert(1)">a</td></tr></table>',
    ],
    ['', '<a href=" javascript:alert(1)">a</a>'],
  ] as [string, string][],
  check: async ([markdown, pasted]: [string, string]) => {
    const host = document.createElement('div');
    document.body.append(host);
    const rich = opened(host, markdown);
    walk(host);
    rich.view.pasteHTML(pasted);
    walk(host);
    rich.destroy();
    // What is pasted into an empty text: the links the app then gets in the Markdown
    const empty = opened(host, '');
    empty.view.pasteHTML(pasted);
    empty.view.state.doc.descendants((node) => {
      node.marks.forEach((mark) => {
        if (mark.type.name === 'link')
          expect(LINKS, String(mark.attrs['href'])).toContain(schemeOf(String(mark.attrs['href'])));
      });
    });
    empty.destroy();
    host.remove();
    await Promise.resolve();
  },
});
