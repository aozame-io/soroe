/**
 * Portable stories: reuse stories in unit tests (bun:test, vitest, jest).
 *
 *   import * as stories from './Button.stories';
 *   const { Primary } = composeStories(stories);
 *   render(Primary());                    // -> React element / HTML / Node
 *   Primary.args                          // composed args
 */
import { readAnnotations } from './annotations';
import { createContext, prepareStory, runAfterEach, storiesOf, type CsfModule } from './compose';
import type { PreviewFactory } from './csfFactories';
import { csfMeta } from './factoryTags';
import { playExtras } from './instrument';
import { mountNotDestructured } from './mountUtils';
import { composeProjectAnnotations } from './projectAnnotations';
import type { Args, Parameters, Preview } from './types';

type PlayContext<TArgs> = { canvasElement: HTMLElement; args?: Partial<TArgs> | undefined };

export type ComposedStory<TArgs extends Args = Args> = ((extraArgs?: Partial<TArgs>) => unknown) & {
  id: string;
  storyName: string;
  args: Args;
  argTypes: Record<string, unknown>;
  parameters: Parameters;
  tags: string[];
  /** Run the play function against an element where the story is mounted. */
  play?: ((context: PlayContext<TArgs>) => Promise<void>) | undefined;
};

type ComposeOptions = {
  exportName?: string | undefined;
  preview?: Preview | undefined;
  defaultRender?: ((component: unknown, args: Args) => unknown) | undefined;
};

let globalAnnotations: Preview = {};

/**
 * Apply the same global annotations as your preview file. Pass a list to include addon
 * previews too, in the same order as the catalog: `setProjectAnnotations([themes, preview])`.
 */
export function setProjectAnnotations(preview: Preview | PreviewFactory | unknown[]): void {
  globalAnnotations = composeProjectAnnotations(Array.isArray(preview) ? preview : [preview]);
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

export function composeStory<TArgs extends Args = Args>(
  story: unknown,
  meta: unknown,
  options: ComposeOptions = {},
): ComposedStory<TArgs> {
  const exportName = options.exportName ?? storyName(story) ?? 'Story';
  const prepared = prepareStory(
    exportName,
    story,
    meta,
    options.preview ?? globalAnnotations,
    readAnnotations(meta).title ?? 'Composed',
    { defaultRender: options.defaultRender },
  );
  const { play } = prepared;
  const run = (extraArgs: Partial<TArgs> = {}): unknown =>
    prepared.unboundStoryFn(
      createContext(prepared, { ...prepared.initialArgs, ...extraArgs }, {}, detachedElement()),
    );
  return Object.assign(run, {
    id: prepared.id,
    storyName: prepared.name,
    args: prepared.initialArgs,
    argTypes: prepared.argTypes,
    parameters: prepared.parameters,
    tags: prepared.tags,
    play:
      play === undefined
        ? undefined
        : async ({ canvasElement, args }: PlayContext<TArgs>): Promise<void> => {
            const ctx = createContext(
              prepared,
              { ...prepared.initialArgs, ...args },
              {},
              canvasElement,
            );
            const extras = await playExtras(canvasElement);
            await play({
              ...ctx,
              ...extras,
              // The caller has already mounted the story into canvasElement, so `mount` only hands back `canvas`.
              mount: prepared.usesMount
                ? () => Promise.resolve(extras.canvas)
                : mountNotDestructured,
              step: async (_label, fn) => {
                await fn();
              },
            });
            await runAfterEach(prepared, ctx);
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
