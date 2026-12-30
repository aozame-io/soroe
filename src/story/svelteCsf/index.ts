/**
 * Stories written in Svelte (`*.stories.svelte`), with the API of Storybook 11's Svelte CSF. The
 * Svelte renderer exports it as `@soroe/soroe/svelte`; the Svelte bundler plugin compiles the files.
 *
 * ```svelte
 * <script module>
 *   import { defineMeta } from '@soroe/soroe/svelte';
 *   import Button from './Button.svelte';
 *
 *   const { Story } = defineMeta({ component: Button });
 * </script>
 *
 * <Story name="Primary" args={{ primary: true }} />
 * ```
 */
/* oxlint-disable typescript/no-explicit-any -- Svelte の型引数の「何でも」は any でしか書けない（unknown だと、どの部品も当てはまらない） */
import type { Component, ComponentProps, Snippet } from 'svelte';

import type { GivenArgs } from '../../shared/csf/inferArgs';
import type { Args as AnyArgs, Meta, StoryContext } from '../../shared/types';
import {
  definePreview as defineBasePreview,
  type MetaFactory,
  type PreviewFactory,
  type PreviewInput,
} from '../run/csfFactories';
import StoryComponent, { type StoryProps } from './Story.svelte';

export type { StoryContext } from '../../shared/types';

/** Args: the first parameter of the `render` snippet, else the props of `component`. */
type ArgsOf<TRender, TComponent extends Component<any>> =
  TRender extends Snippet<[infer TArgs extends Record<string, any>, any]>
    ? TArgs
    : ComponentProps<TComponent>;

type SvelteMetaInput<
  TRender,
  TComponent extends Component<any>,
  TArgs,
  TGiven extends PropertyKey = string,
> = Omit<Meta<TArgs>, 'render' | 'component' | 'args'> & {
  component?: TComponent;
  /** Snippet that renders the stories without content of their own. */
  render?: TRender;
  args?: GivenArgs<TArgs, TGiven>;
};

/** Describes the component of the file. Call it in `<script module>`. */
export function defineMeta<TRender, TComponent extends Component<any>>(
  _meta: SvelteMetaInput<TRender, TComponent, ArgsOf<TRender, TComponent>>,
): { Story: Component<StoryProps<ArgsOf<TRender, TComponent>>> } {
  return { Story: StoryComponent };
}

/** The `<Story>` of `preview.meta()`, which can also extend another story of the file. */
type FactoryStory<TArgs extends Record<string, any>> = Component<
  StoryProps<TArgs> & {
    /** The `name` of the story this one starts from: its annotations, children, template and play. */
    extend?: string;
  }
>;

/** What `preview.meta()` returns in a Svelte project: `meta.story()`, and `Story` for Svelte files. */
export type SvelteMeta<
  TArgs extends Record<string, any>,
  TGiven extends PropertyKey = string,
> = MetaFactory<unknown, TArgs, TGiven> & {
  Story: FactoryStory<TArgs>;
};

export type SveltePreview<TExtra = unknown> = Omit<PreviewFactory, 'meta' | 'type'> & {
  meta: <TRender, TComponent extends Component<any>, TGiven extends PropertyKey = never>(
    meta: SvelteMetaInput<
      TRender | ((args: any, context: StoryContext) => unknown),
      TComponent,
      ArgsOf<TRender, TComponent> & TExtra,
      TGiven
    >,
  ) => SvelteMeta<ArgsOf<TRender, TComponent> & TExtra, TGiven>;
  /** Types only: args that the component does not declare. */
  type: <T extends { args?: AnyArgs }>() => SveltePreview<TExtra & NonNullable<T['args']>>;
};

/** `definePreview` of `@soroe/soroe`, whose `preview.meta()` also gives the `Story` component. */
export function definePreview(input: PreviewInput): SveltePreview {
  const base = defineBasePreview(input);
  const { meta } = base;
  const preview = Object.assign(base, {
    meta: (annotations: Parameters<typeof meta>[0]) =>
      Object.assign(meta(annotations), { Story: StoryComponent }),
    type: () => preview,
  });
  return preview;
}

/** The args of a file's stories: `{#snippet template(args: Args<typeof Story>)}`. */
export type Args<TStory> =
  TStory extends Component<infer TProps extends { template?: unknown }>
    ? NonNullable<TProps['template']> extends Snippet<
        [infer TArgs extends Record<string, any>, StoryContext<any>]
      >
      ? TArgs
      : never
    : never;
