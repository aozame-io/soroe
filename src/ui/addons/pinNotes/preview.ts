/** Pin notes addon (preview): picks the element for a note, and shows the pins of the story. */
import type { PreviewApi } from '../../../previewApi';
import { definePreviewAddon } from '../../../story/run/addon';
import { PICK, PICKED, type Pin, READY, SHOW } from './shared';

export default definePreviewAddon({
  setup(api: PreviewApi) {
    let wanted = false;
    let stopPicking: (() => void) | undefined;
    let pins: readonly Pin[] = [];
    let hidePins: (() => void) | undefined;

    const pick = async (): Promise<void> => {
      const { pickElement } = await import('./pick');
      if (!wanted || stopPicking !== undefined) return; // called off, or asked twice, while loading
      globalThis.focus(); // Tab and Escape work without a click first
      stopPicking = pickElement((target) => {
        stopPicking = undefined;
        wanted = false;
        api.emit(PICKED, target);
      });
    };
    const cancel = (): void => {
      wanted = false;
      stopPicking?.();
      stopPicking = undefined;
    };
    const clear = (): void => {
      pins = [];
      hidePins?.();
      hidePins = undefined;
    };
    const show = async (next: readonly Pin[]): Promise<void> => {
      clear();
      pins = next;
      if (next.length === 0) return;
      const { showPins } = await import('./pins');
      if (pins === next) hidePins = showPins(next);
    };

    api.on(PICK, (on: never) => {
      cancel();
      wanted = Boolean(on);
      if (wanted) void pick();
    });
    api.on(SHOW, (next: never) => void show(next));
    api.onStoryRendered(({ id, viewMode }) => {
      if (viewMode === 'story') api.emit(READY, id);
    });
    api.onStoryCleanup(() => {
      cancel();
      clear();
    });
  },
});
