/**
 * CSF Factories (Storybook's CSF 4): `definePreview` → `preview.meta()` → `meta.story()`, with
 * `<Story>.extend()` and `<Story>.test()`. The objects only carry the annotations (`input`); the
 * rest of soroe reads `input` through `unwrapFactory`, so factories and plain CSF 3 objects
 * go down the same path. Browser-safe: used in the preview and in unit tests.
 */
import { previewLayers, TESTS } from '../../shared/csf/factoryTags';
import type { GivenArgs, RequiredArgs } from '../../shared/csf/inferArgs';
import { isPlainObject, isRecord } from '../../shared/guards';
import type {
  Annotations,
  Args,
  ComponentProps,
  Meta,
  PlayFunction,
  Preview,
  RenderResult,
  StoryAnnotations,
} from '../../shared/types';
import { deepMerge, type PreparedStory, prepareStory } from './compose';
import { mountDestructured } from './mountUtils';
import { composeStory, type RunContext } from './portable';
import { composeProjectAnnotations } from './projectAnnotations';

/** Args a component takes: its props, or `Args` when it is not a function component. */
export type ArgsOf<C> = ComponentProps<C>;

/** `preview.meta({ component, … })`'s input: Storybook's meta annotations, typed by the component. */
export type MetaInput<C, TArgs, TGiven extends PropertyKey = string> = Omit<
  Meta,
  'component' | keyof Annotations | 'play'
> & {
  component?: C;
  args?: GivenArgs<TArgs, TGiven>;
  /** Default `play` for every story of the file that has none. */
  play?: PlayFunction<TArgs>;
} & Omit<Annotations<TArgs>, 'args'>;

export type StoryInput<TArgs> = StoryAnnotations<TArgs>;

/** `.test(name, fn)` / `.test(name, overrides, fn)`: runs after the story's own `play`. */
export type TestFunction<TArgs> = PlayFunction<TArgs>;

export type StoryFactory<TArgs = Args> = {
  readonly _tag: 'Story';
  input: StoryInput<TArgs>;
  meta: MetaFactory<unknown, TArgs>;
  /** The story's `play`, or the meta's (a no-op when neither has one). */
  readonly play: PlayFunction<TArgs>;
  /** Composed with the meta and the preview: id, name, args, argTypes, parameters, tags, globals. */
  readonly composed: Pick<
    PreparedStory,
    'id' | 'name' | 'initialArgs' | 'argTypes' | 'parameters' | 'tags' | 'storyGlobals'
  > & { args: Args; globals: PreparedStory['storyGlobals'] };
  /**
   * Renders and plays the story in one call, for unit tests (see `run` of ./portable.ts). Needs the
   * renderer: `setProjectAnnotations(preview, { renderer })`.
   */
  run: (context?: RunContext<TArgs>) => Promise<void>;
  /** A new story from this one: args shallow-merged, parameters deep-merged, lists concatenated. */
  extend: (input: StoryInput<TArgs>) => StoryFactory<TArgs>;
  /** Experimental in Storybook: a test shown under the story, running `fn` after the story's play. */
  test: {
    (name: string, fn: TestFunction<TArgs>): StoryFactory<TArgs>;
    (name: string, overrides: StoryInput<TArgs>, fn: TestFunction<TArgs>): StoryFactory<TArgs>;
  };
};

/** `TGiven`: the names of the args the meta gives. A story has to give the other required ones. */
export type MetaFactory<C = unknown, TArgs = ArgsOf<C>, TGiven extends PropertyKey = string> = {
  readonly _tag: 'Meta';
  input: MetaInput<C, TArgs>;
  preview: PreviewFactory;
  /** Defines a story; a function is shorthand for `{ render }`. */
  story: {
    /** A `render` that takes no args needs none. */
    (
      input: (() => RenderResult) | (StoryInput<TArgs> & { render: () => RenderResult }),
    ): StoryFactory<TArgs>;
    (...none: unknown extends RequiredArgs<TArgs, TGiven> ? [] : [never]): StoryFactory<TArgs>;
    /** Last, so that its error is the one shown: it names what is missing. */
    // oxlint-disable-next-line typescript/unified-signatures -- 1 つにまとめると、render の引数の型が決まらない
    (input: StoryInput<TArgs> & RequiredArgs<TArgs, TGiven>): StoryFactory<TArgs>;
  };
  /** Types only (Storybook's `meta.type<{ args }>()`): extra args for one story. */
  type: <T extends { args?: Args }>() => MetaFactory<
    C,
    TArgs & NonNullable<T['args']>,
    Exclude<TGiven, keyof NonNullable<T['args']>>
  >;
};

export type PreviewInput = Preview & {
  /** Preview halves of addons (their default export or module), composed before this preview. */
  addons?: unknown[] | undefined;
};

export type PreviewFactory = {
  readonly _tag: 'Preview';
  input: PreviewInput;
  /** The addons' annotations and this preview's, composed as the catalog does. */
  readonly composed: Preview;
  meta: <C = unknown, TGiven extends PropertyKey = never>(
    input: MetaInput<C, ArgsOf<C>, TGiven>,
  ) => MetaFactory<C, ArgsOf<C>, TGiven>;
  /** Types only (Storybook's `preview.type<{ args }>()`). */
  type: <T extends { args?: Args }>() => {
    meta: <C = unknown, TGiven extends PropertyKey = never>(
      input: MetaInput<C, ArgsOf<C> & NonNullable<T['args']>, TGiven>,
    ) => MetaFactory<C, ArgsOf<C> & NonNullable<T['args']>, TGiven>;
  };
};

