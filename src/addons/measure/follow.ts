/** Calls `place` now, and again whenever elements of the story may have moved. Returns what stops it. */
export function followStory(place: () => void): () => void {
  let frame = 0;
  const later = (): void => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(place);
  };
  const stopping = new AbortController();
  const { signal } = stopping;
  globalThis.addEventListener('scroll', later, { capture: true, passive: true, signal });
  globalThis.addEventListener('resize', later, { signal });
  // Moves that no scroll tells of: a menu opens, an image arrives
  const root = document.querySelector('#storybook-root') ?? document.body;
  const sizes = new ResizeObserver(later);
  sizes.observe(root);
  const changes = new MutationObserver(later);
  changes.observe(root, { attributes: true, childList: true, subtree: true });
  place();
  return () => {
    stopping.abort();
    sizes.disconnect();
    changes.disconnect();
    cancelAnimationFrame(frame);
  };
}
