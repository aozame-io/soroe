/** Saves what the canvas shows as a picture or a PDF (the preview half of the export addon). */
import { download } from './download';
import type { SaveRequest, SaveResult, Target } from './shared';
import type { Box } from './vectorParts';

/** Around a component, so that its shadow and its focus ring are in the picture. */
const MARGIN = 16;
/** Pixels of a picture's side for one of the page, where memory allows it. */
const SCALE = 2;
/** Browsers refuse a canvas much above this many pixels. */
const MOST_PIXELS = 64_000_000;

/** The whole page, as wide and as high as it scrolls, in the page's own coordinates. */
function pageBox(): Box {
  const root = document.documentElement;
  return {
    x: 0,
    y: 0,
    w: Math.max(root.scrollWidth, root.clientWidth),
    h: Math.max(root.scrollHeight, root.clientHeight),
  };
}

const ROOTS = '#storybook-root, #docs-root';

/** The box around everything the story drew, also outside its root (a dialog, a menu), with a margin. */
export function componentBox(): Box {
  const page = pageBox();
  const edges = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
  for (const el of document.body.querySelectorAll('*')) {
    if (el.matches(ROOTS) || el.matches('script, style, template, link')) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.display === 'contents' || cs.visibility !== 'visible') continue;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) continue;
    edges.left = Math.min(edges.left, rect.left + scrollX);
    edges.top = Math.min(edges.top, rect.top + scrollY);
    edges.right = Math.max(edges.right, rect.right + scrollX);
    edges.bottom = Math.max(edges.bottom, rect.bottom + scrollY);
  }
  if (edges.left === Infinity) return page;
  const x = Math.max(0, Math.floor(edges.left - MARGIN));
  const y = Math.max(0, Math.floor(edges.top - MARGIN));
  return {
    x,
    y,
    w: Math.min(page.w, Math.ceil(edges.right + MARGIN)) - x,
    h: Math.min(page.h, Math.ceil(edges.bottom + MARGIN)) - y,
  };
}

const boxOf = (target: Target): Box => (target === 'page' ? pageBox() : componentBox());

const TYPES = { png: 'image/png', webp: 'image/webp' } as const;

/** The page drawn into a canvas, by the page itself, and cut to `area`. */
async function raster(area: Box, format: 'png' | 'webp', backdrop?: string): Promise<Blob> {
  const { domToCanvas } = await import('#vendor/screenshot.js');
  const page = pageBox();
  const scale = Math.min(SCALE, Math.sqrt(MOST_PIXELS / (page.w * page.h)));
  const whole = await domToCanvas(document.documentElement, {
    width: page.w,
    height: page.h,
    scale,
  });
  const cut = document.createElement('canvas');
  cut.width = Math.round(area.w * scale);
  cut.height = Math.round(area.h * scale);
  const pen = cut.getContext('2d');
  if (pen !== null && backdrop !== undefined) {
    pen.fillStyle = backdrop;
    pen.fillRect(0, 0, cut.width, cut.height);
  }
  pen?.drawImage(whole, -Math.round(area.x * scale), -Math.round(area.y * scale));
  const type = TYPES[format];
  const blob = await new Promise<Blob | null>((resolve) => {
    cut.toBlob(resolve, type);
  });
  // A browser that cannot write a type writes a PNG instead, without a word
  if (blob?.type !== type)
    throw new Error(`This browser cannot write ${format.toUpperCase()} pictures`);
  return blob;
}

/**
 * The browser's own printing, with paper of the size of `area`: its "Save as PDF" then gives a page that
 * holds just that, with text that can be selected. The body is taken out of the flow and moved, so that
 * the page neither breaks into several nor shrinks to fit.
 */
function print(area: Box): void {
  const body = document.body.getBoundingClientRect();
  const style = document.createElement('style');
  style.textContent = `@page{size:${String(area.w)}px ${String(area.h)}px;margin:0}
@media print{
*{print-color-adjust:exact!important;-webkit-print-color-adjust:exact!important}
html{height:${String(area.h)}px!important;overflow:hidden!important}
body{position:fixed!important;left:${String(-area.x)}px!important;top:${String(-area.y)}px!important;width:${String(body.width)}px!important;height:${String(body.height)}px!important;box-sizing:border-box!important}
}`;
  document.head.append(style);
  addEventListener('afterprint', () => style.remove(), { once: true });
  // Some browsers return from `print` before the dialog closes: the event is what tells
  globalThis.print();
}

/** Makes the file and hands it to the browser. */
export async function save({ format, target, name }: SaveRequest): Promise<SaveResult> {
  const area = boxOf(target);
  // A whole page is on white where it paints nothing, as in the browser; a component stays see-through
  const backdrop = target === 'page' ? '#ffffff' : undefined;
  if (format === 'pdf') {
    print(area);
    return { ok: true, skipped: [] };
  }
  if (format === 'svg') {
    const { toVector } = await import('./vector');
    const { svg, skipped } = await toVector(
      { ...area, x: area.x - scrollX, y: area.y - scrollY },
      backdrop,
    );
    download(new Blob([svg], { type: 'image/svg+xml' }), `${name}.svg`);
    return { ok: true, skipped };
  }
  download(await raster(area, format, backdrop), `${name}.${format}`);
  return { ok: true, skipped: [] };
}
