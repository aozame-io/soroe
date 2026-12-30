/**
 * Portable stories: reuse stories in unit tests (bun:test, vitest, jest).
 *
 *   import * as stories from './Button.stories';
 *   const { Primary } = composeStories(stories, { renderer });
 *   await Primary.run();                  // renders it, runs play, stays mounted
 *   render(Primary());                    // -> React element / HTML / Node
 *   Primary.args                          // composed args
 */
import { readAnnotations } from '../../shared/csf/annotations';
import { csfMeta } from '../../shared/csf/factoryTags';
import type {
  Args,
  Globals,
  Parameters,
  PlayContext,
  Preview,
  StoryContext,
} from '../../shared/types';
import { ensureTestApi, playExtras } from '../testing/instrument';
import { runAfterEach } from './afterEach';
import { runBeforeEach } from './beforeHooks';
import {
  createContext,
  prepareStory,
  storiesOf,
  withLoaders,
  type CsfModule,
  type PreparedStory,
} from './compose';
import type { PreviewFactory } from './csfFactories';
import { createMounter, mountNotDestructured, NoStoryMountedError, type Mount } from './mountUtils';
import { initialGlobalsOf } from './previewAnnotations';
import { cleanupHooks, runEffects } from './previewHooks';
import { composeProjectAnnotations } from './projectAnnotations';
import { rendererOptions } from './rendererOptions';
import { checkAccessibility, runPlayFunction, toRenderer, withSpies } from './storyRun';

/** Parts of the story's context to replace: `args`, `canvasElement`, `globals`... */
export type RunContext<TArgs = Args> = Partial<Omit<PlayContext<TArgs>, 'args'>> & {
  args?: Partial<TArgs> | undefined;
};

export type ComposedStory<TArgs extends Args = Args> = ((extraArgs?: Partial<TArgs>) => unknown) & {
  id: string;
  storyName: string;
  args: Args;
  argTypes: Record<string, unknown>;
  parameters: Parameters;
  tags: string[];
  /** The preview's `initialGlobals` with the story's `globals`. */
  globals: Globals;
  /**
   * Runs the whole story as the catalog does: loaders, `beforeEach`, render, `play`, `afterEach` and
   * the accessibility check (`parameters.a11y.test: 'error'`). Needs the `renderer`. Renders into
   * `canvasElement`, or a new element in `<body>`, and leaves the story there until the next `run()`
   * or `load()`. As in Storybook, `args` given here replace all of the story's.
   */
  run: (context?: RunContext<TArgs>) => Promise<void>;
  /**
   * Runs the loaders and `beforeEach` (after cleaning up the story that ran before), so that the
   * component rendered afterwards gets `loaded`.
   */
  load: () => Promise<void>;
  /** Run the play function against an element where the story is mounted (default: `<body>`). */
  play?: ((context?: RunContext<TArgs>) => Promise<void>) | undefined;
};

type ComposeOptions = {
  exportName?: string | undefined;
  preview?: Preview | undefined;
  /** Renderer module (`import * as renderer from '@soroe/soroe/react'`): `run()` needs one. */
  renderer?: unknown;
  /** Render for stories without `render`. Comes with `renderer`. */
  defaultRender?: ((component: unknown, args: Args) => unknown) | undefined;
};

let globalAnnotations: Preview = {};
let globalRenderer: unknown;

/**
 * Apply the same global annotations as your preview file. Pass a list to include addon
 * previews too, in the same order as the catalog: `setProjectAnnotations([themes, preview])`.
 * `renderer` is used by every story composed or run afterwards. Returns the composed annotations,
 * for example to run their `beforeAll`.
 */
export function setProjectAnnotations(
  preview: Preview | PreviewFactory | unknown[],
  options: { renderer?: unknown } = {},
): Preview {
  globalAnnotations = composeProjectAnnotations(Array.isArray(preview) ? preview : [preview]);
  globalRenderer = options.renderer;
  return globalAnnotations;
}

/**
 * Outside a browser there is no element to render into; stories that touch
 * `canvasElement` need a DOM (happy-dom etc.) and should call `play` with a real one.
 */
function detachedElement(): HTMLElement {
  if (typeof document !== 'undefined') return document.createElement('div');
  const placeholder: unknown = {};
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- DOM が無い実行環境（bun test 等）での置き物。render 関数が canvasElement を使わない限り触られない
  return placeholder as HTMLElement;
}

function storyName(story: unknown): string | undefined {
  const { name } = readAnnotations(story);
  if (name !== undefined) return name;
  return typeof story === 'function' && story.name !== '' ? story.name : undefined;
}

/** Undoes what the last `run()` or `load()` set up: one story is on the page at a time, as in Storybook. */
let cleanups: (() => unknown)[] = [];

async function cleanUp(): Promise<void> {
  const undo = cleanups.toReversed();
  cleanups = [];
  // oxlint-disable-next-line no-restricted-syntax -- 片付けは逆順に 1 つずつ
  for (const fn of undo) {
    // oxlint-disable-next-line no-await-in-loop -- 同上
    await fn();
  }
}

/** The element a story runs in: the one given, else a new one that goes away with the story. */
function canvasFor(given: HTMLElement | undefined): HTMLElement {
  if (given !== undefined) return given;
  if (typeof document === 'undefined')
    throw new Error(
      'Story.run() needs a DOM: use a browser, or register happy-dom / jsdom before the tests.',
    );
  const el = document.createElement('div');
  document.body.append(el);
  cleanups.push(() => {
    el.remove();
  });
  return el;
}

