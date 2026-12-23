/**
 * Public types. Intentionally close to Storybook's CSF3 so existing stories
 * can be migrated with (almost) no changes.
 */
/* oxlint-disable typescript/no-explicit-any -- 公開の型は Storybook の CSF と同じく any で受ける。unknown にすると利用者の render 関数で毎回 args を絞り込むことになり、移行の手間が増える。内部のコードは UnknownArgs（unknown）で扱う */

import type { BoundFunctions, queries, UserEvent } from '#vendor/testing.js';

import type { ControlConfig, ControlType } from './csf/controlTypes';

export type Args = Record<string, any>;
export type Globals = Record<string, any>;
export type Parameters = Record<string, any>;
/** Internal counterpart of `Args`: values are not trusted until narrowed. */
export type UnknownArgs = Record<string, unknown>;

export type { ControlConfig, ControlType } from './csf/controlTypes';

export type ArgType = {
  name?: string;
  description?: string | undefined;
  /** `false` hides the control. A string is shorthand for `{ type }`. */
  control?: ControlType | ControlConfig | false;
  options?: readonly any[];
  /** Log calls of this arg to the Actions panel under the given name. */
  action?: string | boolean;
  table?: {
    disable?: boolean;
    category?: string;
    /** A second level under `category`. */
    subcategory?: string;
    /** The control is shown, and can't be changed. */
    readonly?: boolean;
    type?: { summary?: string; detail?: string };
    defaultValue?: { summary?: string; detail?: string };
  };
  type?: string | { name: string; required?: boolean; value?: unknown };
  /** Show the control only when another arg (or a global) matches. */
  if?: ArgCondition;
  /** Map option keys (what the control shows and the URL stores) to the values the story receives. */
  mapping?: Record<string, unknown>;
};

/** `{ arg: 'outlined' }` = shown when truthy. `truthy`, `exists`, `eq` and `neq` refine the test. */
export type ArgCondition = ({ arg: string; global?: never } | { global: string; arg?: never }) & {
  truthy?: boolean;
  exists?: boolean;
  eq?: unknown;
  neq?: unknown;
};

export type ArgTypes<TArgs = Args> = { [K in keyof TArgs]?: ArgType } & Record<string, ArgType>;

export type StoryContext<TArgs = Args> = {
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
  /** Merged results of every loader, available after loaders ran. */
  loaded?: Record<string, any> | undefined;
  /** As in Storybook: the meta's `component` (renderers such as the web components one render it). */
  component?: unknown;
  /** Story id without the story part (`components-button`). */
  componentId?: string;
  /** The title (Storybook's older name). */
  kind?: string;
  /** The story's name (Storybook's older name). */
  story?: string;
  tags?: string[];
  initialArgs?: TArgs;
};

/** What a renderer can mount. React element, DOM node, HTML string, ... */
export type RenderResult = unknown;

export type StoryFn<TArgs = Args> = (args: TArgs, context: StoryContext<TArgs>) => RenderResult;

export type Decorator<TArgs = Args> = (
  Story: (update?: { args?: Partial<TArgs> }) => any,
  context: StoryContext<TArgs>,
) => RenderResult;

/** What a `play` function gets on top of the story context (as in Storybook 9). */
export type PlayContext<TArgs = Args> = StoryContext<TArgs> & {
  step: (label: string, fn: () => unknown) => Promise<void>;
  /** Testing Library queries bound to the story's canvas (`within(canvasElement)`). */
  canvas: BoundFunctions<typeof queries>;
  /** `userEvent.setup()`, listed in the Interactions panel. */
  userEvent: UserEvent;
  /**
   * Renders the story and resolves to `canvas` (Storybook's `mount`). Destructure it in `play`
   * (`async ({ mount }) => { …; await mount(); }`) and the story is not rendered before `play`
   * runs, so the setup before `mount()` happens first. `mount(ui)` renders `ui` instead of the
   * story's render result (decorators still wrap it).
   */
  mount: (ui?: unknown) => Promise<BoundFunctions<typeof queries>>;
};

