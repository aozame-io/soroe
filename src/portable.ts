/**
 * Portable stories: reuse stories in unit tests (bun:test, vitest, jest).
 *
 *   import * as stories from './Button.stories';
 *   const { Primary } = composeStories(stories);
 *   render(Primary());                    // -> React element / HTML / Node
 *   Primary.args                          // composed args
 */
import { prepareStory, storiesOf, type CsfModule } from './compose';
import type { Args, Meta, Preview, StoryContext } from './types';

export type ComposedStory<TArgs = Args> = {
  (extraArgs?: Partial<TArgs>): unknown;
  id: string;
  storyName: string;
  args: TArgs;
  argTypes: Record<string, unknown>;
  parameters: Record<string, any>;
  tags: string[];
  /** Run the play function against an element where the story is mounted. */
  play?: (context: { canvasElement: HTMLElement; args?: Partial<TArgs> }) => Promise<void>;
}

let globalAnnotations: Preview = {};
/** Apply the same global annotations as your preview file. */
export function setProjectAnnotations(preview: Preview) {
  globalAnnotations = preview;
}

export function composeStory<TArgs = Args>(
  story: unknown,
  meta: Meta<any>,
  options: {
    exportName?: string;
    preview?: Preview;
    defaultRender?: (component: unknown, args: Args) => unknown;
  } = {},
): ComposedStory<TArgs> {
  const exportName = options.exportName ?? (story as { name?: string })?.name ?? 'Story';
  const prepared = prepareStory(
    exportName,
    story,
    meta,
    options.preview ?? globalAnnotations,
    meta.title ?? 'Composed',
    {
      defaultRender: options.defaultRender,
    },
  );
  const context = (
    args: Args,
    canvasElement: HTMLElement = undefined as unknown as HTMLElement,
  ): StoryContext => ({
    id: prepared.id,
    name: prepared.name,
    title: prepared.title,
    args,
    argTypes: prepared.argTypes,
    globals: {},
    parameters: prepared.parameters,
    viewMode: 'story',
    canvasElement,
  });
  const composed = ((extraArgs: Partial<TArgs> = {}) =>
    prepared.unboundStoryFn(
      context({ ...prepared.initialArgs, ...extraArgs }),
    )) as ComposedStory<TArgs>;
  composed.id = prepared.id;
  composed.storyName = prepared.name;
  composed.args = prepared.initialArgs as TArgs;
  composed.argTypes = prepared.argTypes;
  composed.parameters = prepared.parameters;
  composed.tags = prepared.tags;
  if (prepared.play) {
    composed.play = async ({ canvasElement, args }) => {
      const ctx = context({ ...prepared.initialArgs, ...args }, canvasElement);
      await prepared.play!({ ...ctx, step: async (_label, fn) => void (await fn()) });
    };
  }
  return composed;
}

export function composeStories<T extends CsfModule>(
  mod: T,
  options: { preview?: Preview; defaultRender?: (component: unknown, args: Args) => unknown } = {},
): Record<Exclude<keyof T, 'default' | '__namedExportsOrder'>, ComposedStory> {
  const meta = mod.default ?? {};
  const out: Record<string, ComposedStory> = {};
  for (const name of storiesOf(mod))
    out[name] = composeStory(mod[name], meta, { ...options, exportName: name });
  return out as any;
}
