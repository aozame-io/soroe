/** Which name comes first in the search window (happy-dom). */
import { beforeAll, expect, test } from 'bun:test';

import type { nameRows } from '../../../src/ui/manager/search/searchRows';
import { setupDom } from '../../support/dom';
import { entry, managerConfigScript } from '../../support/managerBoot';

setupDom(managerConfigScript());

let rowsOf: typeof nameRows;
beforeAll(async () => {
  ({ nameRows: rowsOf } = await import('../../../src/ui/manager/search/searchRows'));
});

const found = (query: string): string[] =>
  rowsOf(
    // As in the sidebar: the best match is the last one there
    [
      entry('Button/Parts/Label', 'Basic'),
      entry('Forms/Radio Button', 'Basic'),
      entry('Forms/ButtonGroup', 'Basic'),
      entry('Forms/Button', 'Basic'),
    ],
    query,
  ).map(({ title, path }) => [path, title.map(({ text }) => text).join('')].join(' > '));

test.each([
  ['button'],
  ['BUTTON '],
  // Full-width letters, as a Japanese keyboard types them
  ['ｂｕｔｔｏｎ'],
])(
  '%p: the name itself, then those that start with it, have it, and are in a group of it',
  (query) => {
    expect(found(query)).toEqual([
      'Forms > Button',
      'Forms > ButtonGroup',
      'Forms > Radio Button',
      'Button / Parts > Label',
    ]);
  },
);

test('with the group in front, the name is what is after the last slash', () => {
  expect(found('forms/button')[0]).toBe('Forms > Button');
});
