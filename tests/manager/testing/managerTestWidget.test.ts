/** The sidebar's test widget, the test section of the ⋯ menu, and the dot on the tab's icon. */
import { beforeAll, beforeEach, expect, spyOn, test } from 'bun:test';

import { LOGO_ICON } from '../../../src/shared/options/logo';
import type { StatusValue } from '../../../src/shared/status/statusStore';
import { INITIAL_STATE, type TestWidgetState } from '../../../src/shared/status/testWidgetState';
import { flush, setupDom } from '../../support/dom';
import {
  $,
  $$,
  bootManager,
  devMessage,
  entry,
  key,
  managerConfigScript,
  path,
  sentToDevServer,
} from '../../support/managerBoot';

setupDom(managerConfigScript({ wsToken: 'secret', serverChannel: true, features: { a11y: true } }));

const tags = ['dev', 'test'];
const ENTRIES = [
  entry('Forms/Button', 'Primary', { id: 'button--primary', tags }),
  entry('Forms/Button', 'Docs', { id: 'button--docs', type: 'docs', tags }),
  entry('Forms/Input', 'Basic', { id: 'input--basic', tags }),
  entry('Forms/Input', 'Untested', { id: 'input--untested' }),
];
const TEST = 'storybook/component-test';
const A11Y = 'storybook/a11y';

/** The checkboxes, as they are after the test that uses them. */
const checked = { coverage: true, a11y: true };

const sent = (): unknown[] => sentToDevServer.splice(0);
const show = (state: Partial<TestWidgetState>): Promise<void> =>
  devMessage({ type: 'tests', state: { ...INITIAL_STATE, config: checked, ...state } });
const setStatuses = (...set: [id: string, typeId: string, value: StatusValue][]): Promise<void> =>
  devMessage({
    type: 'statuses',
    patch: {
      set: set.map(([storyId, typeId, value]) => ({
        storyId,
        typeId,
        value,
        title: '',
        description: '',
      })),
      unset: [],
    },
  });
const control = (name: string, inside = '.soroe-test-details'): HTMLElement =>
  $(`${inside} [data-key="${name}"]`);
const disabled = (el: HTMLElement): boolean => el.hasAttribute('disabled');
const text = (sel: string): string => $(sel).textContent;
const label = (name: string, inside?: string): string | null =>
  control(name, inside).getAttribute('aria-label');
const icon = (): string => $('link[rel="icon"]').getAttribute('href') ?? '';
const openMenu = (row: string): void => {
  $$('.soroe-sidebar-body .soroe-row')
    .find((el) => el.textContent.startsWith(row))
    ?.querySelector<HTMLElement>('.soroe-row-menu-button')
    ?.click();
};

beforeAll(async () => {
  const link = document.createElement('link');
  link.rel = 'icon';
  link.href = LOGO_ICON;
  document.head.append(link);
  await bootManager({ url: '/?path=/story/input--basic', entries: ENTRIES });
});
beforeEach(() => {
  sent();
});

test('times are told as in Storybook', async () => {
  const { relativeTime } = await import('../../../src/ui/manager/relativeTime');
  const [minute, hour, day] = [60_000, 3_600_000, 86_400_000];
  expect(
    [0, minute, 5 * minute, hour, 3 * hour, day, 4 * day].map((ms) => relativeTime(ms)),
  ).toEqual([
    'just now',
    'a minute ago',
    '5 minutes ago',
    'an hour ago',
    '3 hours ago',
    'yesterday',
    '4 days ago',
  ]);
});

test('starts collapsed, with a button that runs everything', () => {
  expect($('.soroe-test-details').hidden).toBe(true);
  expect(text('.soroe-test-run')).toBe('Run tests');
  expect($$('#clear-statuses')).toEqual([]);
  $('.soroe-test-run').click();
  expect(sent()).toEqual([{ type: 'tests', action: 'run', triggeredBy: 'run-all' }]);
});