/** The context without what a caller passed as `undefined`. */
function definedOnly(context: Readonly<Record<string, unknown>>): Partial<PlayContext> {
  return Object.fromEntries(Object.entries(context).filter(([, v]) => v !== undefined));
}

async function runPortable(
  prepared: PreparedStory,
  rendererModule: unknown,
  globals: Globals,
  extra: Partial<PlayContext>,
): Promise<void> {
  if (rendererModule === undefined)
    throw new Error(
      `Story "${prepared.name}": run() needs the project's renderer. Pass it once with \`setProjectAnnotations(preview, { renderer })\`, where \`import * as renderer from '@soroe/soroe/react'\` (or your renderer).`,
    );
  const renderer = toRenderer(rendererModule);
  await cleanUp();
  const canvasElement = canvasFor(extra.canvasElement);
  const { args = withSpies(prepared), ...over } = extra;
  const testApi = await ensureTestApi();
  testApi.resetMocks(prepared.parameters, args);
  const context = await withLoaders(prepared, {
    ...createContext(prepared, args, globals, canvasElement),
    ...over,
    canvasElement,
  });
  const undoBeforeEach = await runBeforeEach(prepared, context);
  cleanups.push(undoBeforeEach, () => {
    renderer.unmount(canvasElement);
    cleanupHooks();
  });
  const mounter = createMounter(
    prepared,
    context,
    async (storyFn) => {
      await renderer.render(storyFn, canvasElement, context);
      runEffects();
    },
    canvasElement,
  );
  if (prepared.play === undefined || !prepared.usesMount) await mounter.renderStory();
  await runPlayFunction(prepared, context, mounter.mount, over);
  if (!mounter.mounted) throw new NoStoryMountedError();
  await runAfterEach(prepared, context);
  await checkAccessibility(prepared, canvasElement);
}

export function composeStory<TArgs extends Args = Args>(
  story: unknown,
  meta: unknown,
  options: ComposeOptions = {},
): ComposedStory<TArgs> {
  const exportName = options.exportName ?? storyName(story) ?? 'Story';
  const preview = options.preview ?? globalAnnotations;
  const renderer = options.renderer ?? globalRenderer;
  const prepared = prepareStory(
    exportName,
    story,
    meta,
    preview,
    readAnnotations(meta).title ?? 'Composed',
    {
      ...(renderer === undefined ? {} : rendererOptions(toRenderer(renderer))),
      ...(options.defaultRender === undefined ? {} : { defaultRender: options.defaultRender }),
    },
  );
  const { play } = prepared;
  const initialGlobals = initialGlobalsOf(preview);
  // What the loaders returned at the last `load()`: later renders of this story get it
  let loaded: StoryContext['loaded'];
  const contextFor = (args: Partial<TArgs> | undefined, el: HTMLElement): StoryContext => ({
    ...createContext(prepared, { ...prepared.initialArgs, ...args }, initialGlobals, el),
    ...(loaded === undefined ? {} : { loaded }),
  });
  const render = (extraArgs: Partial<TArgs> = {}): unknown =>
    prepared.unboundStoryFn(contextFor(extraArgs, detachedElement()));
  return Object.assign(render, {
    id: prepared.id,
    storyName: prepared.name,
    args: prepared.initialArgs,
    argTypes: prepared.argTypes,
    parameters: prepared.parameters,
    tags: prepared.tags,
    globals: { ...initialGlobals, ...prepared.storyGlobals },
    run: (context: RunContext<TArgs> = {}): Promise<void> =>
      runPortable(
        prepared,
        options.renderer ?? globalRenderer,
        initialGlobals,
        definedOnly(context),
      ),
    load: async (): Promise<void> => {
      await cleanUp();
      const context = await withLoaders(prepared, contextFor({}, detachedElement()));
      cleanups.push(await runBeforeEach(prepared, context));
      ({ loaded } = context);
    },
    play:
      play === undefined
        ? undefined
        : async (extra: RunContext<TArgs> = {}): Promise<void> => {
            const canvasElement = extra.canvasElement ?? document.body;
            const { args: _args, ...over } = definedOnly(extra);
            const context: StoryContext = { ...contextFor(extra.args, canvasElement), ...over };
            // The caller has already mounted the story into canvasElement, so `mount` only hands back `canvas`.
            const mount: Mount = prepared.usesMount
              ? async () => {
                  const { canvas } = await playExtras(canvasElement);
                  return canvas;
                }
              : mountNotDestructured;
            await runPlayFunction(prepared, context, mount, over);
            await runAfterEach(prepared, context);
          },
  });
}

export type ComposedStories<T extends CsfModule> = Record<
  Exclude<keyof T, 'default' | '__namedExportsOrder'>,
  ComposedStory
>;

export function composeStories<T extends CsfModule>(
  mod: T,
  options: Omit<ComposeOptions, 'exportName'> = {},
): ComposedStories<T> {
  const entries = storiesOf(mod).map((name) => [
    name,
    composeStory(mod[name], csfMeta(mod), { ...options, exportName: name }),
  ]);
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 実行時に storiesOf で選んだ export 名と、型の上の export 名は同じ集合（default と __namedExportsOrder 以外）
  return Object.fromEntries(entries) as ComposedStories<T>;
}
