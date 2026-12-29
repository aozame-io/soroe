/**
 * Story composition: preview -> meta -> story annotations into a ready-to-render story. Runs in the
 * browser (preview iframe) and in Bun (portable stories), so it must stay DOM-free.
 */
import { readAnnotations, type NormalizedAnnotations } from '../csf/annotations';
import { filterArgTypes, inferArgTypes, inferControls } from '../csf/argTypes';
import { combineTags, inNamedOrder, isExportStory, storyNameFromExport, toId } from '../csf/csf';
import { csfMeta } from '../csf/factoryTags';
import { componentArgTypes } from '../docgen/argTypes';
import { inferredComponent } from '../docgen/registry';
import { isPlainObject, isRecord } from '../guards';
import type {
  AfterEach,
  ArgTypes,
  Args,
  BeforeAll,
  BeforeEach,
  Decorator,
  Globals,
  RendererModule,
  LoaderFunction,
  Parameters,
  PlayFunction,
  RenderResult,
  StoryContext,
  StoryFn,
} from '../types';
import { mountDestructured } from './mountUtils';
import { withHooks } from './previewHooks';
import { latestComponent } from './refresh';
import { hookContext } from './storyContext';

/** A loaded `*.stories.*` module. */
export type CsfModule = Record<string, unknown>;

export type PreparedStory = {
  id: string;
  name: string;
  title: string;
  exportName: string;
  component?: unknown;
  initialArgs: Args;
  /** `globals` of meta and story: override the toolbar's values for this story. */
  storyGlobals: Globals;
  argTypes: ArgTypes;
  parameters: Parameters;
  /** Storybook's rule: `dev` and `test`, then preview, meta and story; `!tag` removes a tag. */
  tags: string[];
  /** Tags whose last mention is `!tag` (`visual` after `tags: ['!visual']`). */
  tagsOff: string[];
  /** Renders the story with all decorators applied. */
  unboundStoryFn: (context: StoryContext) => RenderResult;
  /** The same decorators around another render function (`mount(ui)` renders `ui` this way). */
  decorate: (render: StoryFn) => (context: StoryContext) => RenderResult;
  /** Those of the preview, of the meta and of the story: run in this order, each group together. */
  loaders: LoaderFunction[][];
  beforeEach: BeforeEach[];
  /** Preview → meta → story order; run reversed (story first), as in Storybook. */
  afterEach: AfterEach[];
  /** The story's `play`, or the meta's when the story has none. */
  play?: PlayFunction | undefined;
  /** `play` destructures `mount`: the story is rendered when `play` calls it, not before. */
  usesMount: boolean;
};

export function deepMerge(...objs: Record<string, unknown>[]): Record<string, unknown> {
  return objs.reduce<Record<string, unknown>>((out, o) => {
    Object.entries(o).forEach(([k, v]) => {
      const prev = out[k];
      // As Storybook's `combineParameters`: `undefined` does not take a value away
      if (v === undefined && prev !== undefined) return;
      out[k] = isPlainObject(v) && isPlainObject(prev) ? deepMerge(prev, v) : v;
    });
    return out;
  }, {});
}

/**
 * Wrap a story with decorators (first decorator = innermost).
 * The `Story` function handed to each decorator is created once per prepared
 * story, so component-based renderers (React `<Story />`) keep a stable
 * component identity and don't remount the story on every arg change.
 */
