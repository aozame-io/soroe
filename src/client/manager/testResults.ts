/**
 * The results at the end of each line of "Run component tests" (./testView.ts): how many stories
 * have problems, or how much is covered, and a dot in the colour of the outcome.
 */
import { cx, h } from '#ui';

import type { StatusValue } from '../../statusStore';
import { A11Y_TYPE_ID, isFullRun, type TestWidgetState } from '../../testWidget/state';
import { t } from '../i18n';
import type { MessageKey } from '../locales/ja';
import type { App } from './app';
import { togglePanel } from './layout';
import { state, store } from './state';
import { internal_fullStatusStore as fullStatusStore } from './statusApi';

import css from './testWidget.module.css';

/** The sidebar row the view is for (none: all stories). */
export type TestScope = { kind: string; storyIds: string[] };

type Dot = 'positive' | 'warning' | 'negative' | 'critical' | 'unknown';

/** Stories with a status of the type, by its value, in index order. */
export function storiesByStatus(
  typeId: string,
  storyIds?: string[],
): Record<'error' | 'warning' | 'success', string[]> {
  const all = fullStatusStore.getAll();
  const ids = storyIds ?? Object.keys(state.index.entries);
  const having = (value: StatusValue): string[] =>
    ids.filter((id) => all[id]?.[typeId]?.value === value);
  return {
    error: having('status-value:error'),
    warning: having('status-value:warning'),
    success: having('status-value:success'),
  };
}

const statusDot = (kind: Dot, running: boolean, percentage?: number): HTMLElement =>
  h('span', {
    class: cx(
      css['test-dot'],
      css[`is-${kind}`],
      running && css['is-running'],
      percentage !== undefined && css['is-pie'],
    ),
    style: percentage === undefined ? null : `--percentage: ${String(percentage)}%`,
  });

/** Opens the first of the stories that has something to show, with the panel that shows it. */
function openResult(app: App, id: string | undefined, panel: string): void {
  if (id !== undefined) app.select(id);
  state.panelTab = panel;
  store.set('panelTab', panel);
  if (!state.panelOpen) togglePanel(app);
  app.renderPanel();
}

type Outcome = 'error' | 'warning' | 'success';

const COMPONENT_LABELS: Record<Outcome, MessageKey> = {
  error: 'Component tests failed',
  warning: 'Component tests have warnings',
  success: 'Component tests passed',
};

const A11Y_LABELS: Record<Outcome, MessageKey> = {
  error: 'Accessibility tests failed',
  warning: 'Accessibility tests have warnings',
  success: 'Accessibility tests passed',
};

/** The dot and the words for what the stories' statuses add up to. */
function outcomeOf(
  s: TestWidgetState,
  by: Record<Outcome, string[]>,
  typeId: string,
): [Dot, MessageKey] {
  const labels = typeId === A11Y_TYPE_ID ? A11Y_LABELS : COMPONENT_LABELS;
  if (s.fatalError !== undefined) return ['critical', 'Component tests did not complete'];
  if (by.error.length > 0) return ['negative', labels.error];
  if (by.warning.length > 0) return ['warning', labels.warning];
  if (s.status === 'running') return ['unknown', 'Testing in progress'];
  if (by.success.length > 0) return ['positive', labels.success];
  return ['unknown', 'Run tests to see results'];
}

/** One line of results: its count and dot, a button that opens the first story it is about. */
export function results(
  app: App,
  s: TestWidgetState,
  o: { typeId: string; panel: string; key: string; scope: TestScope | undefined },
): HTMLElement {
  const by = storiesByStatus(o.typeId, o.scope?.storyIds);
  const problems = by.error.length + by.warning.length;
  const [kind, message] = outcomeOf(s, by, o.typeId);
  const label = t(message);
  const first = by.error[0] ?? by.warning[0] ?? by.success[0];
  return h(
    'button',
    {
      class: css['test-result'],
      'data-key': o.key,
      title: label,
      'aria-label': problems > 0 ? `${label} (${String(problems)})` : label,
      disabled: first === undefined,
      onClick: () => openResult(app, first, o.panel),
    },
    problems > 0 ? String(problems) : null,
    statusDot(kind, s.status === 'running'),
  );
}

const none = (label: string, content: Node): HTMLElement =>
  h(
    'span',
    {
      class: cx(css['test-result'], css['is-off']),
      role: 'img',
      title: label,
      'aria-label': label,
    },
    content,
  );

/** The coverage of the last run of all tests, a link to its report. */
export function coverageResult(s: TestWidgetState): HTMLElement {
  const running = s.status === 'running';
  const { coverage, triggeredBy } = s.run;
  if (s.watching)
    return none(t('Coverage is not measured in watch mode'), statusDot('unknown', false));
  if (triggeredBy !== undefined && !isFullRun(triggeredBy))
    return none(t('Coverage is only measured when all tests run'), statusDot('unknown', false));
  if (coverage === undefined) {
    if (s.fatalError !== undefined)
      return none(t('No coverage: the tests did not complete'), statusDot('critical', false));
    return none(
      t(running ? 'Coverage comes when the tests are done' : 'Run tests to see the coverage'),
      statusDot('unknown', running),
    );
  }
  const label = t('Open coverage report ({n}% coverage)', { n: coverage.percentage });
  return h(
    'a',
    {
      class: css['test-result'],
      'data-key': 'coverage-report',
      href: '/coverage/index.html',
      target: '_blank',
      title: label,
      'aria-label': label,
    },
    `${String(coverage.percentage)}%`,
    statusDot(coverage.status, running, coverage.percentage),
  );
}
