/**
 * The keys of a picker whose body is full of buttons in rows (emoji, icons), under a search field: one
 * stop for the Tab key, the arrow keys in the rows, and the way between the field and the rows.
 */
import { useEffect, useRef } from '#jsx';

import { isComposing, takeKey, type ListKeyEvent } from '../listNav';
import { emojiMove } from './emojiKeys';

type Box = { current: HTMLDivElement | null };
export type PickerCells = {
  /** For the picker, which has the search field in it. */
  rootRef: Box;
  /** For the part that scrolls, with the buttons to choose from. */
  bodyRef: Box;
  /** Makes a button the one that the Tab key stops at. */
  stopAt: (cell: HTMLElement | undefined) => void;
  onCellKey: (e: ListKeyEvent & { target: unknown }) => void;
  onSearchKey: (e: ListKeyEvent) => void;
};

/** The buttons to choose from in a part of the picker. */
export const cellsIn = (el: Element | null, selector: string): HTMLElement[] =>
  el === null ? [] : [...el.querySelectorAll<HTMLElement>(selector)];

/** The button that the Tab key stops at first. */
const startIn = (
  body: Element | null,
  selector: string,
  first: string | undefined,
): HTMLElement | undefined => {
  const all = cellsIn(body, selector);
  return (first === undefined ? undefined : all.find((cell) => cell.matches(first))) ?? all[0];
};

export function usePickerCells({
  selector,
  first,
  query,
  autoFocus,
  choose,
}: {
  /** What the buttons to choose from match. */
  selector: string;
  /** What the button matches that the Tab key stops at first, such as the chosen one. */
  first?: string;
  query: string;
  autoFocus: boolean;
  choose: (cell: HTMLElement) => void;
}): PickerCells {
  const rootRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const stopRef = useRef<HTMLElement | null>(null);
  const stopAt = (cell: HTMLElement | undefined): void => {
    if (stopRef.current !== null && stopRef.current !== cell) stopRef.current.tabIndex = -1;
    stopRef.current = cell ?? null;
    if (cell !== undefined) cell.tabIndex = 0;
  };
  // A framework may write the attribute again when it draws, and a search takes the buttons away
  useEffect(() => {
    const now = stopRef.current;
    stopAt(now?.isConnected === true ? now : startIn(bodyRef.current, selector, first));
  });
  useEffect(() => {
    stopAt(startIn(bodyRef.current, selector, first));
    if (bodyRef.current !== null) bodyRef.current.scrollTop = 0;
  }, [query, selector, first]);
  useEffect(() => {
    if (autoFocus) rootRef.current?.querySelector('input')?.focus();
  }, [autoFocus]);

  return {
    rootRef,
    bodyRef,
    stopAt,
    onCellKey: (e) => {
      const all = cellsIn(bodyRef.current, selector);
      const at = e.target instanceof HTMLElement ? all.indexOf(e.target) : -1;
      if (at === -1 || !/^(?:Arrow|Home$|End$)/u.test(e.key)) return;
      const isRtl = getComputedStyle(all[at] ?? document.body).direction === 'rtl';
      const to = emojiMove(
        e.key,
        at,
        all.length,
        (i) => {
          const { left, top } = (all[i] ?? document.body).getBoundingClientRect();
          return { left, top };
        },
        isRtl,
      );
      takeKey(e);
      if (to !== undefined) {
        stopAt(all[to]);
        all[to]?.focus();
      } else if (e.key === 'ArrowUp') rootRef.current?.querySelector('input')?.focus();
    },
    onSearchKey: (e) => {
      if (isComposing(e)) return;
      const [top] = cellsIn(bodyRef.current, selector);
      if (top === undefined) return;
      if (e.key === 'ArrowDown') (stopRef.current ?? top).focus();
      else if (e.key === 'Enter' && query.trim() !== '') choose(top);
      else return;
      takeKey(e);
    },
  };
}
