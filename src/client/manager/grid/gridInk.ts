/** Where something can be seen in a story, however large the boxes around it are. */
export type Ink = { left: number; top: number; right: number; bottom: number };

const PICTURES =
  'img, svg, canvas, video, iframe, button, input, select, textarea, progress, meter';
/** A story with more elements is no small component. */
const MAX_ELEMENTS = 1500;
const CLEAR = new Set(['', 'transparent', 'rgba(0, 0, 0, 0)']);

function isPainted(el: Element, view: Window): boolean {
  if (el.matches(PICTURES)) return true;
  const { backgroundColor, backgroundImage, boxShadow, borderTopWidth, borderBottomWidth } =
    view.getComputedStyle(el);
  return (
    !CLEAR.has(backgroundColor) ||
    !['', 'none'].includes(backgroundImage) ||
    !['', 'none'].includes(boxShadow) ||
    Number.parseFloat(borderTopWidth) > 0 ||
    Number.parseFloat(borderBottomWidth) > 0
  );
}

function textRects(el: Element): DOMRect[] {
  return [...el.childNodes]
    .filter((node) => node.nodeType === 3 && node.nodeValue?.trim() !== '')
    .map((node) => {
      const range = el.ownerDocument.createRange();
      range.selectNodeContents(node);
      return range.getBoundingClientRect();
    });
}

/**
 * The text, pictures and painted boxes in `story`. A box as high as the page (`pageHeight`) is its
 * background, which a decorator often draws. `undefined`: nothing is seen, or there is too much to look at.
 */
export function inkOf(story: Element, pageHeight: number): Ink | undefined {
  const view = story.ownerDocument.defaultView;
  const elements = story.querySelectorAll('*');
  if (view === null || elements.length > MAX_ELEMENTS) return undefined;
  const rects = [story, ...elements].flatMap((el) => {
    if (el.closest('svg') !== null && !el.matches('svg')) return [];
    const box = el.getBoundingClientRect();
    const painted = el !== story && box.height < pageHeight && isPainted(el, view);
    return painted ? [box] : textRects(el);
  });
  const seen = rects.filter(({ width, height }) => width > 0 && height > 0);
  if (seen.length === 0) return undefined;
  return {
    left: Math.min(...seen.map((r) => r.left)),
    top: Math.min(...seen.map((r) => r.top)),
    right: Math.max(...seen.map((r) => r.right)),
    bottom: Math.max(...seen.map((r) => r.bottom)),
  };
}

/** Moves a story that starts in the corner to the middle of its page. */
export function centered(ink: Ink, { w, h }: { w: number; h: number }): string {
  const x = Math.max(0, (w - ink.left - ink.right) / 2);
  const y = Math.max(0, (h - ink.top - ink.bottom) / 2);
  return `${String(Math.round(x))}px ${String(Math.round(y))}px`;
}
