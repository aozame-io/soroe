import { readAnnotations } from './annotations';
/**
 * Stories as tests, independent of the test framework: every story of a CSF module becomes one
 * test that renders it into the DOM (preview → meta → story annotations, loaders, beforeEach),
 * runs its `play` function and, with `parameters.a11y.test: 'error'`, checks accessibility.
 *
 * Used by the Vitest plugin (`web-catalog/vitest`) and by `web-catalog/bun-test`.
 * Needs a DOM: a real browser (Vitest browser mode) or happy-dom / jsdom.
 */
import { a11yMode, checkA11y } from './client/preview/a11y';
import { initialGlobalsOf } from './client/preview/previewAnnotations';
import {
  createContext,
  prepareStory,
  runAfterEach,
  runBeforeAll,
  runBeforeEach,
  storiesOf,
  withLoaders,
  type CsfModule,
  type PreparedStory,
} from './compose';
import { csfMeta, isTagged, storyTests } from './factoryTags';
import { fn, isMock } from './fn';
import { isRecord } from './guards';
import { playExtras } from './instrument';
import { createMounter, mountNotDestructured, NoStoryMountedError, type Mount } from './mountUtils';
import { composeProjectAnnotations } from './projectAnnotations';
import { rendererOptions } from './rendererOptions';
import type { Args, Globals, RendererModule } from './types';

/** Which stories become tests, by tag. A story is tested unless it has `!test`. */
export type TagFilter = {
  /** Only stories with at least one of these tags (default: every story). */
  include?: string[] | undefined;
  /** Stories with any of these tags are left out. */
  exclude?: string[] | undefined;
  /** Stories with any of these tags are reported as skipped. */
  skip?: string[] | undefined;
};

export type StoryTestOptions = {
  /** Renderer module (`web-catalog/react`, `web-catalog/vanilla`, `web-catalog/hono` or your own). */
  renderer: unknown;
  /** Your preview file's default export (global decorators, parameters, globals). */
  preview?: unknown;
  /** Title for stories whose meta has none (usually derived from the file path). */
  title?: string | undefined;
  tags?: TagFilter | undefined;
  /** Run axe-core for stories with `parameters.a11y.test: 'error'`. Default: true. */
  a11y?: boolean | undefined;
};

/** The part of a test framework the stories need: `describe` and `test` with `.skip`. */
export type TestApi = {
  describe: (name: string, fn: () => void) => unknown;
  test: ((name: string, fn: () => Promise<void>) => unknown) & {
    skip: (name: string, fn: () => Promise<void>) => unknown;
  };
};

function isFunction(v: unknown): v is (...args: never[]) => unknown {
  return typeof v === 'function';
}

/** A renderer comes in as a module namespace; check it instead of trusting it. */
export function toRenderer(value: unknown): RendererModule {
  const mod = isRecord(value) && isRecord(value['default']) ? value['default'] : value;
  if (!isRecord(mod) || !isFunction(mod['render']) || !isFunction(mod['unmount']))
    throw new TypeError('web-catalog: the renderer module must export render() and unmount()');
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- render と unmount が関数であることは上で確かめた。引数の形はレンダラーの約束（RendererModule）に任せる
  return mod as RendererModule;
}

/** The preview file may be imported as a namespace (`import * as`) or its default export. */
export function toPreview(value: unknown): unknown {
  const preview = isRecord(value) && 'default' in value ? value['default'] : value;
  // A `definePreview` object: its addons' annotations and its own, composed.
  return isTagged(preview) ? composeProjectAnnotations([preview]) : preview;
}

const hasAny = (tags: string[], wanted: string[] | undefined): boolean =>
  wanted?.some((t) => tags.includes(t)) === true;

export function testMode(tags: string[], filter: TagFilter = {}): 'run' | 'skip' | 'exclude' {
  if (tags.includes('!test') || hasAny(tags, filter.exclude)) return 'exclude';
  if (filter.include !== undefined && !hasAny(tags, filter.include)) return 'exclude';
  return hasAny(tags, filter.skip) ? 'skip' : 'run';
}

/** Action args without a value get a `fn()` spy, so `play` can assert that they were called. */
function withSpies(prepared: PreparedStory): Args {
  const spies = Object.entries(prepared.argTypes).flatMap(([key, at]) =>
    at.action !== undefined && at.action !== false && prepared.initialArgs[key] === undefined
      ? [[key, fn().mockName(typeof at.action === 'string' ? at.action : key)] as const]
      : [],
  );
  return { ...prepared.initialArgs, ...Object.fromEntries(spies) };
}

function clearSpies(args: Args): void {
  for (const v of Object.values(args)) if (isMock(v)) v.mockClear();
}

class StepError extends Error {
  override name = 'StepError';
}

