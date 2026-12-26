/** Helpers only the catalog UI needs. How it builds its DOM is the design system's (`#ui`, from Najimu). */

/** Finds an element the manager's HTML is guaranteed to contain. */
export function mustFind(sel: string, root: ParentNode = document): HTMLElement {
  const el = root.querySelector(sel);
  if (!(el instanceof HTMLElement)) throw new Error(`Missing element: ${sel}`);
  return el;
}

export function debounce<A extends unknown[]>(
  fn: (...a: A) => void,
  ms: number,
): (...a: A) => void {
  let t: ReturnType<typeof setTimeout> | undefined;
  return (...a: A) => {
    clearTimeout(t);
    t = setTimeout(() => {
      fn(...a);
    }, ms);
  };
}
