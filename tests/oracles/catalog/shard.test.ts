/**
 * `soroe test --shard <part>/<parts>` on several machines tests what one `soroe test` tests.
 *
 *   --shard 1/3, 2/3, 3/3  → every story of the whole run is in exactly one part
 *   the skipped (`!test`)  → counted in exactly one part too, so the sums are those of the whole run
 *   10 stories in 3 parts  → 4, 3 and 3: no part has two more than another
 *   inside a part          → the stories keep the order of the catalog
 *
 * The expected run is the list the test made itself (which stories have the `test` tag); only the
 * split is asked of the code. Not covered: which story goes to which part, which nothing promises.
 */
import { expect } from 'bun:test';

import { array, boolean, constantFrom, integer, option, record } from 'fast-check';

import { selectStories } from '../../../src/server/runner/runner';
import type { IndexEntry } from '../../../src/shared/types';
import { oracle } from '../oracle';

type Input = { tested: boolean[]; parts: number; filter: string | undefined };

/** Story `i` of the catalog: every third one is in the group "b", the others in "a". */
const entry = (i: number, tested: boolean): IndexEntry => ({
  id: `${i % 3 === 0 ? 'b' : 'a'}--s${String(i)}`,
  title: i % 3 === 0 ? 'b' : 'a',
  name: `s${String(i)}`,
  exportName: `S${String(i)}`,
  importPath: './x.stories.ts',
  type: 'story',
  tags: tested ? ['dev', 'test'] : ['dev'],
});

oracle<Input>({
  law: 'For every catalog and number of parts, the parts of --shard hold each story of the whole run exactly once',
  authority:
    'docs/writing-tests/in-ci.md "Several machines": "Every story is in exactly one part … the parts differ by one story at most"',
  inputs: record({
    tested: array(boolean(), { maxLength: 40 }),
    parts: integer({ min: 1, max: 9 }),
    filter: option(constantFrom('a--', 'b', 's1'), { nil: undefined }),
  }),
  edges: [
    { tested: [], parts: 3, filter: undefined },
    { tested: [true], parts: 1, filter: undefined },
    { tested: [true, true], parts: 5, filter: undefined },
    { tested: Array.from({ length: 10 }, () => true), parts: 3, filter: undefined },
    { tested: [false, true, false, false, true, true, false], parts: 2, filter: undefined },
    { tested: Array.from({ length: 12 }, (_, i) => i % 4 !== 0), parts: 4, filter: 'a--' },
  ],
  check: ({ tested, parts, filter }) => {
    const entries = tested.map((t, i) => entry(i, t));
    const matching = entries.filter(
      (e) => filter === undefined || e.id.includes(filter) || e.title.includes(filter),
    );
    const whole = matching.filter((e) => e.tags.includes('test')).map((e) => e.id);
    const split = Array.from({ length: parts }, (_, i) =>
      selectStories(entries, filter, undefined, { index: i + 1, count: parts }),
    );
    const ran = split.flatMap((part) => part.run.map((e) => e.id));
    expect(ran.toSorted()).toEqual(whole.toSorted());
    expect(split.reduce((sum, part) => sum + part.skipped, 0)).toBe(matching.length - whole.length);
    const sizes = split.map((part) => part.run.length + part.skipped);
    expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);
    split.forEach((part) => {
      const places = part.run.map((e) => whole.indexOf(e.id));
      expect(places).toEqual(places.toSorted((a, b) => a - b));
    });
    return Promise.resolve();
  },
});
