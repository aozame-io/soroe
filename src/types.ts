/**
 * Public types. Intentionally close to Storybook's CSF3 so existing stories
 * can be migrated with (almost) no changes.
 */

export type Args = Record<string, any>;
export type Globals = Record<string, any>;
export type Parameters = Record<string, any>;

export type ControlType =
  | 'text'
  | 'number'
  | 'range'
  | 'boolean'
  | 'color'
  | 'date'
  | 'select'
  | 'multi-select'
  | 'radio'
  | 'inline-radio'
  | 'check'
  | 'inline-check'
  | 'object';

export interface ControlConfig {
  type: ControlType;
  min?: number;
  max?: number;
  step?: number;
  presetColors?: string[];
  labels?: Record<string, string>;
}

export interface ArgType {
  name?: string;
  description?: string;
  /** `false` hides the control. A string is shorthand for `{ type }`. */
  control?: ControlType | ControlConfig | false;
  options?: readonly any[];
  /** Log calls of this arg to the Actions panel under the given name. */
  action?: string | boolean;
  table?: {
    disable?: boolean;
    category?: string;
    type?: { summary?: string };
    defaultValue?: { summary?: string };
  };
  type?: string | { name: string; required?: boolean };
}

export type ArgTypes<TArgs = Args> = { [K in keyof TArgs]?: ArgType } & Record<string, ArgType>;

export interface StoryContext<TArgs = Args> {
  id: string;
  name: string;
  title: string;
  args: TArgs;
  argTypes: ArgTypes<TArgs>;
  globals: Globals;
  parameters: Parameters;
  viewMode: 'story' | 'docs';
  /** Root element the story is rendered into. */
  canvasElement: HTMLElement;
}

/** What a renderer can mount. React element, DOM node, HTML string, ... */
export type RenderResult = unknown;

export type StoryFn<TArgs = Args> = (args: TArgs, context: StoryContext<TArgs>) => RenderResult;

export type Decorator<TArgs = Args> = (
  Story: (update?: { args?: Partial<TArgs> }) => any,
  context: StoryContext<TArgs>,
) => RenderResult;

export type PlayFunction<TArgs = Args> = (
  context: StoryContext<TArgs> & { step: (label: string, fn: () => unknown) => Promise<void> },
) => unknown | Promise<unknown>;

export type LoaderFunction<TArgs = Args> = (context: StoryContext<TArgs>) => Promise<Record<string, any>> | Record<string, any>;

export interface Annotations<TArgs = Args> {
  args?: Partial<TArgs>;
  argTypes?: ArgTypes<TArgs>;
  parameters?: Parameters;
  decorators?: Decorator<TArgs>[];
  loaders?: LoaderFunction<TArgs>[];
  render?: StoryFn<TArgs>;
  tags?: string[];
}

export type ComponentProps<C> = C extends (props: infer P, ...rest: any[]) => any
  ? P
  : C extends new (props: infer P, ...rest: any[]) => any
    ? P
    : Args;

export interface Meta<TCmpOrArgs = Args> extends Annotations<MetaArgs<TCmpOrArgs>> {
  /** Sidebar path, e.g. `"Inputs/Button"`. Defaults to the file path. */
  title?: string;
  component?: TCmpOrArgs extends Args ? unknown : TCmpOrArgs;
  subcomponents?: Record<string, unknown>;
  /** Override the id prefix used in URLs. */
  id?: string;
  includeStories?: string[] | RegExp;
  excludeStories?: string[] | RegExp;
}

type MetaArgs<T> = T extends (...args: any[]) => any ? ComponentProps<T> : T extends Args ? T : Args;

export interface StoryAnnotations<TArgs = Args> extends Annotations<TArgs> {
  name?: string;
  play?: PlayFunction<TArgs>;
}

/** CSF3 story object. `StoryObj<typeof meta>` or `StoryObj<typeof Button>`. */
export type StoryObj<T = Args> = StoryAnnotations<
  T extends { component?: infer C; args?: infer _A }
    ? C extends (...a: any[]) => any
      ? ComponentProps<C>
      : T extends Meta<infer A>
        ? MetaArgs<A>
        : Args
    : MetaArgs<T>
>;

/** CSF2 style story function (still supported). */
export type Story<TArgs = Args> = StoryFn<TArgs> & StoryAnnotations<TArgs>;

/** Global annotations exported from the `preview` file. */
export interface Preview extends Annotations {
  globalTypes?: Record<string, GlobalType>;
  initialGlobals?: Globals;
}

export interface GlobalType {
  description?: string;
  defaultValue?: any;
  toolbar?: {
    title?: string;
    icon?: string;
    items: (string | { value: any; title: string; icon?: string })[];
  };
}

/** Entry of the generated story index (`index.json`). */
export interface IndexEntry {
  id: string;
  title: string;
  name: string;
  exportName: string;
  importPath: string;
  type: 'story' | 'docs';
  tags: string[];
  /** Original source of the story export (best effort, static). */
  source?: string;
  /** JSDoc above the meta (docs entries) or the story export, rendered to HTML. */
  description?: string;
  /** Rendered HTML of a standalone Markdown docs page. */
  html?: string;
}

export interface StoryIndex {
  v: 1;
  entries: Record<string, IndexEntry>;
}

export interface RendererModule {
  /**
   * Mount the story into `el`. `storyFn` runs the decorated story; renderers
   * should call it inside their own component model (e.g. a React component)
   * so hooks in decorators/render functions work. Called again on re-render.
   */
  render(storyFn: () => RenderResult, el: HTMLElement, context: StoryContext): void | Promise<void>;
  /** Clean up everything mounted into `el`. */
  unmount(el: HTMLElement): void | Promise<void>;
  /** Default render when the story has none: `(args) => <Component {...args}/>`. */
  defaultRender?(component: unknown, args: Args): RenderResult;
  /** Optional source snippet generator for the docs/source panel. */
  sourceSnippet?(component: unknown, args: Args, name: string): string | undefined;
}
