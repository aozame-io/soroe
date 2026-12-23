/**
 * Fits a story into a cell of the grid. A component is drawn in its real size while it fits. A larger
 * one gets a larger page, drawn smaller, as long as it stays recognizable.
 */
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

/** `contentAt` lays the story out in a page of the size and says how much room it takes. */
export function fitContent(cell: Box, isPage: boolean, contentAt: (page: Box) => Box): Fit {
  const first = isPage ? Math.max(1, PAGE_WIDTH / cell.w) : 1;
  let fit: Fit = { ...cell, scale: 1, x: 0, y: 0 };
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
