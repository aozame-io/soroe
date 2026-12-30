/**
 * The `inspect` toolset (soroe's own, not in Storybook): render one story in headless Chrome, the
 * way `soroe test` does (loaders, play and all), and show an agent what came out: its HTML, its
 * accessibility tree or a screenshot. With `args` and `globals` the agent can try other states
 * without writing a story.
 */
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';

import { check, pipe, transform } from '#vendor/valibot.js';

import { isRecord } from '../../shared/guards';
import { Table } from '../../shared/model/lists';
import { Path, StoryId } from '../../shared/model/names';
import { read } from '../../shared/model/read';
import { text } from '../../shared/model/text';
import { withTimeout } from '../../shared/timeout';
import type { IndexEntry } from '../../shared/types';
import type { StoryResult } from '../../ui/preview/recorder';
import { serveDir, serverUrl } from '../build/serveStatic';
import { buildStatic } from '../build/static';
import { openView } from '../runner/runnerPage';
import { capture, prepare, setViewport } from '../visual/visualCapture';
import { ViewportModel } from '../visual/visualModel';
import type { Viewport } from '../visual/visualSettings';
import { AxTree, formatAxTree, MAX_HTML, STORY_HTML } from './inspectPage';
import { findStoryIds } from './storyIds';
import { defineTool, type Project, type Tool, type ToolContext, type Toolset } from './toolset';

const TIMEOUT = 15_000;

type Shown = { entry: IndexEntry; result: StoryResult; view: Bun.WebView; viewport: Viewport };
type Result = Awaited<ReturnType<Tool['run']>>;

/** Opens a browser on the project's built catalog, while `inside` runs. */
async function withBrowser<T>(
  { root, configDir }: Project,
  inside: (view: Bun.WebView) => Promise<T>,
): Promise<T> {
  const outDir = await mkdtemp(join(tmpdir(), 'soroe-inspect-'));
  let server: ReturnType<typeof Bun.serve> | undefined;
  let view: Bun.WebView | undefined;
  try {
    await buildStatic({ cwd: root, configDir, previewOnly: true, outDir, quiet: true });
    server = serveDir(outDir, { port: 0, hostname: '127.0.0.1' });
    view = await openView(`${serverUrl(server)}iframe.html`, undefined, TIMEOUT);
    return await inside(view);
  } finally {
    view?.close();
    await server?.stop(true);
    await rm(outDir, { recursive: true, force: true });
  }
}

// One browser at a time: inspecting is for one story, not a batch.
let queue: Promise<unknown> = Promise.resolve();

type Input = {
  storyId: StoryId;
  args: Record<string, unknown> | undefined;
  globals: Record<string, unknown> | undefined;
  viewport: Viewport | undefined;
};

async function show(
  project: Project,
  { storyId, args = {}, globals = {}, viewport }: Input,
  use: (shown: Shown) => Promise<Result>,
): Promise<Result> {
  const entries = Object.values(project.index.entries);
  const [found] = findStoryIds(project.root, entries, [{ storyId }]);
  if (found === undefined || 'errorMessage' in found || found.entry.type !== 'story') {
    const message =
      found !== undefined && 'errorMessage' in found
        ? found.errorMessage
        : `\`${storyId}\` is a docs page, not a story.`;
    return { ok: false, markdown: message, data: { error: message } };
  }
  const previous = queue;
  const done = Promise.withResolvers<undefined>();
  queue = done.promise;
  try {
    await previous;
    return await withBrowser(project, async (view) => {
      if (viewport !== undefined) await setViewport(view, viewport);
      const raw: unknown = await withTimeout(
        view.evaluate(
          `globalThis.__SOROE__.test(${JSON.stringify(found.entry.id)}, ${JSON.stringify(globals)}, ${JSON.stringify(args)})`,
        ),
        TIMEOUT,
        found.entry.id,
      );
      if (!isRecord(raw)) throw new Error('unexpected result from the preview');
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the preview's recorder result
      const result = raw as StoryResult;
      return use({
        entry: found.entry,
        result,
        view,
        viewport: viewport ?? { width: 1024, height: 768 },
      });
    });
  } finally {
    done.resolve(undefined);
  }
}

/** The heading of every answer: which story, and whether it rendered and played. */
function heading({ entry, result }: Shown): string {
  const failed = result.error !== undefined || result.play === 'failed';
  const state = failed
    ? `**The story failed:** ${result.error ?? 'the play function failed'}`
    : result.play === undefined
      ? 'Rendered.'
      : 'Rendered; the play function passed.';
  return `# ${entry.title} / ${entry.name} (\`${entry.id}\`)\n\n${state}`;
}

/** `375x667`, or a width alone. */
const PageSize = pipe(
  text('PageSize', { min: 1, max: 100 }),
  check(
    (size) => /^\d+(?:x\d+)?$/u.test(size),
    'expected a size such as `375x667`, or a width in pixels',
  ),
  transform((size): unknown => (/^\d+$/u.test(size) ? Number(size) : size)),
  ViewportModel,
);

