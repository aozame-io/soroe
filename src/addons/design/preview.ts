import type { PreviewApi } from '../../previewApi';
/** Design addon (preview): lays the image of a design over the story, to compare the two. */
import { definePreviewAddon } from '../../story/addon';
import { OVERLAY, type Overlay, READY } from './shared';

export default definePreviewAddon({
  setup(api: PreviewApi) {
    let wanted: Overlay | undefined;
    let remove: (() => void) | undefined;

    const clear = (): void => {
      wanted = undefined;
      remove?.();
      remove = undefined;
    };
    const show = async (overlay: Overlay | undefined): Promise<void> => {
      if (overlay === undefined) {
        clear();
        return;
      }
      wanted = overlay;
      const { layOver } = await import('./layOver');
      if (wanted !== overlay) return; // another one came while loading
      remove?.();
      remove = layOver(overlay);
    };

    api.on(OVERLAY, (overlay: never) => void show(overlay));
    api.onStoryRendered(({ viewMode }) => {
      if (viewMode === 'story') api.emit(READY);
    });
    api.onStoryCleanup(clear);
  },
});
