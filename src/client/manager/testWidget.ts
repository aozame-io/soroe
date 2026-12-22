/**
 * The testing widget at the bottom of the sidebar (dev server only), as Storybook's: a bar that
 * runs all tests, counts the errors and warnings (each a filter for its stories) and clears the
 * statuses, and above it, once expanded, the test settings and results (./testView.ts).
 */
import { button, cx, dialog, dialogActions, errorBox, h, icon, openDialog, tool } from '#ui';

import type { StatusValue } from '../../statusStore';
import {
  A11Y_TYPE_ID,
  COMPONENT_TEST_TYPE_ID,
  INITIAL_STATE,
  type TestWidgetState,
} from '../../testWidget/state';
import { t } from '../i18n';
import type { App } from './app';
import { state } from './state';
import { clearStatuses, internal_fullStatusStore as fullStatusStore } from './statusApi';
import { showTestStatus } from './testFavicon';
import { storiesByStatus } from './testResults';
import { canRunTests, command, onTestState, testState } from './testState';
import { replaceKeepingFocus, testView } from './testView';
import { sidebar } from './ui';

import shell from './shell.module.css';
import s from './testWidget.module.css';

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

const details = h('div', { class: s['test-details'], id: 'testing-module-content' });
const bar = h('div', { class: s['test-bar'] });
const card = h(
  'section',
  { class: s['test-widget'], id: 'storybook-testing-module' },
  details,
  bar,
);
const wrapper = h(
  'div',
  { id: 'sidebar-bottom-wrapper', class: s['test-wrapper'], hidden: true },
  card,
);
/** Read out by screen readers when a run starts and ends. */
const live = h('div', { class: s['test-live'], 'aria-live': 'polite' });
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
          class: cx(s['test-count'], s[`is-${filter}`], active && s['is-active']),
          'aria-pressed': String(active),
          'aria-label': t(label, { n: count }),
          title: active ? t(clearLabel) : t(show, { n: count }),
          onClick: () => {
            if (!state.testFilters.delete(value)) state.testFilters.add(value);
            app.renderSidebar();
          },
        },
        icon(value === 'status-value:error' ? 'fail' : 'warn'),
        count < 1000 ? String(count) : '999+',
      ),
    ];
  });
  const clear = tool(
    {
      id: 'clear-statuses',
      'data-key': 'clear',
      class: s['small-tool'],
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
    icon('clear'),
  );
  return Object.keys(counts).length > 0 ? [...filters, clear] : filters;
}

function runAll(): HTMLElement {
  const running = testState().status === 'running';
  return h(
    'button',
    {
      class: s['test-run'],
      'data-key': 'run-all',
      title: t(running ? 'Running tests…' : 'Start all tests'),
      disabled: running,
      onClick: () => command({ action: 'run', triggeredBy: 'run-all' }),
    },
    icon('play'),
    t(running ? 'Running…' : 'Run tests'),
  );
}

function collapseButton(app: App): HTMLElement {
  const label = t(collapsed ? 'Expand testing module' : 'Collapse testing module');
  return tool(
    {
      id: 'testing-module-collapse-toggle',
      'data-key': 'collapse',
      class: cx(s['small-tool'], s['collapse'], !collapsed && s['is-open']),
      title: label,
      'aria-label': label,
      'aria-expanded': String(!collapsed),
      'aria-controls': details.id,
      onClick: () => {
        collapsed = !collapsed;
        renderTestWidget(app);
      },
    },
    icon('up'),
  );
}

/** Why the run did not complete, with a button to try again. */
function showError(): void {
  const { fatalError } = testState();
  if (fatalError === undefined) return;
  const el = dialog(
    { title: t('Test error details'), wide: true },
    // most stacks start with the message
    errorBox(
      fatalError.stack?.includes(fatalError.message) === true
        ? fatalError.stack
        : [fatalError.message, fatalError.stack].filter((text) => text !== undefined).join('\n'),
      { class: s['test-error'] },
    ),
    dialogActions(
      button({ onClick: () => el.close() }, t('Close')),
      button(
        {
          onClick: () => {
            el.close();
            command({ action: 'run', triggeredBy: 'global' });
          },
        },
        t('Rerun'),
      ),
    ),
  );
  openDialog(el);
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
      ? s['is-negative']
      : settingsUpdated || (passed && errors + warnings === 0)
        ? s['is-positive']
        : undefined;
  card.className = cx(s['test-widget'], running && s['is-running'], frame) ?? '';
  details.hidden = !runnable || collapsed;
  replaceKeepingFocus(details, details.hidden ? [] : testView(app, { settingsUpdated, showError }));
  replaceKeepingFocus(bar, [
    ...(runnable ? [runAll()] : []),
    h('span', { class: shell['spacer'] }),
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
