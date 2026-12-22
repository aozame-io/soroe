/**
 * The testing widget at the bottom of the sidebar (dev server only), as Storybook's: a bar that
 * runs all tests, counts the errors and warnings (each a filter for its stories) and clears the
 * statuses, and above it, once expanded, the test settings and results (./testView.tsx).
 */
import { jsx, render } from '#preact';
import { button, cx, dialog, dialogActions, errorBox, h, openDialog } from '#ui';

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
import { TestBar } from './testBar';
import { showTestStatus } from './testFavicon';
import { storiesByStatus } from './testScope';
import { canRunTests, command, onTestState, testState } from './testState';
import { TestView } from './testView';
import { sidebar } from './ui';

import s from './testWidget.module.css';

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
  for (const value of state.testFilters) if (of(value) === 0) state.testFilters.delete(value);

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
  render(details.hidden ? null : jsx(TestView, { app, settingsUpdated, showError }), details);
  render(
    jsx(TestBar, {
      app,
      counts,
      runnable,
      running,
      collapsed,
      controls: details.id,
      onToggle: () => {
        collapsed = !collapsed;
        renderTestWidget(app);
      },
      onClear: () => {
        state.testFilters.clear();
        passed = false;
        clearStatuses();
        if (canRunTests()) command({ action: 'clear' });
      },
    }),
    bar,
  );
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
