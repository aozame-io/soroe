/** Code far longer than a snippet: a large arg, or a file that a page quotes. */
import { expect, test } from 'bun:test';

import { dedent, highlightInto } from '../../src/ui/common/highlight';
import { setupDom } from '../support/dom';

setupDom('');

const LINES = 200_000;

test('code of any length is shown whole, with colors at its beginning', () => {
  const code = 'const a = 1;\n'.repeat(LINES);
  const target = document.createElement('code');
  target.textContent = 'before';
  highlightInto(target, code);
  expect(target.textContent === code).toBeTrue();
  expect(target.firstElementChild?.textContent).toBe('const');
  // An element for each word of megabytes would keep the page still
  expect(target.childNodes.length).toBeLessThan(50_000);
});

test('the shared indentation goes from any number of lines', () => {
  expect(dedent('    a\n  b\n'.repeat(LINES)) === '  a\nb\n'.repeat(LINES).trim()).toBeTrue();
});
