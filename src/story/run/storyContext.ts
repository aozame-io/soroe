/** The `StoryContext` a prepared story renders and plays with (Storybook's story context). */
import { storyArgs } from '../../shared/csf/argTypes';
import { isRecord } from '../../shared/guards';
import type { Args, Globals, HookContext, StoryContext } from '../../shared/types';
import type { PreparedStory } from './compose';

export function createContext(
  prepared: PreparedStory,
  args: Args,
  globals: Globals,
  canvasElement: HTMLElement,
  viewMode: 'story' | 'docs' = 'story',
): StoryContext {
  const merged = { ...globals, ...prepared.storyGlobals };
  return {
    id: prepared.id,
    name: prepared.name,
    title: prepared.title,
    args: storyArgs(args, prepared.argTypes, merged),
    argTypes: prepared.argTypes,
    globals: merged,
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

/**
 * Runs the loaders and returns the context with `loaded` filled in. As in Storybook, those of the
 * preview run first, then the meta's, then the story's; the loaders of one of them run together.
 * A later one wins where two return the same key.
 */
export async function withLoaders(
  prepared: PreparedStory,
  context: StoryContext,
): Promise<StoryContext> {
  const loaded: Record<string, unknown> = {};
  // oxlint-disable-next-line no-restricted-syntax -- 順に動かすのが決まり（preview → meta → story）
  for (const group of prepared.loaders) {
    // oxlint-disable-next-line no-await-in-loop -- 同上
    const results: unknown[] = await Promise.all(
      group.map((loader) => loader(hookContext(context))),
    );
    // A loader may return nothing (it only sets something up, like msw-storybook-addon's)
    results.forEach((result) => {
      if (isRecord(result)) Object.assign(loaded, result);
    });
  }
  return { ...context, loaded };
}
