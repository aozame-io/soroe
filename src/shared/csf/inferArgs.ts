/**
 * Types only: which args a component, or the meta of a story file, gives its stories, and which of
 * them a story still has to give. The results follow Storybook 11's `StoryObj` and `preview.meta()`.
 */
/* oxlint-disable typescript/no-explicit-any -- 部品や関数の「何でも」は any でしか書けない（unknown だと引数の向きが合わず、どの部品も当てはまらない） */

type AnyArgs = Record<string, any>;
type AnyFunction = (...args: any[]) => any;
type AnyClass = abstract new (...args: any[]) => any;

/** `any`, `unknown` and records of anything say nothing about the args. */
type Untyped<T> = 0 extends 1 & T
  ? true
  : unknown extends T
    ? true
    : string extends keyof T
      ? true
      : false;
type OrAny<T> = unknown extends T ? AnyArgs : T;

/** The keys of every member of a union, not only those that all members have. */
type KeyOf<T> = T extends unknown ? keyof T : never;
type ValueOf<T, K> = T extends unknown ? (K extends keyof T ? T[K] : never) : never;
/** Like `Omit`, but it keeps unions, optional marks and index signatures as they are. */
type Without<T, K> = T extends unknown
  ? { [P in keyof T as P extends K ? never : P]: T[P] }
  : never;
type Intersected<U> = (U extends unknown ? (value: U) => void : never) extends (
  value: infer I,
) => void
  ? I
  : never;

/** `$props` of a Vue component also lists what every element takes. */
type VueBuiltIn = 'key' | 'ref' | 'ref_for' | 'ref_key' | 'class' | 'style' | `onVnode${string}`;
type Declared<K> = string extends K ? never : number extends K ? never : K;
type VueSlots<I> = I extends { $slots: infer S }
  ? { [K in keyof S as Declared<K>]?: unknown }
  : unknown;
type VueProps<P> = {
  [K in keyof P as K extends `onVnode${string}` ? never : Declared<K>]: P[K];
};
/** A `*.vue` file declared as a plain `DefineComponent` has no props of its own: it takes anything. */
type VueArgs<P, S> = [Exclude<keyof (VueProps<P> & S), VueBuiltIn>] extends [never]
  ? AnyArgs
  : VueProps<P> & S;

/** By what an instance has: Vue, Svelte (older declarations), then React and Preact. */
type ClassProps<I> = I extends { $props: infer P }
  ? VueArgs<P, VueSlots<I>>
  : I extends { $$prop_def: infer P }
    ? P
    : I extends { setState: AnyFunction; props: infer P }
      ? P
      : AnyArgs;

/** Svelte calls a component with internals first (an object branded with that name), then the props. */
type SvelteProps<C> = C extends (internals: infer I, props: infer P, ...rest: any[]) => any
  ? IsInternals<I[keyof I]> extends true
    ? P
    : never
  : never;
type IsInternals<Brand> = 0 extends 1 & Brand
  ? false
  : [Brand] extends [never]
    ? false
    : [Brand] extends ['ComponentInternals']
      ? true
      : false;

/** The props of a React, Preact, hono/jsx, Vue or Svelte component. Anything else takes any args. */
export type ComponentProps<C> = 0 extends 1 & C
  ? AnyArgs
  : C extends abstract new (...args: any[]) => infer I
    ? ClassProps<I>
    : C extends AnyFunction
      ? [SvelteProps<C>] extends [never]
        ? C extends (props: infer P, ...rest: any[]) => any
          ? OrAny<P>
          : AnyArgs
        : SvelteProps<C>
      : AnyArgs;

/** `Meta<typeof Button>` names a component, `Meta<Args>` the args themselves. */
export type ArgsFrom<T> = 0 extends 1 & T
  ? any
  : T extends AnyFunction | AnyClass
    ? ComponentProps<T>
    : T extends AnyArgs
      ? T
      : AnyArgs;

/** What a function of the meta says about the args, when its parameter has a type of its own. */
type Typed<T> = Untyped<T> extends true ? unknown : T;
type RenderArgs<M> = M extends { render?: infer R }
  ? NonNullable<R> extends (args: infer A, ...rest: any[]) => any
    ? Typed<A>
    : unknown
  : unknown;
type Item<T> = T extends readonly (infer I)[] ? I : T;
type HookArgs<F> = F extends (...args: infer P) => any
  ? P extends [...any[], { args: infer A }]
    ? Typed<A>
    : unknown
  : unknown;
type DecoratorArgs<M> = M extends { decorators?: infer D }
  ? Intersected<HookArgs<Item<NonNullable<D>>>>
  : unknown;
type LoaderArgs<M> = M extends { loaders?: infer L }
  ? Intersected<HookArgs<Item<NonNullable<L>>>>
  : unknown;

/** `extra: true` in the meta must not keep a story from `extra: false`. */
type Widened<T> = T extends boolean
  ? boolean
  : T extends string
    ? string
    : T extends number
      ? number
      : T;
type Given<M> = M extends { args?: infer A } ? NonNullable<A> : unknown;

/** `T`, and what `More` has besides. */
type With<T, More> = [Exclude<KeyOf<More>, KeyOf<T>>] extends [never]
  ? T
  : unknown extends T
    ? More
    : T & Without<More, KeyOf<T>>;

/** Of a meta: what its functions take, then the component's props, then args only `args` has. */
type MetaFunctionArgs<M> = With<With<RenderArgs<M>, DecoratorArgs<M>>, LoaderArgs<M>>;
type MetaArgs<M, C> = C extends AnyFunction | AnyClass
  ? With<
      With<MetaFunctionArgs<M>, ComponentProps<C>>,
      { [K in keyof Given<M>]?: Widened<Given<M>[K]> }
    >
  : OrAny<MetaFunctionArgs<M>>;

/** The shape that tells a meta from args (`StoryObj` takes both). */
type MetaLike = { component?: any; args?: any; render?: AnyFunction };
type IsMeta<T> =
  Untyped<T> extends true
    ? false
    : T extends AnyFunction | AnyClass
      ? false
      : T extends MetaLike
        ? true
        : false;

/** The args of a story typed as `StoryObj<T>`. */
export type StoryArgs<T> =
  IsMeta<T> extends true
    ? T extends { component?: infer C }
      ? MetaArgs<T, C>
      : MetaArgs<T, unknown>
    : ArgsFrom<T>;

/** `TArgs` with the args optional that the meta gives. */
type StillNeeded<TArgs, TGiven> = TArgs extends unknown
  ? { [K in keyof TArgs as K extends TGiven ? never : K]: TArgs[K] } & {
      [K in keyof TArgs as K extends TGiven ? K : never]?: TArgs[K];
    }
  : never;

/** `args` with what the meta left out, when that is not nothing. */
export type RequiredArgs<TArgs, TGiven> =
  {} extends StillNeeded<TArgs, TGiven> ? unknown : { args: StillNeeded<TArgs, TGiven> };

/** As `RequiredArgs`, for `StoryObj<T>`: only the type of a meta says what is still needed. */
export type RequiredOf<T> =
  IsMeta<T> extends true ? RequiredArgs<StoryArgs<T>, keyof Given<T>> : unknown;

/** The `args` of `preview.meta()`. `TGiven` is inferred as the names of the args that are there. */
export type GivenArgs<TArgs, TGiven extends PropertyKey> = string extends TGiven
  ? Partial<TArgs>
  : { [K in TGiven]?: ValueOf<TArgs, K> } & Partial<Record<Exclude<KeyOf<TArgs>, TGiven>, unknown>>;
