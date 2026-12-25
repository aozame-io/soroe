/** The data of the emoji picker: what is read from it, the search, the skin tones, and what a device draws. */
import { describe, expect, test } from 'bun:test';

import { GROUPS, PROBES, VERSIONS } from '../../../packages/ui/jsx/lib/emojiData/list';
import { emojiDrawn } from '../../../packages/ui/jsx/lib/emojiDrawn';
import { emojiMove, type Spot } from '../../../packages/ui/jsx/lib/emojiKeys';
import {
  ALL_DRAWN,
  bareEmoji,
  drawnOnly,
  EMOJI_GROUPS,
  emojiOf,
  handIn,
  inTone,
  recentWith,
  searchEmoji,
  type Emoji,
} from '../../../packages/ui/jsx/lib/emojiList';
import { emojiLanguage, loadEmoji } from '../../../packages/ui/jsx/lib/emojiLoad';
import { fold } from '../../../packages/ui/jsx/lib/namedSearch';

const { all: en, probed } = await loadEmoji('en');
const { all: ja } = await loadEmoji('ja');
const { all: zh } = await loadEmoji('zh');
const find = (all: readonly Emoji[], emoji: string): Emoji => {
  const found = all.find((item) => item.emoji === emoji);
  if (found === undefined) throw new Error(`no ${emoji}`);
  return found;
};
const emojiIn = (items: readonly Emoji[]): string[] => items.map((item) => item.emoji);

describe('the list of emoji', () => {
  test('has every group of Unicode in its order, and each emoji once', () => {
    expect(Object.keys(GROUPS)).toEqual([...EMOJI_GROUPS]);
    expect(en.length).toBeGreaterThan(1900);
    expect(new Set(emojiIn(en)).size).toBe(en.length);
    expect([en[0]?.emoji, en[0]?.group, en.at(-1)?.group]).toEqual(['😀', 'smileys', 'flags']);
  });

  test('every emoji has a name in each language, and no skin tone of its own', () => {
    [en, ja, zh].forEach((all) => {
      expect(all.length).toBe(en.length);
      expect(all.filter((item) => item.name === '')).toEqual([]);
      expect(all.filter((item) => /[\u{1F3FB}-\u{1F3FF}]/u.test(item.emoji))).toEqual([]);
    });
    expect([find(en, '🐱').name, find(ja, '🐱').name, find(zh, '🐱').name]).toEqual([
      'cat face',
      'ネコの顔',
      '猫脸',
    ]);
    expect(find(ja, '🇯🇵').name).toBe('旗: 日本');
  });

  test('a language other than English is searched in English too', () => {
    ['ねこの顔', 'cat face', '猫'].forEach((word) => {
      expect(find(ja, '🐱').words).toContain(word);
    });
    expect(find(en, '🐱').words).not.toContain('猫');
  });

  test('the version of an emoji is one of the letters, and the tried ones are the late ones', () => {
    const letters = VERSIONS.split(' ').map((_, i) => String.fromCodePoint(97 + i));
    expect(en.filter((item) => !letters.includes(item.version))).toEqual([]);
    expect(find(en, '😀').version).toBe(letters[VERSIONS.split(' ').indexOf('1.0')] ?? '');
    expect(probed).toBe(
      PROBES.split(' ')
        .map((probe) => probe.charAt(0))
        .join(''),
    );
    expect(probed).not.toContain(find(en, '😀').version);
    expect(probed).toContain(find(en, '🥰').version);
  });

  test('the language of the names follows the locale, and is English for any other', () => {
    expect(['ja', 'ja-JP', 'zh-Hans-CN', 'zh_TW', 'en-GB', 'fr', ''].map(emojiLanguage)).toEqual([
      'ja',
      'ja',
      'zh',
      'zh',
      'en',
      'en',
      'en',
    ]);
  });

  test('the same language is loaded once', () => {
    expect(loadEmoji('ja')).toBe(loadEmoji('ja'));
  });
});

