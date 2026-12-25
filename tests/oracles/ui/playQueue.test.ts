/**
 * The order that the tracks of a player play in (packages/ui/jsx/lib/playQueue.ts).
 *
 *   tracks a b c d, shuffle on while b plays   → b first, then a c d in some order, each once
 *   shuffle off again                          → a b c d, and b goes on playing
 *   repeat all, pressing next 4 times          → every track once, and b again
 *   play d next                                → d right after b, once
 *
 * Whatever the tracks are, which of them cannot be played, which one plays and whatever the random
 * numbers are: the order holds exactly the tracks that can be played, each once; turning shuffle on
 * or off never changes the track that plays; with shuffle off the order is that of the list; and
 * with repeat on, pressing next as many times as there are tracks visits each once and comes back.
 *
 * Not covered: the element that plays the sound (tests/ui/media/uiPlayer.test.ts).
 */
import { expect } from 'bun:test';

import {
  array,
  boolean,
  constantFrom,
  double,
  integer,
  record,
  uniqueArray,
  type Arbitrary,
} from 'fast-check';

import {
  nextIn,
  previousIn,
  queuedNext,
  startQueue,
  upcomingIn,
  withShuffle,
  type Repeat,
  type Track,
} from '../../../packages/ui/jsx/lib/playQueue';
import { oracle } from '../oracle';

type Asked = {
  /** The tracks: the id, and whether it can be played. */
  tracks: { id: string; disabled: boolean }[];
  /** Which one plays, counted through the list and around it. Below zero: none. */
  at: number;
  shuffle: boolean;
  repeat: Repeat;
  /** The random numbers, used one after the other and then again from the first. */
  numbers: number[];
  /** Which one is put next, counted as `at` is. */
  queued: number;
};

const asked: Arbitrary<Asked> = record({
  tracks: uniqueArray(
    record({ id: constantFrom('a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'), disabled: boolean() }),
    { selector: (track) => track.id, maxLength: 8 },
  ),
  at: integer({ min: -1, max: 9 }),
  shuffle: boolean(),
  repeat: constantFrom<Repeat>('off', 'all', 'one'),
  numbers: array(double({ min: 0, max: 1, noNaN: true }), { minLength: 1, maxLength: 9 }),
  queued: integer({ min: 0, max: 9 }),
});

const track = (id: string, disabled = false) => ({ id, disabled });

oracle<Asked>({
  law: 'for every list of tracks, shuffle and repeat, the order holds each track that can be played once, shuffle keeps the track that plays, and next with repeat comes around',
  authority:
    'docs/ui/components/music.md ("Shuffle and repeat") and the comments on the functions of packages/ui/jsx/lib/playQueue.ts',
  inputs: asked,
  edges: [
    { tracks: [], at: 0, shuffle: true, repeat: 'all', numbers: [0], queued: 0 },
    { tracks: [track('a')], at: 0, shuffle: true, repeat: 'one', numbers: [1], queued: 0 },
    { tracks: [track('a', true)], at: 0, shuffle: false, repeat: 'all', numbers: [0], queued: 0 },
    {
      tracks: [track('a'), track('b'), track('c')],
      at: 2,
      shuffle: true,
      repeat: 'off',
      // 1 is not a number Math.random gives, and must not put a track out of the list
      numbers: [1, 1, 1],
      queued: 0,
    },
    {
      tracks: [track('a'), track('b', true), track('c'), track('d')],
      at: -1,
      shuffle: true,
      repeat: 'all',
      numbers: [0.99, 0, 0.5],
      queued: 3,
    },
  ],
  check: async (input) => {
    await Promise.resolve();
    const tracks: Track[] = input.tracks.map(({ id, disabled }) => ({ id, title: id, disabled }));
    const can = input.tracks.filter((one) => !one.disabled).map((one) => one.id);
    const current = input.at < 0 || can.length === 0 ? undefined : can[input.at % can.length];
    let used = 0;
    const random = (): number => {
      used += 1;
      return input.numbers[used % input.numbers.length] ?? 0;
    };
    const queue = startQueue(tracks, {
      ...(current === undefined ? {} : { current }),
      shuffle: input.shuffle,
      repeat: input.repeat,
      random,
    });

    // Each track that can be played, once
    expect([...queue.order].toSorted()).toEqual(can.toSorted());
    expect(queue.current).toBe(current);
    if (!input.shuffle) expect(queue.order).toEqual(can);
    if (input.shuffle && current !== undefined) expect(queue.order[0]).toBe(current);

    // Shuffle on and off: the same tracks, the same one playing, and off is the order of the list
    const on = withShuffle(queue, tracks, true, random);
    const off = withShuffle(on, tracks, false, random);
    expect([...on.order].toSorted()).toEqual(can.toSorted());
    expect([on.current, off.current]).toEqual([current, current]);
    expect(off.order).toEqual(can);

    // What is still to come and what is behind never hold the track that plays
    if (current !== undefined) expect(upcomingIn(queue)).not.toContain(current);

    // With repeat, next goes through all of them and comes back; without, it ends
    const walked = input.repeat === 'off' ? ('off' as const) : ('all' as const);
    const seen: string[] = [];
    let at = current;
    // oxlint-disable-next-line no-restricted-syntax -- walks from track to track until there is no next one
    for (const _ of can) {
      const next = nextIn({ ...queue, repeat: walked, current: at }, true);
      if (next === undefined) break;
      seen.push(next);
      at = next;
    }
    const walk = { ...queue, repeat: walked, current: at };
    if (input.repeat === 'off') {
      expect(seen).toEqual([...upcomingIn(queue)]);
      expect(nextIn(walk, true)).toBeUndefined();
    } else {
      expect(seen.toSorted()).toEqual(can.toSorted());
      if (current !== undefined) expect(seen.at(-1)).toBe(current);
    }

    // A track that ends by itself with repeat one plays again
    if (current !== undefined) expect(nextIn({ ...queue, repeat: 'one' }, false)).toBe(current);

    // Next and then previous is where it was
    const after = nextIn(queue, true);
    if (current !== undefined && after !== undefined && can.length > 1)
      expect(previousIn({ ...queue, current: after })).toBe(current);

    // Put next: right after the one that plays, and still each track once
    if (can.length > 0) {
      const id = can[input.queued % can.length] ?? '';
      const put = queuedNext(queue, id);
      expect([...put.order].toSorted()).toEqual(can.toSorted());
      if (id !== current) expect(upcomingIn(put)[0]).toBe(id);
    }
  },
});
