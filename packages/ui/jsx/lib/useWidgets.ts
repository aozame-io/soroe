import { useEffect, useRef, useState } from '#jsx';

import { moveItems, type DragStep } from '../../drag/index';
import { takeKey, type ListKeyEvent } from '../listNav';
import { useWords } from './context';
import type { DashboardItem } from './dashboard';
import { MOST, sizeAfter, sizeOf, stepForArrow, type Size } from './dashboardPlaces';
import { followDrag } from './reorder';
import { useDragArea } from './useDragArea';

export type Pointer = { button: number; clientX: number; clientY: number };

const orderOf = (items: readonly { id: string }[]): string => items.map(({ id }) => id).join(' ');

/** What the user does to the widgets of a dashboard, with the pointer, the keys and the buttons. */
export function useWidgets<T extends DashboardItem>(
  items: readonly T[],
  onChange: ((items: T[]) => void) | undefined,
) {
  const words = useWords();
  const boardRef = useRef<HTMLDivElement>(null);
  /** The widget whose buttons show, and how many columns there were at that time. */
  const [picked, setPicked] = useState<{ id: string; shown: number } | undefined>(undefined);
  const [sizing, setSizing] = useState<{ id: string; size: Size } | undefined>(undefined);
  const { area, said, say } = useDragArea(boardRef, {
    onMove: (move) => onChange?.(moveItems(items, move)),
  });
  const stopRef = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => stopRef.current?.(), []);

  /** The widget that gets the focus once the one before it is gone. */
  const heldRef = useRef<{ id: string | undefined; order: string } | undefined>(undefined);
  const order = orderOf(items);
  const widgets = (): HTMLElement[] => [
    ...(boardRef.current?.querySelectorAll<HTMLElement>('[data-widget]') ?? []),
  ];
  useEffect(() => {
    const held = heldRef.current;
    if (held?.order !== order) return;
    heldRef.current = undefined;
    // Unless the user has already gone on
    if (document.activeElement !== document.body) return;
    const widget = widgets().find((el) => el.dataset['widget'] === held.id);
    const button = widget?.querySelector<HTMLElement>('[data-step="remove"]');
    (button ?? boardRef.current)?.focus();
  }, [order]);

  const isRtl = (): boolean =>
    boardRef.current !== null && getComputedStyle(boardRef.current).direction === 'rtl';
  /** How many columns fit now. */
  const shownNow = (): number => {
    const list = boardRef.current?.querySelector('ul');
    const tracks =
      list === null || list === undefined ? '' : getComputedStyle(list).gridTemplateColumns;
    const count = tracks.split(' ').filter((track) => track.endsWith('px')).length;
    return count === 0 ? MOST : Math.min(MOST, count);
  };

  const resize = (item: T, size: Size | undefined): void => {
    if (size === undefined) return;
    onChange?.(items.map((one) => (one === item ? { ...item, ...size } : one)));
    say(words.resized(item.title, size.width, size.height));
  };
  const remove = (at: number): void => {
    const item = items[at];
    if (item === undefined) return;
    const next = items.filter((one) => one !== item);
    const near = next[at] ?? next.at(-1);
    heldRef.current = { id: near?.id, order: orderOf(next) };
    onChange?.(next);
    say(words.removed(item.title));
  };

  const startResize = (e: Pointer, item: T, at: number): void => {
    const box = widgets()[at]?.getBoundingClientRect();
    if (box === undefined || e.button !== 0) return;
    const [from, shown, aside] = [sizeOf(item), shownNow(), isRtl() ? -1 : 1];
    // One column and one row as this widget has them now: rows are as high as what is in them
    const column = box.width / Math.min(from.width, shown);
    const row = box.height / from.height;
    const sizeAt = (x: number, y: number): Size | undefined =>
      sizeAfter(
        from,
        {
          width: Math.round(((x - e.clientX) * aside) / column),
          height: Math.round((y - e.clientY) / row),
        },
        shown,
      );
    stopRef.current = followDrag(
      e.clientY,
      {
        move: (y, x) => setSizing({ id: item.id, size: sizeAt(x, y) ?? from }),
        drop: (y, x) => resize(item, sizeAt(x, y)),
        stop: () => {
          stopRef.current = undefined;
          setSizing(undefined);
        },
      },
      e.clientX,
    );
  };
  const withKeys =
    (act: (e: ListKeyEvent) => boolean) =>
    (e: ListKeyEvent): void => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'Escape' && picked !== undefined) setPicked(undefined);
      else if (!act(e)) return;
      takeKey(e);
    };

  const togglePicked = (id: string): void =>
    setPicked(picked?.id === id ? undefined : { id, shown: shownNow() });
  // The area has the arrows
  const onHandleKey = withKeys(() => false);
  const onCornerKey = (item: T) =>
    withKeys((e) => {
      const by = stepForArrow(e.key, isRtl());
      if (by !== undefined) resize(item, sizeAfter(sizeOf(item), by, shownNow()));
      return by !== undefined;
    });
  return {
    boardRef,
    picked,
    sizing,
    said,
    move: (id: string, step: DragStep): void => void area.move(id, step),
    resize,
    remove,
    startResize,
    togglePicked,
    onHandleKey,
    onCornerKey,
  };
}

export type Widgets<T extends DashboardItem> = Omit<ReturnType<typeof useWidgets<T>>, 'boardRef'>;