const STORY_ARGS = {
  storyId: {
    type: 'string',
    required: true,
    model: StoryId,
    description: 'The id of the story (from the docs or stories tools).',
  },
  args: {
    type: 'object',
    model: Table,
    description:
      'Args to render the story with, on top of its own (`{ "disabled": true }`): try a state without writing a story.',
  },
  globals: {
    type: 'object',
    model: Table,
    description: 'Globals to render with, such as `{ "theme": "dark" }` or `{ "locale": "ja" }`.',
  },
  viewport: {
    type: 'string',
    model: PageSize,
    description: 'Size of the page, `375x667` or a width in pixels (default 1024x768).',
  },
} as const satisfies Tool['args'];

const dom = defineTool({
  name: 'dom',
  title: 'Show the HTML of a story',
  description: () =>
    "Render a story in headless Chrome (loaders and play function included) and print the HTML it put on the page, indented. Use it to check what a component really renders: structure, attributes, classes and text. soroe's own elements, scripts and styles are left out.",
  args: STORY_ARGS,
  run: async (input, ctx) =>
    show(await ctx.project(), input, async (shown) => {
      const raw: unknown = await shown.view.evaluate(STORY_HTML);
      const all = typeof raw === 'string' ? raw : '';
      const cut = all.length > MAX_HTML;
      const body = cut ? all.slice(0, MAX_HTML) : all;
      const note = cut
        ? `\n\n(cut at ${String(MAX_HTML)} of ${String(all.length)} characters)`
        : '';
      const markdown = `${heading(shown)}\n\n${all === '' ? 'The story put no HTML on the page.' : `\`\`\`html\n${body}\n\`\`\`${note}`}`;
      return {
        ok: true,
        markdown,
        data: { storyId: shown.entry.id, result: shown.result, html: all },
      };
    }),
});

const a11yTree = defineTool({
  name: 'a11y-tree',
  title: 'Show the accessibility tree of a story',
  description: () =>
    'Render a story in headless Chrome and print its accessibility tree: the roles, names and states (checked, expanded, disabled…) that screen readers and `getByRole` queries see. Use it to write role-based queries in play functions and to check that every control has a name.',
  args: STORY_ARGS,
  run: async (input, ctx) =>
    show(await ctx.project(), input, async (shown) => {
      await shown.view.cdp('Accessibility.enable');
      const raw: unknown = await shown.view.cdp('Accessibility.getFullAXTree');
      const tree = formatAxTree(read(AxTree, raw)?.nodes ?? []);
      const markdown = `${heading(shown)}\n\n${tree === '' ? 'The page has no accessible content.' : `\`\`\`\n${tree}\n\`\`\``}`;
      return { ok: true, markdown, data: { storyId: shown.entry.id, result: shown.result, tree } };
    }),
});

const OUTSIDE = Symbol('outside the project');

function screenshotPath(
  ctx: ToolContext,
  path: string | undefined,
  id: string,
  root: string,
): string | typeof OUTSIDE | undefined {
  if (path !== undefined) {
    const file = resolve(root, path);
    // An agent over MCP acts on what it read, which may be someone else's text: it writes inside
    // the project only. On the command line the user chose the path.
    // …and only an image file, so that it cannot replace a source file
    if (ctx.transport !== 'cli' && !(file.startsWith(root + sep) && file.endsWith('.png')))
      return OUTSIDE;
    return file;
  }
  return ctx.transport === 'cli' ? join(tmpdir(), 'soroe-screenshots', `${id}.png`) : undefined;
}

const screenshot = defineTool({
  name: 'screenshot',
  title: 'Take a screenshot of a story',
  description: () =>
    "Render a story in headless Chrome and take a PNG of the story's box, as the visual tests do. On the command line the image is saved to a file (`path`, or a temporary folder) for you to open; over MCP it comes back as an image. Use it to check how a change looks.",
  args: {
    ...STORY_ARGS,
    path: {
      type: 'string',
      model: Path,
      description:
        'Where to save the PNG (relative to the project). Over MCP, only when given, and only a `.png` inside the project.',
    },
  },
  run: async (input, ctx) => {
    const project = await ctx.project();
    if (screenshotPath(ctx, input.path, '', project.root) === OUTSIDE) {
      const markdown = `\`path\` must be a \`.png\` file inside the project, got \`${input.path ?? ''}\`.`;
      return { ok: false, markdown, data: { error: markdown } };
    }
    return show(project, input, async (shown) => {
      const { area } = await prepare(shown.view, {});
      const png = await capture(shown.view, area, shown.viewport);
      await shown.view.evaluate('globalThis.__SOROE__.endCapture()');
      const found = screenshotPath(ctx, input.path, shown.entry.id, project.root);
      const file = found === OUTSIDE ? undefined : found;
      if (file !== undefined) {
        await mkdir(resolve(file, '..'), { recursive: true });
        await Bun.write(file, png);
      }
      const size = `${String(Math.round(area.width))}×${String(Math.round(area.height))}`;
      const where = file === undefined ? '' : ` Saved to \`${file}\`.`;
      return {
        ok: true,
        markdown: `${heading(shown)}\n\nScreenshot of the story (${size} px).${where}`,
        data: {
          storyId: shown.entry.id,
          result: shown.result,
          file,
          width: area.width,
          height: area.height,
        },
        image: { data: png.toBase64(), mimeType: 'image/png' },
      };
    });
  },
});

export const inspectToolset: Toolset = {
  id: 'inspect',
  description: 'Render one story in headless Chrome and show its HTML, accessibility tree or look.',
  tools: [dom, a11yTree, screenshot],
};
