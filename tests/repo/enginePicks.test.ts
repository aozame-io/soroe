/**
 * The E2E that pull requests also run in Safari's engine and in Firefox are picked by title (e2e/enginePicks.ts).
 * A test that was renamed or moved would drop out of the list without a word: this says so.
 */
import { expect, test } from 'bun:test';
import { join } from 'node:path';

import { FIREFOX_PICKS, firefoxPicked, WEBKIT_PICKS, webkitPicked } from '../../e2e/enginePicks';

const E2E = join(import.meta.dir, '../../e2e');
const picked = (title: string): boolean => webkitPicked.some((pattern) => pattern.test(title));

test.each([
  ['WebKit', WEBKIT_PICKS],
  ['Firefox', FIREFOX_PICKS],
])('every title in the list of %s is that of a test in its file', async (_, picks) => {
  const lost = await Promise.all(
    Object.entries(picks).map(async ([file, titles]) => {
      const spec = Bun.file(join(E2E, file));
      if (!(await spec.exists())) return [file];
      const code = await spec.text();
      return titles === 'all'
        ? []
        : titles.filter((title) => !code.includes(title)).map((title) => `${file}: ${title}`);
    }),
  );
  expect(lost.flat()).toEqual([]);
});

test('picks the tests of the list, and no other', () => {
  expect(picked('build keyboard.spec.ts keyboard should resize the addon panel')).toBe(true);
  expect(picked('build toolbarFit.spec.ts should not scroll sideways at 320px')).toBe(true);
  expect(picked('build toolbarFit.spec.ts should pick a color from the box of more tools')).toBe(
    false,
  );
  expect(picked('build addonControls.spec.ts addon-controls should map option keys')).toBe(false);
  // A title of one file says nothing about the same words in another
  expect(picked('build addonControls.spec.ts should not scroll sideways at 320px')).toBe(false);
  const phone = 'build grid.spec.ts grid of components on a phone should fit a phone';
  expect(firefoxPicked.some((pattern) => pattern.test(phone))).toBe(false);
});
