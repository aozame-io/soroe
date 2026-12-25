/** What the emoji picker and the icon picker share: loading their data once, and searching it by name. */
import { describe, expect, mock, test } from 'bun:test';

import { loadIcons } from '../../../packages/ui/jsx/lib/iconLoad';
import { loadOnce } from '../../../packages/ui/jsx/lib/loadOnce';
import { fold, searchNamed } from '../../../packages/ui/jsx/lib/namedSearch';

describe('data that is loaded once', () => {
  test('is read once for each key, also while it is on its way', async () => {
    const read = mock((key: string) => Promise.resolve({ key }));
    const load = loadOnce(read);
    const [first, second] = await Promise.all([load('ja'), load('ja')]);
    expect(first).toBe(second);
    expect(await load('en')).toEqual({ key: 'en' });
    expect(read.mock.calls).toEqual([['ja'], ['en']]);
  });

  test('is read again after a load that failed', async () => {
    let isOffline = true;
    const load = loadOnce((key: string) =>
      isOffline ? Promise.reject(new Error('offline')) : Promise.resolve(key),
    );
    const failed = await Promise.allSettled([load('ja')]);
    expect(failed.map(({ status }) => status)).toEqual(['rejected']);
    isOffline = false;
    expect(await load('ja')).toBe('ja');
  });
});

test.each([
  ['en', 'Star'],
  ['ja', '星'],
  ['zh', '星形'],
] as const)('the icons load with their names in %s', async (language, title) => {
  const { all, drawings } = await loadIcons(language);
  expect(all.find(({ name }) => name === 'StarIcon')?.title).toBe(title);
  expect(drawings.LINE['star']).toStartWith('M');
});

test('a search puts the name before a word, and a word before a part of one', () => {
  const items = ['restart', 'sun|star', 'starfish', 'star', 'moon'].map((said) => ({
    words: said.split('|').map(fold),
  }));
  expect(searchNamed(items, 'Star').map(({ words }) => words[0])).toEqual([
    'star',
    'starfish',
    'sun',
    'restart',
  ]);
  expect(searchNamed(items, ' ')).toEqual([]);
});
