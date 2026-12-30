/**
 * Stories as parts of a screen, for an addon that draws several of them in one render
 * (`loadStory()` and `createElement()` of the preview API).
 */
import { readAnnotations } from '../../../shared/csf/annotations';
import { storyArgs } from '../../../shared/csf/argTypes';
import { csfMeta, storyExportFor } from '../../../shared/csf/factoryTags';
import type {
  Args,
  ArgTypes,
  IndexEntry,
  Parameters,
  RendererModule,
  RenderResult,
  StoryContext,
} from '../../../shared/types';
import { runBeforeEach } from '../../../story/run/beforeHooks';
import { deepMerge, prepareStory, withLoaders, type CsfModule } from '../../../story/run/compose';
import { rendererOptions } from '../../../story/run/rendererOptions';

/** What a story and its meta say. The preview file is left out: it wraps the whole screen already. */
export type LoadedStory = {
  id: string;
  title: string;
  name: string;
  component: unknown;
  args: Args;
  argTypes: ArgTypes;
  parameters: Parameters;
  /** It has a `render` of its own, so its args need not be the props of `component`. */
  customRender: boolean;
  /** Its file as loaded: another object after the file changed. */
  module: CsfModule;
  /** Runs its loaders and `beforeEach`. Call `cleanup` before the next time. */
  prepare: (context: StoryContext) => Promise<{ loaded: Args; cleanup: () => Promise<void> }>;
  /** Draws it with its decorators. `changes` go over its args; `loaded` is what `prepare` gave. */
  render: (changes: Args, context: StoryContext, loaded?: Args) => RenderResult;
};

export type StoryParts = {
  loadStory: (id: string, scope: string) => Promise<LoadedStory | undefined>;
  createElement: (type: unknown, props: Args) => RenderResult;
};

type Sources = {
  entries: () => Record<string, IndexEntry>;
  load: (importPath: string) => Promise<CsfModule>;
  renderer: RendererModule;
};

async function loadStory(
  entry: IndexEntry,
  scope: string,
  { load, renderer }: Sources,
): Promise<LoadedStory> {
  const module = await load(entry.importPath);
  const story: unknown = storyExportFor(module, entry);
  const meta: unknown = csfMeta(module);
  const prepared = prepareStory(entry.exportName, story, meta, {}, entry.title, {
    ...rendererOptions(renderer),
    hookScope: `${scope}/`,
    fileName: entry.importPath,
  });
  const { title, component, argTypes, parameters, initialArgs } = prepared;
  // The id stays the one of the screen: preview hooks start over when it changes
  const contextOf = (context: StoryContext, args: Args): StoryContext => {
    const globals = { ...context.globals, ...prepared.storyGlobals };
    return {
      ...context,
      title,
      name: prepared.name,
      component,
      argTypes,
      initialArgs,
      parameters: deepMerge(context.parameters, parameters),
      globals,
      args: storyArgs(args, argTypes, globals),
    };
  };
  return {
    id: entry.id,
    title,
    name: entry.name === '' ? prepared.name : entry.name,
    component,
    args: initialArgs,
    argTypes,
    parameters,
    customRender: (readAnnotations(story).render ?? readAnnotations(meta).render) !== undefined,
    module,
    async prepare(context) {
      const own = await withLoaders(prepared, contextOf(context, initialArgs));
      return { loaded: own.loaded ?? {}, cleanup: await runBeforeEach(prepared, own) };
    },
    render: (changes, context, loaded = {}) =>
      prepared.unboundStoryFn({
        ...contextOf(context, { ...initialArgs, ...changes }),
        loaded: { ...context.loaded, ...loaded },
      }),
  };
}

export function storyParts(sources: Sources): StoryParts {
  const { entries, renderer } = sources;
  return {
    loadStory(id, scope) {
      const entry = entries()[id];
      return entry?.type === 'story'
        ? loadStory(entry, scope, sources)
        : Promise.resolve(undefined);
    },
    createElement(type, props) {
      if (renderer.jsx !== true || renderer.defaultRender === undefined)
        throw new Error('This needs a catalog drawn with React, Preact or hono/jsx.');
      return renderer.defaultRender(type, props);
    },
  };
}
