/**
 * The `test` toolset: `test run` renders the chosen stories in headless Chrome (`soroe test`'s
 * runner) and reports component tests and accessibility checks in Markdown. Same arguments,
 * selection and output as Storybook 11's (addon-vitest), without Vitest.
 */
import { resolve, sep } from 'node:path';

import { array, boolean, union } from '#vendor/valibot.js';

import { text as limited } from '../../shared/model/text';
import { a11yOutcome, testFailed } from '../../shared/status/testWidgetState';
import type { IndexEntry } from '../../shared/types';
import { listChanged } from '../project/listChanged';
import { runTests, type TestOptions, type TestSummary } from '../runner/runner';
import { StoryInputs, type StoryInput } from './args';
import { findStoryIds } from './storyIds';
import {
  formatTestRun,
  isFailedRun,
  type RunData,
  type RunResult,
  type Selection,
} from './testFormat';
import { defineTool, type Project, type ToolContext, type Toolset } from './toolset';

type Input = {
  stories: StoryInput[] | undefined;
  files: string[] | undefined;
  changed: boolean | string | undefined;
  a11y: boolean;
};

/** The runner, swapped out by tests. */
export const testRunner: { run: (opts: TestOptions) => Promise<TestSummary> } = { run: runTests };

// One run at a time: two runs would fight over the browser and the build folder.
let queue: Promise<unknown> = Promise.resolve();

const LINE_NUMBER = /:\d+(?:-\d+)?$/u;

