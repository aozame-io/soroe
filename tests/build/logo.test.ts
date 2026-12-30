/** Soroe's own mark: the tab's icon and the sidebar show the same drawing, colors included. */
import { expect, test } from 'bun:test';

import { LOGO_ICON, LOGO_MARK } from '../../src/shared/options/logo';

const PREFIX = 'data:image/svg+xml,';

test('the icon fits an attribute, and is the same drawing as the mark', () => {
  expect(LOGO_ICON).toStartWith(PREFIX);
  expect(LOGO_ICON).not.toMatch(/["<>#]/u);
  const drawing = (svg: string): string | undefined => /<svg[^>]*>(.+)<\/svg>$/u.exec(svg)?.[1];
  expect(drawing(LOGO_MARK)).toContain('<rect');
  expect(drawing(decodeURIComponent(LOGO_ICON))).toBe(drawing(LOGO_MARK));
  // Neither the theme nor the text around it changes the colors
  expect(LOGO_MARK).not.toMatch(/currentColor|var\(/u);
});

test("the tests' dot can be added: a 16×16 box, and `</svg>` at the end (tabIcon.ts)", () => {
  expect(LOGO_ICON).toContain("viewBox='0 0 16 16'");
  expect(LOGO_ICON).toEndWith('%3C/svg%3E');
});
