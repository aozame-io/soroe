/**
 * Fits a story into a cell of the grid. A component is drawn in its real size while it fits. A larger
 * one gets a larger page, drawn smaller, as long as it stays recognizable.
 */
import type { Globals, Parameters } from '../../../shared/types';
import { viewportSize } from '../../../shared/viewport/options';
import { RENDERING_GLOBAL, renderingOf } from '../../addons/devtools/shared';
import { centered, inkOf } from './gridInk';

export type Box = { w: number; h: number };

/** The page in the frame, how much smaller it is drawn, and where it stands in the cell. */
export type Fit = Box & { scale: number; x: number; y: number };

/** How much larger than the cell the page may be. */
const STEPS = [1, 1.25, 1.5, 2, 2.5, 3];
/** For tiny cells, as those of the list, as long as the page stays below `TINY_PAGE_WIDTH`. */
const TINY_STEPS = [4, 6, 8];
const TINY_PAGE_WIDTH = 540;
/** A cell below this is smaller than that of any card on a desktop. */
const TINY_CELL: Box = { w: 180, h: 100 };
/** A bar over the whole width of the window needs so much room not to be crushed. */
const BAR_WIDTH = 280;

/** What a story with the whole page for itself draws is only a bar at its top, no page. */
export const isBar = (bottom: number, cell: Box): boolean =>
  bottom <= Math.max(cell.h, TINY_CELL.h);

/** The least width of the page of a bar in the cell. */
export const barWidth = (cell: Box): number => (cell.w < TINY_CELL.w ? BAR_WIDTH : 0);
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

/**
 * `contentAt` lays the story out in a page of the size and says how much room it takes. The page is not
 * narrower than `least`.
 */
export function fitContent(
  cell: Box,
  isPage: boolean,
  contentAt: (page: Box) => Box,
  least = 0,
): Fit {
  const first = isPage ? Math.max(1, PAGE_WIDTH / cell.w) : 1;
  const steps = [...STEPS, ...TINY_STEPS.filter((step) => cell.w * step <= TINY_PAGE_WIDTH)].filter(
    (step) => cell.w * step >= least,
  );
  let fit: Fit = { ...cell, scale: 1, x: 0, y: 0 };
  // oxlint-disable-next-line no-restricted-syntax -- each step lays the page out again, so it stops at the first one that fits
  for (const step of steps) {
    const times = first * step;
    const page = { w: Math.round(cell.w * times), h: Math.round(cell.h * times) };
    fit = { ...page, scale: 1 / times, x: 0, y: 0 };
    const content = contentAt(page);
    // Browsers round sizes, so one pixel too many is none. A long page shows its top.
    if (content.w <= page.w + 1 && (isPage || content.h <= page.h + 1)) break;
  }
  return fit;
}

function applyFit({ style }: HTMLElement, { w, h, scale, x, y }: Fit): void {
  style.width = `${String(w)}px`;
  style.height = `${String(h)}px`;
  style.transform = `translate(${String(x)}px, ${String(y)}px) scale(${String(scale)})`;
}

/** The box over the cell, the frame in it, and what the story asks for. */
type Fitted = { box: HTMLElement; frame: HTMLIFrameElement; parameters: Parameters };

/**
 * Before the story is drawn it gets the size it will most likely keep, `drawn` finds the one it needs.
 */
export function fitStory({ box, frame, parameters }: Fitted, all: Globals, drawn: boolean): void {
  const cell = { w: box.clientWidth, h: box.clientHeight };
  if (cell.w === 0 || cell.h === 0) return;
  const browserZoom = browserZoomOf(all);
  const size = viewportSize(all, parameters);
  if (size !== undefined) {
    const page = { w: size.w / browserZoom, h: size.h / browserZoom };
    applyFit(
      frame,
      fitZoomed(cell, browserZoom, (room) => fitViewport(room, page)),
    );
    return;
  }
  const page = frame.contentDocument?.documentElement;
  const story = page?.querySelector<HTMLElement>('#storybook-root') ?? undefined;
  const { layout } = parameters;
  const within = (isPage: boolean, least = 0): Fit =>
    fitZoomed(cell, browserZoom, (room) =>
      fitContent(
        room,
        isPage,
        ({ w, h }) => {
          if (!drawn) return { w: 0, h: 0 };
          frame.style.width = `${String(w)}px`;
          frame.style.height = `${String(h)}px`;
          return { w: page?.scrollWidth ?? 0, h: page?.scrollHeight ?? 0 };
        },
        least,
      ),
    );
  if (story !== undefined) story.style.translate = '';
  let found = within(layout === 'fullscreen');
  if (drawn && story !== undefined) {
    const ink = inkOf(story, found.h);
    // Not a page after all, only a component that has the whole page for itself
    const room = { w: cell.w / browserZoom, h: cell.h / browserZoom };
    if (layout === 'fullscreen' && ink !== undefined && isBar(ink.bottom, room))
      found = within(false, barWidth(room));
    if (ink !== undefined && (layout === undefined || layout === 'padded'))
      story.style.translate = centered(ink, found);
  }
  applyFit(frame, found);
}
