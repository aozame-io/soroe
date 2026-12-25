import { useEffect, useState } from '#jsx';

/**
 * Which parts of a long text have been near the window. Only those are drawn line by line, and they
 * stay so: what the user selected must not be taken from under the selection.
 */
export function useSeen(
  bodyRef: { readonly current: HTMLElement | null },
  /** The ids of the parts, as in their `data-part`. The first is drawn from the start. */
  ids: readonly string[],
): ReadonlySet<string> {
  const [seen, setSeen] = useState<ReadonlySet<string>>(() => new Set(ids.slice(0, 1)));
  const all = ids.join(' ');
  useEffect(() => {
    const body = bodyRef.current;
    if (body === null || !all.includes(' ')) return undefined;
    const margin = '800px';
    // `scrollMargin` is for the viewer that scrolls inside the page: `rootMargin` looks past the window only
    const options: IntersectionObserverInit & { scrollMargin: string } = {
      rootMargin: margin,
      scrollMargin: margin,
    };
    const watch = new IntersectionObserver((entries) => {
      const near = entries.filter(({ isIntersecting }) => isIntersecting);
      if (near.length === 0) return;
      near.forEach(({ target }) => {
        watch.unobserve(target);
      });
      const parts = near.map(({ target }) =>
        target instanceof HTMLElement ? (target.dataset['part'] ?? '') : '',
      );
      setSeen((before) => new Set([...before, ...parts]));
    }, options);
    body.querySelectorAll('[data-part]').forEach((part) => {
      watch.observe(part);
    });
    return () => watch.disconnect();
  }, [bodyRef, all]);
  return seen;
}
