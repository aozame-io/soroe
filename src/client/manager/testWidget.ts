/**
 * The testing widget at the bottom of the sidebar (dev server only), as Storybook's: a bar that
 * runs all tests, counts the errors and warnings (each a filter for its stories) and clears the
 * statuses, and above it, once expanded, the test settings and results (./testView.ts).
 */
import './testWidget.css';
import type { StatusValue } from '../../statusStore';
import {
  A11Y_TYPE_ID,
  COMPONENT_TEST_TYPE_ID,
  INITIAL_STATE,
  type TestWidgetState,
} from '../../testWidget/state';
import { t } from '../i18n';
import type { App } from './app';
import { h, icon } from './dom';
import { state } from './state';
import { clearStatuses, internal_fullStatusStore as fullStatusStore } from './statusApi';
import { showTestStatus } from './testFavicon';
import { storiesByStatus } from './testResults';
import { canRunTests, command, onTestState, testState } from './testState';
import { replaceKeepingFocus, testView } from './testView';
import { sidebar } from './ui';

const KINDS = [
  {
    value: 'status-value:error',
    name: 'errors',
    filter: 'error',
    label: 'Filter main navigation to show {n} tests with errors',
    show: 'Filter sidebar to show {n} tests with errors',
    clear: 'Clear test error filter',
  },
  {
    value: 'status-value:warning',
    name: 'warnings',
    filter: 'warning',
    label: 'Filter main navigation to show {n} tests with warnings',
    show: 'Filter sidebar to show {n} tests with warnings',
    clear: 'Clear test warning filter',
  },
] as const satisfies { value: StatusValue; [key: string]: string }[];

/** How long the green frame of a passed run, and "Settings updated", stay (Storybook's values). */
const PASSED_MS = 4000;
const UPDATED_MS = 1000;
/** How often "Ran 5 tests 2 minutes ago" is brought up to date. */
const TIME_MS = 10_000;

let collapsed = true;
let passed = false;
let settingsUpdated = false;
let passedTimer: ReturnType<typeof setTimeout> | undefined;
let updatedTimer: ReturnType<typeof setTimeout> | undefined;
let timeTimer: ReturnType<typeof setTimeout> | undefined;

const details = h('div', { class: 'soroe-test-details', id: 'testing-module-content' });
const bar = h('div', { class: 'soroe-test-bar' });
const card = h(
  'section',
  { class: 'soroe-test-widget', id: 'storybook-testing-module' },
  details,
  bar,
);
const wrapper = h('div', { id: 'sidebar-bottom-wrapper', hidden: true }, card);
/** Read out by screen readers when a run starts and ends. */
const live = h('div', { class: 'soroe-test-live', 'aria-live': 'polite' });
sidebar.append(wrapper, live);

function barButtons(app: App, counts: Partial<Record<string, number>>): HTMLElement[] {
  const running = testState().status === 'running';
  const filters = KINDS.flatMap(({ value, name, filter, label, show, clear: clearLabel }) => {
    const count = counts[value] ?? 0;
    if (count === 0) return [];
    const active = state.testFilters.has(value);
    return [
      h(
        'button',
        {
          id: `${name}-found-filter`,
          'data-key': name,
          class: `soroe-test-count is-${filter}${active ? ' is-active' : ''}`,
          'aria-pressed': String(active),
          'aria-label': t(label, { n: count }),
          title: active ? t(clearLabel) : t(show, { n: count }),
          onClick: () => {
            if (!state.testFilters.delete(value)) state.testFilters.add(value);
            app.renderSidebar();
          },
        },
        icon(value === 'status-value:error' ? 'fail' : 'warn', 16),
        count < 1000 ? String(count) : '999+',
      ),
    ];
  });
  const clear = h(
    'button',
    {
      id: 'clear-statuses',
      'data-key': 'clear',
      class: 'soroe-tool',
      title: t(running ? 'Can’t clear statuses while tests are running' : 'Clear all statuses'),
      'aria-label': t('Clear all statuses'),
      disabled: running,
      onClick: () => {
        state.testFilters.clear();
        passed = false;
        clearStatuses();
        if (canRunTests()) command({ action: 'clear' });
      },
    },
    icon('clear', 16),
  );
  return Object.keys(counts).length > 0 ? [...filters, clear] : filters;
}

function runAll(): HTMLElement {
  const running = testState().status === 'running';
  return h(
    'button',
    {
      class: 'soroe-test-run',
      'data-key': 'run-all',
      title: t(running ? 'Running tests…' : 'Start all tests'),
      disabled: running,
      onClick: () => command({ action: 'run', triggeredBy: 'run-all' }),
    },
    icon('play', 16),
    t(running ? 'Running…' : 'Run tests'),
  );
}

function collapseButton(app: App): HTMLElement {
  const label = t(collapsed ? 'Expand testing module' : 'Collapse testing module');
  return h(
    'button',
    {
      id: 'testing-module-collapse-toggle',
      'data-key': 'collapse',
      class: `soroe-tool${collapsed ? '' : ' is-open'}`,
      title: label,
      'aria-label': label,
      'aria-expanded': String(!collapsed),
      'aria-controls': details.id,
      onClick: () => {
        collapsed = !collapsed;
        renderTestWidget(app);
      },
    },
    icon('up', 16),
  );
}

