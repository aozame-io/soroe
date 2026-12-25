/**
 * The emoji picker of Soroe UI keeps its promises for every emoji, every size of the picker and
 * every list of the ones used lately.
 *
 *   ArrowDown in a picker 7 wide       → the emoji 7 further, or the last row's nearest
 *   choose 👍 with [🎉, 👍]             → [🎉, 👍]: nothing moves under the pointer
 *   search the name of an emoji        → that emoji first
 *   👍 in a skin tone, tone taken off  → 👍
 *
 * The expected answers are plain arithmetic on a grid and on lists; the names come from the data.
 *
 * Not covered: rows of unequal height (the emoji are all one size), and what a device draws.
 */
import { expect } from 'bun:test';

import { constantFrom, integer, record, uniqueArray, type Arbitrary } from 'fast-check';

import { emojiMove } from '../../../packages/ui/jsx/lib/emojiKeys';
import {
  ALL_DRAWN,
  bareEmoji,
  inTone,
  recentWith,
  searchEmoji,
  type EmojiTone,
} from '../../../packages/ui/jsx/lib/emojiList';
import { loadEmoji } from '../../../packages/ui/jsx/lib/emojiLoad';
import { oracle } from '../oracle';

const AUTHORITY =
  'docs/ui/components/emoji.md ("Keyboard", "Recently used", "Search", "Skin tones")';
const sets = { en: await loadEmoji('en'), ja: await loadEmoji('ja'), zh: await loadEmoji('zh') };

type Grid = { count: number; columns: number; at: number; key: string; isRtl: boolean };
const grids: Arbitrary<Grid> = record({
  count: integer({ min: 1, max: 60 }),
  columns: integer({ min: 1, max: 12 }),
  at: integer({ min: 0, max: 59 }),
  key: constantFrom('ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'),
  isRtl: constantFrom(false, true),
}).map((grid) => Object.assign(grid, { at: grid.at % grid.count }));

/** Where a key leads in rows of `columns` that fill from the start, by counting. */
function expectedMove({ count, columns, at, key, isRtl }: Grid): number | undefined {
  const row = Math.floor(at / columns);
  const lastOf = (r: number): number => Math.min((r + 1) * columns, count) - 1;
  const step = (key === 'ArrowRight') === !isRtl ? 1 : -1;
  if (key === 'ArrowLeft' || key === 'ArrowRight')
    return at + step < 0 || at + step >= count ? undefined : at + step;
  if (key === 'Home') return row * columns;
  if (key === 'End') return lastOf(row);
  if (key === 'ArrowUp') return row === 0 ? undefined : at - columns;
  return lastOf(row) === count - 1 ? undefined : Math.min(at + columns, count - 1);
}

oracle<Grid>({
  law: 'For every size of the picker, the arrow keys, Home and End move as in a grid that wraps',
  authority: AUTHORITY,
  inputs: grids,
  edges: [
    { count: 1, columns: 8, at: 0, key: 'ArrowDown', isRtl: false },
    { count: 10, columns: 4, at: 7, key: 'ArrowDown', isRtl: false },
    { count: 10, columns: 4, at: 9, key: 'ArrowUp', isRtl: true },
    { count: 8, columns: 4, at: 3, key: 'ArrowRight', isRtl: true },
    { count: 5, columns: 1, at: 2, key: 'End', isRtl: false },
  ],
  check: (grid) => {
    const { count, columns, at, key, isRtl } = grid;
    // In a page from right to left, the first of a row is at the right
    const spot = (i: number): { left: number; top: number } => {
      const column = i % columns;
      return {
        left: (isRtl ? columns - 1 - column : column) * 36.5,
        top: Math.floor(i / columns) * 36.5,
      };
    };
    expect(emojiMove(key, at, count, spot, isRtl)).toBe(expectedMove(grid));
    return Promise.resolve();
  },
});

const SOME = ['😀', '👍', '👍🏽', '🎉', '🐱', '❤️', '🧑‍🤝‍🧑', '🧑🏿‍🤝‍🧑🏿', '🇯🇵', '☝️', '☝🏻'];
type Recent = { recent: string[]; emoji: string; max: number };
const recents: Arbitrary<Recent> = record({
  recent: uniqueArray(constantFrom(...SOME), { maxLength: 8, selector: bareEmoji }),
  emoji: constantFrom(...SOME),
  max: integer({ min: 1, max: 8 }),
}).map((own) => Object.assign(own, { recent: own.recent.slice(0, own.max) }));

oracle<Recent>({
  law: 'For every list of the emoji used lately, a choice puts a new emoji first and moves no other',
  authority: AUTHORITY,
  inputs: recents,
  edges: [
    { recent: [], emoji: '👍', max: 1 },
    { recent: ['👍'], emoji: '👍🏽', max: 3 },
    { recent: ['🎉', '👍', '🐱'], emoji: '😀', max: 3 },
    { recent: ['☝🏻'], emoji: '☝️', max: 2 },
  ],
  check: ({ recent, emoji, max }) => {
    const isKnown = recent.map(bareEmoji).includes(bareEmoji(emoji));
    const expected = isKnown ? recent : [emoji, ...recent].slice(0, max);
    expect(recentWith(recent, emoji, max)).toEqual(expected);
    return Promise.resolve();
  },
});

type Named = { language: keyof typeof sets; at: number; tone: EmojiTone };
const named: Arbitrary<Named> = record({
  language: constantFrom('en', 'ja', 'zh'),
  at: integer({ min: 0, max: sets.en.all.length - 1 }),
  tone: constantFrom<EmojiTone[]>(0, 1, 2, 3, 4, 5),
});
const indexOf = (emoji: string): number => sets.en.all.findIndex((item) => item.emoji === emoji);

oracle<Named>({
  law: 'For every emoji, its name finds it first, and a skin tone changes nothing but the tone',
  authority: AUTHORITY,
  inputs: named,
  edges: [
    { language: 'en', at: 0, tone: 0 },
    { language: 'ja', at: indexOf('👍'), tone: 3 },
    { language: 'zh', at: indexOf('🧑‍🤝‍🧑'), tone: 5 },
    { language: 'en', at: indexOf('☝️'), tone: 1 },
    { language: 'ja', at: sets.en.all.length - 1, tone: 5 },
    { language: 'en', at: indexOf('🇯🇵'), tone: 2 },
  ],
  check: ({ language, at, tone }) => {
    const { all, probed } = sets[language];
    const item = all[at];
    if (item === undefined) throw new Error('no such emoji');
    const sameName = all.filter((other) => other.name === item.name);
    expect(searchEmoji(all, item.name).slice(0, sameName.length)).toEqual(sameName);
    const toned = inTone(item, tone, ALL_DRAWN, probed);
    expect(bareEmoji(toned)).toBe(bareEmoji(item.emoji));
    expect(toned === item.emoji).toBe(tone === 0 || item.toned === undefined);
    return Promise.resolve();
  },
});
