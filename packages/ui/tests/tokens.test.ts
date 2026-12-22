import { describe, expect, test } from 'bun:test';
import { join } from 'node:path';

import { create, themes } from '../../../src/theming';
import { parseBlocks, resolveToken, tokensOf, type Theme } from '../docs/readTokens';
import { TOKENS } from '../docs/tokenNames';

const read = (file: string): Promise<string> =>
  Bun.file(join(import.meta.dir, '../src/tokens', file)).text();
const base = await read('base.css');
const purpose = await read('purpose.css');
const all = { light: tokensOf(base + purpose, 'light'), dark: tokensOf(base + purpose, 'dark') };
const THEMES = ['light', 'dark'] as const;

function names(css: string): string[] {
  const keys = parseBlocks(css).flatMap(({ vars }) => vars.keys().toArray());
  return [...new Set(keys)];
}

/** Relative luminance and contrast, as WCAG 2 defines them. */
function luminance(hex: string): number {
  const full = hex.length === 4 ? hex.replaceAll(/[\da-f]/giu, '$&$&') : hex;
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(full.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** `color-mix(in srgb, <hex> N%, transparent)` over a background. */
function over(value: string, background: string): string {
  const mix = /^color-mix\(in srgb, (?<hex>#\w+) (?<pct>\d+)%, transparent\)$/u.exec(value)?.groups;
  if (mix === undefined) return value;
  const part = (hex: string, i: number): number =>
    Number.parseInt(
      (hex.length === 4 ? hex.replaceAll(/[\da-f]/giu, '$&$&') : hex).slice(i, i + 2),
      16,
    );
  const a = Number(mix['pct']) / 100;
  return `#${[1, 3, 5]
    .map((i) => Math.round(part(mix['hex'] ?? '', i) * a + part(background, i) * (1 - a)))
    .map((n) => n.toString(16).padStart(2, '0'))
    .join('')}`;
}
function contrast(theme: Theme, fg: string, bg: string): number {
  const surface = resolveToken(all[theme], '--soroe-surface');
  const [a, b] = [fg, bg].map((n) => luminance(over(resolveToken(all[theme], n), surface)));
  return (Math.max(a ?? 0, b ?? 0) + 0.05) / (Math.min(a ?? 0, b ?? 0) + 0.05);
}

describe('names', () => {
  test('every purpose token is explained in the catalog, and nothing else is', () => {
    const explained = Object.values(TOKENS).flatMap((group) => Object.keys(group));
    expect(explained.toSorted()).toEqual(names(purpose).toSorted());
  });

  test('purpose tokens point at base values that exist, and every base value is used', () => {
    const used = new Set([...purpose.matchAll(/--soroe-base-[\w-]+/gu)].map(([name]) => name));
    expect([...used].toSorted()).toEqual(names(base).toSorted());
  });

  test('each color of the light theme is set for the dark one too, unless it is the same there', () => {
    const [, light, dark] = parseBlocks(purpose);
    const same = [...(light?.vars.keys() ?? [])].filter((name) => dark?.vars.has(name) !== true);
    expect(same).toEqual([
      '--soroe-preview-bg',
      '--soroe-switch-knob',
      '--soroe-shadow-s',
      '--soroe-backdrop',
    ]);
  });
});

describe('sizes', () => {
  test('no text is smaller than 12px', () => {
    const sizes = Object.keys(TOKENS.text).map((n) => Number.parseInt(all.light.get(n) ?? '', 10));
    expect(Math.min(...sizes)).toBe(12);
  });

  test('scales go up', () => {
    for (const group of ['text', 'weight', 'space', 'icon', 'control', 'layer'] as const) {
      const sizes = Object.keys(TOKENS[group]).map((n) =>
        Number.parseInt(all.light.get(n) ?? '', 10),
      );
      expect(sizes).toEqual(sizes.toSorted((a, b) => a - b));
    }
  });
});

const ON_SURFACES = ['--soroe-bg', '--soroe-surface', '--soroe-surface-hover'];
const PAIRS: [string, string][] = [
  ...['--soroe-text', '--soroe-text-muted', '--soroe-accent'].flatMap((fg) =>
    ON_SURFACES.map((bg): [string, string] => [fg, bg]),
  ),
  ...['--soroe-danger', '--soroe-success', '--soroe-warning'].flatMap((fg): [string, string][] => [
    [fg, '--soroe-bg'],
    [fg, '--soroe-surface'],
    [fg, `${fg}-soft`],
  ]),
  ...Object.keys(TOKENS.code).map((fg): [string, string] => [fg, '--soroe-surface']),
  ['--soroe-accent', '--soroe-accent-soft'],
  ['--soroe-on-accent', '--soroe-accent'],
  ['--soroe-bar-text', '--soroe-bar-bg'],
  ['--soroe-bar-selected', '--soroe-bar-bg'],
  ['--soroe-input-text', '--soroe-input-bg'],
];

describe('contrast', () => {
  test.each(THEMES)('text is readable in the %s theme (4.5:1)', (theme) => {
    const low = PAIRS.map(([fg, bg]) => ({
      pair: `${fg} on ${bg}`,
      ratio: contrast(theme, fg, bg),
    }))
      .filter(({ ratio }) => ratio < 4.5)
      .map(({ pair, ratio }) => `${pair}: ${ratio.toFixed(2)}`);
    expect(low).toEqual([]);
  });
});

test.each(THEMES)('the %s theme of `@soroe/soroe/theming` has the same values', (theme) => {
  const vars = create({ base: theme });
  expect(vars).toEqual(themes[theme]);
  const pairs: Record<string, string> = {
    '--soroe-bg': vars.appBg,
    '--soroe-surface': vars.appContentBg,
    '--soroe-surface-hover': vars.appHoverBg,
    '--soroe-border': vars.appBorderColor,
    '--soroe-text': vars.textColor,
    '--soroe-text-muted': vars.textMutedColor,
    '--soroe-accent': vars.colorSecondary,
    '--soroe-on-accent': vars.textInverseColor,
    '--soroe-preview-bg': vars.appPreviewBg,
    '--soroe-bar-bg': vars.barBg,
    '--soroe-bar-text': vars.barTextColor,
    '--soroe-bar-hover': vars.barHoverColor,
    '--soroe-bar-selected': vars.barSelectedColor,
    '--soroe-button-bg': vars.buttonBg,
    '--soroe-button-border': vars.buttonBorder,
    '--soroe-switch-off': vars.booleanBg,
    '--soroe-switch-on': vars.booleanSelectedBg,
    '--soroe-input-bg': vars.inputBg,
    '--soroe-input-border': vars.inputBorder,
    '--soroe-input-text': vars.inputTextColor,
  };
  const long = (v: string): string => v.replace(/^#(\w)(\w)(\w)$/u, '#$1$1$2$2$3$3');
  const css = Object.keys(pairs).map((name) => [name, long(resolveToken(all[theme], name))]);
  expect(Object.fromEntries(css)).toEqual(pairs);
});