export function decorateStory(
  storyFn: StoryFn,
  decorators: Decorator[],
  {
    decorated,
    rendered,
    hookScope = '',
  }: Pick<PrepareOptions, 'decorated' | 'rendered' | 'hookScope'> = {},
): (context: StoryContext) => RenderResult {
  const base = (context: StoryContext): RenderResult =>
    withHooks(`${hookScope}render`, context, () => {
      const result = storyFn(context.args, context);
      return rendered === undefined ? result : rendered(result, context);
    });
  return decorators.reduce<(context: StoryContext) => RenderResult>((inner, decorator, i) => {
    const ref: { current?: StoryContext; last?: RenderResult } = {};
    const Story = (update?: { args?: Args }) => {
      const ctx = ref.current;
      if (ctx === undefined) throw new Error('Story() was called outside of a decorator render');
      const merged =
        update !== undefined && Object.keys(update).length > 0
          ? { ...ctx, ...update, args: { ...ctx.args, ...update.args } }
          : ctx;
      ref.last = inner(merged);
      return ref.last;
    };
    return (context) => {
      ref.current = context;
      ref.last = undefined;
      const result = withHooks(`${hookScope}decorator-${String(i)}`, context, () =>
        decorator(Story, context),
      );
      // A decorator that returns `Story()` as is needs no wrapping.
      if (decorated === undefined || result === ref.last) return result;
      // Drawn later by the renderer, maybe after the story was drawn in another place: with this context
      const story = (): RenderResult => {
        ref.current = context;
        return Story();
      };
      return decorated(result, story, { slot: ref, context });
    };
  }, base);
}

export type PrepareOptions = {
  defaultRender?: ((component: unknown, args: Args) => RenderResult) | undefined;
  extractArgTypes?: RendererModule['extractArgTypes'];
  decorated?: RendererModule['decorated'];
  rendered?: RendererModule['rendered'];
  /** Keeps the preview hooks of this story apart from those of others on the same screen. */
  hookScope?: string | undefined;
  /** The story's file, from the project's root: `parameters.fileName`, as in Storybook. */
  fileName?: string | undefined;
};

function toRegex(v: unknown): RegExp | undefined {
  if (v instanceof RegExp) return v;
  return typeof v === 'string' ? new RegExp(v, 'u') : undefined;
}

/** `parameters.controls.include` / `exclude`: a RegExp or a list of arg names. */
function descriptor(v: unknown): RegExp | string[] | undefined {
  if (v instanceof RegExp) return v;
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : undefined;
}

function fallbackRender(exportName: string, component: unknown, options: PrepareOptions): StoryFn {
  return (args) => {
    if (options.defaultRender === undefined) {
      throw new Error(
        `Story "${exportName}" has no render function and no default renderer is available.`,
      );
    }
    if (component === undefined) {
      throw new Error(
        `Story "${exportName}" has no render function and meta has no \`component\`.`,
      );
    }
    return options.defaultRender(latestComponent(component), args);
  };
}

export function prepareStory(
  exportName: string,
  rawStory: unknown,
  rawMeta: unknown,
  rawPreview: unknown = {},
  titleArg?: string,
  options: PrepareOptions = {},
): PreparedStory {
  const story = readAnnotations(rawStory);
  const meta = readAnnotations(rawMeta);
  const preview = readAnnotations(rawPreview);
  const layers: NormalizedAnnotations[] = [preview, meta, story];
  const title = titleArg ?? meta.title ?? 'Untitled';

  const initialArgs: Args = Object.fromEntries(layers.flatMap((l) => Object.entries(l.args)));
  // Between the preview's and the meta's
  const file = { fileName: options.fileName };
  const parameters = deepMerge(...layers.map((l) => l.parameters).toSpliced(1, 0, file));
  const actions = isRecord(parameters['actions']) ? parameters['actions'] : {};
  const explicit: ArgTypes = Object.fromEntries(
    Object.entries(
      deepMerge(
        inferArgTypes(initialArgs),
        componentArgTypes(
          meta.component ?? inferredComponent(rawMeta),
          parameters,
          options.extractArgTypes,
        ),
        ...layers.map((l) => l.argTypes),
      ),
    ).filter((entry): entry is [string, Record<string, unknown>] => isRecord(entry[1])),
  );
  const controls = isRecord(parameters['controls']) ? parameters['controls'] : {};
  const matchers = isRecord(controls['matchers']) ? controls['matchers'] : {};
  const argTypes = inferControls(
    filterArgTypes(explicit, descriptor(controls['include']), descriptor(controls['exclude'])),
    initialArgs,
    toRegex(actions['argTypesRegex']),
    { color: toRegex(matchers['color']), date: toRegex(matchers['date']) },
  );
  const render =
    story.render ??
    meta.render ??
    preview.render ??
    fallbackRender(exportName, meta.component, options);

  const decorators = [...story.decorators, ...meta.decorators, ...preview.decorators];
  const play = story.play ?? meta.play;
  const ownTags = layers.flatMap((l) => l.tags);
  return {
    id: toId(meta.id ?? title, storyNameFromExport(exportName)),
    name: story.name ?? storyNameFromExport(exportName),
    title,
    exportName,
    component: meta.component,
    initialArgs,
    storyGlobals: { ...meta.globals, ...story.globals },
    argTypes,
    parameters,
    tags: combineTags('dev', 'test', ...ownTags),
    tagsOff: [...new Set(ownTags.filter((t) => t.startsWith('!')).map((t) => t.slice(1)))].filter(
      (t) => !combineTags(...ownTags).includes(t),
    ),
    unboundStoryFn: decorateStory(render, decorators, options),
    decorate: (other) => decorateStory(other, decorators, options),
    loaders: layers.map((l) => l.loaders),
    beforeEach: layers.flatMap((l) => l.beforeEach),
    afterEach: layers.flatMap((l) => l.afterEach),
    play,
    usesMount: mountDestructured(play),
  };
}

