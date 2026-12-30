import { describe, expect, test } from 'bun:test';

import { initialGlobalsOf } from '../../src/story/run/previewAnnotations';
import { directionOf, i18nConfigOf } from '../../src/ui/addons/i18n/shared';
import { dedent, tokenize } from '../../src/ui/common/highlight';

describe('i18n', () => {
  test('parameters.i18n seeds globals.locale; explicit initialGlobals win', () => {
    const i18n = { locales: { en: 'English', ja: '日本語' }, defaultLocale: 'ja' };
    expect(initialGlobalsOf({ parameters: { i18n } })['locale']).toBe('ja');
    const explicit = { parameters: { i18n }, initialGlobals: { locale: 'en' } };
    expect(initialGlobalsOf(explicit)['locale']).toBe('en');
  });

  test('initialGlobals.locales (common addon style) and code lists', () => {
    expect(
      i18nConfigOf({
        initialGlobals: { locale: 'fr', locales: { en: { title: 'English' }, fr: 'Français' } },
      }),
    ).toEqual({ locales: { en: 'English', fr: 'Français' }, defaultLocale: 'fr' });
    expect(i18nConfigOf({ parameters: { i18n: { locales: ['ja'] } } })).toEqual({
      locales: { ja: '日本語' },
      defaultLocale: 'ja',
    });
    expect(i18nConfigOf({})).toBeUndefined();
  });

  test('writing direction', () => {
    expect(directionOf('ar-EG')).toBe('rtl');
    expect(directionOf('he')).toBe('rtl');
    expect(directionOf('ja-JP')).toBe('ltr');
    expect(directionOf('not a locale')).toBe('ltr');
  });
});

describe('highlight', () => {
  test('tokenizes TSX', () => {
    const kinds = tokenize('const a = <Button label="Hi" /> // c').filter(
      (t) => t.kind !== 'plain',
    );
    expect(kinds.map((t) => [t.kind, t.text])).toEqual([
      ['keyword', 'const'],
      ['tag', '<Button'],
      ['attr', 'label'],
      ['string', '"Hi"'],
      ['tag', '/>'],
      ['comment', '// c'],
    ]);
    expect(
      tokenize('a\nb')
        .map((t) => t.text)
        .join(''),
    ).toBe('a\nb');
  });

  test('dedent', () => {
    expect(dedent('\n    <A>\n      <B />\n    </A>\n  ')).toBe('<A>\n  <B />\n</A>');
  });
});
