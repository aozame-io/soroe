/** How tall a page is, for the frame around it: used from the page itself, or from the page around where that may read it. */

const px = (value: string): number => Number.parseFloat(value) || 0;

/**
 * The height a page needs, in its own pixels.
 *
 * A page taller than its window is as tall as it scrolls. Else it is its root element, or its body
 * where the root is stretched to the window (`html { height: 100% }`): the lower of the two. A page
 * whose body is stretched too (`min-height: 100vh`) never asks for less than it has.
 */
export function pageHeight(page: Document): number {
  const root = page.documentElement;
  const { body, defaultView: view } = page;
  const whole = root.getBoundingClientRect();
  const scrolled = root.scrollHeight;
  // More than a pixel: a frame that is shown smaller has a window of half pixels, which the two round differently
  if (view !== null && scrolled > view.innerHeight + 1) return scrolled;
  // An element of another page is no `HTMLElement` of this one: asked by what it has
  if ((body as HTMLElement | null) === null || view === null) return whole.height;
  const margin = px(view.getComputedStyle(body).marginBottom);
  return Math.min(whole.height, body.getBoundingClientRect().bottom + margin - whole.top);
}

/**
 * Tells the height of a page now and whenever it changes: text that wraps, a picture or a typeface that
 * comes late, something that opens. Gives what stops it.
 */
export function watchHeight(page: Document, onHeight: (height: number) => void): () => void {
  // The page's own window does the watching, also when the page around asked: an observer of one page
  // on the elements of another makes the browser report an error on each change
  const view = page.defaultView ?? globalThis.window;
  let next = 0;
  let last: number | undefined;
  // On the next frame: a frame that is resized while the browser still reports sizes is an error too
  const measure = (): void => {
    view.cancelAnimationFrame(next);
    next = view.requestAnimationFrame(() => {
      const height = pageHeight(page);
      if (height === last) return;
      last = height;
      onHeight(height);
    });
  };
  const observer =
    typeof view.ResizeObserver === 'function' ? new view.ResizeObserver(measure) : undefined;
  observer?.observe(page.documentElement);
  // The body changes where the root is stretched to the window
  if ((page.body as HTMLElement | null) !== null) observer?.observe(page.body);
  measure();
  return () => {
    observer?.disconnect();
    try {
      view.cancelAnimationFrame(next);
    } catch {
      // The frame has gone on to a page of another origin: its window is no longer this page's to ask
    }
  };
}
