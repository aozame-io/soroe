/** @jsxRuntime automatic */
/** @jsxImportSource #preact */
import { cx } from '#ui';
import {
  ChevronUpIcon,
  CircleXIcon,
  PlayIcon,
  TrashIcon,
  WarningIcon,
  type Icon as Drawing,
} from '#ui/icons';
import { Button, ToggleButton, Tool } from '#ui/jsx';

import type { StatusValue } from '../../../shared/status/statusStore';
/** The bar of the testing widget (./testWidget.ts): run all tests, unfold the rest, filter, clear. */
import { t } from '../../common/i18n';
import type { App } from '../app';
import { Icon } from '../icon';
import { state } from '../state';
import { command } from './testState';

import shell from '../shell.module.css';
import s from './testWidget.module.css';

const KINDS = [
  {
    value: 'status-value:error',
    name: 'errors',
    icon: CircleXIcon,
    filter: 'error',
    label: 'Filter main navigation to show {n} tests with errors',
    show: 'Filter sidebar to show {n} tests with errors',
    clear: 'Clear test error filter',
  },
  {
    value: 'status-value:warning',
    name: 'warnings',
    icon: WarningIcon,
    filter: 'warning',
    label: 'Filter main navigation to show {n} tests with warnings',
    show: 'Filter sidebar to show {n} tests with warnings',
    clear: 'Clear test warning filter',
  },
] as const satisfies { value: StatusValue; icon: Drawing; [key: string]: unknown }[];

function RunAll({ running }: { running: boolean }) {
  return (
    <Button
      emphasis="quiet"
      className={s['test-run']}
      data-key="run-all"
      title={t(running ? 'Running tests…' : 'Start all tests')}
      disabled={running}
      onClick={() => command({ action: 'run', triggeredBy: 'run-all' })}
    >
      <Icon name={PlayIcon} />
      {t(running ? 'Running…' : 'Run tests')}
    </Button>
  );
}

type Kind = (typeof KINDS)[number];

/** How many stories have the status, and a filter for them. */
function Filter({ app, kind, count }: { app: App; kind: Kind; count: number }) {
  const { value, name, filter, icon, label, show, clear } = kind;
  const active = state.testFilters.has(value);
  return (
    <ToggleButton
      emphasis="quiet"
      id={`${name}-found-filter`}
      data-key={name}
      className={cx(s['test-count'], s[`is-${filter}`])}
      pressed={active}
      aria-label={t(label, { n: count })}
      title={active ? t(clear) : t(show, { n: count })}
      onChange={(on) => {
        if (on) state.testFilters.add(value);
        else state.testFilters.delete(value);
        app.renderSidebar();
      }}
    >
      <Icon name={icon} />
      {count < 1000 ? count : '999+'}
    </ToggleButton>
  );
}

type TestBarProps = {
  app: App;
  /** How many statuses there are of each value. */
  counts: Partial<Record<string, number>>;
  /** Whether tests can be run from here. */
  runnable: boolean;
  running: boolean;
  collapsed: boolean;
  /** The id of what unfolds. */
  controls: string;
  onToggle: () => void;
  onClear: () => void;
};

export function TestBar(props: TestBarProps) {
  const { app, counts, runnable, running, collapsed, controls, onToggle, onClear } = props;
  const toggle = t(collapsed ? 'Expand testing module' : 'Collapse testing module');
  return (
    <>
      {runnable ? <RunAll running={running} /> : null}
      <span class={shell['spacer']} />
      {runnable ? (
        <Tool
          id="testing-module-collapse-toggle"
          data-key="collapse"
          className={cx(s['small-tool'], s['collapse'], !collapsed && s['is-open'])}
          title={toggle}
          aria-label={toggle}
          aria-expanded={collapsed ? 'false' : 'true'}
          aria-controls={controls}
          onClick={onToggle}
        >
          <Icon name={ChevronUpIcon} />
        </Tool>
      ) : null}
      {KINDS.map((kind) => {
        const count = counts[kind.value] ?? 0;
        return count === 0 ? null : <Filter key={kind.name} app={app} kind={kind} count={count} />;
      })}
      {Object.keys(counts).length === 0 ? null : (
        <Tool
          id="clear-statuses"
          data-key="clear"
          className={s['small-tool']}
          title={t(running ? 'Can’t clear statuses while tests are running' : 'Clear all statuses')}
          aria-label={t('Clear all statuses')}
          disabled={running}
          onClick={onClear}
        >
          <Icon name={TrashIcon} />
        </Tool>
      )}
    </>
  );
}
