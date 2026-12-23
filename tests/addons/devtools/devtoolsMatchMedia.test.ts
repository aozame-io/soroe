/** The `matchMedia` of the devtools addon: it answers and tells its listeners as a real one does. */
import { beforeEach, describe, expect, test } from 'bun:test';

import {
  emulatedMatchMedia,
  type EmulatedMatchMedia,
} from '../../../src/addons/devtools/matchMedia';
import { setupDom } from '../../dom';

setupDom();

const DARK = '(prefers-color-scheme: dark)';
const ON = '(min-width: 0px)';
const WIDE = '(min-width: 600px)';

/** The browser's own lists: `matching` queries match, and those listened to are counted. */
let matching: Set<string>;
let sources: Map<string, Set<() => void>>;
let emulated: Record<string, string>;
let media: EmulatedMatchMedia;
let seen: boolean[];
const note = (e: Event): void => {
  seen.push((e as MediaQueryListEvent).matches);
};
const listening = (query: string): number => sources.get(query)?.size ?? 0;
/** The window changed: the browser's own list fires. */
function windowNow(query: string, matches: boolean): void {
  if (matches) matching.add(query);
  else matching.delete(query);
  for (const fn of sources.get(query) ?? []) fn();
}

beforeEach(() => {
  matching = new Set([ON]);
  sources = new Map();
  emulated = {};
  seen = [];
  const real = (query: string): MediaQueryList => {
    const own = sources.get(query) ?? new Set();
    sources.set(query, own);
    return {
      media: query,
      get matches() {
        return matching.has(query);
      },
      addEventListener: (_: string, fn: () => void) => own.add(fn),
      removeEventListener: (_: string, fn: () => void) => own.delete(fn),
    } as unknown as MediaQueryList;
  };
  media = emulatedMatchMedia(real, (query) => emulated[query] ?? query);
});

describe('listeners', () => {
  test('are told when the emulated answer changes, and only then', () => {
    const list = media.matchMedia(DARK);
    list.addEventListener('change', note);
    media.update();
    expect(seen).toEqual([]);
    emulated = { [DARK]: ON };
    media.update();
    media.update();
    expect(seen).toEqual([true]);
    emulated = {};
    media.update();
    expect(seen).toEqual([true, false]);
  });

  test('that come while it already matches are not told so', () => {
    emulated = { [DARK]: ON };
    media.matchMedia(DARK).addEventListener('change', note);
    media.update();
    expect(seen).toEqual([]);
  });

  test('still hear of the window itself', () => {
    const list = media.matchMedia(WIDE);
    list.addEventListener('change', note);
    windowNow(WIDE, true);
    windowNow(WIDE, false);
    expect(seen).toEqual([true, false]);
    // Under emulation, the query as emulated is followed in place of its own
    emulated = { [WIDE]: ON };
    media.update();
    expect(seen).toEqual([true, false, true]);
    expect([listening(WIDE), listening(ON)]).toEqual([0, 1]);
  });

  test('that are removed hear nothing, and nothing is left listening', () => {
    const list = media.matchMedia(DARK);
    list.addEventListener('change', note);
    expect(listening(DARK)).toBe(1);
    list.removeEventListener('change', note);
    expect(listening(DARK)).toBe(0);
    emulated = { [DARK]: ON };
    media.update();
    expect(seen).toEqual([]);
  });

  test('one of two removed: the other goes on', () => {
    const other: string[] = [];
    const list = media.matchMedia(DARK);
    list.addEventListener('change', note);
    list.addEventListener('change', () => {
      other.push('told');
    });
    list.removeEventListener('change', note);
    emulated = { [DARK]: ON };
    media.update();
    expect([seen, other]).toEqual([[], ['told']]);
  });

  test('onchange: reads back, is told, and can be taken off', () => {
    const list = media.matchMedia(DARK);
    expect(list.onchange).toBeNull();
    // oxlint-disable-next-line unicorn/prefer-add-event-listener -- onchange そのものを試す
    list.onchange = note;
    expect(list.onchange).toBe(note);
    emulated = { [DARK]: ON };
    media.update();
    expect(seen).toEqual([true]);
    // oxlint-disable-next-line unicorn/prefer-add-event-listener -- onchange そのものを試す
    list.onchange = null;
    emulated = {};
    media.update();
    expect(seen).toEqual([true]);
    expect([listening(DARK), listening(ON)]).toEqual([0, 0]);
  });

  test('the old addListener and removeListener work too', () => {
    const list = media.matchMedia(DARK);
    // oxlint-disable-next-line typescript/no-deprecated -- 古いライブラリが使う
    list.addListener(note);
    emulated = { [DARK]: ON };
    media.update();
    // oxlint-disable-next-line typescript/no-deprecated -- 古いライブラリが使う
    list.removeListener(note);
    emulated = {};
    media.update();
    expect(seen).toEqual([true]);
  });
});

test('a list without listeners answers when asked, and holds on to nothing', () => {
  const list = media.matchMedia(DARK);
  expect(list.media).toBe(DARK);
  expect(list.matches).toBe(false);
  emulated = { [DARK]: ON };
  expect(list.matches).toBe(true);
  media.update();
  expect([listening(DARK), listening(ON)]).toEqual([0, 0]);
});
