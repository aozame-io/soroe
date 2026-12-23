/* oxlint-disable no-script-url -- the addresses that must not get through */
/**
 * Whatever text `Markdown` of `@soroe/markdown` is given, nothing in it runs, and no link or picture
 * goes anywhere but the web, a mail address, a phone number or the site itself.
 *
 *   <img src=x onerror=alert(1)>   → the text "<img src=x onerror=alert(1)>"
 *   [a](JaVa\tScRiPt:alert(1))     → the text "a"
 *   ![a](data:image/svg+xml,…)     → the text "a"
 *
 * The expected answer does not come from the code that decides: the page is walked after it is
 * drawn, each element and attribute is looked up in the short lists below, and each address is read
 * by the URL parser of the runtime, the one a browser follows.
 *
 * Not covered: what a browser does with an address that this parser reads in another way than the
 * browser's own. Both follow the URL Standard.
 */
import { expect } from 'bun:test';

import { array, constantFrom, oneof, string, tuple } from 'fast-check';

import { setupDom } from '../dom';
import { clear, draw, one } from '../stage';
import { oracle } from './oracle';

setupDom();
const { Markdown } = await import('../../packages/markdown/src/index');
const { safeUrl } = await import('../../packages/markdown/src/url');

/** What Markdown can become: no element that loads, runs or sends anything, except `a` and `img`. */
const ELEMENTS: Record<string, readonly string[]> = {
  a: ['class', 'href', 'title', 'target', 'rel'],
  blockquote: ['class'],
  br: [],
  code: ['class', 'dir'],
  del: [],
  div: ['class', 'role', 'aria-label', 'tabindex'],
  em: [],
  h1: ['class'],
  h2: ['class'],
  h3: ['class'],
  h4: ['class'],
  h5: ['class'],
  h6: ['class'],
  hr: ['class'],
  img: ['class', 'src', 'alt', 'title', 'loading'],
  input: ['class', 'type', 'checked', 'disabled'],
  label: ['class'],
  li: ['class'],
  ol: ['class', 'start'],
  p: ['class'],
  pre: ['class', 'tabindex'],
  strong: [],
  table: ['class'],
  tbody: [],
  td: ['class'],
  th: ['class', 'scope'],
  thead: [],
  tr: [],
  ul: ['class'],
};
const LINKS = ['http:', 'https:', 'mailto:', 'tel:'];
const PICTURES = ['http:', 'https:'];
const SITE = 'https://site.example/page';

/** Where the browser goes for this address, on a page of the site: its scheme, or none when it is no address. */
const schemeOf = (address: string): string | undefined =>
  URL.canParse(address, SITE) ? new URL(address, SITE).protocol : undefined;

const SCHEMES = constantFrom(
  'javascript:',
  'JaVaScRiPt:',
  'java\tscript:',
  'java&#x73;cript:',
  'java&Tab;script:',
  ' javascript:',
  '\u0001javascript:',
  'vbscript:',
  'data:text/html,',
  'data:image/svg+xml,',
  'blob:',
  'file:///',
  'https://',
  'http://',
  'mailto:',
  'tel:',
  '//',
  '/',
  '#',
  '',
);
const REST = constantFrom(
  'alert(1)',
  'a.example/x.png',
  'a@b.example',
  '<svg onload=alert(1)>',
  'x" onerror="alert(1)',
  "x' onmouseover='alert(1)",
  '%0Ajavascript:alert(1)',
);
const address = tuple(SCHEMES, REST).map(([scheme, rest]) => scheme + rest);

/** Pieces a text is made of: the marks of Markdown, HTML that would run, and anything else. */
const piece = oneof(
  address.map((to) => `[link](${to})`),
  address.map((to) => `[link](<${to}>)`),
  address.map((to) => `![picture](${to} "title")`),
  address.map((to) => `<${to}>`),
  address.map((to) => `[ref]\n\n[ref]: ${to}\n\n`),
  address.map((to) => `<a href="${to}">x</a>`),
  constantFrom(
    '<script>alert(1)</script>',
    '<img src=x onerror=alert(1)>',
    '<iframe src="javascript:alert(1)"></iframe>',
    '<svg><script>alert(1)</script></svg>',
    '<style>*{display:none}</style>',
    '<form action="https://evil.example"><input name=q></form>',
    '<details open ontoggle=alert(1)>',
    '<!--<script>-->',
    '<![CDATA[<script>]]>',
    '&lt;script&gt;alert(1)&lt;/script&gt;',
    '&#60;script&#62;',
    '\n\n',
    '\n',
    '# ',
    '> ',
    '- [x] ',
    '1. ',
    '| a | b |\n| - | - |\n| ',
    ' | ',
    '```html\n',
    '\n```\n',
    '`',
    '**',
    '*',
    '~~',
    '\\',
    '    ',
  ),
  string({ unit: 'binary', maxLength: 12 }),
);
const text = array(piece, { maxLength: 12 }).map((pieces) => pieces.join(''));

