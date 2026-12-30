/**
 * Turns a renderer for the project's islands (React, Preact, Vue or none) into one that also
 * renders `.astro` components: they become a `<soroe-astro>` element whose HTML comes from the
 * server (Astro's Container API). Framework components keep using the island renderer.
 */
import type { Args, RenderResult, RendererModule } from '../../../shared/types';
import { withFramework } from '../shared';
import { ASTRO_TAG, astroReady, defineAstroElement } from './element';
import { isAstroStub } from './key';

/** How the island renderer creates an element: `createElement`, `h`, or the DOM. */
export type CreateElement = (tag: string, props: Record<string, unknown>) => RenderResult;

export function withAstro(base: RendererModule, create: CreateElement): RendererModule {
  defineAstroElement();
  const framework = withFramework(base);
  return {
    ...framework,
    render: async (storyFn, el, context) => {
      await framework.render(storyFn, el, context);
      await astroReady(el);
    },
    defaultRender: (component: unknown, args: Args): RenderResult => {
      if (isAstroStub(component)) return create(ASTRO_TAG, { component, props: args });
      if (base.defaultRender === undefined)
        throw new TypeError('astro renderer: `component` is not an .astro component');
      return base.defaultRender(component, args);
    },
    sourceSnippet: (component: unknown, args: Args, name: string): string | undefined => {
      if (!isAstroStub(component)) return base.sourceSnippet?.(component, args, name);
      const { slots: _slots, ...props } = args;
      const attrs = Object.entries(props)
        .filter(([, v]) => v !== undefined && typeof v !== 'function')
        .map(([k, v]) =>
          typeof v === 'string' ? `${k}=${JSON.stringify(v)}` : `${k}={${JSON.stringify(v)}}`,
        );
      return `<${component.name}${attrs.length > 0 ? ` ${attrs.join(' ')}` : ''} />`;
    },
  };
}
