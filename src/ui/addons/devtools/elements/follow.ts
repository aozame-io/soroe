/** Hears what happens on the page: the pointer, and every change to the HTML and the styles. */
import { pointAt } from './point';

type Options = Omit<Parameters<typeof pointAt>[0], 'signal'> & { changed: () => void };

export function followPage({ changed, ...pointing }: Options) {
  let listening: AbortController | undefined;
  const changes = new MutationObserver(changed);
  return {
    start: (): void => {
      if (listening !== undefined) return;
      listening = new AbortController();
      const { signal } = listening;
      pointAt({ signal, ...pointing });
      // A style sheet comes in late, or again after a save
      document.head.addEventListener('load', changed, { capture: true, signal });
      globalThis.addEventListener('resize', changed, { signal });
      changes.observe(document.body, {
        attributes: true,
        characterData: true,
        childList: true,
        subtree: true,
      });
      changes.observe(document.head, { characterData: true, childList: true, subtree: true });
    },
    stop: (): void => {
      listening?.abort();
      listening = undefined;
      changes.disconnect();
    },
  };
}
