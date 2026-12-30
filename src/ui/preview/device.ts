/**
 * Lets the page say that it is the device of the viewport. In the canvas the page is loaded again for
 * another device, as code that looked at `navigator` once (when it was imported, or in a cache of its
 * own) would keep the first answer. Where tests hold on to the page it changes in place.
 */
import type { Globals, Parameters } from '../../shared/types';
import { type DeviceName, viewportDeviceName } from '../../shared/viewport/options';
import type { PreparedStory } from '../../story/run/compose';
import { NAME_PREFIX } from '../../story/run/pageDevice';

export type Device = {
  /**
   * Shows the device of the viewport that `story` is drawn in; without a story (docs pages) the browser
   * itself. `true`: the page is on its way out, and there is nothing to draw any more. Where it stays,
   * `takeDown` removes what the last device has drawn.
   */
  leaves: (globals?: Globals, story?: Drawn, takeDown?: () => void) => boolean;
  /** Before the first story is loaded, whose own globals and parameters are not known yet. */
  expect: (globals: Globals) => void;
};

type Drawn = Pick<PreparedStory, 'storyGlobals' | 'parameters'>;

function reloadAs(device: DeviceName | undefined): void {
  Reflect.set(globalThis, 'name', device === undefined ? '' : `${NAME_PREFIX}${device}`);
  globalThis.location.reload();
}

/**
 * `canReload`: the manager selects the story again once the page is back. `project`: the parameters of
 * the preview file.
 */
export function createDevice(canReload: boolean, project: Parameters = {}): Device {
  const page = globalThis.soroePageDevice;
  return {
    leaves: (globals, story, takeDown) => {
      const all = { ...globals, ...story?.storyGlobals };
      const device = story && viewportDeviceName(all, story.parameters);
      if (page === undefined || page.shown === device) return false;
      if (canReload) {
        reloadAs(device);
        return true;
      }
      takeDown?.();
      page.show(device);
      return false;
    },
    // Only a guess: a page that is loaded again for each guess might never stop
    expect: (globals) => {
      if (!canReload) page?.show(viewportDeviceName(globals, project));
    },
  };
}