test('expanded, it has the settings', async () => {
  await show({ config: { coverage: false, a11y: true } });
  // what was set before is not news
  expect($$('.is-updated')).toEqual([]);
  $('#testing-module-collapse-toggle').focus();
  $('#testing-module-collapse-toggle').click();
  expect($('.soroe-test-details').hidden).toBe(false);
  expect(document.activeElement?.id).toBe('testing-module-collapse-toggle');
  expect(text('.soroe-test-description')).toBe('Not run');
  expect(disabled(control('interactions'))).toBe(true);
  control('coverage').click();
  control('a11y').click();
  control('watch').click();
  control('run').click();
  expect(sent()).toEqual([
    { type: 'tests', action: 'config', config: { coverage: true, a11y: true } },
    { type: 'tests', action: 'config', config: { coverage: false, a11y: false } },
    { type: 'tests', action: 'watch', to: true },
    { type: 'tests', action: 'run', triggeredBy: 'global' },
  ]);
  await show({ config: { coverage: true, a11y: true } });
  expect(text('.soroe-test-description')).toBe('Settings updated');
  await Bun.sleep(1050);
  expect(text('.soroe-test-description')).toBe('Not run');
});

test('a run shows its progress and can be stopped after the first result', async () => {
  await show({ status: 'running' });
  expect(text('.soroe-test-live')).toBe('Test run started.');
  expect(text('.soroe-test-description')).toBe('Starting…');
  expect(text('.soroe-test-run')).toBe('Running…');
  expect($('.soroe-test-widget').classList.contains('is-running')).toBe(true);
  expect(disabled(control('run'))).toBe(true);
  expect(disabled(control('watch'))).toBe(true);
  expect(icon()).toContain(encodeURIComponent('#3b82f6'));
  await show({ status: 'running', run: { success: 1, error: 0, total: 4 } });
  expect(text('.soroe-test-description')).toBe('Testing… 1/4');
  control('run').click();
  expect(sent()).toEqual([{ type: 'tests', action: 'cancel' }]);
  await show({ status: 'running', cancelling: true, run: { success: 1, error: 0, total: 4 } });
  expect(label('run')).toBe('Stopping the test run…');
  await show({});
  // stopped, not started again
  expect(text('.soroe-test-live')).toBe('Test run started.');
  expect($('.soroe-test-widget').classList.contains('is-running')).toBe(false);
});

test('a passed run is green for a moment and links the coverage', async () => {
  const run = { triggeredBy: 'run-all', success: 2, error: 0, total: 2 };
  await show({ status: 'running', run });
  await setStatuses(
    ['button--primary', TEST, 'status-value:success'],
    ['input--basic', TEST, 'status-value:success'],
  );
  const timers = spyOn(globalThis, 'setTimeout');
  await show({
    status: 'succeeded',
    run: { ...run, finishedAt: Date.now(), coverage: { percentage: 91, status: 'positive' } },
  });
  expect(text('.soroe-test-live')).toBe('Test run finished: 2 passed');
  expect(text('.soroe-test-description')).toBe('Ran 2 tests just now');
  expect($('.soroe-test-widget').classList.contains('is-positive')).toBe(true);
  expect(label('interactions-result')).toBe('Component tests passed');
  expect(control('coverage-report').getAttribute('href')).toBe('/coverage/index.html');
  expect(label('coverage-report')).toBe('Open coverage report (91% coverage)');
  expect(icon()).toContain(encodeURIComponent('#1f9d55'));
  // Four seconds are too long to wait for here
  const passedTimer = timers.mock.calls.find(([, ms]) => ms === 4000);
  timers.mockRestore();
  passedTimer?.[0]();
  expect($('.soroe-test-widget').classList.contains('is-positive')).toBe(false);
});

test('problems are counted, and lead to their story and panel', async () => {
  await setStatuses(
    ['button--primary', TEST, 'status-value:error'],
    ['input--basic', A11Y, 'status-value:warning'],
  );
  expect(control('interactions-result').textContent).toBe('1');
  expect(label('interactions-result')).toBe('Component tests failed (1)');
  expect(label('a11y-result')).toBe('Accessibility tests have warnings (1)');
  expect(text('#errors-found-filter')).toBe('1');
  expect(icon()).toContain(encodeURIComponent('#d6334b'));
  control('interactions-result').click();
  await flush();
  expect(path()).toBe('/story/button--primary');
  await show({ status: 'running' });
  await show({ status: 'succeeded' });
  expect(text('.soroe-test-live')).toBe(
    'Test run finished: 1 failed, 1 passed, 1 with accessibility warnings',
  );
  $('#clear-statuses').click();
  await flush();
  expect(sent()).toContainEqual({ type: 'tests', action: 'clear' });
  expect(icon()).toBe(LOGO_ICON);
  await show({ status: 'running' });
  await show({ status: 'succeeded' });
  expect(text('.soroe-test-live')).toBe('Test run finished. No results.');
});