describe('skin tones', () => {
  test('an emoji that takes one gets it where Unicode puts it', () => {
    const toned = (emoji: string, tone: 0 | 3 | 5): string =>
      inTone(find(en, emoji), tone, ALL_DRAWN, probed);
    expect(toned('👍', 3)).toBe('👍🏽');
    expect(toned('👍', 0)).toBe('👍');
    // The sign that asks for the picture gives way to the tone
    expect([toned('☝️', 0), toned('☝️', 5)]).toEqual(['\u{261D}\u{FE0F}', '\u{261D}\u{1F3FF}']);
    // Both people of a joined emoji
    expect(toned('🧑‍🤝‍🧑', 3)).toBe('🧑🏽‍🤝‍🧑🏽');
    expect(toned('🏃‍♀️', 5)).toBe('🏃🏿‍♀️');
    expect(toned('😀', 5)).toBe('😀');
  });

  test('tones that the device does not draw are left off', () => {
    const shake = find(en, '🤝');
    const without = {
      versions: new Set(probed.replace(shake.toned?.version ?? '', '')),
      flags: true,
    };
    expect(inTone(shake, 3, without, probed)).toBe('🤝');
    expect(inTone(find(en, '👍'), 3, without, probed)).toBe('👍🏽');
  });

  test('the hand of the buttons, and an emoji without its tone', () => {
    expect([handIn(0), handIn(1), handIn(5)]).toEqual(['✋', '✋🏻', '✋🏿']);
    expect(bareEmoji('👍🏽')).toBe('👍');
    expect(bareEmoji('\u{261D}\u{FE0F}')).toBe('\u{261D}');
  });
});

describe('the search', () => {
  test('folds capitals, wide letters and katakana', () => {
    expect([fold('Cat'), fold('ＣＡＴ'), fold('スマイル'), fold('ｽﾏｲﾙ')]).toEqual([
      'cat',
      'cat',
      'すまいる',
      'すまいる',
    ]);
  });

  test('the emoji of that name comes first, then names that start so, then search words', () => {
    const found = emojiIn(searchEmoji(en, 'Cat'));
    expect(found[0]).toBe('🐈');
    expect(found.indexOf('🐱')).toBeLessThan(found.indexOf('😺'));
    expect(found).toContain('😺');
    expect(emojiIn(searchEmoji(en, 'cat face'))[0]).toBe('🐱');
  });

  test('every word has to fit, in any order', () => {
    const found = searchEmoji(en, 'face cat');
    expect(found.length).toBeGreaterThan(3);
    expect(found.every((item) => item.words.some((word) => word.includes('cat')))).toBe(true);
    expect(emojiIn(found)).not.toContain('🐈');
    expect(searchEmoji(en, 'zzzz')).toEqual([]);
    expect(searchEmoji(en, '   ')).toEqual([]);
  });

  test('Japanese and Chinese find by their own words, hiragana finds katakana', () => {
    expect(emojiIn(searchEmoji(ja, 'すまいる'))).toContain('😀');
    expect(emojiIn(searchEmoji(ja, 'ねこ'))).toContain('🐱');
    expect(emojiIn(searchEmoji(ja, 'smile'))).toContain('😀');
    expect(emojiIn(searchEmoji(zh, '猫'))).toContain('🐱');
  });

  test('an emoji that is pasted finds itself, in any skin tone', () => {
    expect(emojiIn(searchEmoji(en, '👍🏽'))).toEqual(['👍']);
    expect(emojiIn(searchEmoji(en, ' 🐱 '))).toEqual(['🐱']);
  });
});

describe('the ones used lately', () => {
  test('a new one comes first, one that is there keeps its place, and the oldest goes', () => {
    expect(recentWith(['🎉', '👍'], '🐱', 3)).toEqual(['🐱', '🎉', '👍']);
    expect(recentWith(['🎉', '👍'], '👍🏽', 3)).toEqual(['🎉', '👍']);
    expect(recentWith(['🎉', '👍', '🍣'], '🐱', 3)).toEqual(['🐱', '🎉', '👍']);
  });

  test('the list of the app is shown in its order, without what is unknown or twice', () => {
    expect(emojiIn(emojiOf(en, ['🎉', 'x', '👍🏿', '👍', '🐱']))).toEqual(['🎉', '👍', '🐱']);
  });
});

