/** The `StoryContext` a prepared story renders and plays with (Storybook's story context). */
import { mapArgs } from './argTypes';
import type { PreparedStory } from './compose';
import { isRecord } from './guards';
import type { Args, Globals, HookContext, StoryContext } from './types';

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
    args: mapArgs(args, prepared.argTypes),
    argTypes: prepared.argTypes,
    globals: { ...globals, ...prepared.storyGlobals },
    parameters: prepared.parameters,
    viewMode,
    canvasElement,
    component: prepared.component,
    componentId: prepared.id.split('--')[0] ?? prepared.id,
    kind: prepared.title,
    story: prepared.name,
    tags: prepared.tags,
    initialArgs: prepared.initialArgs,
  };
}

/**
 * The context as loaders and hooks are typed to see it. What addons declare in `AddonContext`
 * (`msw`) is put there at run time by the addon's own loader or `beforeEach`, which runs first.
 */
export function hookContext(context: StoryContext): HookContext {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 足りない項目はアドオンが実行時に入れる
  return context as HookContext;
}

/** Runs every loader in parallel and returns the context with `loaded` filled in. */
export async function withLoaders(
  prepared: PreparedStory,
  context: StoryContext,
): Promise<StoryContext> {
  if (prepared.loaders.length === 0) return context;
  const results: Record<string, unknown>[] = await Promise.all(
    prepared.loaders.map(async (loader) => {
      // A loader may return nothing (it only sets something up, like msw-storybook-addon's)
      const loaded: unknown = await loader(hookContext(context));
      return isRecord(loaded) ? loaded : {};
    }),
  );
  return { ...context, loaded: results.reduce((acc, r) => Object.assign(acc, r), {}) };
}
