import type { RendererModule } from '../../shared/types';
import type { PrepareOptions } from './compose';

/** What `prepareStory` takes from the renderer. */
export const rendererOptions = (r: RendererModule): PrepareOptions => ({
  defaultRender: r.defaultRender,
  extractArgTypes: r.extractArgTypes,
  decorated: r.decorated,
  rendered: r.rendered,
});
