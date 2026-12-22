/**
 * "Run component tests": the title with what is going on, the buttons, and a line each for
 * interactions, coverage and accessibility. In the widget at the bottom of the sidebar for all
 * stories, and in the ⋯ menu of a sidebar row for the stories in it, as in Storybook's Vitest addon.
 */
import { cx, h, icon, tool } from '#ui';

import { A11Y_TYPE_ID, COMPONENT_TEST_TYPE_ID, type TestWidgetState } from '../../testWidget/state';
import { t } from '../i18n';
import type { App } from './app';
import { feature } from './state';
import { coverageResult, results, type TestScope } from './testResults';
import { command, testState } from './testState';

import css from './testWidget.module.css';

/** "2 minutes ago", as Storybook words it. */
export function relativeTime(ms: number): string {
  const minutes = Math.floor(Math.round(ms / 1000) / 60);
  if (minutes < 1) return t('just now');
  if (minutes < 60) return minutes === 1 ? t('a minute ago') : t('{n} minutes ago', { n: minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours === 1 ? t('an hour ago') : t('{n} hours ago', { n: hours });
  const days = Math.floor(hours / 24);
  return days === 1 ? t('yesterday') : t('{n} days ago', { n: days });
}

function description(s: TestWidgetState, scope: TestScope | undefined): string {
  const { run } = s;
  const done = run.success + run.error;
  if (s.status === 'running')
    return done === 0
      ? t('Starting…')
      : t('Testing… {done}/{total}', { done, total: run.total ?? done });
  if (scope === undefined && s.fatalError !== undefined) return t('Crashed');
  if (run.finishedAt !== undefined) {
    const n = run.total ?? done;
    const time = relativeTime(Date.now() - run.finishedAt);
    return t(n === 1 ? 'Ran {n} test {time}' : 'Ran {n} tests {time}', { n, time });
  }
  return t(s.watching ? 'Watching for file changes' : 'Not run');
}

function checkbox(
  s: TestWidgetState,
  o: { label: string; key: string; checked: boolean; onChange?: () => void },
): HTMLElement {
  return h(
    'label',
    { class: css['test-check'] },
    h('input', {
      type: 'checkbox',
      'data-key': o.key,
      checked: o.checked,
      disabled: o.onChange === undefined || s.status === 'running',
      onChange: o.onChange,
    }),
    o.label,
  );
}

function runButton(s: TestWidgetState, scope: TestScope | undefined): HTMLElement {
  if (s.status !== 'running')
    return tool(
      {
        class: css['small-tool'],
        'data-key': 'run',
        title: t('Start test run'),
        'aria-label': t('Start test run'),
        onClick: () =>
          command({
            action: 'run',
            triggeredBy: scope?.kind ?? 'global',
            storyIds: scope?.storyIds,
          }),
      },
      icon('play'),
    );
  const done = s.run.success + s.run.error;
  const label = t(s.cancelling ? 'Stopping the test run…' : 'Stop test run');
  return tool(
    {
      class: cx(css['small-tool'], css['test-stop']),
      'data-key': 'run',
      title: label,
      'aria-label': label,
      // As in Storybook, a run can be stopped once it has a first result
      disabled: s.cancelling || done === 0,
      style: `--percentage: ${String(Math.round((done / Math.max(1, s.run.total ?? 1)) * 100))}%`,
      onClick: () => command({ action: 'cancel' }),
    },
    icon('stop'),
  );
}

function watchButton(s: TestWidgetState): HTMLElement {
  const running = s.status === 'running';
  const on = s.watching ? t('Watch mode is enabled') : t('Watch mode is disabled');
  const title = running ? t('Watch mode unavailable while running') : on;
  return tool(
    {
      class: css['small-tool'],
      'data-key': 'watch',
      title,
      'aria-label': t('Watch mode'),
      'aria-pressed': String(s.watching),
      disabled: running,
      onClick: () => command({ action: 'watch', to: !s.watching }),
    },
    icon('eye'),
  );
}

const row = (left: Node | string, right: HTMLElement): HTMLElement =>
  h('div', { class: css['test-line'] }, left, right);

/** Everything as it is now; drawn again on every change (`replaceKeepingFocus`). */
export function testView(
  app: App,
  o: { scope?: TestScope | undefined; settingsUpdated?: boolean; showError?: () => void },
): HTMLElement[] {
  const s = testState();
  const { scope } = o;
  const { config } = s;
  const set = (patch: Partial<typeof config>) => () =>
    command({ action: 'config', config: { ...config, ...patch } });
  const crashed = scope === undefined && s.fatalError !== undefined;
  return [
    h(
      'div',
      { class: css['test-head'] },
      h(
        'div',
        { class: css['test-info'] },
        h(
          'div',
          { class: cx(css['test-title'], crashed && css['is-crashed']) },
          t(crashed ? 'Component tests did not complete' : 'Run component tests'),
        ),
        o.settingsUpdated === true
          ? h(
              'div',
              { class: cx(css['test-description'], css['is-updated']) },
              t('Settings updated'),
            )
          : crashed
            ? h(
                'button',
                {
                  class: cx(css['test-description'], css['test-link']),
                  'data-key': 'error',
                  onClick: o.showError,
                },
                t('View full error'),
              )
            : h('div', { class: css['test-description'] }, description(s, scope)),
      ),
      scope === undefined ? watchButton(s) : null,
      runButton(s, scope),
    ),
    row(
      scope === undefined
        ? checkbox(s, { label: t('Interactions'), key: 'interactions', checked: true })
        : t('Interactions'),
      results(app, s, {
        typeId: COMPONENT_TEST_TYPE_ID,
        panel: 'interactions',
        key: 'interactions-result',
        scope,
      }),
    ),
    ...(scope === undefined
      ? [
          row(
            checkbox(s, {
              label: t(s.watching ? 'Coverage (unavailable)' : 'Coverage'),
              key: 'coverage',
              checked: config.coverage,
              onChange: set({ coverage: !config.coverage }),
            }),
            coverageResult(s),
          ),
        ]
      : []),
    ...(feature('a11y')
      ? [
          row(
            scope === undefined
              ? checkbox(s, {
                  label: t('Accessibility'),
                  key: 'a11y',
                  checked: config.a11y,
                  onChange: set({ a11y: !config.a11y }),
                })
              : t('Accessibility'),
            results(app, s, {
              typeId: A11Y_TYPE_ID,
              panel: 'a11y',
              key: 'a11y-result',
              scope,
            }),
          ),
        ]
      : []),
  ];
}

/** Replaces the children; the control with the focus (by `data-key`) gets it back. */
export function replaceKeepingFocus(parent: HTMLElement, children: Node[]): void {
  const { activeElement: focused } = document;
  const key =
    focused instanceof HTMLElement && parent.contains(focused) ? focused.dataset['key'] : undefined;
  parent.replaceChildren(...children);
  if (key !== undefined) parent.querySelector<HTMLElement>(`[data-key="${key}"]`)?.focus();
}
