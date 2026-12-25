/**
 * Fits a story into a cell of the grid. A component is drawn in its real size while it fits. A larger
 * one gets a larger page, drawn smaller, as long as it stays recognizable.
 */
import { RENDERING_GLOBAL, renderingOf } from '../../../addons/devtools/shared';
import type { Globals } from '../../../types';

export type Box = { w: number; h: number };

/** The page in the frame, how much smaller it is drawn, and where it stands in the cell. */
export type Fit = Box & { scale: number; x: number; y: number };

/** How much larger than the cell the page may be. */
const STEPS = [1, 1.25, 1.5, 2, 2.5, 3];
/** A whole page is laid out for a window of this width, not for that of the cell. */
const PAGE_WIDTH = 1024;

/** The page has a size of its own (the viewport tool, or the story's viewport): whole, in the middle. */
export function fitViewport(cell: Box, page: Box): Fit {
  const scale = Math.min(1, cell.w / page.w, cell.h / page.h);
  return {
    ...page,
    scale,
    x: (cell.w - page.w * scale) / 2,
    y: (cell.h - page.h * scale) / 2,
  };
}

/** The browser zoom to show the stories under (devtools addon), `1` for none. */
export const browserZoomOf = (globals: Globals): number =>
  renderingOf(globals[RENDERING_GLOBAL]).browserZoom ?? 1;

/**
 * The same under a browser zoom (devtools addon): the cell is that much smaller in the page's own
 * pixels, and the page is drawn that much larger. `fit` gets the cell as the page sees it.
 */
export function fitZoomed(cell: Box, zoom: number, fit: (cell: Box) => Fit): Fit {
  if (zoom === 1) return fit(cell);
  const found = fit({ w: cell.w / zoom, h: cell.h / zoom });
  return { ...found, scale: found.scale * zoom, x: found.x * zoom, y: found.y * zoom };
}

/** `contentAt` lays the story out in a page of the size and says how much room it takes. */
export function fitContent(cell: Box, isPage: boolean, contentAt: (page: Box) => Box): Fit {
  const first = isPage ? Math.max(1, PAGE_WIDTH / cell.w) : 1;
  let fit: Fit = { ...cell, scale: 1, x: 0, y: 0 };
  // oxlint-disable-next-line no-restricted-syntax -- each step lays the page out again, so it stops at the first one that fits
  for (const step of STEPS) {
    const times = first * step;
    const page = { w: Math.round(cell.w * times), h: Math.round(cell.h * times) };
    fit = { ...page, scale: 1 / times, x: 0, y: 0 };
    const content = contentAt(page);
    // Browsers round sizes, so one pixel too many is none. A long page shows its top.
    if (content.w <= page.w + 1 && (isPage || content.h <= page.h + 1)) break;
  }
  return fit;
}

export function applyFit({ style }: HTMLElement, { w, h, scale, x, y }: Fit): void {
  style.width = `${String(w)}px`;
  style.height = `${String(h)}px`;
  style.transform = `translate(${String(x)}px, ${String(y)}px) scale(${String(scale)})`;
}
