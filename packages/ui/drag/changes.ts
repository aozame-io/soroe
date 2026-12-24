/** Waits for the app to draw what it was told, whatever framework it uses. */
import { isByApp } from './show';

/**
 * Calls `check` right after the app changed something in `root`, before it is seen, until that
 * returns true. After `most` ms without, `check` is called a last time, with `true`. Returns what
 * stops the wait.
 */
export function whenDrawn(
  root: Element,
  most: number,
  check: (isLast: boolean) => boolean,
): () => void {
  const stop = (): void => {
    clearTimeout(timer);
    observer.disconnect();
  };
  const observer = new MutationObserver((changes) => {
    if (isByApp(changes) && check(false)) stop();
  });
  const timer = setTimeout(() => {
    stop();
    check(true);
  }, most);
  observer.observe(root, { childList: true, subtree: true });
  return stop;
}
