/**
 * The Markdown of `test run`, section by section as Storybook 11's addon-vitest writes it:
 * passing and failing stories, accessibility violations, and a result with the verdict.
 */
import { isAbsolute, relative } from 'node:path';

import type { A11yViolation } from '../../shared/channel/channel';

export type Selection = {
  files?: { filters: string[]; storyFileCount?: number | undefined } | undefined;
  changed?:
    | {
        storyCount: number;
        since?: string | undefined;
        changedConfigFiles: string[];
      }
    | undefined;
  inputStoryCount?: number | undefined;
  storyCount?: number | undefined;
};

type Status<V> = { storyId: string; value: V; description: string };

export type RunResult = {
  componentTestStatuses: Status<'passed' | 'failed'>[];
  a11yStatuses: Status<'success' | 'warning' | 'error'>[];
  componentTestCount: { success: number; error: number };
  a11yCount: { success: number; warning: number; error: number };
  /** Violations of the stories whose check found some, by story id. */
  a11yReports: Record<string, A11yViolation[]>;
  /** Warnings and errors the stories wrote to the console, each with the stories that did. */
  consoleOutput: { level: 'warning' | 'error'; text: string; storyIds: string[] }[];
  storyIds: string[];
};

export type RunData =
  | { status: 'no-stories'; notFoundMessages: string[]; selection?: Selection | undefined }
  | {
      status: 'completed';
      result: RunResult;
      selection?: Selection | undefined;
      notFoundMessages?: string[] | undefined;
    }
  | { status: 'error'; error: { message: string } };

export type FormatOptions = {
  /** The `a11y` argument: false skips the accessibility part. */
  a11y: boolean;
  /** Whether @soroe/addon-a11y is in the project's addons. */
  a11yEnabled: boolean;
  /** How an argument is written: the CLI flag or the MCP argument. */
  argument: (cli: string, mcp: string) => string;
};

const pluralize = (n: number, one: string, many = `${one}s`): string =>
  `${String(n)} ${n === 1 ? one : many}`;
const code = (value: string): string => `\`${value}\``;

function displayPath(file: string): string {
  if (!isAbsolute(file)) return file;
  const fromCwd = relative(process.cwd(), file);
  return fromCwd.startsWith('..') ? file : fromCwd;
}

const filterList = (filters: string[]): string =>
  filters.map((f) => code(displayPath(f))).join(', ');

const A11Y_CHECK_FAILED = 'The accessibility check failed; see Accessibility Violations below.';
const A11Y_GUIDANCE =
  'Accessibility violations: fix only what your change caused, and report the rest. For visual ones such as color contrast, ask before changing the design.';

const CONSOLE_GUIDANCE =
  'Console output does not fail a story, but often shows a mistake: check the messages your change caused.';

const violationCount = (reports: Record<string, A11yViolation[]>): number =>
  Object.values(reports).reduce((n, list) => n + list.length, 0);

function failures(result: RunResult, a11y: boolean): [string, number][] {
  return [
    [pluralize(result.componentTestCount.error, 'component test'), result.componentTestCount.error],
    [
      pluralize(a11y ? result.a11yCount.error : 0, 'accessibility check'),
      a11y ? result.a11yCount.error : 0,
    ],
  ];
}

function a11yViolationsSection(reports: Record<string, A11yViolation[]>): string | undefined {
  const sections = Object.entries(reports).flatMap(([storyId, violations]) =>
    violations.map((v) => {
      const nodes = v.nodes
        .map((node) => [`- **Impact**: ${v.impact}`, `  **Element**: ${node.html}`].join('\n'))
        .join('\n');
      return `### ${storyId} - ${v.id}\n\n${v.help}\n\n#### Affected Elements\n${nodes}`;
    }),
  );
  return sections.length === 0
    ? undefined
    : `## Accessibility Violations\n\n${sections.join('\n\n')}`;
}

/** Different console messages printed, and stories named for each. */
const MAX_CONSOLE = 20;
const MAX_CONSOLE_STORIES = 5;

