/** Links addon (preview): clicks on elements with link attributes open the target story. */
import { definePreviewAddon } from '../../addon';
import type { PreviewApi } from '../../previewApi';

const SELECTOR = '[data-wc-title], [data-wc-story], [data-sb-kind], [data-sb-story]';

export default definePreviewAddon({
  setup(api: PreviewApi) {
    document.addEventListener('click', (e) => {
      const el = e.target instanceof Element ? e.target.closest<HTMLElement>(SELECTOR) : null;
      if (el === null) return;
      const { wcTitle, wcStory, sbKind, sbStory } = el.dataset;
      const title = wcTitle ?? sbKind ?? api.currentContext()?.title;
      if (title === undefined) return;
      e.preventDefault();
      const name = wcStory ?? sbStory;
      api.navigate(name === undefined ? { title } : { title, name });
    });
  },
});
