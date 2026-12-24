/** What a pointer does in a `SheetView`. */
import { useEffect, useRef } from '#jsx';

export const pressedLink = (target: EventTarget | null): boolean =>
  target instanceof Element && target.closest('a, button') !== null;
/** The cell something happened on. The number of a row has no column. */
export function cellOf(
  target: EventTarget | null,
): { row: number; column: number | undefined } | undefined {
  const cell = target instanceof Element ? target.closest<HTMLElement>('[data-row]') : null;
  if (cell === null) return undefined;
  const { row, column } = cell.dataset;
  return { row: Number(row), column: column === undefined ? undefined : Number(column) };
}

/** Whether cells are being chosen by dragging. It ends where the button is let go, outside too. */
export function useDragging(): { current: boolean } {
  const isDraggingRef = useRef(false);
  useEffect(() => {
    const onUp = (): void => {
      isDraggingRef.current = false;
    };
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onUp);
    return () => {
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onUp);
    };
  }, []);
  return isDraggingRef;
}

/** Whether the focus came to the box itself, and with the keys: the browser shows it only then. */
export const isKeyFocus = (target: EventTarget | null, box: HTMLElement | null): boolean =>
  box !== null && target === box && box.matches(':focus-visible');
