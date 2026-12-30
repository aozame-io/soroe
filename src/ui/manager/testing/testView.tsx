/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
/**
 * "Run component tests": the title with what is going on, the buttons, and a line each for
 * interactions, coverage and accessibility. In the widget at the bottom of the sidebar for all
 * stories, and in the ⋯ menu of a sidebar row for the stories in it, as in Storybook's Vitest addon.
 */
import type { ComponentChildren } from '#preact';
import { cx } from '#ui';
import { EyeIcon, PlayIcon, StopIcon } from '#ui/icons';
import { Button, Choice, Tool } from '#ui/jsx';

import {
  A11Y_TYPE_ID,
  COMPONENT_TEST_TYPE_ID,
  type TestWidgetState,
} from '../../../shared/status/testWidgetState';
import { t } from '../../common/i18n';
import type { App } from '../app';
import { Icon } from '../icon';
import { relativeTime } from '../relativeTime';
import { feature } from '../state';
import { CoverageResult, Results } from './testResults';
import type { TestScope } from './testScope';
import { command, testState } from './testState';

import css from './testWidget.module.css';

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

type CheckProps = {
  tests: TestWidgetState;
  label: string;
  name: string;
  checked: boolean;
  /** Left out for what is always tested. */
  onChange?: () => void;
};

function Check({ tests, label, name, checked, onChange }: CheckProps) {
  return (
    <Choice
      type="checkbox"
      className={css['test-check']}
      data-key={name}
      checked={checked}
      disabled={onChange === undefined || tests.status === 'running'}
      onChange={onChange}
    >
      {label}
    </Choice>
  );
}

type ScopedProps = { tests: TestWidgetState; scope: TestScope | undefined };

function RunButton({ tests, scope }: ScopedProps) {
  if (tests.status !== 'running')
    return (
      <Tool
        className={css['small-tool']}
        data-key="run"
        title={t('Start test run')}
        aria-label={t('Start test run')}
        onClick={() =>
          command({
            action: 'run',
            triggeredBy: scope?.kind ?? 'global',
            storyIds: scope?.storyIds,
          })
        }
      >
        <Icon name={PlayIcon} />
      </Tool>
    );
  const done = tests.run.success + tests.run.error;
  const label = t(tests.cancelling ? 'Stopping the test run…' : 'Stop test run');
  const percentage = Math.round((done / Math.max(1, tests.run.total ?? 1)) * 100);
  return (
    <Tool
      className={cx(css['small-tool'], css['test-stop'])}
      data-key="run"
      title={label}
      aria-label={label}
      // As in Storybook, a run can be stopped once it has a first result
      disabled={tests.cancelling || done === 0}
      style={{ '--percentage': `${String(percentage)}%` }}
      onClick={() => command({ action: 'cancel' })}
    >
      <Icon name={StopIcon} />
    </Tool>
  );
}

function WatchButton({ tests }: { tests: TestWidgetState }) {
  const running = tests.status === 'running';
  const on = tests.watching ? t('Watch mode is enabled') : t('Watch mode is disabled');
  return (
    <Tool
      className={css['small-tool']}
      data-key="watch"
      title={running ? t('Watch mode unavailable while running') : on}
      aria-label={t('Watch mode')}
      aria-pressed={tests.watching ? 'true' : 'false'}
      disabled={running}
      onClick={() => command({ action: 'watch', to: !tests.watching })}
    >
      <Icon name={EyeIcon} />
    </Tool>
  );
}

function Line({ children }: { children: ComponentChildren }) {
  return <div class={css['test-line']}>{children}</div>;
}

type HeadProps = ScopedProps & { settingsUpdated: boolean; showError: (() => void) | undefined };

function Head({ tests, scope, settingsUpdated, showError }: HeadProps) {
  const crashed = scope === undefined && tests.fatalError !== undefined;
  const below = crashed ? (
    <Button size="s" data-key="error" onClick={showError}>
      {t('View full error')}
    </Button>
  ) : (
    <div class={css['test-description']}>{description(tests, scope)}</div>
  );
  return (
    <div class={css['test-head']}>
      <div class={css['test-info']}>
        <div class={cx(css['test-title'], crashed && css['is-crashed'])}>
          {t(crashed ? 'Component tests did not complete' : 'Run component tests')}
        </div>
        {settingsUpdated ? (
          <div class={cx(css['test-description'], css['is-updated'])}>{t('Settings updated')}</div>
        ) : (
          below
        )}
      </div>
      {scope === undefined ? <WatchButton tests={tests} /> : null}
      <RunButton tests={tests} scope={scope} />
    </div>
  );
}

export type TestViewProps = {
  app: App;
  scope?: TestScope | undefined;
  settingsUpdated?: boolean;
  showError?: () => void;
};

export function TestView({ app, scope, settingsUpdated = false, showError }: TestViewProps) {
  const tests = testState();
  const { config, watching } = tests;
  const set = (patch: Partial<typeof config>) => () =>
    command({ action: 'config', config: { ...config, ...patch } });
  const all = scope === undefined;
  return (
    <>
      <Head tests={tests} scope={scope} settingsUpdated={settingsUpdated} showError={showError} />
      <Line>
        {all ? (
          <Check tests={tests} label={t('Interactions')} name="interactions" checked />
        ) : (
          t('Interactions')
        )}
        <Results
          app={app}
          tests={tests}
          typeId={COMPONENT_TEST_TYPE_ID}
          panel="interactions"
          name="interactions-result"
          scope={scope}
        />
      </Line>
      {all ? (
        <Line>
          <Check
            tests={tests}
            label={t(watching ? 'Coverage (unavailable)' : 'Coverage')}
            name="coverage"
            checked={config.coverage}
            onChange={set({ coverage: !config.coverage })}
          />
          <CoverageResult tests={tests} />
        </Line>
      ) : null}
      {feature('a11y') ? (
        <Line>
          {all ? (
            <Check
              tests={tests}
              label={t('Accessibility')}
              name="a11y"
              checked={config.a11y}
              onChange={set({ a11y: !config.a11y })}
            />
          ) : (
            t('Accessibility')
          )}
          <Results
            app={app}
            tests={tests}
            typeId={A11Y_TYPE_ID}
            panel="a11y"
            name="a11y-result"
            scope={scope}
          />
        </Line>
      ) : null}
    </>
  );
}