const list = (v: unknown): unknown[] => (v === undefined ? [] : Array.isArray(v) ? v : [v]);

/** Storybook's `combineParameters`: deep merge, but arrays are replaced. */
function combine(a: unknown, b: unknown): Record<string, unknown> {
  return deepMerge(isPlainObject(a) ? a : {}, isPlainObject(b) ? b : {});
}

/** The merge `<Story>.extend()` does (Storybook's `defineStory().extend`). */
export function extendInput<TArgs>(
  base: StoryInput<TArgs>,
  more: StoryInput<TArgs>,
): StoryInput<TArgs> {
  const b: Record<string, unknown> = { ...base };
  const m: Record<string, unknown> = { ...more };
  const out: Record<string, unknown> = {
    ...b,
    ...m,
    args: { ...(isRecord(b['args']) ? b['args'] : {}), ...(isRecord(m['args']) ? m['args'] : {}) },
    argTypes: combine(b['argTypes'], m['argTypes']),
    afterEach: [...list(b['afterEach']), ...list(m['afterEach'])],
    beforeEach: [...list(b['beforeEach']), ...list(m['beforeEach'])],
    decorators: [...list(b['decorators']), ...list(m['decorators'])],
    globals: {
      ...(isRecord(b['globals']) ? b['globals'] : {}),
      ...(isRecord(m['globals']) ? m['globals'] : {}),
    },
    loaders: [...list(b['loaders']), ...list(m['loaders'])],
    parameters: combine(b['parameters'], m['parameters']),
    tags: [...list(b['tags']), ...list(m['tags'])],
  };
  return out;
}

function defineStory<TArgs>(
  input: StoryInput<TArgs>,
  meta: MetaFactory<unknown, TArgs>,
): StoryFactory<TArgs> {
  const tests: StoryFactory<TArgs>[] = [];
  let prepared: PreparedStory | undefined;
  const story: StoryFactory<TArgs> = {
    _tag: 'Story',
    input,
    meta,
    get play(): PlayFunction<TArgs> {
      return input.play ?? meta.input.play ?? (() => undefined);
    },
    get composed() {
      prepared ??= prepareStory(input.name ?? 'Story', input, meta.input, meta.preview.composed);
      const { id, name, initialArgs, argTypes, parameters, tags, storyGlobals } = prepared;
      return {
        id,
        name,
        initialArgs,
        argTypes,
        parameters,
        tags,
        storyGlobals,
        args: initialArgs,
        globals: storyGlobals,
      };
    },
    run: (context) =>
      composeStory(input, meta.input, {
        exportName: input.name ?? 'Story',
        preview: meta.preview.composed,
        // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- composeStory は args の型を知らない
      }).run(context as RunContext),
    extend: (more) => defineStory(extendInput(input, more), meta),
    test: (
      name: string,
      overridesOrFn: StoryInput<TArgs> | TestFunction<TArgs>,
      maybeFn?: TestFunction<TArgs>,
    ) => {
      const overrides = typeof overridesOrFn === 'function' ? {} : overridesOrFn;
      const fn = typeof overridesOrFn === 'function' ? overridesOrFn : maybeFn;
      const own = story.play;
      // `mount` must stay destructured in the source of the test's play for it to be detected.
      const play: PlayFunction<TArgs> =
        mountDestructured(own) || (fn !== undefined && mountDestructured(fn))
          ? async ({ mount, ...context }) => {
              await own({ mount, ...context });
              await fn?.({ mount, ...context });
            }
          : async (context) => {
              await own(context);
              await fn?.(context);
            };
      const test = story.extend({
        ...overrides,
        name,
        tags: ['test-fn', '!autodocs', ...(overrides.tags ?? [])],
        play,
      });
      tests.push(test);
      return test;
    },
  };
  Object.defineProperty(story, TESTS, { value: tests });
  return story;
}

function defineMeta<C, TArgs>(
  input: MetaInput<C, TArgs>,
  preview: PreviewFactory,
): MetaFactory<C, TArgs> {
  const meta: MetaFactory<C, TArgs> = {
    _tag: 'Meta',
    input,
    preview,
    story: (story?: StoryInput<TArgs> | (() => RenderResult)) =>
      defineStory(typeof story === 'function' ? { render: story } : (story ?? {}), meta),
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 型だけを足す関数。中身は同じ meta
    type: () => meta as never,
  };
  return meta;
}

/**
 * The project's annotations, typed (Storybook's `definePreview`). Export it as the preview file's
 * default export and define stories with `preview.meta({ … }).story({ … })`.
 */
export function definePreview(input: PreviewInput): PreviewFactory {
  let composed: Preview | undefined;
  const preview: PreviewFactory = {
    _tag: 'Preview',
    input,
    get composed(): Preview {
      composed ??= composeProjectAnnotations(previewLayers(preview));
      return composed;
    },
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- どの args があるかは型だけの話。中身は同じ meta
    meta: (meta) => defineMeta(meta as never, preview) as never,
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- 同上
    type: () => ({ meta: (meta) => defineMeta(meta as never, preview) as never }),
  };
  return preview;
}