async function runPlayFunction(
  prepared: PreparedStory,
  context: ReturnType<typeof createContext>,
  mount: Mount,
): Promise<void> {
  if (prepared.play === undefined) return;
  const steps: string[] = [];
  await prepared.play({
    ...context,
    ...(await playExtras(context.canvasElement)),
    mount: prepared.usesMount ? mount : mountNotDestructured,
    step: async (label, run) => {
      steps.push(label);
      try {
        await run();
      } catch (error) {
        // Only the innermost step names the failure; outer steps let it through as is.
        if (error instanceof StepError) throw error;
        const message = error instanceof Error ? error.message : String(error);
        throw new StepError(`play step "${steps.join(' › ')}" failed: ${message}`, {
          cause: error,
        });
      } finally {
        steps.pop();
      }
    },
  });
}

async function checkAccessibility(prepared: PreparedStory, root: HTMLElement): Promise<void> {
  if (a11yMode(prepared.parameters) !== 'error') return;
  const violations = await checkA11y(root, prepared.parameters);
  if (violations.length === 0) return;
  const lines = violations.map(
    (v) => `  ${v.impact}: ${v.help} (${v.id}) at ${v.nodes.map((n) => n.target).join(', ')}`,
  );
  throw new Error(`accessibility violations:\n${lines.join('\n')}`);
}

/** The preview's `beforeAll`, run once per preview object before its first story (as the Vitest addon does). */
const beforeAllRuns = new WeakMap<object, Promise<unknown>>();
function beforeAllOnce(preview: unknown): Promise<unknown> {
  if (typeof preview !== 'object' || preview === null) return Promise.resolve();
  let run = beforeAllRuns.get(preview);
  if (run === undefined) {
    run = runBeforeAll(readAnnotations(preview).beforeAll);
    beforeAllRuns.set(preview, run);
  }
  return run;
}

/** Renders one story into a fresh element in `document.body`, runs play and a11y, then cleans up. */
export async function runStory(
  prepared: PreparedStory,
  options: Omit<StoryTestOptions, 'title' | 'tags'>,
  globals: Globals = initialGlobalsOf(toPreview(options.preview)),
): Promise<void> {
  const renderer = toRenderer(options.renderer);
  await beforeAllOnce(toPreview(options.preview));
  const root = document.createElement('div');
  root.id = 'storybook-root';
  document.body.append(root);
  const args = withSpies(prepared);
  clearSpies(args);
  let cleanupHooks: (() => Promise<void>) | undefined;
  try {
    const context = await withLoaders(prepared, createContext(prepared, args, globals, root));
    cleanupHooks = await runBeforeEach(prepared, context);
    const mounter = createMounter(
      prepared,
      context,
      (storyFn) => renderer.render(storyFn, root, context),
      root,
    );
    const playing = prepared.play !== undefined;
    if (!(playing && prepared.usesMount)) await mounter.renderStory();
    await runPlayFunction(prepared, context, mounter.mount);
    if (!mounter.mounted) throw new NoStoryMountedError();
    await runAfterEach(prepared, context);
    if (options.a11y !== false) await checkAccessibility(prepared, root);
  } finally {
    await cleanupHooks?.();
    renderer.unmount(root);
    root.remove();
  }
}

/** Prepares every story of a CSF module, in export order. */
export function prepareStories(mod: CsfModule, options: StoryTestOptions): PreparedStory[] {
  const renderer = toRenderer(options.renderer);
  const preview = toPreview(options.preview) ?? {};
  const prepare = (exportName: string, story: unknown): PreparedStory =>
    prepareStory(
      exportName,
      story,
      csfMeta(mod),
      preview,
      options.title,
      rendererOptions(renderer),
    );
  // A story's `.test()`s (CSF Factories) follow it, as in the index.
  const out: PreparedStory[] = [];
  for (const exportName of storiesOf(mod)) {
    out.push(prepare(exportName, mod[exportName]));
    for (const t of storyTests(mod[exportName])) out.push(prepare(exportName, t));
  }
  return out;
}

/**
 * Registers one test per story with the given framework:
 * `describe(<title>) › test(<story name>)`, like Storybook's Vitest addon.
 */
export function registerStoryTests(
  mod: CsfModule,
  options: StoryTestOptions & TestApi,
): PreparedStory[] {
  const { describe, test, ...rest } = options;
  const stories = prepareStories(mod, rest);
  const title = stories[0]?.title ?? rest.title ?? 'Stories';
  describe(title, () => {
    for (const prepared of stories) {
      const mode = testMode(prepared.tags, rest.tags);
      if (mode === 'exclude') continue;
      const run = async () => {
        await runStory(prepared, rest);
      };
      // A `.test()` is named after its story too: `Primary › renders the label`.
      const parent = stories.find((p) => p.id === prepared.id);
      const name =
        parent === prepared ? prepared.name : `${String(parent?.name)} › ${prepared.name}`;
      if (mode === 'skip') test.skip(name, run);
      else test(name, run);
    }
  });
  return stories;
}
