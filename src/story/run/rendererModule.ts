/** What the preview asks of a renderer: the exports of a file in src/story/renderers. */
import type {
  Args,
  ArgTypes,
  Parameters,
  RenderResult,
  RendererSettings,
  StoryContext,
  DecoratorPlace,
} from '../../shared/types';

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
  /**
   * For the TSX that a reader writes in the Code tab: what its tags become, and the names that it can
   * use though the story file does not import them.
   */
  written?:
    | {
        createElement: (type: unknown, props: Args | null, ...children: unknown[]) => unknown;
        Fragment: unknown;
        names: Record<string, unknown>;
      }
    | undefined;
  /** Optional source snippet generator for the docs/source panel. */
  sourceSnippet?: (c: unknown, args: Args, name: string, p?: Parameters) => string | undefined;
  /**
   * Storybook's `parameters.docs.extractArgTypes`: arg types read from the component itself (its
   * docgen), merged under the story's own. `parameters.docs.extractArgTypes` overrides it.
   */
  extractArgTypes?: ((component: unknown) => ArgTypes | undefined) | undefined;
};
