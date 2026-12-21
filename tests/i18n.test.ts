import { describe, expect, test } from 'bun:test';

import { dedent, tokenize } from '../src/client/highlight';
import { globalTypesOf, initialGlobalsOf } from '../src/client/preview/previewAnnotations';
import { directionOf, i18nConfigOf } from '../src/i18n';

describe('i18n', () => {
  test('parameters.i18n adds a Locale toolbar and a default', () => {
    const preview = {
      parameters: { i18n: { locales: { en: 'English', ja: '日本語' }, defaultLocale: 'ja' } },
    };
    expect(globalTypesOf(preview)['locale']?.toolbar?.items).toEqual([
      { value: 'en', title: 'English' },
      { value: 'ja', title: '日本語' },
    ]);
    expect(initialGlobalsOf(preview)['locale']).toBe('ja');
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

  test('a user-defined locale global wins', () => {
    const locale = { toolbar: { items: ['x'] } };
    const preview = { globalTypes: { locale }, parameters: { i18n: { locales: ['en'] } } };
    expect(globalTypesOf(preview)['locale']).toBe(locale);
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
