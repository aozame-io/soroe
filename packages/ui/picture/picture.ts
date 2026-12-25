/** An element of the page as a picture: with pixels, or as shapes and text. */
import { domToCanvas } from 'modern-screenshot';

import { blobOf } from './blob';
import { download } from './download';
import { NO_PICTURE } from './leaveOut';
import { oneLine } from './oneLine';
import type { Skipped } from './skipped';
import { toVector } from './vector';

export type PictureFormat = 'png' | 'webp' | 'svg';

export type PictureOptions = {
  /**
   * `svg` has shapes and text that a design tool can take apart, but not everything CSS can paint. The
   * others look like the page. Not every browser writes `webp`. Default: `png`.
   */
  format?: PictureFormat | undefined;
  /** Pixels of the picture for one of the page. A very large element gets fewer. Default: 2. */
  scale?: number | undefined;
  /** Space around the element, in pixels of the page, so that its shadow is in the picture. Default: 0. */
  margin?: number | undefined;
  /** A CSS color behind it. Without one, it is see-through where the element paints nothing. */
  background?: string | undefined;
};

export type Picture = {
  blob: Blob;
  /** What the element has and an SVG cannot show. Empty for the other formats. */
  skipped: Skipped[];
};

/** The browsers of an iPhone draw no canvas with more pixels than 4096 on a side. */
const MOST_PIXELS = 4096 ** 2;

function leaveOut(node: Node): void {
  if (!(node instanceof HTMLElement || node instanceof SVGElement)) return;
  // Unseen, but still taking its place, so that nothing beside it moves
  if (node.hasAttribute(NO_PICTURE)) node.style.setProperty('opacity', '0', 'important');
}

/** Makes a picture of an element as it is on the page now, with everything in it. */
export async function pictureOf(
  element: Element,
  { format = 'png', scale = 2, margin = 0, background }: PictureOptions = {},
): Promise<Picture> {
  const rect = element.getBoundingClientRect();
  const width = Math.ceil(rect.width + margin * 2);
  const height = Math.ceil(rect.height + margin * 2);
  if (rect.width === 0 || rect.height === 0)
    throw new Error(
      'The element takes no room on the page, so there is nothing to make a picture of',
    );
  if (format === 'svg') {
    const area = { x: rect.left - margin, y: rect.top - margin, w: width, h: height };
    const { svg, skipped } = await toVector(area, background, element);
    return { blob: new Blob([svg], { type: 'image/svg+xml' }), skipped };
  }
  const canvas = await domToCanvas(element, {
    width,
    height,
    scale: Math.min(scale, Math.sqrt(MOST_PIXELS / (width * height))),
    backgroundColor: background ?? null,
    style: {
      boxSizing: 'border-box',
      width: `${String(rect.width)}px`,
      height: `${String(rect.height)}px`,
      margin: `${String(margin)}px`,
    },
    features: { restoreScrollPosition: true },
    onCloneEachNode: leaveOut,
    ...oneLine(),
  });
  return { blob: await blobOf(canvas, format), skipped: [] };
}

/** Makes the picture and lets the browser save it as `name` with the ending of the format. */
export async function savePicture(
  element: Element,
  name: string,
  options: PictureOptions = {},
): Promise<Skipped[]> {
  const { blob, skipped } = await pictureOf(element, options);
  download(blob, `${name}.${options.format ?? 'png'}`);
  return skipped;
}