const options = constantFrom(
  {},
  { images: false },
  { breaks: true, newTab: true },
  { headingLevel: 6 as const },
);

oracle({
  law: 'For every text, Markdown draws only its own elements, and links and pictures go only where a text from anybody may lead',
  authority:
    'docs/ui/markdown.md "A text from anybody": HTML is shown as written and never run; a link goes to https, http, mailto, tel or a path of the site, a picture to https, http or a path',
  inputs: tuple(text, options),
  edges: [
    ['<img src=x onerror=alert(1)>', {}],
    ['[a](JaVa\tScRiPt:alert(1))', {}],
    ['[a](&#x6A;avascript&colon;alert(1))', {}],
    ['![a](data:image/svg+xml,<svg onload=alert(1)>)', {}],
    ['![a](javascript:alert(1))', { images: false }],
    ['[a]\n\n[a]: javascript:alert(1)', {}],
    ['<javascript:alert(1)>', {}],
    [String.raw`[a](https://a.example "x\" onclick=\"alert(1)")`, { newTab: true }],
    ['<div>\n\n[a](vbscript:x)\n\n</div>', {}],
    ['```"><script>alert(1)</script>\ncode\n```', {}],
    ['| <script> |\n| - |\n| [a](data:text/html,x) |', {}],
  ] as [string, object][],
  check: async ([source, props]: [string, object]) => {
    draw(Markdown, { text: source, ...props });
    for (const el of one('div').querySelectorAll('*')) {
      const tag = el.tagName.toLowerCase();
      const allowed = ELEMENTS[tag];
      expect(allowed, `<${tag}>`).toBeDefined();
      for (const { name } of el.attributes) expect(allowed, `<${tag} ${name}>`).toContain(name);
      const href = el.getAttribute('href');
      if (href !== null) expect([...LINKS, undefined], href).toContain(schemeOf(href));
      const src = el.getAttribute('src');
      if (src !== null) expect([...PICTURES, undefined], src).toContain(schemeOf(src));
      if (tag === 'input') expect(el.getAttribute('type')).toBe('checkbox');
    }
    clear();
  },
});

const anyAddress = oneof(
  address,
  tuple(string({ unit: 'binary', maxLength: 4 }), address).map(([before, to]) => before + to),
  string({ unit: 'binary', maxLength: 24 }),
  array(constantFrom('j', 'a', 'v', 's', ':', '\t', '\n', '\r', ' ', '\0', '/', '\\', 'A', '+'), {
    maxLength: 16,
  }).map((letters) => letters.join('')),
);

oracle({
  law: 'For every address, the one that is let through goes where the original went, and only to an allowed place',
  authority:
    'docs/ui/markdown.md "A text from anybody", and the URL Standard (how a browser reads an address: https://url.spec.whatwg.org/#concept-basic-url-parser)',
  inputs: tuple(anyAddress, constantFrom('link' as const, 'picture' as const)),
  edges: [
    ['javascript:alert(1)', 'link'],
    ['JAVASCRIPT:alert(1)', 'link'],
    ['java\nscript:alert(1)', 'link'],
    ['\u0000javascript:alert(1)', 'link'],
    ['javascript\t:alert(1)', 'link'],
    ['\n javascript:alert(1)', 'link'],
    [' \tjavascript:alert(1)\r ', 'link'],
    ['mailto:a@b.example', 'picture'],
    ['tel:1', 'link'],
    ['//a.example', 'picture'],
    [String.raw`\\a.example`, 'link'],
    ['a:b', 'link'],
    [':', 'link'],
    ['', 'link'],
  ] as [string, 'link' | 'picture'][],
  check: async ([written, kind]: [string, 'link' | 'picture']) => {
    const passed = safeUrl(written, kind);
    if (passed === undefined) return;
    expect([...(kind === 'link' ? LINKS : PICTURES), undefined]).toContain(schemeOf(passed));
    // What was dropped is what the browser drops itself
    if (URL.canParse(written, SITE))
      expect(new URL(passed, SITE).href).toBe(new URL(written, SITE).href);
  },
});
