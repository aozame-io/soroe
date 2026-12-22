import { readAnnotations } from './annotations';
import { viewportSize } from './client/addons';
/**
 * Stories as tests, independent of the test framework: every story of a CSF module becomes one
 * test that renders it into the DOM (preview → meta → story annotations, loaders, beforeEach),
 * runs its `play` function and, with `parameters.a11y.test: 'error'`, checks accessibility.
 *
 * Used by the Vitest plugin (`@soroe/soroe/vitest`) and by `@soroe/soroe/bun-test`.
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
import { fn } from './fn';
import { isRecord } from './guards';
import { ensureTestApi, playExtras } from './instrument';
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
  /** Renderer module (`@soroe/soroe/react`, `@soroe/soroe/vanilla`, `@soroe/soroe/hono` or your own). */
  renderer: unknown;
  /** Your preview file's default export (global decorators, parameters, globals). */
  preview?: unknown;
  /**
   * Globals of this run (a theme, a locale, a viewport), over the preview's `initialGlobals`. A
   * story's own `globals` still win.
   */
  initialGlobals?: Globals | undefined;
  /** Resizes the page before each story, where the test framework can (Vitest browser mode). */
  setViewport?: ((width: number, height: number) => Promise<void>) | undefined;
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
    throw new TypeError('soroe: the renderer module must export render() and unmount()');
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- render と unmount が関数であることは上で確かめた。引数の形はレンダラーの約束（RendererModule）に任せる
  return mod as RendererModule;
}

/** The preview file may be imported as a namespace (`import * as`) or its default export. */
export function toPreview(value: unknown): unknown {
  const preview = isRecord(value) && 'default' in value ? value['default'] : value;
  // A `definePreview` object: its addons' annotations and its own, composed.
  return isTagged(preview) ? composeProjectAnnotations([preview]) : preview;
}

/** An addon's preview module: its default export, or the module itself (named exports). */
function addonOf(mod: unknown): unknown {
  return isRecord(mod) && isRecord(mod['default']) ? mod['default'] : mod;
}

/** Composed previews by module, so that several stories files share one (its `beforeAll` runs once). */
const composedPreviews = new WeakMap<object, unknown>();

/**
 * The addons' preview modules and the user's preview file as one. Like the canvas, addon
 * annotations come first (the preview wraps them). Their `setup` hooks are for the catalog's
 * canvas and are not run here.
 */
export function projectPreview(addons: readonly unknown[], user: unknown): unknown {
  const key = [user, ...addons].find((m) => isRecord(m));
  const known = key === undefined ? undefined : composedPreviews.get(key);
  if (known !== undefined) return known;
  const preview = composeProjectAnnotations([...addons.map((a) => addonOf(a)), toPreview(user)]);
  if (key !== undefined) composedPreviews.set(key, preview);
  return preview;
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

/** Storybook's Vitest viewport when neither the globals nor the story choose one. */
const DEFAULT_VIEWPORT = { w: 1200, h: 900 };

/** The globals a run starts from: the preview's, then the run's own. */
const runGlobals = (options: Pick<StoryTestOptions, 'preview' | 'initialGlobals'>): Globals => ({
  ...initialGlobalsOf(toPreview(options.preview)),
  ...options.initialGlobals,
});

/** Renders one story into a fresh element in `document.body`, runs play and a11y, then cleans up. */
export async function runStory(
  prepared: PreparedStory,
  options: Omit<StoryTestOptions, 'title' | 'tags'>,
  globals: Globals = runGlobals(options),
): Promise<void> {
  const renderer = toRenderer(options.renderer);
  await beforeAllOnce(toPreview(options.preview));
  const { w, h } =
    viewportSize({ ...globals, ...prepared.storyGlobals }, prepared.parameters) ?? DEFAULT_VIEWPORT;
  await options.setViewport?.(w, h);
  const root = document.createElement('div');
  root.id = 'storybook-root';
  document.body.append(root);
  const args = withSpies(prepared);
  // `parameters.test`: spies are restored before each story unless it says otherwise
  const testApi = await ensureTestApi();
  testApi.resetMocks(prepared.parameters, args);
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
