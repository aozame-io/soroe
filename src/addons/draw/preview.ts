/** Draw addon (preview): keeps the drawings and shows them over the page while drawing is on. */
import type { Board } from '#ui/draw/board';
import type { Act, Pen } from '#ui/draw/pen';

import { t } from '../../client/i18n';
import type { PreviewApi } from '../../previewApi';
import { definePreviewAddon } from '../../story/addon';
import { ACT, CAN, CLOSE, PEN, READY } from './shared';

export default definePreviewAddon({
  setup(api: PreviewApi) {
    let page: string | undefined;
    let pen: Pen | undefined;
    let board: Board | undefined;

    const start = async (): Promise<void> => {
      const { drawOnPage } = await import('#ui/draw/page');
      board ??= drawOnPage({
        label: () => t('Text'),
        can: (can) => api.emit(CAN, can),
        close: () => api.emit(CLOSE),
      });
      update();
    };
    /** The drawing of a story waits until the story is there: it is laid over its elements. */
    const update = (): void => {
      if (page !== undefined) board?.open(page);
      board?.take(page === undefined ? undefined : pen);
    };
    const show = (id: string): void => {
      if (page === id) return;
      page = id;
      update();
    };

    api.on(PEN, (next?: Pen) => {
      pen = next;
      if (board !== undefined) update();
      else if (pen !== undefined) void start();
    });
    api.on(ACT, (act: Act) => board?.act(act));
    api.onStoryRendered(({ id, viewMode }) => {
      if (viewMode === 'story') show(id);
    });
    api.onDocsRendered(({ id }) => show(id));
    api.onStoryCleanup(({ viewMode }) => {
      if (viewMode !== 'story') return;
      page = undefined;
      update();
    });
    api.emit(READY);
  },
});
