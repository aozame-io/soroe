/** The themes that come with @soroe/addon-slides: every one can be read, and sets only what a slide reads. */
import { describe, expect, test } from 'bun:test';

import { THEMES, themeVars } from '../../../packages/addon-slides/src/themes';

/** WCAG 2.2 relative luminance of `#rrggbb`. */
function luminance(hex: string): number {
  const parts = /^#(?<r>[\da-f]{2})(?<g>[\da-f]{2})(?<b>[\da-f]{2})$/iu.exec(hex)?.groups;
  if (parts === undefined) throw new Error(`not a #rrggbb color: ${hex}`);
  const [r, g, b] = [parts['r'], parts['g'], parts['b']].map((part) => {
    const c = Number.parseInt(part ?? '0', 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].toSorted((x, y) => y - x);
  return ((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05);
}

const names = Object.keys(THEMES);

test('should come with enough themes to choose from', () => {
  expect(names.length).toBeGreaterThanOrEqual(12);
  // A name stands in an attribute and in the docs: plain lower-case words
  names.forEach((name) => {
    expect(name).toMatch(/^[a-z]+$/u);
  });
  // These three are the style sheet's: they follow the catalog's colors
  ['light', 'dark', 'accent'].forEach((taken) => {
    expect(names).not.toContain(taken);
  });
});

describe.each(names)('theme %s', (name) => {
  const theme = THEMES[name];
  if (theme === undefined) throw new Error('unreachable');

  test('should keep every color of its text readable on everything it stands on (WCAG AA, 4.5:1)', () => {
    const texts = [theme.color, theme.muted, theme.accent, theme.heading ?? theme.color];
    theme.over.forEach((over) => {
      texts.forEach((text) => {
        expect(contrast(text, over)).toBeGreaterThanOrEqual(4.5);
      });
    });
  });

  test('should name every color its background runs through', () => {
    const inBackground = (theme.background ?? theme.over[0] ?? '').match(/#[\da-f]{6}/giu) ?? [];
    expect(inBackground.toSorted()).toEqual([...theme.over].toSorted());
  });

  test('should set only variables that the slide reads', async () => {
    const sheet = await Bun.file('packages/addon-slides/src/deck.module.css').text();
    Object.keys(themeVars(theme)).forEach((variable) => {
      expect(sheet).toContain(`var(${variable}`);
    });
  });

  test('should bring no font file and no address: only fonts that devices have', () => {
    expect(JSON.stringify(themeVars(theme))).not.toMatch(/url\(|https?:|@import/u);
  });
});

test('should tell the contrast of black on white, to know the measure is right', () => {
  expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
  expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 2);
});
