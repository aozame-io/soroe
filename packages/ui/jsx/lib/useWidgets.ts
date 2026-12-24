import { useEffect, useRef, useState } from '#jsx';

import { takeKey, type ListKeyEvent } from '../listNav';
import { useWords } from './context';
import type { DashboardItem } from './dashboard';
import {
  gapNear,
  MOST,
  placeForArrow,
  sizeAfter,
  sizeOf,
  stepForArrow,
  type Size,
} from './dashboardPlaces';
import { followDrag, withMoved } from './reorder';

export type Pointer = { button: number; clientX: number; clientY: number };
type Follow = (x: number, y: number) => void;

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
  const [drag, setDrag] = useState<{ id: string; gap: number } | undefined>(undefined);
  const [sizing, setSizing] = useState<{ id: string; size: Size } | undefined>(undefined);
  const [said, setSaid] = useState('');
  /** The browser also clicks a handle that is let go over itself. */
  const isDraggedRef = useRef(false);
  const stopRef = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => stopRef.current?.(), []);

  /** What gets the focus once the widgets are in the order that a move or a removal asked for. */
  const heldRef = useRef<{ id: string | undefined; step: string; order: string } | undefined>(
    undefined,
  );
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
    const button = widget?.querySelector<HTMLElement>(`[data-step="${held.step}"]`);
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

  const move = (from: number, to: number | undefined, step = 'handle'): void => {
    const item = items[from];
    if (item === undefined || to === undefined || to === from) return;
    const next = withMoved(items, from, to);
    heldRef.current = { id: item.id, step, order: orderOf(next) };
    onChange?.(next);
    setSaid(words.moved(item.title, to + 1, items.length));
  };
  const resize = (item: T, size: Size | undefined): void => {
    if (size === undefined) return;
    onChange?.(items.map((one) => (one === item ? { ...item, ...size } : one)));
    setSaid(words.resized(item.title, size.width, size.height));
  };
  const remove = (at: number): void => {
    const item = items[at];
    if (item === undefined) return;
    const next = items.filter((one) => one !== item);
    const near = next[at] ?? next.at(-1);
    heldRef.current = { id: near?.id, step: 'remove', order: orderOf(next) };
    onChange?.(next);
    setSaid(words.removed(item.title));
  };

  const gapAt = (x: number, y: number): number =>
    gapNear(
      widgets().map((el) => el.getBoundingClientRect()),
      x,
      y,
      isRtl(),
    );
  const follow = (e: Pointer, on: { move: Follow; drop: Follow; stop: () => void }): void => {
    if (e.button !== 0) return;
    isDraggedRef.current = false;
    stopRef.current = followDrag(
      e.clientY,
      {
        move: (y, x) => {
          isDraggedRef.current = true;
          on.move(x, y);
        },
        drop: (y, x) => on.drop(x, y),
        stop: () => {
          stopRef.current = undefined;
          on.stop();
        },
      },
      e.clientX,
    );
  };
  const startMove = (e: Pointer, id: string, at: number): void => {
    follow(e, {
      move: (x, y) => setDrag({ id, gap: gapAt(x, y) }),
      drop: (x, y) => {
        const gap = gapAt(x, y);
        // Its own place is empty then, so what is after it moves up
        move(at, gap > at ? gap - 1 : gap);
      },
      stop: () => setDrag(undefined),
    });
  };
  const startResize = (e: Pointer, item: T, at: number): void => {
    const box = widgets()[at]?.getBoundingClientRect();
    if (box === undefined) return;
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
    follow(e, {
      move: (x, y) => setSizing({ id: item.id, size: sizeAt(x, y) ?? from }),
      drop: (x, y) => resize(item, sizeAt(x, y)),
      stop: () => setSizing(undefined),
    });
  };
  const withKeys =
    (act: (e: ListKeyEvent) => boolean) =>
    (e: ListKeyEvent): void => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'Escape' && picked !== undefined) setPicked(undefined);
      else if (!act(e)) return;
      takeKey(e);
    };

  /**
   * For the press on a handle, which the browser also makes at the end of a drag. It makes none when
   * the drag ends elsewhere, so a press with a key, which has no count of clicks, always works.
   */
  const togglePicked = (e: { detail: number }, id: string): void => {
    if (!isDraggedRef.current || e.detail === 0)
      setPicked(picked?.id === id ? undefined : { id, shown: shownNow() });
    isDraggedRef.current = false;
  };
  const onHandleKey = (at: number) =>
    withKeys((e) => {
      const to = placeForArrow(e.key, at, items.length, isRtl());
      move(at, to);
      return to !== undefined;
    });
  const onCornerKey = (item: T) =>
    withKeys((e) => {
      const by = stepForArrow(e.key, isRtl());
      if (by !== undefined) resize(item, sizeAfter(sizeOf(item), by, shownNow()));
      return by !== undefined;
    });
  return {
    boardRef,
    picked,
    drag,
    sizing,
    said,
    move,
    resize,
    remove,
    startMove,
    startResize,
    togglePicked,
    onHandleKey,
    onCornerKey,
  };
}

export type Widgets<T extends DashboardItem> = Omit<ReturnType<typeof useWidgets<T>>, 'boardRef'>;
