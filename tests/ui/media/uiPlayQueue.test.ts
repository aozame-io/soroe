/** The order that the tracks of a player play in: examples of what tests/oracles/ui/playQueue.test.ts promises. */
import { describe, expect, test } from 'bun:test';

import {
  nextIn,
  previousIn,
  queuedNext,
  repeatAfter,
  startQueue,
  upcomingIn,
  withShuffle,
  type Track,
} from '../../../packages/ui/jsx/lib/playQueue';

const tracks: Track[] = ['a', 'b', 'c', 'd'].map((id) => ({ id, title: id }));
/** Always the first of what is left to choose from. */
const first = (): number => 0;
/** Always the last. */
const last = (): number => 0.999;

describe('the queue of a player', () => {
  test('starts in the order of the list, without the tracks that cannot be played', () => {
    const queue = startQueue([...tracks, { id: 'e', title: 'e', disabled: true }], {
      current: 'b',
    });
    expect(queue).toEqual({
      order: ['a', 'b', 'c', 'd'],
      current: 'b',
      shuffle: false,
      repeat: 'off',
    });
    expect(startQueue(tracks, { current: 'nowhere' }).current).toBeUndefined();
    expect(startQueue(tracks).order).toEqual(['a', 'b', 'c', 'd']);
  });
  test('with shuffle, the track that plays is first and the others are mixed by the numbers', () => {
    // Fisher and Yates from the end: with 0 each place takes the first one, so the rest turns by one
    expect(startQueue(tracks, { current: 'b', shuffle: true, random: first }).order).toEqual([
      'b',
      'c',
      'd',
      'a',
    ]);
    // With the last one every place keeps what it has
    expect(startQueue(tracks, { current: 'b', shuffle: true, random: last }).order).toEqual([
      'b',
      'a',
      'c',
      'd',
    ]);
    // Nothing plays yet: all of them are mixed
    expect(startQueue(tracks, { shuffle: true, random: first }).order).toEqual([
      'b',
      'c',
      'd',
      'a',
    ]);
  });
  test('shuffle that is turned off gives the order of the list back', () => {
    const on = withShuffle(startQueue(tracks, { current: 'c' }), tracks, true, first);
    expect(on.order).toEqual(['c', 'b', 'd', 'a']);
    expect(on.shuffle).toBe(true);
    const off = withShuffle(on, tracks, false);
    expect(off).toEqual({
      order: ['a', 'b', 'c', 'd'],
      current: 'c',
      shuffle: false,
      repeat: 'off',
    });
  });
  test('next ends at the last track, or goes around when it repeats', () => {
    const queue = startQueue(tracks, { current: 'd' });
    expect(nextIn(queue, true)).toBeUndefined();
    expect(nextIn({ ...queue, repeat: 'all' }, true)).toBe('a');
    expect(nextIn({ ...queue, repeat: 'one' }, true)).toBe('a');
    expect(nextIn({ ...queue, repeat: 'one' }, false)).toBe('d');
    expect(nextIn({ ...queue, current: 'b' }, false)).toBe('c');
    // Nothing plays: the first one
    expect(nextIn({ ...queue, current: undefined }, true)).toBe('a');
    expect(nextIn({ ...queue, current: undefined, repeat: 'one' }, false)).toBe('a');
  });
  test('previous ends at the first track, or goes around when it repeats', () => {
    const queue = startQueue(tracks, { current: 'a' });
    expect(previousIn(queue)).toBeUndefined();
    expect(previousIn({ ...queue, repeat: 'all' })).toBe('d');
    expect(previousIn({ ...queue, current: 'c' })).toBe('b');
    expect(previousIn({ ...queue, current: undefined })).toBeUndefined();
  });
  test('what is still to come follows the track that plays', () => {
    expect(upcomingIn(startQueue(tracks, { current: 'b' }))).toEqual(['c', 'd']);
    expect(upcomingIn(startQueue(tracks))).toEqual(['a', 'b', 'c', 'd']);
  });
  test('a track is put right after the one that plays, once', () => {
    const queue = startQueue(tracks, { current: 'b' });
    expect(queuedNext(queue, 'd').order).toEqual(['a', 'b', 'd', 'c']);
    expect(queuedNext(queue, 'a').order).toEqual(['b', 'a', 'c', 'd']);
    // The one that plays stays where it is
    expect(queuedNext(queue, 'b')).toBe(queue);
    // Nothing plays: it is the first
    expect(queuedNext(startQueue(tracks), 'c').order).toEqual(['c', 'a', 'b', 'd']);
  });
  test('the button for repeat goes through off, all and one', () => {
    expect(['off', 'all', 'one'].map((mode) => repeatAfter(mode as 'off'))).toEqual([
      'all',
      'one',
      'off',
    ]);
  });
});
