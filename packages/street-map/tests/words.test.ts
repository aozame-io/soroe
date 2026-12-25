/** The words of the map in its three languages, and distances. */
import { expect, test } from 'bun:test';

import { distanceOf, wordsOf } from '../src/words';

test('every language says everything', () => {
  const keys = Object.keys(wordsOf('en', undefined)).toSorted();
  ['ja-JP', 'zh-CN'].forEach((locale) => {
    expect(Object.keys(wordsOf(locale, undefined)).toSorted()).toEqual(keys);
  });
  const said = (['en', 'ja', 'zh'] as const).map((locale) => {
    const { more, group, hereWithin, found } = wordsOf(locale, undefined);
    return [more(50), group(12), hereWithin('20 m'), found(1), found(3)];
  });
  expect(said).toEqual([
    [
      'Show 50 more',
      '12 places',
      'You are here, to within 20 m',
      '1 place found',
      '3 places found',
    ],
    [
      'あと 50 件を表示',
      '12 か所',
      '現在地（誤差 20 m 以内）',
      '1 件見つかりました',
      '3 件見つかりました',
    ],
    ['再显示 50 个', '12 个地点', '当前位置（误差在 20 m 以内）', '找到 1 个地点', '找到 3 个地点'],
  ]);
});

test('English for a language we do not know, and the words of the app in place of ours', () => {
  expect(wordsOf('fr', undefined).zoomIn).toBe('Zoom in');
  const own = wordsOf('ja', { here: 'あなたの車', errors: { webgl: '見られません' } });
  expect([own.here, own.errors.webgl, own.errors.engine]).toEqual([
    'あなたの車',
    '見られません',
    '地図を読み込めませんでした。',
  ]);
});

test('distances', () => {
  expect([0, 349.6, 1234, 12_345].map((meters) => distanceOf(meters, 'en'))).toEqual([
    '1 m',
    '350 m',
    '1.2 km',
    '12 km',
  ]);
  expect(distanceOf(5, 'not a locale')).toBe('5 m');
});
