/** The size that a story in `soroe test` gets its page in. */
import type { Globals, Parameters } from '../../shared/types';
import { viewportSize } from '../../shared/viewport/options';
import { RENDERING_GLOBAL, renderingOf } from '../addons/devtools/shared';

export type PageSize = { width: number; height: number };

/**
 * `own` (a size the mode spells out), else the size of `globals.viewport`, as the toolbar resolves it.
 * Under a browser zoom (devtools addon) the page is that much smaller, also from `plain`, its size
 * without a viewport. `null`: neither is set.
 */
export function testViewport(
  globals: Globals,
  parameters: Parameters,
  own: PageSize | null = null,
  plain?: PageSize,
): PageSize | null {
  const { browserZoom = 1 } = renderingOf(globals[RENDERING_GLOBAL]);
  const chosen = viewportSize(globals, parameters);
  const size = own ?? (chosen === undefined ? null : { width: chosen.w, height: chosen.h });
  const zoomed = size ?? (browserZoom === 1 ? null : (plain ?? null));
  return zoomed && { width: zoomed.width / browserZoom, height: zoomed.height / browserZoom };
}
