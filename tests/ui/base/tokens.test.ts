import { describe, expect, test } from 'bun:test';
import { join } from 'node:path';

import { create, themes } from '../../../src/theming';
import { parseBlocks, resolveToken, tokensOf, type Theme } from '../readTokens';

const read = (file: string): Promise<string> =>
  Bun.file(join(import.meta.dir, '../../../packages/ui/src/tokens', file)).text();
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
/** `color-mix(in srgb, <hex> N%, <hex or transparent>)`, over a background when it lets that through. */
function over(value: string, background: string): string {
  const mix = /^color-mix\(in srgb, (?<hex>#\w+) (?<pct>\d+)%, (?<with>#\w+|transparent)\)$/u.exec(
    value,
  )?.groups;
  if (mix === undefined) return value;
  const part = (hex: string, i: number): number =>
    Number.parseInt(
      (hex.length === 4 ? hex.replaceAll(/[\da-f]/giu, '$&$&') : hex).slice(i, i + 2),
      16,
    );
  const a = Number(mix['pct']) / 100;
  const other = mix['with'] === 'transparent' ? background : (mix['with'] ?? '');
  return `#${[1, 3, 5]
    .map((i) => Math.round(part(mix['hex'] ?? '', i) * a + part(other, i) * (1 - a)))
    .map((n) => n.toString(16).padStart(2, '0'))
    .join('')}`;
}
/** `on` is what lies under a color that lets it through. */
function contrast(theme: Theme, fg: string, bg: string, on = '--soroe-surface'): number {
  const surface = resolveToken(all[theme], on);
  const [a, b] = [fg, bg].map((n) => luminance(over(resolveToken(all[theme], n), surface)));
  return (Math.max(a ?? 0, b ?? 0) + 0.05) / (Math.min(a ?? 0, b ?? 0) + 0.05);
}

/** The purpose tokens whose value is a number: the sizes of text, the spaces and so on. */
const groupOf = (group: string): string[] =>
  names(purpose).filter(
    (name) => name.startsWith(`--soroe-${group}-`) && /^\d/u.test(all.light.get(name) ?? ''),
  );

describe('names', () => {
  test('purpose tokens point at base values that exist, and every base value is used', () => {
    const used = new Set([...purpose.matchAll(/--soroe-base-[\w-]+/gu)].map(([name]) => name));
    expect([...used].toSorted()).toEqual(names(base).toSorted());
  });

  test('each color of the light theme is set for the dark one too, unless it is the same there', () => {
    const [, light, dark] = parseBlocks(purpose);
    const same = [...(light?.vars.keys() ?? [])].filter((name) => dark?.vars.has(name) !== true);
    expect(same).toEqual(['--soroe-preview-bg', '--soroe-shadow-s', '--soroe-backdrop']);
  });
});

test('in the dark, what lies higher is lighter', () => {
  const steps = [
    '--soroe-bg',
    '--soroe-surface',
    '--soroe-surface-raised',
    '--soroe-surface-hover',
    '--soroe-border',
  ];
  const light = steps.map((name) => luminance(over(resolveToken(all.dark, name), '')));
  expect(light).toEqual(light.toSorted((a, b) => a - b));
});

describe('sizes', () => {
  test('no text is smaller than 12px', () => {
    const sizes = groupOf('text').map((n) => Number.parseInt(all.light.get(n) ?? '', 10));
    expect(Math.min(...sizes)).toBe(12);
  });

  test('scales go up', () => {
    (['text', 'weight', 'space', 'icon', 'control', 'layer'] as const).forEach((group) => {
      // The fill, the style and the ends of the icons are no sizes
      const sizes = groupOf(group)
        .filter((n) => !/^--soroe-icon-(?:tone|solid|cap|join)$/u.test(n))
        .map((n) => Number.parseInt(all.light.get(n) ?? '', 10));
      expect(sizes).toEqual(sizes.toSorted((a, b) => a - b));
    });
  });
});

const ON_SURFACES = [
  '--soroe-bg',
  '--soroe-surface',
  '--soroe-surface-raised',
  '--soroe-surface-hover',
];
const SOFT = ['accent', 'danger', 'success', 'warning'].map((name) => `--soroe-${name}`);
/** Text people read. AAA (WCAG 1.4.6) */
const READ: [string, string][] = [
  ...['--soroe-text', '--soroe-text-muted'].flatMap((fg) =>
    ON_SURFACES.map((bg): [string, string] => [fg, bg]),
  ),
  ...['--soroe-danger', '--soroe-success', '--soroe-warning'].flatMap((fg): [string, string][] => [
    [fg, '--soroe-bg'],
    [fg, '--soroe-surface'],
    [fg, `${fg}-soft`],
  ]),
  ...names(purpose)
    .filter((name) => name.startsWith('--soroe-code-'))
    .map((fg): [string, string] => [fg, '--soroe-surface']),
  ['--soroe-on-danger', '--soroe-danger'],
  ['--soroe-bar-text', '--soroe-bar-bg'],
  ['--soroe-bar-hover', '--soroe-bar-bg'],
  ['--soroe-input-text', '--soroe-input-bg'],
];
/** Labels in the accent color, which is Soroe's own: links, the selected tab, the main button. AA */
const ACCENT: [string, string][] = [
  ...ON_SURFACES.map((bg): [string, string] => ['--soroe-accent', bg]),
  ['--soroe-accent', '--soroe-accent-soft'],
  ['--soroe-on-accent', '--soroe-accent'],
  ['--soroe-bar-selected', '--soroe-bar-bg'],
];
/** What shows where a control is, or that it is on (WCAG 1.4.11), and the focus (2.4.13). */
const PARTS: [string, string][] = [
  ...ON_SURFACES.flatMap((bg): [string, string][] => [
    ['--soroe-input-border', bg],
    ['--soroe-switch-off', bg],
    ['--soroe-switch-on', bg],
    ['--soroe-accent', bg],
  ]),
  ['--soroe-switch-knob', '--soroe-switch-off'],
  ['--soroe-switch-knob', '--soroe-switch-on'],
];

describe.each(THEMES)('contrast in the %s theme', (theme) => {
  test.each([
    ['text', 7, READ],
    ['the accent color', 4.5, ACCENT],
    ['parts of controls', 3, PARTS],
  ] as const)('%s: %d:1', (_, least, pairs) => {
    const low = pairs
      .map(([fg, bg]) => ({ pair: `${fg} on ${bg}`, ratio: contrast(theme, fg, bg) }))
      .filter(({ ratio }) => ratio < least)
      .map(({ pair, ratio }) => `${pair}: ${ratio.toFixed(2)}`);
    expect(low).toEqual([]);
  });
});

test.each(THEMES)(
  'soft fills of the %s theme keep their text readable on the page and on surfaces',
  (theme) => {
    // Not on the hover color: a fill takes its place, it does not lie on it
    const low = SOFT.flatMap((fg) =>
      ['--soroe-bg', '--soroe-surface'].map((on) => ({
        fg,
        on,
        ratio: contrast(theme, fg, `${fg}-soft`, on),
      })),
    )
      .filter(({ fg, ratio }) => ratio < (fg === '--soroe-accent' ? 4.5 : 7))
      .map(({ fg, on, ratio }) => `${fg} on its fill on ${on}: ${ratio.toFixed(2)}`);
    expect(low).toEqual([]);
  },
);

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
  const css = Object.keys(pairs).map((name) => [
    name,
    long(over(resolveToken(all[theme], name), '')),
  ]);
  expect(Object.fromEntries(css)).toEqual(pairs);
});

describe('phones', () => {
  test('the sizes for a finger come after the ordinary ones, and are larger', async () => {
    const entry = await Bun.file(
      join(import.meta.dir, '../../../packages/ui/src/tokens.css'),
    ).text();
    expect(entry.indexOf('tokens/touch.css')).toBeGreaterThan(entry.indexOf('tokens/purpose.css'));
    const [coarse] = parseBlocks(await read('touch.css'));
    const [sizes] = parseBlocks(purpose);
    ['s', 'm', 'l', 'xl'].forEach((size) => {
      const name = `--soroe-control-${size}`;
      expect(Number.parseInt(coarse?.vars.get(name) ?? '', 10)).toBeGreaterThan(
        Number.parseInt(sizes?.vars.get(name) ?? '', 10),
      );
    });
  });

  test('where lines go from right to left, the covered sides of the device change places', async () => {
    const [sizes] = parseBlocks(purpose);
    const rightToLeft = parseBlocks(await read('touch.css')).at(-1);
    expect(rightToLeft?.vars.get('--soroe-safe-start')).toBe(sizes?.vars.get('--soroe-safe-end'));
    expect(rightToLeft?.vars.get('--soroe-safe-end')).toBe(sizes?.vars.get('--soroe-safe-start'));
  });
});
