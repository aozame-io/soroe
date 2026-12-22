/** The dots and counts of "Run component tests" (src/client/manager/testResults.ts). */
import { beforeAll, expect, test } from 'bun:test';

import type { App } from '../src/client/manager/app';
import type { state as State } from '../src/client/manager/state';
// oxlint-disable-next-line import/no-namespace -- bootManager の後に import() するモジュールの型
import type * as Results from '../src/client/manager/testResults';
import type { StatusValue } from '../src/statusStore';
import { INITIAL_STATE, type TestWidgetState } from '../src/testWidget/state';
import { setupDom } from './dom';
import { bootManager, devMessage, entry, managerConfigScript } from './managerBoot';

setupDom(managerConfigScript({ wsToken: 'secret', serverChannel: true }));

const TEST = 'storybook/component-test';
const tags = ['dev', 'test'];
let view: typeof Results;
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
  view = await import('../src/client/manager/testResults');
  manager = await import('../src/client/manager/state');
});

const calls: string[] = [];
// results() uses these two only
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

const results = (state: Partial<TestWidgetState> = {}, storyIds?: string[]): HTMLElement =>
  view.results(
    app,
    { ...INITIAL_STATE, ...state },
    {
      typeId: TEST,
      panel: 'interactions',
      key: 'k',
      scope: storyIds === undefined ? undefined : { kind: 'A', storyIds },
    },
  );
const shown = (el: HTMLElement): (string | null)[] => [
  el.querySelector('span')?.className ?? null,
  el.textContent,
  el.getAttribute('aria-label'),
];

test('the dot and the words follow the worst outcome', async () => {
  const label = 'Run tests to see results';
  expect(shown(results())).toEqual(['soroe-test-dot is-unknown', '', label]);
  expect(results().hasAttribute('disabled')).toBe(true);
  expect(shown(results({ status: 'running' }))).toEqual([
    'soroe-test-dot is-unknown is-running',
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
  const el = view.coverageResult({ ...INITIAL_STATE, run });
  expect(shown(el)).toEqual([
    'soroe-test-dot is-warning is-pie',
    '62%',
    'Open coverage report (62% coverage)',
  ]);
  expect(el.querySelector('span')?.getAttribute('style')).toBe('--percentage: 62%');
});
