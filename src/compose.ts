/**
 * Story composition: merges preview -> meta -> story annotations into a
 * ready-to-render story. Runs in the browser (preview iframe) and in Bun
 * (portable stories for unit tests), so it must stay DOM-free.
 */
import { readAnnotations, type NormalizedAnnotations } from './annotations';
import { inferArgTypes, inferControls } from './argTypes';
import { isExportStory, storyNameFromExport, toId } from './csf';
import { isPlainObject, isRecord } from './guards';
import type {
  ArgTypes,
  Args,
  Decorator,
  Globals,
  LoaderFunction,
  Parameters,
  PlayFunction,
  RenderResult,
  StoryContext,
  StoryFn,
} from './types';

/** A loaded `*.stories.*` module. */
export type CsfModule = Record<string, unknown>;

export type PreparedStory = {
  id: string;
  name: string;
  title: string;
  exportName: string;
  component?: unknown;
  initialArgs: Args;
  argTypes: ArgTypes;
  parameters: Parameters;
  tags: string[];
  /** Renders the story with all decorators applied. */
  unboundStoryFn: (context: StoryContext) => RenderResult;
  loaders: LoaderFunction[];
  play?: PlayFunction | undefined;
};

function deepMerge(...objs: Record<string, unknown>[]): Record<string, unknown> {
  return objs.reduce<Record<string, unknown>>((out, o) => {
    Object.entries(o).forEach(([k, v]) => {
      const prev = out[k];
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
): (context: StoryContext) => RenderResult {
  const base = (context: StoryContext): RenderResult => storyFn(context.args, context);
  return decorators.reduce<(context: StoryContext) => RenderResult>((inner, decorator) => {
    const ref: { current?: StoryContext } = {};
    const Story = (update?: { args?: Args }) => {
      const ctx = ref.current;
      if (ctx === undefined) throw new Error('Story() was called outside of a decorator render');
      const merged =
        update !== undefined && Object.keys(update).length > 0
          ? { ...ctx, ...update, args: { ...ctx.args, ...update.args } }
          : ctx;
      return inner(merged);
    };
    return (context) => {
      ref.current = context;
      return decorator(Story, context);
    };
  }, base);
}

export type PrepareOptions = {
  defaultRender?: ((component: unknown, args: Args) => RenderResult) | undefined;
};

function toRegex(v: unknown): RegExp | undefined {
  if (v instanceof RegExp) return v;
  return typeof v === 'string' ? new RegExp(v, 'u') : undefined;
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
    return options.defaultRender(component, args);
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
  const parameters = deepMerge(...layers.map((l) => l.parameters));
  const actions = isRecord(parameters['actions']) ? parameters['actions'] : {};
  const explicit: ArgTypes = Object.fromEntries(
    Object.entries(deepMerge(inferArgTypes(initialArgs), ...layers.map((l) => l.argTypes))).filter(
      (entry): entry is [string, Record<string, unknown>] => isRecord(entry[1]),
    ),
  );
  const argTypes = inferControls(explicit, initialArgs, toRegex(actions['argTypesRegex']));
  const render =
    story.render ??
    meta.render ??
    preview.render ??
    fallbackRender(exportName, meta.component, options);

  return {
    id: toId(meta.id ?? title, storyNameFromExport(exportName)),
    name: story.name ?? storyNameFromExport(exportName),
    title,
    exportName,
    component: meta.component,
    initialArgs,
    argTypes,
    parameters,
    tags: [...new Set(layers.flatMap((l) => l.tags))],
    unboundStoryFn: decorateStory(render, [
      ...story.decorators,
      ...meta.decorators,
      ...preview.decorators,
    ]),
    loaders: layers.flatMap((l) => l.loaders),
    play: story.play,
  };
}

/** All stories of a CSF module in export order. */
export function storiesOf(mod: CsfModule): string[] {
  const meta = readAnnotations(mod['default']);
  return Object.keys(mod).filter((k) => isExportStory(k, meta));
}

export function createContext(
  prepared: PreparedStory,
  args: Args,
  globals: Globals,
  canvasElement: HTMLElement,
  viewMode: 'story' | 'docs' = 'story',
): StoryContext {
  return {
    id: prepared.id,
    name: prepared.name,
    title: prepared.title,
    args,
    argTypes: prepared.argTypes,
    globals,
    parameters: prepared.parameters,
    viewMode,
    canvasElement,
  };
}

/** Runs every loader in parallel and returns the context with `loaded` filled in. */
export async function withLoaders(
  prepared: PreparedStory,
  context: StoryContext,
): Promise<StoryContext> {
  if (prepared.loaders.length === 0) return context;
  const results: Record<string, unknown>[] = await Promise.all(
    prepared.loaders.map(async (loader) => {
      const loaded = await loader(context);
      return loaded;
    }),
  );
  return { ...context, loaded: results.reduce((acc, r) => Object.assign(acc, r), {}) };
}
