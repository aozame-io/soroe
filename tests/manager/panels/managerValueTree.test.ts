/** The Actions tab's calls as trees: which levels are open at first, and opening by hand. */
import { afterEach, beforeAll, describe, expect, test } from 'bun:test';

import type { App } from '../../../src/client/manager/app';
import type { childrenOf as ChildrenOf } from '../../../src/client/manager/panels/callText';
import type { ActionsPanel as Panel } from '../../../src/client/manager/panels/panelViews';
import type { state as State } from '../../../src/client/manager/state';
import { setupDom, waitFor } from '../../dom';
import { managerConfigScript } from '../../managerBoot';
import { all, clear, draw } from '../../stage';

setupDom(managerConfigScript());

const app = { renderPanel: () => undefined } as unknown as App;
const ARGS = [
  { id: 7, user: { name: 'Ann', tags: ['a', 'b'] }, when: null },
  'second',
  { __event: 'click', target: 'button' },
];

let state: typeof State;
let ActionsPanel: typeof Panel;
let childrenOf: typeof ChildrenOf;

beforeAll(async () => {
  ({ state } = await import('../../../src/client/manager/state'));
  ({ ActionsPanel } = await import('../../../src/client/manager/panels/panelViews'));
  ({ childrenOf } = await import('../../../src/client/manager/panels/callText'));
});
afterEach(() => {
  clear();
  state.actions = [];
  state.parameters = {};
});

/** The rows on screen: two spaces for each level under the call. */
const rows = (): string[] =>
  all('[role="treeitem"]').map(
    (row) =>
      `${'  '.repeat(Math.max(0, Number(row.getAttribute('aria-level')) - 1))}${row.textContent}`,
  );

function show(args: unknown[], expandLevel?: number): void {
  state.parameters = expandLevel === undefined ? {} : { actions: { expandLevel } };
  state.actions = [{ id: 1, name: 'onPick', args, time: 0, count: 1 }];
  draw(ActionsPanel, { app });
}

const row = (label: string): HTMLElement => {
  const found = all('[role="treeitem"]').find((item) => item.textContent.startsWith(label));
  if (found === undefined) throw new Error(`no row ${label}`);
  return found;
};

describe('the calls of the Actions tab', () => {
  test('one level is open at first, as in Storybook: a row for each argument', () => {
    show(ARGS);
    expect(rows()).toEqual([
      'onPick: {"id":7,"user":{"name":"Ann","tags":["a","b"]},"when":null}, "second", clickEvent {"target":"button"}',
      '  0: {"id":7,"user":{"name":"Ann","tags":["a","b"]},"when":null}',
      '  1: "second"',
      '  2: clickEvent {"target":"button"}',
    ]);
    expect(row('onPick').getAttribute('aria-expanded')).toBe('true');
    expect(row('0:').getAttribute('aria-expanded')).toBe('false');
  });

  test('parameters.actions.expandLevel opens more levels, or none; keys are sorted', () => {
    show(ARGS, 3);
    expect(rows()).toEqual([
      'onPick: {"id":7,"user":{"name":"Ann","tags":["a","b"]},"when":null}, "second", clickEvent {"target":"button"}',
      '  0: {"id":7,"user":{"name":"Ann","tags":["a","b"]},"when":null}',
      '    id: 7',
      '    user: {"name":"Ann","tags":["a","b"]}',
      '      name: "Ann"',
      '      tags: ["a","b"]',
      '    when: null',
      '  1: "second"',
      '  2: clickEvent {"target":"button"}',
      '    target: "button"',
    ]);
    clear();
    show([{ z: 1, a: 2 }], 0);
    expect(rows()).toEqual(['onPick: {"z":1,"a":2}']);
    expect(row('onPick').getAttribute('aria-expanded')).toBe('false');
    clear();
    // not a number: Storybook's default
    state.parameters = { actions: { expandLevel: 'all' } };
    state.actions = [{ id: 1, name: 'onPick', args: [1], time: 0, count: 1 }];
    draw(ActionsPanel, { app });
    expect(rows()).toEqual(['onPick: 1', '  0: 1']);
  });

  test('a: row opens and closes by hand', async () => {
    show([{ z: 1, a: 2 }], 0);
    row('onPick').click();
    await waitFor(() => rows().length === 2);
    row('0:').click();
    await waitFor(() => rows().length === 4);
    expect(rows()).toEqual(['onPick: {"z":1,"a":2}', '  0: {"z":1,"a":2}', '    a: 2', '    z: 1']);
    row('onPick').click();
    await waitFor(() => rows().length === 1);
  });

  test('a call without arguments, and values with nothing inside, have no arrow', () => {
    show([]);
    expect(all('[aria-expanded]')).toHaveLength(0);
    expect(rows()).toEqual(['onPick:']);
    expect(childrenOf([])).toBeUndefined();
    expect(childrenOf({})).toBeUndefined();
    expect(childrenOf('text')).toBeUndefined();
    expect(childrenOf(null)).toBeUndefined();
    expect(childrenOf(new Date(0))).toBeUndefined();
    expect(childrenOf({ __element: 'Icon' })).toBeUndefined();
    expect(childrenOf({ b: 1, a: [2] })).toEqual([
      ['a', [2]],
      ['b', 1],
    ]);
  });
});