/** soroe's own section: Storybook prints none of what a story writes to the console. */
function consoleSection(output: RunResult['consoleOutput']): string | undefined {
  if (output.length === 0) return undefined;
  const items = output.slice(0, MAX_CONSOLE).map(({ level, text, storyIds }) => {
    const more = storyIds.length - MAX_CONSOLE_STORIES;
    const where = [
      ...storyIds.slice(0, MAX_CONSOLE_STORIES),
      ...(more > 0 ? [`${String(more)} more`] : []),
    ].join(', ');
    return `- **${level}** in ${where}:\n${text.replaceAll(/^/gmu, '  ')}`;
  });
  const left = output.length - MAX_CONSOLE;
  return [
    '## Console Output',
    '',
    ...items,
    ...(left > 0 ? [`- ${String(left)} more messages are not shown.`] : []),
  ].join('\n');
}

function a11yCounts(counts: RunResult['a11yCount'], enabled: boolean): string {
  const { success, warning, error } = counts;
  const checked = success + warning + error;
  if (checked === 0)
    return enabled
      ? 'Accessibility: not checked.'
      : 'Accessibility: not checked (@soroe/addon-a11y is not in `addons`).';
  const stories = pluralize(checked, 'story', 'stories');
  if (warning === 0 && error === 0) return `Accessibility: ${stories} checked, no violations.`;
  const parts = [
    success > 0 ? `${String(success)} without violations` : undefined,
    warning > 0
      ? `${String(warning)} with violations reported as warnings, which do not fail the run`
      : undefined,
    error > 0 ? `${String(error)} failing the run` : undefined,
  ].filter((p) => p !== undefined);
  return `Accessibility: ${stories} checked; ${parts.join('; ')}.`;
}

function a11yResult(result: RunResult, opts: FormatOptions): string {
  if (!opts.a11y) return 'Accessibility: skipped (a11y: false).';
  const counts = a11yCounts(result.a11yCount, opts.a11yEnabled);
  return result.componentTestCount.error > 0
    ? `${counts} Stories with a failing component test get no accessibility result.`
    : counts;
}

const sinceRef = (since: string | undefined): string =>
  since === undefined ? '' : ` since ${code(since)}`;

function changedNotes(changed: Selection['changed']): string[] {
  if (changed === undefined || changed.changedConfigFiles.length === 0) return [];
  return [
    `Changed config files, which can affect every story: ${changed.changedConfigFiles.map(code).join(', ')}.`,
  ];
}

function selectionLine(selection: Selection): string | undefined {
  const parts: string[] = [];
  if (selection.files !== undefined) {
    const { filters, storyFileCount = 0 } = selection.files;
    parts.push(
      `${pluralize(storyFileCount, 'story file')} ${storyFileCount === 1 ? 'matches' : 'match'} ${filterList(filters)}`,
    );
  }
  if (selection.changed !== undefined)
    parts.push(
      `${pluralize(selection.changed.storyCount, 'changed story', 'changed stories')}${sinceRef(selection.changed.since)}`,
    );
  const selected = selection.storyCount;
  if (parts.length === 0 || selected === undefined) return undefined;
  return `${parts.join('; ')}: selected ${pluralize(selected, 'story', 'stories')}.`;
}

function resultSection(
  result: RunResult,
  opts: FormatOptions,
  selection: Selection | undefined,
  notFound: string[],
): string {
  const testFailures = failures(result, opts.a11y)
    .filter(([, n]) => n > 0)
    .map(([text]) => `${text} failed`);
  const all = [
    ...(notFound.length > 0 ? [`${pluralize(notFound.length, 'argument')} not used`] : []),
    ...testFailures,
  ];
  const passed = result.componentTestCount.success;
  const passedTail =
    passed > 0 && testFailures.length === 0
      ? `; ${pluralize(passed, 'component test')} passed`
      : '';
  const verdict =
    all.length > 0
      ? `Failed: ${all.join(', ')}${passedTail}.`
      : passed === 0
        ? 'No component tests ran.'
        : `Passed: ${pluralize(passed, 'component test')} passed.`;
  const lines = [
    ...[selection === undefined ? undefined : selectionLine(selection)].filter(
      (l) => l !== undefined,
    ),
    ...changedNotes(selection?.changed),
    ...notFound,
    verdict,
    a11yResult(result, opts),
    ...(opts.a11y && violationCount(result.a11yReports) > 0 ? [A11Y_GUIDANCE] : []),
    ...(result.consoleOutput.length > 0 ? [CONSOLE_GUIDANCE] : []),
  ];
  return `## Result\n\n${lines.join('\n')}`;
}

