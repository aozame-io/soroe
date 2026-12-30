/** What `<Story>` finds in the Svelte context, depending on why the stories file is mounted. */
import type { Snippet } from 'svelte';

import type { Args, PlayFunction, StoryContext } from '../../shared/types';

export const STORY_CONTEXT = 'soroe:svelte-csf';

/** The file is mounted once, unseen, so that every `<Story>` hands over its props. */
export type Collecting = { collect: (exportName: string, props: Record<string, unknown>) => void };

/** Which `<Story>` elements make up a story: its own, or those of the stories it extends. */
export type Sources = {
  /** The one with the children or the template to show. */
  content: string;
  asChild: boolean;
  /** The one with the `play`. */
  play: string | undefined;
};

/** The file is mounted to show one story. Getters, so that new args reach the mounted story. */
export type Rendering = Sources & {
  readonly args: Args;
  readonly storyContext: StoryContext;
  /** `render` of the meta: the snippet of stories without content of their own. */
  readonly metaRender: Snippet<[Args, StoryContext]> | undefined;
  /** Receives the `play` of the mounted component, which sees that component's state. */
  onPlay: (canvas: HTMLElement, play: PlayFunction) => void;
  /** Receives the `args` of every `<Story>`, again when the state they read changes. */
  onArgs: (exportName: string, args: unknown, context: StoryContext) => void;
};
