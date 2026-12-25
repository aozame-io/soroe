/** What a drag does to the elements of the app and to the events of the browser, for as long as it lasts. */

/** Sets inline styles. Returns what puts those of the app back. */
export function dress(el: HTMLElement, styles: Record<string, string>): () => void {
  const before = Object.keys(styles).map(
    (name) => [name, el.style.getPropertyValue(name)] as const,
  );
  Object.entries(styles).forEach(([name, value]) => {
    el.style.setProperty(name, value);
  });
  return () => {
    before.forEach(([name, value]) => {
      el.style.setProperty(name, value);
    });
  };
}

/** No text is selected on the way, and no picture or link is dragged by the browser. */
export const hold = (e: Event): void => e.preventDefault();

/** The browser clicks what is let go over itself: after a drag that means nothing. */
const skip = (e: Event): void => {
  e.preventDefault();
  e.stopPropagation();
};
export function skipClick(): void {
  addEventListener('click', skip, { capture: true, once: true });
  setTimeout(() => removeEventListener('click', skip, true));
}
