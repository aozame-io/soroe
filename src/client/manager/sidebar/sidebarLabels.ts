import { GLOBALS_UPDATED, SET_GLOBALS } from '../../../coreEvents';
import type { App } from '../app';
import { getConfig, listen } from '../registry';

/** The labels of `sidebar.renderLabel` may be in the language of the toolbar: they follow the globals. */
export function keepLabels(app: App): void {
  for (const event of [SET_GLOBALS, GLOBALS_UPDATED]) {
    listen(event, () => {
      if (getConfig().sidebar?.renderLabel !== undefined) app.renderSidebar();
    });
  }
}
