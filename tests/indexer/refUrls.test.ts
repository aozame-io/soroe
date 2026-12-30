/** A ref's url becomes a frame's address, so it must be a web address or a path (src/shared/options/refs.ts). */
import { expect, test } from 'bun:test';

import { isRefUrl, toRefs } from '../../src/shared/options/refs';

/** Written in two parts: the linter (rightly) refuses script urls in code. */
const SCRIPT = ['java', 'script:'].join('');

const REFUSED = [
  `${SCRIPT}alert(1)//`,
  `${SCRIPT.toUpperCase()}alert(1)`,
  `Java${SCRIPT.slice(4, 5).toUpperCase()}${SCRIPT.slice(5)}alert(1)`,
  // browsers skip spaces before a scheme, and tabs and line breaks inside it
  ` ${SCRIPT}alert(1)`,
  `\t${SCRIPT}alert(1)`,
  `java\tscript:alert(1)`,
  `java\nscript:alert(1)`,
  `java\rscript:alert(1)`,
  `\u0001${SCRIPT}alert(1)`,
  'data:text/html,<script>alert(1)</script>',
  'vbscript:x',
  'blob:https://x.example/1',
  'file:///etc/passwd',
  'https://ds.example/a b',
];

const KEPT = [
  'https://ds.example',
  'HTTP://ds.example',
  'https://user:secret@ds.example',
  '/other',
  './other',
  '../other',
  'other/catalog',
  '//ds.example/x',
  'catalog',
];

test('script, data and other urls are no ref urls; web addresses and paths are', () => {
  REFUSED.forEach((url) => {
    expect([url, isRefUrl(url)]).toEqual([url, false]);
  });
  KEPT.forEach((url) => {
    expect([url, isRefUrl(url)]).toEqual([url, true]);
  });
});

test('refs with such a url are dropped from the config', () => {
  const refs = (urls: string[]): Record<string, { url: string }> =>
    Object.fromEntries(urls.map((url, i) => [`r${String(i)}`, { url }]));
  expect(toRefs(refs(REFUSED))).toEqual([]);
  expect(toRefs(refs(KEPT))).toHaveLength(KEPT.length);
});