export type PlayFunction<TArgs = Args> = (context: PlayContext<TArgs>) => unknown;

/**
 * What addons add to the context of loaders and hooks, by declaration merging (Storybook's
 * `StoryContext` interface). Empty until such an addon is imported, e.g. `msw` of addons/msw.
 */
// oxlint-disable-next-line typescript/consistent-type-definitions -- アドオンが宣言の統合で足す（type ではできない）
export interface AddonContext {}

/**
 * What loaders and `beforeEach` / `afterEach` hooks are typed with. Checked bivariantly (a method's
 * parameter) and without a required `argTypes`, like Storybook's `StoryContext`, so that loaders and
 * hooks typed with Storybook's types (e.g. `mswLoader()` of msw-storybook-addon) fit: the context
 * soroe passes has the fields they read, not every field of Storybook's type.
 */
export type HookContext<TArgs = Args> = Omit<StoryContext<TArgs>, 'argTypes'> &
  Partial<Pick<StoryContext<TArgs>, 'argTypes'>> &
  AddonContext;
// oxlint-disable-next-line typescript/method-signature-style -- メソッドの引数は双変で比べられる（Storybook の型の関数を受けるため。React の型と同じ手）
type Bivariant<C, R> = { bivarianceHack(context: C): R }['bivarianceHack'];

/** Resolves to what goes into `loaded`. Anything else (nothing, like msw-storybook-addon's) adds nothing. */
export type LoaderFunction<TArgs = Args> = Bivariant<HookContext<TArgs>, unknown>;

/** Runs before each render (after loaders). May return a cleanup that runs before the next render or on unmount. */
export type BeforeEach<TArgs = Args> = Bivariant<HookContext<TArgs>, unknown>;

/** Runs after `play` (story → meta → preview). A failing assertion here fails the story. */
export type AfterEach<TArgs = Args> = Bivariant<HookContext<TArgs>, unknown>;

/** Preview only: runs once before the first story renders. May return a cleanup. */
export type BeforeAll = () => unknown;

export type Annotations<TArgs = Args> = {
  args?: Partial<TArgs>;
  argTypes?: ArgTypes<TArgs>;
  parameters?: Parameters;
  decorators?: Decorator<TArgs>[];
  loaders?: LoaderFunction<TArgs>[];
  beforeEach?: BeforeEach<TArgs> | BeforeEach<TArgs>[];
  afterEach?: AfterEach<TArgs> | AfterEach<TArgs>[];
  render?: StoryFn<TArgs>;
  tags?: string[];
  /** Meta / story: fix toolbar globals for these stories (the toolbar shows them locked). */
  globals?: Globals;
};

export type ComponentProps<C> = C extends (props: infer P, ...rest: any[]) => any
  ? P
  : C extends new (props: infer P, ...rest: any[]) => any
    ? P
    : Args;

export type Meta<TCmpOrArgs = Args> = {
  /** Default `play` for every story of the file that has none. */
  play?: PlayFunction<MetaArgs<TCmpOrArgs>>;
  /** Sidebar path, e.g. `"Inputs/Button"`. Defaults to the file path. */
  title?: string;
  component?: TCmpOrArgs extends Args ? unknown : TCmpOrArgs;
  subcomponents?: Record<string, unknown>;
  /** Override the id prefix used in URLs. */
  id?: string;
  includeStories?: string[] | RegExp;
  excludeStories?: string[] | RegExp;
} & Annotations<MetaArgs<TCmpOrArgs>>;

type MetaArgs<T> = T extends (...args: any[]) => any
  ? ComponentProps<T>
  : T extends Args
    ? T
    : Args;

export type StoryAnnotations<TArgs = Args> = {
  name?: string;
  play?: PlayFunction<TArgs>;
} & Annotations<TArgs>;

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
export type Preview = {
  globalTypes?: Record<string, GlobalType>;
  initialGlobals?: Globals;
  /** Runs once before the first story renders (Storybook's `beforeAll`). */
  beforeAll?: BeforeAll;
} & Annotations;

