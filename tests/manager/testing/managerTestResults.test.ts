/** The dots and counts of "Run component tests" (src/ui/manager/testing/testResults.tsx). */
import { beforeAll, expect, test } from 'bun:test';

// oxlint-disable-next-line import/no-namespace -- bootManager の後に import() するモジュールの型
import type * as Preact from '#preact';
import type { ComponentChildren } from '#preact';

import type { StatusValue } from '../../../src/shared/status/statusStore';
import { INITIAL_STATE, type TestWidgetState } from '../../../src/shared/status/testWidgetState';
import type { App } from '../../../src/ui/manager/app';
import type { state as State } from '../../../src/ui/manager/state';
// oxlint-disable-next-line import/no-namespace -- bootManager の後に import() するモジュールの型
import type * as Results from '../../../src/ui/manager/testing/testResults';
import { setupDom } from '../../support/dom';
import { bootManager, devMessage, entry, managerConfigScript } from '../../support/managerBoot';

setupDom(managerConfigScript({ wsToken: 'secret', serverChannel: true }));

const TEST = 'storybook/component-test';
const tags = ['dev', 'test'];
let view: typeof Results;
let preact: typeof Preact;
let manager: { state: typeof State };

beforeAll(async () => {
  await bootManager({
    url: '/?path=/story/a--one',
    entries: [
      entry('A', 'One', { id: 'a--one', tags }),
      entry('A', 'Two', { id: 'a--two', tags }),
      entry('B', 'One', { id: 'b--one', tags }),
    ],
  });
  preact = await import('#preact');
  view = await import('../../../src/ui/manager/testing/testResults');
  manager = await import('../../../src/ui/manager/state');
});

const calls: string[] = [];
// Results uses these two only
const app = {
  select: (id: string) => calls.push(`select ${id}`),
  renderPanel: () => calls.push('renderPanel'),
} as unknown as App;

const setStatuses = (values: Record<string, StatusValue>): Promise<void> =>
  devMessage({
    type: 'statuses',
    patch: {
      set: Object.entries(values).map(([storyId, value]) => ({
        storyId,
        typeId: TEST,
        value,
        title: '',
        description: '',
      })),
      unset: [],
    },
  });

/** Draws into an element of its own, and gives what was drawn. */
const drawn = (content: ComponentChildren): HTMLElement => {
  const root = document.createElement('div');
  preact.render(content, root);
  if (!(root.firstElementChild instanceof HTMLElement)) throw new Error('nothing drawn');
  return root.firstElementChild;
};
const results = (state: Partial<TestWidgetState> = {}, storyIds?: string[]): HTMLElement =>
  drawn(
    preact.jsx(view.Results, {
      app,
      tests: { ...INITIAL_STATE, ...state },
      typeId: TEST,
      panel: 'interactions',
      name: 'k',
      scope: storyIds === undefined ? undefined : { kind: 'A', storyIds },
    }),
  );
const shown = (el: HTMLElement): (string | null)[] => [
  el.querySelector('span')?.className ?? null,
  el.textContent,
  el.getAttribute('aria-label'),
];

test('the dot and the words follow the worst outcome', async () => {
  const label = 'Run tests to see results';
  expect(shown(results())).toEqual(['soroe-test-dot', '', label]);
  expect(results().hasAttribute('disabled')).toBe(true);
  expect(shown(results({ status: 'running' }))).toEqual([
    'soroe-test-dot is-running',
    '',
    'Testing in progress',
  ]);
  await setStatuses({ 'a--one': 'status-value:success' });
  expect(shown(results())).toEqual(['soroe-test-dot is-positive', '', 'Component tests passed']);
  await setStatuses({ 'a--two': 'status-value:warning' });
  expect(shown(results())).toEqual([
    'soroe-test-dot is-warning',
    '1',
    'Component tests have warnings (1)',
  ]);
  await setStatuses({ 'b--one': 'status-value:error' });
  expect(shown(results())).toEqual([
    'soroe-test-dot is-negative',
    '2',
    'Component tests failed (2)',
  ]);
  // a row of the sidebar counts its own stories only
  expect(shown(results({}, ['a--one', 'a--two']))[1]).toBe('1');
  expect(shown(results({ fatalError: { message: 'x' } }))).toEqual([
    'soroe-test-dot is-critical',
    '2',
    'Component tests did not complete (2)',
  ]);
});

test('a click opens the first story with a problem and the panel that shows it', () => {
  manager.state.panelTab = 'controls';
  results().click();
  expect(calls).toEqual(['select b--one', 'renderPanel']);
  expect(manager.state.panelTab).toBe('interactions');
});

test('coverage is a pie of its percentage', () => {
  const run = { success: 1, error: 0, coverage: { percentage: 62, status: 'warning' as const } };
  const el = drawn(preact.jsx(view.CoverageResult, { tests: { ...INITIAL_STATE, run } }));
  expect(shown(el)).toEqual([
    'soroe-test-dot is-warning is-pie',
    '62%',
    'Open coverage report (62% coverage)',
  ]);
  expect(el.querySelector('span')?.style.getPropertyValue('--percentage')).toBe('62%');
});
