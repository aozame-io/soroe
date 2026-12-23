/**
 * What the test widget at the bottom of the sidebar shows. The dev server holds it
 * (./controller.ts) and sends it to every open catalog page; a page only sends commands back.
 */
import type { StoryResult } from '../client/preview/recorder';
import { isRecord, stringArray } from '../guards';
import type { Status, StatusValue } from '../status/statusStore';

/** Storybook's status types of the Vitest addon, so that addons which read them work here too. */
export const COMPONENT_TEST_TYPE_ID = 'storybook/component-test';
export const A11Y_TYPE_ID = 'storybook/a11y';

/** The checkboxes of the widget. Interactions always run. */
export type TestConfig = { coverage: boolean; a11y: boolean };

export type CoverageSummary = {
  percentage: number;
  status: 'positive' | 'warning' | 'negative';
};

/** Istanbul's watermarks, which Storybook colours the coverage by. */
const LOW = 50;
const HIGH = 80;

export const coverageSummary = (percent: number): CoverageSummary => {
  const percentage = Math.round(percent);
  return {
    percentage,
    status: percentage < LOW ? 'negative' : percentage < HIGH ? 'warning' : 'positive',
  };
};

export type TestWidgetState = {
  status: 'pending' | 'running' | 'succeeded' | 'crashed';
  config: TestConfig;
  /** Watch mode: tests of the stories a saved file affects run by themselves. */
  watching: boolean;
  cancelling: boolean;
  /** Why the last run did not complete (the build failed, no Chrome). */
  fatalError?: { message: string; stack?: string | undefined } | undefined;
  run: {
    /**
     * Storybook's names: `run-all` and `global` (the widget's two buttons), `watch`,
     * `external:<who>` (an agent), or the kind of sidebar row it was started from.
     */
    triggeredBy?: string | undefined;
    total?: number | undefined;
    success: number;
    error: number;
    finishedAt?: number | undefined;
    coverage?: CoverageSummary | undefined;
  };
};

export const INITIAL_STATE: TestWidgetState = {
  status: 'pending',
  config: { coverage: false, a11y: false },
  watching: false,
  cancelling: false,
  run: { success: 0, error: 0 },
};

export type TestWidgetMessage = { type: 'tests'; state: TestWidgetState };

export type TestCommand =
  | { action: 'run'; triggeredBy: string; storyIds?: string[] | undefined }
  | { action: 'cancel' }
  | { action: 'watch'; to: boolean }
  | { action: 'config'; config: TestConfig }
  /** "Clear all statuses" also forgets the coverage. */
  | { action: 'clear' };

/** The runs that test everything, the only ones with coverage. */
export const isFullRun = (triggeredBy: string | undefined): boolean =>
  triggeredBy === 'global' || triggeredBy === 'run-all';

export function toTestConfig(value: unknown): TestConfig {
  const raw = isRecord(value) ? value : {};
  return { coverage: raw['coverage'] === true, a11y: raw['a11y'] === true };
}

/** A command from a page's socket; `undefined` for anything else. */
export function toTestCommand(value: unknown): TestCommand | undefined {
  if (!isRecord(value)) return undefined;
  const { action, triggeredBy, storyIds } = value;
  if (action === 'cancel' || action === 'clear') return { action };
  if (action === 'watch') return { action, to: value['to'] === true };
  if (action === 'config') return { action, config: toTestConfig(value['config']) };
  const ids = stringArray(storyIds);
  if (action !== 'run' || typeof triggeredBy !== 'string') return undefined;
  return storyIds !== undefined && ids === undefined
    ? undefined
    : { action, triggeredBy, storyIds: ids };
}

/** The story's test failed (accessibility violations are counted on their own). */
export const testFailed = (r: StoryResult): boolean => r.error !== undefined || r.play === 'failed';

/** The outcome of a story's accessibility check; none when it was off or its test failed, as in Storybook. */
export function a11yOutcome(r: StoryResult): 'success' | 'warning' | 'error' | undefined {
  if (testFailed(r) || r.a11yMode === 'off') return undefined;
  if (r.a11y.length === 0) return 'success';
  return r.a11yMode === 'error' ? 'error' : 'warning';
}

/** The sidebar statuses of a finished story. */
export function statusesOf(r: StoryResult): Status[] {
  const status = (typeId: string, value: StatusValue, title: string, description: string) => ({
    storyId: r.id,
    typeId,
    value,
    title,
    description,
    sidebarContextMenu: false,
  });
  const a11y = a11yOutcome(r);
  return [
    status(
      COMPONENT_TEST_TYPE_ID,
      testFailed(r) ? 'status-value:error' : 'status-value:success',
      'Component tests',
      r.error ?? '',
    ),
    ...(a11y === undefined
      ? []
      : [status(A11Y_TYPE_ID, `status-value:${a11y}`, 'Accessibility tests', '')]),
  ];
}