function completed(
  result: RunResult,
  opts: FormatOptions,
  selection: Selection | undefined,
  notFound: string[],
): string {
  const a11yFailing = new Set(
    opts.a11y ? result.a11yStatuses.filter((s) => s.value === 'error').map((s) => s.storyId) : [],
  );
  const passing = result.componentTestStatuses.filter(
    (s) => s.value === 'passed' && !a11yFailing.has(s.storyId),
  );
  const failing = result.componentTestStatuses.filter(
    (s) => s.value === 'failed' || a11yFailing.has(s.storyId),
  );
  const sections: string[] = [];
  if (passing.length > 0)
    sections.push(`## Passing Stories\n\n- ${passing.map((s) => s.storyId).join('\n- ')}`);
  if (failing.length > 0) {
    const list = failing.map((s) => {
      const details =
        s.value === 'failed' ? s.description || 'No failure details available.' : A11Y_CHECK_FAILED;
      return `### ${s.storyId}\n\n${details}`;
    });
    sections.push(`## Failing Stories\n\n${list.join('\n\n')}`);
  }
  const violations = opts.a11y ? a11yViolationsSection(result.a11yReports) : undefined;
  if (violations !== undefined) sections.push(violations);
  const written = consoleSection(result.consoleOutput);
  if (written !== undefined) sections.push(written);
  sections.push(resultSection(result, opts, selection, notFound));
  return sections.join('\n\n');
}

function noStories(
  notFound: string[],
  selection: Selection | undefined,
  opts: FormatOptions,
): string {
  if (notFound.length > 0)
    return `No stories found matching the provided input.\n\n${notFound.join('\n')}`;
  if (selection?.files?.storyFileCount === 0)
    return `No story files found for ${filterList(selection.files.filters)}, so no tests ran.`;
  const changed = selection?.changed;
  if (changed !== undefined) {
    const what = `${changed.storyCount > 0 ? 'None of the selected stories changed' : 'No stories changed'}${sinceRef(changed.since)}`;
    const more = [
      ...(changed.since === undefined
        ? [`a ref (${code(opts.argument('--changed main', 'changed: "main"'))})`]
        : []),
      ...(selection?.files === undefined ? ['story files'] : []),
    ];
    return [
      `${what}, so no tests ran.`,
      ...changedNotes(changed),
      ...(more.length > 0 ? [`To test more, pass ${more.join(' or ')}.`] : []),
    ].join('\n');
  }
  return selection?.files !== undefined && (selection.inputStoryCount ?? 0) > 0
    ? 'None of the given story IDs is in the matched story files, so no tests ran.'
    : 'No stories were given, so no tests ran.';
}

/** The run as Markdown. */
export function formatTestRun(data: RunData, opts: FormatOptions): string {
  if (data.status === 'error') return `Error: ${data.error.message}`;
  if (data.status === 'no-stories') return noStories(data.notFoundMessages, data.selection, opts);
  return completed(data.result, opts, data.selection, data.notFoundMessages ?? []);
}

/** Whether the run fails the call (exit code 1, or an MCP error). */
export function isFailedRun(data: RunData, a11y: boolean): boolean {
  if (data.status === 'error') return true;
  if (data.status === 'no-stories') return data.notFoundMessages.length > 0;
  return (
    failures(data.result, a11y).some(([, n]) => n > 0) || (data.notFoundMessages?.length ?? 0) > 0
  );
}
