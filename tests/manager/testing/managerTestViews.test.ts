/** What the test widget says in each state, its parts drawn alone (managerTestWidget has the whole). */
import { afterEach, beforeEach, expect, test } from 'bun:test';

import type { App } from '../../../src/client/manager/app';
import type { TestScope } from '../../../src/client/manager/testing/testScope';
import { INITIAL_STATE, type TestWidgetState } from '../../../src/status/testWidgetState';
import { setupDom } from '../../dom';
import { managerConfigScript } from '../../managerBoot';
import { all, clear, draw, named, one } from '../../stage';

setupDom(managerConfigScript({ wsToken: 'secret', serverChannel: true }));

const app = { select: () => undefined, renderPanel: () => undefined } as unknown as App;
const calls: string[] = [];

beforeEach(() => {
  calls.length = 0;
});
afterEach(clear);

const titles = (): string[] => all('[title]').map((el) => el.title);

test('the bar says what its buttons do now', async () => {
  const { TestBar } = await import('../../../src/client/manager/testing/testBar');
  const bar = (running: boolean, collapsed: boolean, counts: Record<string, number>): void => {
    draw(TestBar, {
      app,
      counts,
      runnable: true,
      running,
      collapsed,
      controls: 'details',
      onToggle: () => calls.push('toggle'),
      onClear: () => calls.push('clear'),
    });
  };
  bar(false, true, {});
  expect(titles()).toEqual(['Start all tests', 'Expand testing module']);
  expect(one('[aria-controls]').getAttribute('aria-expanded')).toBe('false');
  expect(one('[aria-controls]').classList.contains('is-open')).toBe(false);
  bar(true, false, { 'status-value:error': 999, 'status-value:warning': 1000 });
  expect(titles()).toEqual([
    'Running tests…',
    'Collapse testing module',
    'Filter sidebar to show 999 tests with errors',
    'Filter sidebar to show 1000 tests with warnings',
    'Can’t clear statuses while tests are running',
  ]);
  expect(one('[aria-controls]').getAttribute('aria-expanded')).toBe('true');
  expect(one('[aria-controls]').classList.contains('is-open')).toBe(true);
  expect(all('.soroe-test-count').map((el) => el.textContent)).toEqual(['999', '999+']);
  bar(false, false, { 'status-value:success': 1 });
  one('[aria-controls]').click();
  named('Clear all statuses').click();
  expect(calls).toEqual(['toggle', 'clear']);
});

test('the title, the time and the buttons of a run', async () => {
  const { TestView } = await import('../../../src/client/manager/testing/testView');
  const { onTestsMessage } = await import('../../../src/client/manager/testing/testState');
  const show = (state: Partial<TestWidgetState>, scope?: TestScope): void => {
    onTestsMessage({ type: 'tests', state: { ...INITIAL_STATE, ...state } });
    draw(TestView, { app, scope });
  };
  const said = (): string[] =>
    ['.soroe-test-title', '.soroe-test-description, [data-key="error"]'].map(
      (sel) => one(sel).textContent,
    );
  const labels = (): string[] => all('label').map((el) => el.textContent);
  const run = { success: 1, error: 0, total: 1, finishedAt: Date.now() };

  show({ run });
  expect(said()).toEqual(['Run component tests', 'Ran 1 test just now']);
  expect(one('.soroe-test-title').classList.contains('is-crashed')).toBe(false);
  expect(one('[data-key="watch"]').title).toBe('Watch mode is disabled');
  expect(labels()).toEqual(['Interactions', 'Coverage', 'Accessibility']);

  show({ status: 'running', run });
  expect(one('[data-key="run"]').title).toBe('Stop test run');
  expect(one('[data-key="watch"]').title).toBe('Watch mode unavailable while running');

  show({ watching: true });
  expect(one('[data-key="watch"]').title).toBe('Watch mode is enabled');
  expect(labels()[1]).toBe('Coverage (unavailable)');

  const fatalError = { message: 'no Chrome' };
  show({ status: 'crashed', fatalError });
  expect(said()).toEqual(['Component tests did not complete', 'View full error']);
  expect(one('.soroe-test-title').classList.contains('is-crashed')).toBe(true);
  // the menu of a row has no error to open, no check boxes and no watch mode
  show({ status: 'crashed', fatalError }, { kind: 'component', storyIds: ['a--one'] });
  expect(said()).toEqual(['Run component tests', 'Not run']);
  expect(labels()).toEqual([]);
  expect(all('[data-key="watch"]')).toEqual([]);
});

test('a crash is told once when its stack starts with the message', async () => {
  const { TestError } = await import('../../../src/client/manager/testing/testError');
  const error = (message: string, stack?: string): string => {
    draw(TestError, {
      error: stack === undefined ? { message } : { message, stack },
      close: () => calls.push('close'),
      onRerun: () => calls.push('rerun'),
    });
    return one('.soroe-test-error').textContent;
  };
  expect(error('no Chrome', 'Error: no Chrome\n    at x')).toBe('Error: no Chrome\n    at x');
  expect(error('no Chrome')).toBe('no Chrome');
  all('.soroe-dialog-actions button')
    .find((el) => el.textContent === 'Rerun')
    ?.click();
  expect(calls).toEqual(['close', 'rerun']);
});
