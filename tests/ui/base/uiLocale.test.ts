/** The language of the catalog UI: which one is picked, and the dictionaries. */
import { describe, expect, test } from 'bun:test';

import { pickLocale } from '../../../src/client/i18n';
import { ja } from '../../../src/client/locales/ja';
import { zhCn } from '../../../src/client/locales/zhCn';

const placeholders = (text: string): string[] => (text.match(/\{\w+\}/gu) ?? []).toSorted();

describe('pickLocale', () => {
  test('the user, then the project, then the browser', () => {
    expect(pickLocale('zh-CN', 'ja', ['en-US'])).toBe('zh-CN');
    expect(pickLocale(undefined, 'ja', ['en-US'])).toBe('ja');
    expect(pickLocale('klingon', 'fr', ['ja-JP'])).toBe('ja');
  });

  test('the first supported language of the browser, else English', () => {
    expect(pickLocale(undefined, undefined, ['fr-FR', 'ja', 'en'])).toBe('ja');
    expect(pickLocale(undefined, undefined, ['en-GB', 'ja'])).toBe('en');
    expect(pickLocale(undefined, undefined, ['fr'])).toBe('en');
    expect(pickLocale(undefined, undefined, [])).toBe('en');
  });

  test('Simplified Chinese only for those who read it', () => {
    ['zh', 'zh-CN', 'zh-SG', 'zh-Hans', 'zh-Hans-HK'].forEach((tag) => {
      expect(pickLocale(undefined, undefined, [tag])).toBe('zh-CN');
    });
    ['zh-TW', 'zh-HK', 'zh-Hant'].forEach((tag) => {
      expect(pickLocale(undefined, undefined, [tag])).toBe('en');
    });
  });
});

describe('dictionaries', () => {
  test.each([
    ['ja', ja],
    ['zh-CN', zhCn],
  ])('%s keeps the placeholders and leaves nothing empty', (_name, dictionary) => {
    Object.entries(dictionary).forEach(([text, translated]) => {
      expect(translated).not.toBe('');
      expect(placeholders(translated)).toEqual(placeholders(text));
    });
  });

  test('every message is used somewhere', async () => {
    const root = `${import.meta.dir}/../../../src`;
    const files = [...new Bun.Glob('**/*.{ts,tsx}').scanSync(root)].filter(
      (f) => !f.startsWith('client/locales/'),
    );
    const sources = await Promise.all(files.map((f) => Bun.file(`${root}/${f}`).text()));
    const code = sources.join('\n').replaceAll(String.raw`\n`, '\n');
    // What Najimu says is missing in a picture, said by Soroe in the words of its own
    const picture = await Bun.file(`${root}/../vendor/ui/picture.js`).text();
    const isUsed = (text: string): boolean =>
      code.includes(`'${text}'`) || picture.includes(`"${text}"`);
    expect(Object.keys(ja).filter((text) => !isUsed(text))).toEqual([]);
  });
});
