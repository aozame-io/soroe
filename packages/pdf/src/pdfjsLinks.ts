/** The links of a page as pdf.js reads them. Only where they are and where they lead: no actions, no scripts. */
import type { PageViewport, PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';

import type { PdfLink } from './engine';

type Box = Pick<PdfLink, 'left' | 'top' | 'width' | 'height'>;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

type Rect = [number, number, number, number];

const isRect = (value: unknown): value is Rect =>
  Array.isArray(value) && value.length === 4 && value.every((part) => typeof part === 'number');

/** The page a destination is on, from 1: by its name in the file, or as the place itself. */
async function pageOf(file: PDFDocumentProxy, dest: unknown): Promise<number | undefined> {
  try {
    const place: unknown = typeof dest === 'string' ? await file.getDestination(dest) : dest;
    const to: unknown = Array.isArray(place) ? place[0] : undefined;
    if (typeof to === 'number' && Number.isInteger(to)) return to + 1;
    if (!isRecord(to) || typeof to['num'] !== 'number' || typeof to['gen'] !== 'number')
      return undefined;
    return (await file.getPageIndex({ num: to['num'], gen: to['gen'] })) + 1;
  } catch {
    // A name the file does not have, or a page that is not there
    return undefined;
  }
}

/** Where a rectangle of the file is on the page as it is shown, turned as the file says. */
function boxOf(viewport: PageViewport, [x1, y1, x2, y2]: Rect): Box | undefined {
  const [from, to]: unknown[][] = [
    viewport.convertToViewportPoint(x1, y1),
    viewport.convertToViewportPoint(x2, y2),
  ];
  const corners = [...(from ?? []), ...(to ?? [])];
  if (!isRect(corners)) return undefined;
  const [left, top, right, bottom] = corners;
  return {
    left: Math.min(left, right),
    top: Math.min(top, bottom),
    width: Math.abs(right - left),
    height: Math.abs(bottom - top),
  };
}

async function linkOf(
  file: PDFDocumentProxy,
  viewport: PageViewport,
  note: unknown,
): Promise<PdfLink | undefined> {
  if (!isRecord(note) || note['subtype'] !== 'Link' || !isRect(note['rect'])) return undefined;
  const box = boxOf(viewport, note['rect']);
  if (box === undefined) return undefined;
  // `url` is the address made whole by pdf.js; the viewer decides whether it may be a link
  if (typeof note['url'] === 'string') return Object.assign(box, { url: note['url'] });
  const to = note['dest'] === undefined ? undefined : await pageOf(file, note['dest']);
  return to === undefined ? undefined : Object.assign(box, { page: to });
}

/** The links of a page, placed at 100% in CSS pixels. `scale` is that of CSS pixels to the file's points. */
export async function linksOf(
  file: PDFDocumentProxy,
  page: PDFPageProxy,
  scale: number,
): Promise<PdfLink[]> {
  const viewport = page.getViewport({ scale });
  const notes: unknown[] = await page.getAnnotations();
  const links = await Promise.all(notes.map((note) => linkOf(file, viewport, note)));
  return links.filter((link) => link !== undefined);
}
