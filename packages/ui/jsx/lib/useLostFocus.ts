import { useEffect, useRef } from '#jsx';

const at = (list: HTMLElement | null, place: number): HTMLElement | undefined =>
  list?.querySelectorAll<HTMLElement>('[data-file]')[place];

/**
 * A file that had the focus may go away, or to another place in the page: the focus would fall to the
 * top of the page. It goes to the file at the keys then, or to the one that took the place of the one
 * that is gone. Not when the user has pressed elsewhere since.
 */
export function useLostFocus(
  listRef: { readonly current: HTMLElement | null },
  order: readonly string[],
  here: string | undefined,
): void {
  /** The order as it was, and the place of the file at the keys in it. */
  const beforeRef = useRef<{ order: readonly string[]; place: number }>({ order: [], place: 0 });
  const isOursRef = useRef(false);
  useEffect(() => {
    const onFocus = (e: FocusEvent): void => {
      if (e.target instanceof Node && listRef.current?.contains(e.target) === true)
        isOursRef.current = true;
    };
    const onPress = (e: Event): void => {
      const target = e.target instanceof Element ? e.target : null;
      // A dialog that a key on the file opened gives the focus back to the file
      const isElsewhere =
        target?.closest('dialog') === null && listRef.current?.contains(target) !== true;
      if (isElsewhere) isOursRef.current = false;
    };
    document.addEventListener('focusin', onFocus);
    document.addEventListener('pointerdown', onPress);
    return () => {
      document.removeEventListener('focusin', onFocus);
      document.removeEventListener('pointerdown', onPress);
    };
  }, [listRef]);
  const key = order.join('\n');
  useEffect(() => {
    const before = beforeRef.current;
    const isAnotherList = !before.order.some((id) => order.includes(id));
    const place = here === undefined ? 0 : order.indexOf(here);
    const wasGone = here !== before.order[before.place];
    const to = wasGone && !isAnotherList ? Math.min(before.place, order.length - 1) : place;
    beforeRef.current = { order, place: Math.max(to, 0) };
    if (!isOursRef.current) return;
    const focus = (): void => {
      if (document.activeElement === document.body)
        at(listRef.current, Math.max(to, 0))?.focus({ preventScroll: true });
    };
    const modal = document.querySelector('dialog:modal');
    // The question that led to it is still open, and gives the focus back when it closes
    if (modal === null || modal.contains(listRef.current)) focus();
    else {
      const later = (): void => {
        setTimeout(focus);
      };
      modal.addEventListener('close', later, { once: true });
    }
    // oxlint-disable-next-line react/exhaustive-deps -- 並びが変わったときだけ見る。here はその時の値でよい
  }, [key]);
  useEffect(() => {
    const { order: ids } = beforeRef.current;
    const place = here === undefined ? -1 : ids.indexOf(here);
    if (place !== -1) beforeRef.current = { order: ids, place };
  }, [here]);
}
