/** Where the comments are in a file that changed since they were written. */
import { expect, test } from 'bun:test';

import { locateAll, type LocatedAll, type PdfPlace } from '../src/commentPlaces';

const threadOf = (place: PdfPlace, id = 'one') => ({ id, place });
const fileOf = (pages: readonly string[], broken: readonly number[] = []) => {
  const read: number[] = [];
  return {
    read,
    pages: pages.length,
    text: (page: number) => {
      read.push(page);
      return broken.includes(page)
        ? Promise.reject(new Error('damaged'))
        : Promise.resolve(pages[page - 1] ?? '');
    },
  };
};
async function located(threads: ReturnType<typeof threadOf>[], file: ReturnType<typeof fileOf>) {
  const told: LocatedAll[] = [];
  await locateAll(
    threads,
    file,
    (all) => {
      told.push(all);
    },
    () => false,
  );
  return { told, last: told.at(-1) };
}
const WORDS = 'the numbers of the third quarter';
const quote = { text: WORDS };

test('words on their own page: no other page is read', async () => {
  const file = fileOf(['a', `1234 ${WORDS}`, 'c']);
  const { told, last } = await located([threadOf({ page: 2, quote })], file);
  expect(last?.get('one')).toEqual({ page: 2, down: 5 / (5 + WORDS.length) });
  expect(told).toHaveLength(1);
  expect(file.read).toEqual([2]);
});

test('words on several other pages: the nearest one counts', async () => {
  const file = fileOf([WORDS, 'b', 'c', 'd', WORDS, 'f']);
  const near = [threadOf({ page: 4, quote }, 'late'), threadOf({ page: 2, quote }, 'early')];
  const { last } = await located(near, file);
  expect(last?.get('late')).toEqual({ page: 5, down: 0 });
  expect(last?.get('early')).toEqual({ page: 1, down: 0 });
});

test('a page that cannot be read says nothing about its comments: they stay on it', async () => {
  const { last } = await located([threadOf({ page: 1, quote })], fileOf(['a', 'b'], [1]));
  expect(last?.get('one')).toEqual({ page: 1, down: 0 });
});

test('those that are found at once are told before the whole file is read', async () => {
  const threads = [threadOf({ page: 1, y: 0.5 }, 'point'), threadOf({ page: 7, quote }, 'gone')];
  const { told } = await located(threads, fileOf(['a', 'b']));
  expect([...(told[0] ?? [])]).toEqual([['point', { page: 1, down: 0.5 }]]);
  expect(told[1]?.get('gone')).toBe('lost');
});

test('nothing is told once another file is there', async () => {
  let isStale = false;
  const told: LocatedAll[] = [];
  const looking = locateAll(
    [threadOf({ page: 1, quote })],
    fileOf(['a', 'b']),
    (all) => {
      told.push(all);
    },
    () => isStale,
  );
  isStale = true;
  await looking;
  expect(told).toEqual([]);
});