/** Story files (index import paths) that one of the filters points to. */
function matchFiles(root: string, files: string[], filters: string[]): string[] {
  return files.filter((file) => {
    const absolute = resolve(root, file);
    const lower = file.replace(/^\.\//u, '').toLowerCase();
    return filters.some((f) => {
      const target = resolve(root, f);
      return (
        lower.includes(f.toLowerCase()) || absolute === target || absolute.startsWith(target + sep)
      );
    });
  });
}

function toResult(summary: TestSummary, a11y: boolean): RunResult {
  const result: RunResult = {
    componentTestStatuses: [],
    a11yStatuses: [],
    componentTestCount: { success: 0, error: 0 },
    a11yCount: { success: 0, warning: 0, error: 0 },
    a11yReports: {},
    consoleOutput: [],
    storyIds: summary.results.map((r) => r.id),
  };
  summary.results.forEach((r) => {
    const failed = testFailed(r);
    result.componentTestStatuses.push({
      storyId: r.id,
      value: failed ? 'failed' : 'passed',
      description: [r.error, r.stack].filter((t) => t !== undefined).join('\n\n'),
    });
    (r.console ?? []).forEach(({ level, text }) => {
      const known = result.consoleOutput.find((o) => o.level === level && o.text === text);
      if (known === undefined) result.consoleOutput.push({ level, text, storyIds: [r.id] });
      else known.storyIds.push(r.id);
    });
    result.componentTestCount[failed ? 'error' : 'success'] += 1;
    // a story whose test failed has no accessibility result, as in Storybook
    const value = a11yOutcome(r);
    if (value === undefined || !a11y) return;
    result.a11yStatuses.push({ storyId: r.id, value, description: '' });
    result.a11yCount[value] += 1;
    if (r.a11y.length > 0) result.a11yReports[r.id] = r.a11y;
  });
  return result;
}

type Picked = {
  ids: Set<string> | undefined;
  selection: Selection | undefined;
  notFound: string[];
};

/** The stories the arguments choose, or the data of a call that runs nothing. */
async function pick(project: Project, input: Input): Promise<Picked | RunData> {
  const { stories, files, changed } = input;
  const filters = files !== undefined && files.length > 0 ? files : undefined;
  const changedOn = changed !== undefined && changed !== false;
  if (stories === undefined && filters === undefined && !changedOn)
    return { ids: undefined, selection: undefined, notFound: [] };
  const entries = Object.values(project.index.entries);
  const selection: Selection = { files: filters === undefined ? undefined : { filters } };
  const notFound: string[] = [];
  let candidates: Set<string> | undefined;
  let storyFiles: string[] | undefined;
  const narrow = (ids: string[]): void => {
    const before = candidates;
    candidates = new Set(before === undefined ? ids : ids.filter((id) => before.has(id)));
  };
  if (changedOn) {
    const since = typeof changed === 'string' ? changed : undefined;
    const list = await listChanged(project, since);
    if (typeof list === 'string') return { status: 'error', error: { message: list } };
    selection.changed = {
      storyCount: list.stories.length,
      since,
      changedConfigFiles: list.config,
    };
    if (stories === undefined) storyFiles = [...new Set(list.stories.map((s) => s.importPath))];
    else narrow(list.stories.map((s) => s.storyId));
  }
  if (stories !== undefined) {
    selection.inputStoryCount = stories.length;
    const found = findStoryIds(project.root, entries, stories);
    notFound.push(...found.flatMap((f) => ('errorMessage' in f ? [f.errorMessage] : [])));
    narrow(found.flatMap((f) => ('entry' in f ? [f.entry.id] : [])));
  }
  if (candidates?.size === 0 || storyFiles?.length === 0)
    return { status: 'no-stories', notFoundMessages: notFound, selection };
  if (filters === undefined && storyFiles === undefined) {
    selection.storyCount = candidates?.size;
    return { ids: candidates, selection, notFound };
  }
  // the story files to run, as Vitest would match them
  const storyEntries = entries.filter((e) => e.type === 'story');
  const allFiles = [...new Set(storyEntries.map((e) => e.importPath))];
  // `!test` stories are in the files but do not run
  const runnable = storyEntries.filter((e) => e.tags.includes('test'));
  const inChanged =
    storyFiles === undefined ? allFiles : allFiles.filter((f) => storyFiles.includes(f));
  const matched = filters === undefined ? inChanged : matchFiles(project.root, inChanged, filters);
  const ids = runnable
    .filter((e: IndexEntry) => matched.includes(e.importPath))
    .map((e) => e.id)
    .filter((id) => candidates?.has(id) ?? true);
  if (selection.files !== undefined) {
    selection.files.storyFileCount = matched.length;
    if (matched.length === 0 && !changedOn)
      notFound.push(
        `No story files found for ${filters?.map((f) => `\`${f}\``).join(', ') ?? ''}.`,
      );
  }
  selection.storyCount = ids.length;
  if (filters !== undefined && ids.length === 0)
    return { status: 'no-stories', notFoundMessages: notFound, selection };
  return { ids: new Set(ids), selection, notFound };
}

/** A story file with a syntax error has no stories: says so, not only that nothing was found. */
const whyMissing = (
  data: Extract<RunData, { status: 'no-stories' }>,
  { unreadable }: Project,
): RunData =>
  unreadable.length === 0
    ? data
    : {
        ...data,
        notFoundMessages: [
          ...data.notFoundMessages,
          'These story files could not be read, so their stories are missing:',
          ...unreadable.map((e) => `- ${e}`),
        ],
      };

async function testRun(project: Project, input: Input): Promise<RunData> {
  const picked = await pick(project, input);
  if ('status' in picked)
    return picked.status === 'no-stories' ? whyMissing(picked, project) : picked;
  try {
    const summary =
      project.runTests === undefined
        ? await testRunner.run({
            cwd: project.root,
            configDir: project.configDir,
            only: picked.ids,
            quiet: true,
            a11y: input.a11y,
            development: true,
          })
        : await project.runTests(picked.ids, input.a11y);
    return {
      status: 'completed',
      result: toResult(summary, input.a11y),
      selection: picked.selection,
      notFoundMessages: picked.notFound.length > 0 ? picked.notFound : undefined,
    };
  } catch (error) {
    return {
      status: 'error',
      error: { message: error instanceof Error ? error.message : String(error) },
    };
  }
}

/** An empty value would test every story, though the agent named some. */
function problemOf({ files, changed }: Input): string | undefined {
  if (files?.includes('') === true) return '`files`: an empty entry would match every story file.';
  if (files?.some((f) => LINE_NUMBER.test(f)) === true)
    return '`files`: a line number after a file is not supported. To test one story, pass it in stories.';
  return changed === '' ? '`changed`: pass true or a git ref, not an empty string.' : undefined;
}

async function run(
  input: Input,
  ctx: ToolContext,
): Promise<{ ok: boolean; markdown: string; data: unknown }> {
  const wrong = problemOf(input);
  if (wrong !== undefined) return { ok: false, markdown: wrong, data: { error: wrong } };
  const project = await ctx.project();
  const previous = queue;
  const done = Promise.withResolvers<undefined>();
  queue = done.promise;
  try {
    await previous;
    const data = await testRun(project, input);
    const markdown = formatTestRun(data, {
      a11y: input.a11y,
      a11yEnabled: project.a11y,
      argument: (cli, mcp) => (ctx.transport === 'cli' ? cli : mcp),
    });
    return { ok: !isFailedRun(data, input.a11y), markdown, data: { ...data, a11y: input.a11y } };
  } finally {
    done.resolve(undefined);
  }
}

export const testToolset: Toolset = {
  id: 'test',
  description: 'Run the story tests (render, play, accessibility) in headless Chrome.',
  tools: [
    defineTool({
      name: 'run',
      title: 'Run story tests',
      positional: 'files',
      description: () =>
        'Render stories in headless Chrome and report their tests: render errors, failed play functions and accessibility violations (with @soroe/addon-a11y).\nPass changed for the stories your changes affect, or files for some story files; leave both out to test every story.\nFor accessibility violations about the look (color contrast and similar), ask the user before changing styles.',
      args: {
        stories: {
          type: 'array',
          model: StoryInputs,
          description:
            'Stories to test, for quick feedback: `{ "storyId": "…" }` with ids from the docs or stories tools, or `{ "absoluteStoryPath": "…", "exportName": "…" }` when you are editing that story file. Leave this, `files` and `changed` out to test every story.',
        },
        files: {
          type: 'array',
          model: array(limited('FileFilter', { min: 0, max: 4096 })),
          description:
            'Story files to test: an entry picks the story files whose path contains it (ignoring case), or the file or folder it points to. Only story files match; for the stories of a changed component, use `changed`.',
        },
        changed: {
          type: 'boolean|string',
          model: union([boolean(), limited('GitRef', { min: 0, max: 1000 })]),
          description:
            'Test the story files of the stories `stories changed` lists (new, modified and affected). true for the uncommitted changes, or a git ref for what this branch committed since it forked from it, plus the uncommitted changes. With files or stories, only stories that match both run.',
        },
        a11y: {
          type: 'boolean',
          model: boolean(),
          description:
            'Report accessibility checks (default true). false for the component tests only.',
        },
      },
      run: ({ stories, files, changed, a11y = true }, ctx) =>
        run({ stories, files, changed, a11y }, ctx),
    }),
  ],
};