/** Why the run did not complete, with a button to try again. */
function showError(): void {
  const { fatalError } = testState();
  if (fatalError === undefined) return;
  const dialog = h(
    'dialog',
    {
      class: 'soroe-dialog soroe-test-error',
      'aria-label': t('Test error details'),
      onClose: () => dialog.remove(),
    },
    h('h2', null, t('Test error details')),
    // most stacks start with the message
    h(
      'pre',
      { class: 'soroe-error' },
      fatalError.stack?.includes(fatalError.message) === true
        ? fatalError.stack
        : [fatalError.message, fatalError.stack].filter((text) => text !== undefined).join('\n'),
    ),
    h(
      'div',
      { class: 'soroe-dialog-actions' },
      h('button', { class: 'soroe-btn', onClick: () => dialog.close() }, t('Close')),
      h(
        'button',
        {
          class: 'soroe-btn',
          onClick: () => {
            dialog.close();
            command({ action: 'run', triggeredBy: 'global' });
          },
        },
        t('Rerun'),
      ),
    ),
  );
  document.body.append(dialog);
  dialog.showModal();
}

export function renderTestWidget(app: App): void {
  const counts: Partial<Record<string, number>> = {};
  for (const byType of Object.values(fullStatusStore.getAll()))
    for (const { value } of Object.values(byType)) counts[value] = (counts[value] ?? 0) + 1;
  const of = (value: StatusValue): number => counts[value] ?? 0;
  const errors = of('status-value:error');
  const warnings = of('status-value:warning');
  // A filter whose last status went away no longer applies
  for (const { value } of KINDS) if (of(value) === 0) state.testFilters.delete(value);

  const runnable = canRunTests();
  const { status, fatalError, run } = testState();
  const running = status === 'running';
  showTestStatus({
    running,
    crashed: fatalError !== undefined,
    errors,
    warnings,
    passed: of('status-value:success'),
  });
  wrapper.hidden = !runnable && errors + warnings === 0;
  if (wrapper.hidden) return;
  const frame =
    fatalError !== undefined || (running && errors > 0)
      ? 'is-negative'
      : settingsUpdated || (passed && errors + warnings === 0)
        ? 'is-positive'
        : '';
  card.className = ['soroe-test-widget', running ? 'is-running' : '', frame].join(' ').trim();
  details.hidden = !runnable || collapsed;
  replaceKeepingFocus(details, details.hidden ? [] : testView(app, { settingsUpdated, showError }));
  replaceKeepingFocus(bar, [
    ...(runnable ? [runAll()] : []),
    h('span', { class: 'soroe-spacer' }),
    ...(runnable ? [collapseButton(app)] : []),
    ...barButtons(app, counts),
  ]);
  clearTimeout(timeTimer);
  if (!details.hidden && run.finishedAt !== undefined)
    timeTimer = setTimeout(() => renderTestWidget(app), TIME_MS);
}

/** What a finished run found, in words. */
function outcomeText(): string {
  const tests = storiesByStatus(COMPONENT_TEST_TYPE_ID);
  const a11y = storiesByStatus(A11Y_TYPE_ID);
  const parts = [
    [tests.error, '{n} failed'],
    [tests.success, '{n} passed'],
    [a11y.error, '{n} with accessibility errors'],
    [a11y.warning, '{n} with accessibility warnings'],
  ] as const;
  const found = parts.filter(([ids]) => ids.length > 0);
  return found.length === 0
    ? t('Test run finished. No results.')
    : t('Test run finished: {results}', {
        results: found.map(([ids, what]) => t(what, { n: ids.length })).join(', '),
      });
}

/** What a new state changes besides the numbers: frames, announcements, opening after a crash. */
function react(app: App, now: TestWidgetState, before: TestWidgetState): void {
  if (now.status !== before.status) {
    passed = false;
    if (now.status === 'running') live.textContent = t('Test run started.');
    if (now.status === 'crashed') {
      live.textContent = t('Test run crashed.');
      collapsed = false;
    }
    if (now.status === 'succeeded' && before.status === 'running') {
      live.textContent = outcomeText();
      passed = true;
      clearTimeout(passedTimer);
      passedTimer = setTimeout(() => {
        passed = false;
        renderTestWidget(app);
      }, PASSED_MS);
    }
  }
  // the first state only tells what was set before the page opened
  if (before !== INITIAL_STATE && JSON.stringify(now.config) !== JSON.stringify(before.config)) {
    settingsUpdated = true;
    clearTimeout(updatedTimer);
    updatedTimer = setTimeout(() => {
      settingsUpdated = false;
      renderTestWidget(app);
    }, UPDATED_MS);
  }
}

/** Call once the UI's language is loaded. */
export function installTestWidget(app: App): void {
  card.ariaLabel = t('Component tests');
  onTestState((now, before) => {
    react(app, now, before);
    renderTestWidget(app);
  });
}
