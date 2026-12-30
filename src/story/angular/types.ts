/** The shapes `@storybook/angular` gives stories, under the same names. */
import type {
  ApplicationConfig,
  EventEmitter,
  InputSignal,
  InputSignalWithTransform,
  ModelSignal,
  OutputEmitterRef,
  Provider,
  SchemaMetadata,
} from '@angular/core';

import type {
  Args as BaseArgs,
  LoaderFunction as BaseLoaderFunction,
  Meta as BaseMeta,
  Parameters as BaseParameters,
  Preview as BasePreview,
  StoryAnnotations as BaseStoryAnnotations,
  StoryContext as BaseStoryContext,
} from '../../shared/types';

export type NgModuleMetadata = {
  /** Components, directives and pipes that belong to the story's component. */
  declarations?: unknown[];
  entryComponents?: unknown[];
  /** Modules (and standalone components) available to the story's template. */
  imports?: unknown[];
  schemas?: SchemaMetadata[];
  /** Providers of the story's root component. App-wide ones go to `applicationConfig`. */
  providers?: Provider[];
};

export type ICollection = Record<string, unknown>;

/** What a story's `render` returns. */
export type StoryFnAngularReturnType = {
  props?: ICollection;
  moduleMetadata?: NgModuleMetadata;
  applicationConfig?: ApplicationConfig;
  template?: string;
  styles?: string[];
  userDefinedTemplate?: boolean;
};
export type IStory = StoryFnAngularReturnType;

export type AngularRenderer = { component: unknown; storyResult: StoryFnAngularReturnType };

type InputValues<T> = {
  [K in keyof T]: T[K] extends InputSignal<infer E>
    ? E
    : T[K] extends InputSignalWithTransform<unknown, infer U>
      ? U
      : T[K];
};
type OutputHandlers<T> = {
  [K in keyof T]: T[K] extends OutputEmitterRef<infer E> ? (e: E) => void : T[K];
};
type EventHandlers<T> = {
  [K in keyof T]: T[K] extends EventEmitter<infer E> ? (e: E) => void : T[K];
};
type ModelValues<T> = {
  [K in keyof T]: T[K] extends ModelSignal<infer E> ? E : T[K];
} & {
  [
    K in keyof T as T[K] extends ModelSignal<unknown> ? `${K & string}Change` : never
  ]: T[K] extends ModelSignal<infer E> ? (e: E) => void : never;
};

/**
 * A component's members as story args: `input()` and `model()` as their values, `output()` and
 * `EventEmitter` as handlers, and a `…Change` handler for each `model()`.
 */
export type TransformComponentType<T> = InputValues<OutputHandlers<EventHandlers<ModelValues<T>>>>;

type Render<TArgs> = (args: TArgs, context: BaseStoryContext<TArgs>) => StoryFnAngularReturnType;

type WithRender<T, TArgs> = Omit<T, 'render'> & { render?: Render<TArgs> };

/** `Meta<ButtonComponent>`: the meta of a story file, its args typed by the component's class. */
export type Meta<TArgs = BaseArgs> = WithRender<
  BaseMeta<TransformComponentType<TArgs>>,
  TransformComponentType<TArgs>
>;

/** `StoryObj<ButtonComponent>`: a story, its args typed by the component's class. */
export type StoryObj<TArgs = BaseArgs> = WithRender<
  BaseStoryAnnotations<TransformComponentType<TArgs>>,
  TransformComponentType<TArgs>
>;

/** CSF 2 story function. */
export type StoryFn<TArgs = BaseArgs> = Render<TransformComponentType<TArgs>> & StoryObj<TArgs>;

export type Decorator<TArgs = BaseArgs> = (
  story: (update?: { args?: Partial<TArgs> }) => StoryFnAngularReturnType,
  context: BaseStoryContext<TArgs>,
) => StoryFnAngularReturnType;

export type StoryContext<TArgs = BaseArgs> = BaseStoryContext<TArgs>;
export type Loader<TArgs = BaseArgs> = BaseLoaderFunction<TArgs>;
export type Preview = Omit<BasePreview, 'decorators'> & { decorators?: Decorator[] };
export type { Args, ArgTypes, Parameters } from '../../shared/types';
export type AngularParameters = BaseParameters;