export type GlobalType = {
  description?: string;
  defaultValue?: any;
  toolbar?: {
    title?: string;
    icon?: string;
    items: (string | { value: any; title: string; icon?: string })[];
  };
};

/** Entry of the generated story index (`index.json`). */
/**
 * Which decorator of which mounted story a renderer's `decorated` is called for: `slot` is the same
 * object at every render of that decorator, and the context says where the story is drawn.
 */
export type DecoratorPlace = { slot: object; context: StoryContext };

export type IndexEntry = {
  id: string;
  title: string;
  name: string;
  exportName: string;
  importPath: string;
  type: 'story' | 'docs';
  tags: string[];
  /**
   * Original source of the story export. Not written any more: the story file registers it when it
   * loads (client/preview/storySources.ts), as in Storybook. Read from older indexes only.
   */
  source?: string | undefined;
  /** JSDoc above the meta (docs entries) or the story export, rendered to HTML. */
  description?: string | undefined;
  /** Rendered HTML of a standalone Markdown docs page. */
  html?: string | undefined;
  /** Docs pages: importPaths of the CSF files the page uses (Storybook's `storiesImports`). */
  storiesImports?: string[] | undefined;
  /** Stories: `'story'`, or `'test'` for a `<Story>.test()` (shown under its story). */
  subtype?: 'story' | 'test' | undefined;
  /** Tests: the id and name of the story the test belongs to. */
  parent?: string | undefined;
  parentName?: string | undefined;
};

/** `index.json`, in Storybook's v5 format (plus a few extra fields this tool reads). */
export type StoryIndex = {
  v: 5;
  entries: Record<string, IndexEntry>;
};

/** `framework.options` a renderer reads. */
export type RendererSettings = {
  /** React: render stories inside `<StrictMode>`. */
  strictMode?: boolean | undefined;
};

export type RendererModule = {
  /**
   * Mount the story into `el`. `storyFn` runs the decorated story; renderers
   * should call it inside their own component model (e.g. a React component)
   * so hooks in decorators/render functions work. Called again on re-render.
   */
  render: (storyFn: () => RenderResult, el: HTMLElement, context: StoryContext) => Promise<void>;
  /** Applies the options of the config's `framework`, before the first render. */
  configure?: ((options: RendererSettings) => void) | undefined;
  /** Clean up everything mounted into `el`. */
  unmount: (el: HTMLElement) => void;
  /**
   * What a decorator returned, before it reaches the next decorator or the renderer. `story` renders
   * the inner story. Vue uses it to hand `<story />` to a decorator's template, as Storybook does.
   */
  decorated?:
    | ((result: RenderResult, story: () => RenderResult, place?: DecoratorPlace) => RenderResult)
    | undefined;
  /** The story's own render result, before any decorator. Angular fills in its template here. */
  rendered?: ((result: RenderResult, context: StoryContext) => RenderResult) | undefined;
  /** React itself applies Bun's Fast Refresh updates (others get them from the preview). */
  fastRefresh?: boolean | undefined;
  /** After a hot update, mount anew: the renderer would leave an edited child component as it was. */
  remountOnUpdate?: boolean | undefined;
  /**
   * After a hot update, load the page anew. Angular keeps what it compiled by class, and a class
   * that was loaded again is another class to it: modules made before would still hold the old one.
   */
  reloadOnUpdate?: boolean | undefined;
  /** Default render when the story has none: `(args) => <Component {...args}/>`. */
  defaultRender?: (component: unknown, args: Args) => RenderResult;
  /** `defaultRender` makes JSX elements, so its args may hold `children` and a `key` (addons use it). */
  jsx?: boolean | undefined;
  /** Optional source snippet generator for the docs/source panel. */
  sourceSnippet?: (c: unknown, args: Args, name: string, p?: Parameters) => string | undefined;
  /**
   * Storybook's `parameters.docs.extractArgTypes`: arg types read from the component itself (its
   * docgen), merged under the story's own. `parameters.docs.extractArgTypes` overrides it.
   */
  extractArgTypes?: ((component: unknown) => ArgTypes | undefined) | undefined;
};
