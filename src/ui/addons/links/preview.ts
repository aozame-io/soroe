/** Links addon (preview): clicks on elements with link attributes open the target story. */
import type { PreviewApi } from '../../../previewApi';
import { definePreviewAddon } from '../../../story/run/addon';

const SELECTOR = '[data-soroe-title], [data-soroe-story], [data-sb-kind], [data-sb-story]';

export default definePreviewAddon({
  setup(api: PreviewApi) {
    document.addEventListener('click', (e) => {
      const el = e.target instanceof Element ? e.target.closest<HTMLElement>(SELECTOR) : null;
      if (el === null) return;
      const { soroeTitle, soroeStory, sbKind, sbStory } = el.dataset;
      const title = soroeTitle ?? sbKind ?? api.currentContext()?.title;
      if (title === undefined) return;
      e.preventDefault();
      const name = soroeStory ?? sbStory;
      api.navigate(name === undefined ? { title } : { title, name });
    });
  },
});