/** A canvas that draws the emoji it knows as pictures, and the rest as boxes in the color of the text. */
function pen(known: string[], joined: string[] = known, colors = true) {
  let ink: number[] = [];
  return {
    fillStyle: '' as string | object,
    font: '',
    textBaseline: '',
    clearRect: () => {
      ink = [];
    },
    fillText(text: string) {
      const shade = this.fillStyle === '#000' ? 0 : 255;
      ink = known.includes(text) && colors ? [200, 150, 0, 255] : [shade, shade, shade, 255];
    },
    getImageData: () => ({ data: ink }),
    measureText: (text: string) => ({
      width: joined.includes(text) ? 20 : 20 * (text.includes('\u{200D}') || text === '🇯🇵' ? 2 : 1),
    }),
  };
}
const probes = PROBES.split(' ');
const single = probes.filter((probe) => !probe.includes('\u{200D}'));

describe('what a device draws', () => {
  test('a version is drawn when its emoji is a picture, or is joined to one', () => {
    const old = single.slice(0, 2).map((probe) => probe.slice(1));
    const joinedOnes = probes.filter((probe) => probe.includes('\u{200D}')).map((p) => p.slice(1));
    const drawn = emojiDrawn(PROBES, pen(['😀', ...old], [joinedOnes[0] ?? '']));
    expect([...(drawn.versions ?? [])].toSorted()).toEqual(
      [...single.slice(0, 2), probes.find((probe) => probe.includes('\u{200D}')) ?? '']
        .map((probe) => probe.charAt(0))
        .toSorted(),
    );
    expect(drawn.flags).toBe(false);
  });

  test('flags are drawn when the two letters of one are as wide as one', () => {
    const flag = pen(['😀']);
    flag.measureText = () => ({ width: 20 });
    expect(emojiDrawn(PROBES, flag).flags).toBe(true);
  });

  test('nothing is hidden where it cannot be found out', () => {
    expect(emojiDrawn(PROBES, null)).toBe(ALL_DRAWN);
    expect(emojiDrawn(PROBES, undefined)).toBe(ALL_DRAWN);
    // No emoji font at all: even the oldest face is a box
    expect(emojiDrawn(PROBES, pen([], [], false))).toBe(ALL_DRAWN);
    const broken = pen(['😀']);
    broken.getImageData = () => {
      throw new Error('blocked');
    };
    expect(emojiDrawn(PROBES, broken)).toBe(ALL_DRAWN);
  });

  test('only what is drawn is shown: old emoji always, late ones and flags by the device', () => {
    const late = find(en, '🥰');
    const none = { versions: new Set<string>(), flags: false };
    const shown = drawnOnly(en, none, probed);
    expect(emojiIn(shown)).toContain('😀');
    expect(emojiIn(shown)).not.toContain('🥰');
    expect(shown.some((item) => item.group === 'flags')).toBe(false);
    const some = emojiIn(drawnOnly(en, { versions: new Set(late.version), flags: true }, probed));
    expect([some.includes('🥰'), some.includes('🇯🇵')]).toEqual([true, true]);
    expect(drawnOnly(en, ALL_DRAWN, probed).length).toBe(en.length);
  });
});

describe('the arrow keys in the emoji', () => {
  // Three rows: four, four, two
  const spots: Spot[] = Array.from({ length: 10 }, (_, i) => ({
    left: (i % 4) * 36,
    top: Math.floor(i / 4) * 36,
  }));
  const move = (key: string, at: number, isRtl = false): number | undefined =>
    emojiMove(key, at, spots.length, (i) => spots[i] ?? { left: 0, top: 0 }, isRtl);

  test('left and right go through the rows, and stop at the ends', () => {
    expect([move('ArrowRight', 3), move('ArrowLeft', 4), move('ArrowLeft', 0)]).toEqual([
      4,
      3,
      undefined,
    ]);
    expect(move('ArrowRight', 9)).toBeUndefined();
    expect([move('ArrowLeft', 3, true), move('ArrowRight', 3, true)]).toEqual([4, 2]);
  });

  test('up and down keep the column, and take the nearest in a short row', () => {
    expect([move('ArrowDown', 1), move('ArrowUp', 5), move('ArrowDown', 7)]).toEqual([5, 1, 9]);
    expect([move('ArrowUp', 2), move('ArrowDown', 8)]).toEqual([undefined, undefined]);
  });

  test('Home and End go to the ends of the row, and other keys nowhere', () => {
    expect([move('Home', 6), move('End', 5), move('End', 8), move('Enter', 1)]).toEqual([
      4,
      7,
      9,
      undefined,
    ]);
  });
});
