/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/**
 * The results at the end of each line of "Run component tests" (./testView.tsx): how many stories
 * have problems, or how much is covered, and a dot in the colour of the outcome.
 */
import type { ComponentChildren } from '#preact';
import { cx } from '#ui';
import { Button, ButtonLink } from '#ui/jsx';

import {
  A11Y_TYPE_ID,
  isFullRun,
  type TestWidgetState,
} from '../../../shared/status/testWidgetState';
import { t } from '../../common/i18n';
import type { MessageKey } from '../../locales/ja';
import type { App } from '../app';
import { togglePanel } from '../layout';
import { state, store } from '../state';
import { storiesByStatus, type TestScope } from './testScope';

import css from './testWidget.module.css';

type Dot = 'positive' | 'warning' | 'negative' | 'critical' | 'unknown';

type StatusDotProps = { kind: Dot; running?: boolean; percentage?: number };

function StatusDot({ kind, running = false, percentage }: StatusDotProps) {
  return (
    <span
      class={cx(
        css['test-dot'],
        css[`is-${kind}`],
        running && css['is-running'],
        percentage !== undefined && css['is-pie'],
      )}
      style={percentage === undefined ? undefined : { '--percentage': `${String(percentage)}%` }}
    />
  );
}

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

type ResultsProps = {
  app: App;
  tests: TestWidgetState;
  typeId: string;
  /** The panel that shows the problems. */
  panel: string;
  /** For the tests of this widget. */
  name: string;
  scope: TestScope | undefined;
};

/** One line of results: its count and dot, a button that opens the first story it is about. */
export function Results({ app, tests, typeId, panel, name, scope }: ResultsProps) {
  const by = storiesByStatus(typeId, scope?.storyIds);
  const problems = by.error.length + by.warning.length;
  const [kind, message] = outcomeOf(tests, by, typeId);
  const label = t(message);
  const first = by.error[0] ?? by.warning[0] ?? by.success[0];
  return (
    <Button
      emphasis="quiet"
      className={css['test-result']}
      data-key={name}
      title={label}
      aria-label={problems > 0 ? `${label} (${String(problems)})` : label}
      disabled={first === undefined}
      onClick={() => openResult(app, first, panel)}
    >
      {problems > 0 ? problems : null}
      <StatusDot kind={kind} running={tests.status === 'running'} />
    </Button>
  );
}

function None({ label, children }: { label: string; children: ComponentChildren }) {
  return (
    <span class={cx(css['test-result'], css['is-off'])} role="img" title={label} aria-label={label}>
      {children}
    </span>
  );
}

/** The coverage of the last run of all tests, a link to its report. */
export function CoverageResult({ tests }: { tests: TestWidgetState }) {
  const running = tests.status === 'running';
  const { coverage, triggeredBy } = tests.run;
  if (tests.watching)
    return (
      <None label={t('Coverage is not measured in watch mode')}>
        <StatusDot kind="unknown" />
      </None>
    );
  if (triggeredBy !== undefined && !isFullRun(triggeredBy))
    return (
      <None label={t('Coverage is only measured when all tests run')}>
        <StatusDot kind="unknown" />
      </None>
    );
  if (coverage === undefined)
    return tests.fatalError === undefined ? (
      <None
        label={t(
          running ? 'Coverage comes when the tests are done' : 'Run tests to see the coverage',
        )}
      >
        <StatusDot kind="unknown" running={running} />
      </None>
    ) : (
      <None label={t('No coverage: the tests did not complete')}>
        <StatusDot kind="critical" />
      </None>
    );
  const label = t('Open coverage report ({n}% coverage)', { n: coverage.percentage });
  return (
    <ButtonLink
      emphasis="quiet"
      className={css['test-result']}
      data-key="coverage-report"
      href="/coverage/index.html"
      target="_blank"
      rel="noreferrer"
      title={label}
      aria-label={label}
    >
      {`${String(coverage.percentage)}%`}
      <StatusDot kind={coverage.status} running={running} percentage={coverage.percentage} />
    </ButtonLink>
  );
}
