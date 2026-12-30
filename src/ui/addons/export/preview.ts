/** Export addon (preview): makes the picture or the PDF that the manager's menu asks for. */
import type { PreviewApi } from '../../../previewApi';
import { definePreviewAddon } from '../../../story/run/addon';
import { SAVE, SAVED, type SaveRequest, type SaveResult } from './shared';

export default definePreviewAddon({
  setup(api: PreviewApi) {
    api.on(SAVE, (request: SaveRequest) => {
      void (async () => {
        let result: SaveResult;
        try {
          const { save } = await import('./capture');
          result = await save(request);
        } catch (error) {
          result = { ok: false, error: error instanceof Error ? error.message : String(error) };
        }
        api.emit(SAVED, result);
      })();
    });
  },
});
