/**
 * Addon definitions. An addon has up to two halves, each a module path:
 *
 * - `manager`: runs in the catalog UI (parent page). It calls `register()` from
 *   `web-catalog/manager` to add panels, toolbar tools and shortcuts.
 * - `preview`: runs in the canvas iframe. Its default export is a `PreviewAddon`
 *   (decorators, parameters, globals, loaders, beforeEach, plus a `setup` hook).
 *
 * Both halves are bundled into the catalog at build time, so the paths must be resolvable
 * from the config file. Browser-safe: no Node APIs.
 */
import type { PreviewAddon } from './previewApi';

export type AddonDefinition = {
  /** Unique id, e.g. `"msw"` or `"acme/tokens"`. Used to disable or replace it. */
  id: string;
  /** Path (absolute, `file://` URL, or module specifier) of the manager half. */
  manager?: string | undefined;
  /** Path (absolute, `file://` URL, or module specifier) of the preview half. */
  preview?: string | undefined;
};

/** Identity helper for typing addon definition modules (`export default defineAddon({...})`). */
export function defineAddon(addon: AddonDefinition): AddonDefinition {
  return addon;
}

/** Identity helper for typing the preview half of an addon (`export default definePreviewAddon({...})`). */
export function definePreviewAddon(addon: PreviewAddon): PreviewAddon {
  return addon;
}
