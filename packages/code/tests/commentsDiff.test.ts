/** Comments on the lines of a diff: each is on the text before or on the one after. */
import { afterEach, describe, expect, test } from 'bun:test';

import { waitFor } from '../../../tests/dom';
import { all, named, one } from '../../../tests/stage';
import { active, card, change, diff, has, leave, pins, select, send } from './noteStage';

afterEach(leave);

describe('in a diff', () => {
  test('a line far down in a long one is drawn when it has a comment', async () => {
    const text = Array.from({ length: 1000 }, (_, at) => `line ${at + 1}`).join('\n');
    await diff({
      before: '',
      after: text,
      comments: { threads: [change('far', { side: 'after', line: 700 })] },
    });
    expect(pins()).toEqual(['0 after 700']);
    expect(all('[data-at="0 after 500"]')).toEqual([]);
  });

  const before = Array.from({ length: 30 }, (_, at) => `line ${at + 1} of it`).join('\n');
  const after = before.replace('line 2 of it\n', 'line two\nmore\n');

  test('stand at the text they are about, and open the fold they are in', async () => {
    await diff({
      before,
      after,
      name: 'a.txt',
      context: 1,
      comments: {
        threads: [
          change('old', { side: 'before', line: 2 }),
          change('new', { side: 'after', line: 3 }),
          // The same line as 21 after
          change('fold', { side: 'before', line: 20 }),
        ],
      },
    });
    expect(pins()).toEqual(['0 before 2', '0 after 3', '0 after 21']);
    expect(card('old')).toContain('Line 2 before the change');
    expect(has('Show 27 unchanged lines')).toBe(false);
  });

  test('side by side, a line that did not change has its mark once, and either side takes the press', async () => {
    const places: unknown[] = [];
    await diff({
      before,
      after,
      defaultView: 'split',
      context: 1,
      comments: {
        threads: [change('same', { side: 'after', line: 1 })],
        onAdd: (_, { side, line }) => places.push([side, line]),
      },
    });
    expect(pins()).toEqual(['0 after 1']);
    named('1 open comment').click();
    await waitFor(() => all('[data-new]').length > 0);
    one('[data-new]').click();
    await waitFor(() => has('Comment on: Line 1'));
    one('[data-twin="0 after 4"]').click();
    await send('This');
    await waitFor(() => places.length > 0);
    expect(places).toEqual([['after', 4]]);
  });

  test('in a patch each file has its own, and what is selected in two texts counts as the first', async () => {
    const patch =
      '--- a/one.txt\n+++ b/one.txt\n@@ -5 +5 @@\n-a line\n+b line\n--- a/two.txt\n+++ b/two.txt\n@@ -5 +5 @@\n-c line\n+d line\n';
    await diff({
      patch,
      comments: {
        threads: [
          change('two', { side: 'after', line: 5, file: 'two.txt' }),
          change('three', { side: 'after', line: 5, file: 'three.txt' }),
        ],
        onAdd: () => undefined,
      },
    });
    expect(pins()).toEqual(['1 after 5']);
    expect(card('two')).toContain('two.txt, Line 5');
    expect(card('three')).toContain('no longer in the file');
    named('2 open comments').click();
    await waitFor(() => all('[data-new]').length > 0);
    select('0 before 5', '1 after 5', 1);
    one('[data-new]').click();
    await waitFor(() => active().length > 0);
    expect(active()).toEqual(['0 before 5']);
  });
});
