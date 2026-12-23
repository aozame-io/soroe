import { describe, expect, test } from 'bun:test';

import stylelint from 'stylelint';

import tokenRules from '../../scripts/stylelint/tokenRules';

/** The rules that report `css`, one entry per problem. */
async function reported(css: string, codeFilename = '/x/a.module.css'): Promise<string[]> {
  const { results } = await stylelint.lint({
    code: css,
    codeFilename,
    config: {
      plugins: tokenRules,
      rules: {
        'soroe/token-values': true,
        'soroe/known-tokens': true,
        'soroe/modules-only': true,
        'soroe/both-directions': true,
      },
    },
  });
  return results.flatMap(({ warnings }) => warnings.map(({ rule }) => rule));
}

describe('design system rules for Stylelint', () => {
  test.each([
    'color: #fff',
    'background: rgb(0 0 0 / 10%)',
    'border: 1px solid red',
    '--dot: #123456',
    'font-size: 11px',
    'font-size: small',
    'font: 700 var(--soroe-text-s) var(--soroe-font)',
    'font-weight: 600',
    'font-family: monospace',
    'padding: 3px 0',
    'margin-top: -8px',
    'gap: 0.5rem',
    'border-radius: 3px',
    'z-index: 10',
    'transition: color 0.2s',
    'box-shadow: 0 4px 16px var(--soroe-border)',
  ])('a raw value is refused: %s', async (declaration) => {
    expect(await reported(`.a { ${declaration} }`)).toEqual(['soroe/token-values']);
  });

  test.each([
    'color: var(--soroe-text)',
    'color: inherit',
    'background: color-mix(in srgb, var(--soroe-accent) 30%, transparent)',
    'padding: 0 var(--soroe-space-2xs)',
    'margin: -1px auto 0',
    'width: min(360px, calc(100vw - 2 * var(--soroe-space-xl)))',
    'border: 1px solid var(--soroe-border)',
    'border-radius: 50%',
    'z-index: var(--soroe-layer-menu)',
    'transition: color var(--soroe-motion-fast)',
    'box-shadow: 0 0 0 3px var(--soroe-accent-soft)',
    'box-shadow: inset 0 -2px 0 var(--soroe-accent)',
    'font: var(--soroe-text-m) / 1.45 var(--soroe-font)',
  ])('tokens and layout sizes pass: %s', async (declaration) => {
    expect(await reported(`.a { ${declaration} }`)).toEqual([]);
  });

  test.each([
    'color: var(--soroe-base-gray-0)',
    'color: var(--soroe-nope)',
    '--soroe-bg: var(--soroe-surface)',
  ])('only purpose tokens that exist, and not set again: %s', async (declaration) => {
    expect(await reported(`.a { ${declaration} }`)).toEqual(['soroe/known-tokens']);
  });

  test('styles are CSS Modules without :global', async () => {
    expect(await reported('.a { top: 0 }', '/x/a.css')).toEqual(['soroe/modules-only']);
    expect(await reported(':global(.a) { top: 0 }')).toEqual(['soroe/modules-only']);
  });

  test.each([
    'margin-left: 0',
    'border-right: 0',
    'left: 0',
    'text-align: right',
    'border-top-left-radius: 0',
    'padding: 0 var(--soroe-space-s) 0 calc(var(--soroe-space-s) + 1px)',
  ])('left and right are not written: %s', async (declaration) => {
    expect(await reported(`.a { ${declaration} }`)).toEqual(['soroe/both-directions']);
  });
  test.each(['margin-inline-start: 0', 'text-align: end', 'padding: 0 1px 1px 1px', 'top: 0'])(
    'what fits both directions passes: %s',
    async (declaration) => {
      expect(await reported(`.a { ${declaration} }`)).toEqual([]);
    },
  );
});
