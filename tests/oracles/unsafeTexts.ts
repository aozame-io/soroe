/* oxlint-disable no-script-url -- the addresses that must not get through */
/**
 * Texts as someone writes them who wants a page to run a script or to lead somewhere else: the
 * inputs of the oracles that say what Markdown from anybody may do (markdownSafe, richTextSafe).
 */
import { array, constantFrom, oneof, string, tuple } from 'fast-check';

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
export const address = tuple(SCHEMES, REST).map(([scheme, rest]) => scheme + rest);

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
export const text = array(piece, { maxLength: 12 }).map((pieces) => pieces.join(''));