test('a filter shows only the stories with a problem, and ends with the last of them', async () => {
  const filter = (): (string | null)[] =>
    ['aria-pressed', 'title'].map((name) => $('#errors-found-filter').getAttribute(name));
  const rows = (): number => $$('.soroe-sidebar-body .soroe-row').length;
  const all = rows();
  await setStatuses(['button--primary', TEST, 'status-value:error']);
  const [, showErrors] = filter();
  expect(filter()[0]).toBe('false');
  $('#errors-found-filter').click();
  await flush();
  expect(filter()[0]).toBe('true');
  expect(filter()[1]).not.toBe(showErrors ?? '');
  expect(rows()).toBeLessThan(all);
  await setStatuses(['button--primary', TEST, 'status-value:success']);
  expect(rows()).toBe(all);
  // a new error is not filtered by the old click
  await setStatuses(['button--primary', TEST, 'status-value:error']);
  expect(filter()).toEqual(['false', showErrors ?? '']);
  await show({ status: 'running' });
  await setStatuses(['button--primary', A11Y, 'status-value:error']);
  await show({ status: 'succeeded' });
  expect(text('.soroe-test-live')).toContain('1 with accessibility errors');
  $('#clear-statuses').click();
  await show({});
});

test('why there is no coverage', async () => {
  const run = { success: 0, error: 0 };
  const why = async (state: Partial<TestWidgetState>): Promise<string | null> => {
    await show(state);
    return $('.soroe-test-result.is-off').getAttribute('aria-label');
  };
  expect(await why({})).toBe('Run tests to see the coverage');
  expect(await why({ status: 'running' })).toBe('Coverage comes when the tests are done');
  expect(await why({ watching: true })).toBe('Coverage is not measured in watch mode');
  expect(text('.soroe-test-description')).toBe('Watching for file changes');
  expect(await why({ run: { ...run, triggeredBy: 'story' } })).toBe(
    'Coverage is only measured when all tests run',
  );
  expect(await why({ fatalError: { message: 'x' } })).toBe(
    'No coverage: the tests did not complete',
  );
});

test('a crash opens the widget and shows its error', async () => {
  await show({ status: 'running' });
  $('#testing-module-collapse-toggle').click();
  expect($('.soroe-test-details').hidden).toBe(true);
  await show({ status: 'crashed', fatalError: { message: 'no Chrome', stack: 'at x' } });
  expect($('.soroe-test-details').hidden).toBe(false);
  expect(text('.soroe-test-live')).toBe('Test run crashed.');
  expect(text('.soroe-test-title')).toBe('Component tests did not complete');
  control('error').click();
  expect(text('.soroe-test-error')).toBe('no Chrome\nat x');
  const [close, rerun] = $$('.soroe-dialog button');
  rerun?.click();
  expect(sent()).toEqual([{ type: 'tests', action: 'run', triggeredBy: 'global' }]);
  close?.click();
  await flush();
  expect($$('.soroe-dialog')).toEqual([]);
  await show({});
});

test('the ⋯ menu tests the stories of its row', async () => {
  openMenu('Forms');
  const menu = '.soroe-row-menu';
  expect($$(`${menu} [data-key="coverage"], ${menu} [data-key="watch"]`)).toEqual([]);
  control('run', menu).focus();
  control('run', menu).click();
  expect(sent()).toMatchObject([{ action: 'run', storyIds: ['button--primary', 'input--basic'] }]);
  // kept up to date while open, with the focus where it was
  await show({ status: 'running', run: { success: 1, error: 0, total: 2 } });
  expect(text(`${menu} .soroe-test-description`)).toBe('Testing… 1/2');
  expect(document.activeElement).toBe(control('run', menu));
  key('Escape');
  await show({});
  openMenu('Docs');
  expect($$(`${menu} .soroe-test-section`)).toEqual([]);
  key('Escape');
});

test('other messages are ignored', async () => {
  await devMessage({ type: 'tests', state: { status: 1 } });
  expect(text('.soroe-test-description')).toBe('Not run');
});