export { createContext, withLoaders } from './storyContext';

/** All stories of a CSF module in export order. */
export function storiesOf(mod: CsfModule): string[] {
  const meta = readAnnotations(csfMeta(mod));
  const keys = Object.keys(mod).filter((k) => isExportStory(k, meta));
  return inNamedOrder(keys, mod['__namedExportsOrder']);
}

/**
 * Runs `beforeEach` hooks in order (preview → meta → story) and returns one cleanup
 * that calls the hooks' cleanups in reverse order.
 */
export async function runBeforeEach(
  prepared: PreparedStory,
  context: StoryContext,
): Promise<() => Promise<void>> {
  const cleanups: (() => unknown)[] = [];
  const cleanup = async (): Promise<void> => {
    // oxlint-disable-next-line no-restricted-syntax -- 片付けも逆順に 1 つずつ
    for (const undo of cleanups.toReversed()) {
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await undo();
    }
  };
  try {
    // oxlint-disable-next-line no-restricted-syntax -- 前の beforeEach が整えたものを次が使えるよう、順番に待つ
    for (const hook of prepared.beforeEach) {
      // Hooks run one after another on purpose: a later hook may rely on what an earlier one set up.
      // oxlint-disable-next-line no-await-in-loop -- 同上
      const undo: unknown = await hook(hookContext(context));
      if (typeof undo === 'function') cleanups.push(() => Reflect.apply(undo, undefined, []));
    }
  } catch (error) {
    // The story won't render: undo what the hooks before the failed one did
    await cleanup();
    throw error;
  }
  return cleanup;
}

/**
 * Runs the preview's `beforeAll` hooks in order and returns one cleanup that calls theirs in
 * reverse order (Storybook's `composeBeforeAllHooks`).
 */
export async function runBeforeAll(hooks: readonly BeforeAll[]): Promise<() => Promise<void>> {
  const cleanups: (() => unknown)[] = [];
  // oxlint-disable-next-line no-restricted-syntax -- 前の beforeAll が整えたものを次が使えるよう、順番に待つ
  for (const hook of hooks) {
    // oxlint-disable-next-line no-await-in-loop -- 同上
    const cleanup: unknown = await hook();
    if (typeof cleanup === 'function')
      cleanups.unshift(() => Reflect.apply(cleanup, undefined, []));
  }
  return async () => {
    // oxlint-disable-next-line no-restricted-syntax -- 片付けも逆順に 1 つずつ
    for (const cleanup of cleanups) {
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await cleanup();
    }
  };
}
