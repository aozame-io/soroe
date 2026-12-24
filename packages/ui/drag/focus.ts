/** Keeps the focus where it was, when an app draws what was moved anew in another list. */
import { attribute, handleOf, itemsOf, itemWith, listOf, pressedIn, scopeOf } from './page';

/** The item that comes after one in its list, or before it at the end: its id. */
function neighborOf(item: HTMLElement, ids: readonly string[]): string | undefined {
  const taken = new Set(ids);
  const list = listOf(item);
  if (list === null) return undefined;
  const all = itemsOf(list);
  const at = all.indexOf(item);
  return [...all.slice(at), ...all.slice(0, at).toReversed()]
    .map((one) => attribute(one, 'drag-item'))
    .find((id) => !taken.has(id));
}

/** Remembers what has the focus in an item. Returns what gives it back, once the app has drawn. */
export function heldIn(root: HTMLElement, item: HTMLElement, ids: readonly string[]): () => void {
  const activeNow = (): Element | null => scopeOf(root).activeElement;
  const held = activeNow();
  if (!(held instanceof HTMLElement) || !item.contains(held)) return () => undefined;
  const pressed = pressedIn(item);
  const at = pressed.indexOf(held);
  const beside = neighborOf(item, ids);
  return () => {
    const active = activeNow();
    // Unless the user has already gone on
    if (active !== null && active !== document.body) return;
    held.focus();
    if (activeNow() === held) return;
    const now = itemWith(root, attribute(item, 'drag-item'));
    // Drawn anew, it has the same button again
    const again = now === undefined ? [] : pressedIn(now);
    const same = again.length === pressed.length ? again[at] : undefined;
    // One that is gone leaves the focus to the one beside it
    const next = now ?? (beside === undefined ? undefined : itemWith(root, beside));
    if (next !== undefined) (same ?? handleOf(next) ?? next).focus();
  };
}
