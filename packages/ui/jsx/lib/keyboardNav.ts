/** Going from key to key with the arrow keys, as with a game pad or a remote control. */

const keysOf = (row: Element | null | undefined): HTMLElement[] => [
  ...(row?.querySelectorAll<HTMLElement>('button:not(:disabled)') ?? []),
];

const middle = (el: Element): number => {
  const box = el.getBoundingClientRect();
  return box.left + box.width / 2;
};

/** The row above or below that has a key, however many empty ones lie between. */
function rowBeside(row: Element, step: 'previousElementSibling' | 'nextElementSibling') {
  let next = row[step];
  // oxlint-disable-next-line no-restricted-syntax -- steps over the empty rows
  while (next !== null && keysOf(next).length === 0) next = next[step];
  return next;
}

/** The key an arrow leads to from `from`, or undefined at the edge and for any other key. */
export function keyBeside(from: HTMLElement, arrow: string): HTMLElement | undefined {
  const row = from.parentElement;
  if (row === null) return undefined;
  if (arrow === 'ArrowLeft' || arrow === 'ArrowRight') {
    const keys = keysOf(row);
    const at = keys.indexOf(from);
    return at === -1 ? undefined : keys[at + (arrow === 'ArrowLeft' ? -1 : 1)];
  }
  if (arrow !== 'ArrowUp' && arrow !== 'ArrowDown') return undefined;
  const beside = rowBeside(
    row,
    arrow === 'ArrowUp' ? 'previousElementSibling' : 'nextElementSibling',
  );
  const x = middle(from);
  // The one nearest above or below; of two as near, the first
  let best: HTMLElement | undefined;
  keysOf(beside).forEach((key) => {
    if (best === undefined || Math.abs(middle(key) - x) < Math.abs(middle(best) - x)) best = key;
  });
  return best;
}
