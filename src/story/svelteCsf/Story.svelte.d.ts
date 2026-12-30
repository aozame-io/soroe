import type { Component, ComponentInternals, Snippet } from 'svelte';

import type { StoryAnnotations, StoryContext } from '../../shared/types';

/** At least one of `name` and `exportName`. */
type Name =
  | {
      /** Name of the story in the sidebar. */
      name: string;
      /**
       * Export name of the story (its id, and its name in MDX). Default: from `name`, in PascalCase.
       * Set it when two names give the same one (`my story!` and `My Story`).
       */
      exportName?: string;
    }
  | { name?: string; exportName: string };

type Content<TArgs, TChildren> =
  | {
      /** Passed to the meta's component, or rendered as they are with `asChild`. */
      children?: TChildren;
      /** The children are the whole story: args are not used. */
      asChild?: boolean;
      template?: never;
    }
  | {
      children?: never;
      asChild?: never;
      /** Renders the story from its args and context. Default: `render` of the meta. */
      template?: Snippet<[TArgs, StoryContext<TArgs>]>;
    };

export type StoryProps<TArgs, TChildren extends Snippet = Snippet> = Partial<
  Omit<StoryAnnotations<TArgs>, 'name' | 'render' | 'args'>
> & { args?: Partial<TArgs> } & Name &
  Content<TArgs, TChildren>;

/** Generic components are typed by their call signature (`Component` itself takes no generics). */
// oxlint-disable-next-line typescript/no-explicit-any -- Svelte の部品の型の書き方（svelte-package の出力と同じ）
declare function Story<TArgs extends Record<string, any>, TChildren extends Snippet = Snippet>(
  internals: ComponentInternals,
  props: StoryProps<TArgs, TChildren>,
): ReturnType<Component>;
export default Story;
