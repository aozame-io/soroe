/** Soroe's own mark: the tab's icon and the sidebar draw the same shapes. */
import { expect, test } from 'bun:test';

import { LOGO_ICON, LOGO_MARK } from '../../src/options/logo';

const PREFIX = 'data:image/svg+xml,';

test('the icon fits an attribute, and holds the shapes of the mark', () => {
  expect(LOGO_ICON).toStartWith(PREFIX);
  expect(LOGO_ICON).not.toMatch(/["<>#]/u);
  const paths = /<path.*(?=<\/svg>)/u.exec(LOGO_MARK)?.[0] ?? '';
  expect(paths).not.toBe('');
  expect(decodeURIComponent(LOGO_ICON)).toContain(paths);
});

test("the tests' dot can be added: a 16×16 box, and `</svg>` at the end (testFavicon.ts)", () => {
  expect(LOGO_ICON).toContain("viewBox='0 0 16 16'");
  expect(LOGO_ICON).toEndWith('%3C/svg%3E');
});
