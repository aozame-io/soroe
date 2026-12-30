/** The base themes of `@soroe/soroe/theming` are public, so they hold the colors of the screens once more. */
import { expect, test } from 'bun:test';

import { create, themes, themeToCssVars } from '../../../src/theming';
import { inShade } from '../../../src/ui/common/lightShade';
import { resolveToken, tokensOf } from '../readTokens';

/** `color-mix(in srgb,<hex>N%,<hex>)` as the color it gives. */
function mixed(value: string): string {
  const mix = /^color-mix\(in srgb, ?(?<a>#\w{6}) ?(?<pct>\d+)%, ?(?<b>#\w{6})\)$/u.exec(
    value,
  )?.groups;
  if (mix === undefined) return value;
  const share = Number(mix['pct']) / 100;
  const part = (hex: string | undefined, at: number): number =>
    Number.parseInt((hex ?? '').slice(at, at + 2), 16);
  const sums = [1, 3, 5].map((at) => part(mix['a'], at) * share + part(mix['b'], at) * (1 - share));
  return `#${sums.map((n) => Math.round(n).toString(16).padStart(2, '0')).join('')}`;
}

test.each(['light', 'white', 'dark'] as const)(
  'the %s theme of `@soroe/soroe/theming` has the same values',
  (theme) => {
    const base = theme === 'dark' ? 'dark' : 'light';
    expect(create({ base })).toEqual(themes[base]);
    const vars = inShade(themes[base], theme === 'white' ? 'white' : 'off-white');
    const pairs: Record<string, string> = {
      '--soroe-bg': vars.appBg,
      '--soroe-surface': vars.appContentBg,
      '--soroe-panel-bg': themeToCssVars(vars)['--soroe-panel-bg'] ?? '',
      '--soroe-story-bg': themeToCssVars(vars)['--soroe-story-bg'] ?? '',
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
      long(mixed(resolveToken(tokensOf(theme), name))),
    ]);
    expect(Object.fromEntries(css)).toEqual(pairs);
  },
);
