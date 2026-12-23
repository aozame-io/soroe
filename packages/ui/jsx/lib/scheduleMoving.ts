/**
 * Moving the events of a schedule and changing how long they are: with a pointer that drags them,
 * or with Shift (and Alt for the length) and an arrow key.
 */
import { useEffect, useRef, useState } from '#jsx';

import { takeKey, type ListKeyEvent } from '../listNav';
import { addDays } from './dates';
import { afterHold, followDrag } from './reorder';
import {
  dayAt,
  daysBetween,
  minutesFor,
  shifted,
  stepForKey,
  stretched,
  stretchForKey,
} from './scheduleMoves';
import { dayPart, isWholeDay, type ScheduleView, type Times } from './scheduleTimes';

type Movable = Times & { id: string };

type Press = {
  button: number;
  clientX: number;
  clientY: number;
  pointerType?: string;
  currentTarget: EventTarget | null;
};
type Key = ListKeyEvent & { currentTarget: EventTarget | null };

/** What the chip of an event needs to be moved. */
export type Moving<E> = {
  canMove: boolean;
  canResize: boolean;
  /** The event under the pointer, and how far the pointer took it, in pixels. */
  dragged: { id: string; x: number; y: number } | undefined;
  /** The event whose end is under the pointer, and how far down the pointer took it. */
  resized: { id: string; y: number } | undefined;
  /** Said to screen readers after a change. */
  said: string;
  onKeyDown: (e: Key, event: E) => void;
  onPointerDown: (e: Press, event: E) => void;
  /** A pointer went down on the lower edge of an event. */
  onGripDown: (e: Press, event: E) => void;
  /** Whether the press that ends now was a drag, which opens nothing. Asked once for each press. */
  wasDrag: () => boolean;
};

type Given<E> = {
  events: readonly E[];
  view: ScheduleView;
  onMove: ((event: E, times: Times) => void) | undefined;
  onResize: ((event: E, times: Times) => void) | undefined;
  /** Shows a day that an event was moved to with a key. */
  onShow: (day: string) => void;
  say: (event: E, times: Times) => string;
  /** The element around the days, which carry `data-day`. */
  rootRef: { readonly current: HTMLElement | null };
};

/** How long the next change of an event goes on from the last one, in milliseconds. */
const TAKEN_WITHIN = 400;

const dayOfChip = (el: EventTarget | null): string | undefined =>
  el instanceof HTMLElement ? el.closest<HTMLElement>('[data-day]')?.dataset['day'] : undefined;

/** The chip of an event on a day. */
const chipOn = (root: HTMLElement | null, day: string, id: string): HTMLElement | undefined =>
  [...(root?.querySelectorAll<HTMLElement>(`[data-day="${day}"] [data-event]`) ?? [])].find(
    (el) => el.dataset['event'] === id,
  );

/** The minutes a pointer went down the hours that an element is among. */
function minutesDown(el: EventTarget | null, distance: number): number {
  const hours = el instanceof HTMLElement ? el.closest<HTMLElement>('[data-minutes]') : null;
  if (hours === null) return 0;
  return minutesFor(
    distance,
    hours.getBoundingClientRect().height,
    Number(hours.dataset['minutes']),
  );
}

export function useMoving<E extends Movable>(given: Given<E>): Moving<E> | undefined {
  const { events, view, onMove, onResize, onShow, say, rootRef } = given;
  const [dragged, setDragged] = useState<Moving<E>['dragged']>(undefined);
  const [resized, setResized] = useState<Moving<E>['resized']>(undefined);
  const [said, setSaid] = useState('');
  /** The event a key moved, with the start and the day it is expected at: its chip gets the focus back. */
  const heldRef = useRef<{ id: string; start: string; day: string } | undefined>(undefined);
  /**
   * The last change: keys may come faster than the app and the schedule draw it, with the event as
   * it was, or as it was some changes ago. `day` is where its chip is expected.
   */
  const lastRef = useRef<{ id: string; times: Times; day: string; at: number } | undefined>(
    undefined,
  );
  const isDragRef = useRef(false);
  /** Whether a finger has lifted an event: then it moves the event, and scrolls nothing. */
  const isLiftedRef = useRef(false);
  const stopRef = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => stopRef.current?.(), []);
  const canMove = onMove !== undefined;
  useEffect(() => {
    const el = rootRef.current;
    if (el === null || !canMove) return undefined;
    // Listened to before the finger is down: Safari asks no listener that comes later
    const keep = (e: Event): void => {
      if (isLiftedRef.current) e.preventDefault();
    };
    el.addEventListener('touchmove', keep, { passive: false });
    el.addEventListener('contextmenu', keep);
    return () => {
      el.removeEventListener('touchmove', keep);
      el.removeEventListener('contextmenu', keep);
    };
  }, [canMove, rootRef]);
  useEffect(() => {
    const held = heldRef.current;
    if (held === undefined) return;
    // Not before the app has taken the move and the day is drawn: an effect may come early or late
    if (events.find(({ id }) => id === held.id)?.start !== held.start) return;
    const chip = chipOn(rootRef.current, held.day, held.id);
    if (chip === undefined) return;
    heldRef.current = undefined;
    chip.focus();
  });
  if (onMove === undefined && onResize === undefined) return undefined;

  /**
   * Asks the app for other times of an event. `day`: the day its chip is on, `days`: how many days
   * on its chip goes. Returns the times and the day of the chip after the change.
   */
  const change = (
    event: E,
    timesAfter: (before: Times) => Times,
    tell: (event: E, times: Times) => void,
    [day, days]: [string, number],
  ): { times: Times; day: string } | undefined => {
    const last = lastRef.current;
    // The next change goes on from the last one. After a while it starts from what the app shows,
    // which may have refused the change
    const isFresh = last !== undefined && Date.now() - last.at < TAKEN_WITHIN;
    const before = isFresh && last.id === event.id ? last : undefined;
    const base = before?.times ?? event;
    const times = timesAfter(base);
    if (times.start === base.start && times.end === base.end) return undefined;
    const to = addDays(before?.day ?? day, days);
    lastRef.current = { id: event.id, times, day: to, at: Date.now() };
    tell(event, times);
    setSaid(say(event, times));
    return { times, day: to };
  };
  const onKeyDown = (e: Key, event: E): void => {
    heldRef.current = undefined;
    if (!e.shiftKey || e.ctrlKey || e.metaKey) return;
    const el = e.currentTarget;
    const isRtl = el instanceof Element && getComputedStyle(el).direction === 'rtl';
    const where = { view, isRtl, isWhole: isWholeDay(event) };
    const day = dayOfChip(el) ?? dayPart(event.start);
    if (e.altKey) {
      const step = onResize && stretchForKey(e.key, where);
      if (!step) return;
      takeKey(e);
      change(event, (before) => stretched(before, step), onResize, [day, 0]);
      return;
    }
    const step = onMove && stepForKey(e.key, where);
    if (!step) return;
    takeKey(e);
    // A later day of a long event keeps the focus on that part of it
    const moved = change(event, (before) => shifted(before, step), onMove, [day, step.days]);
    if (moved === undefined) return;
    heldRef.current = { id: event.id, start: moved.times.start, day: moved.day };
    if (rootRef.current?.querySelector(`[data-day="${moved.day}"]`) === null) onShow(moved.day);
  };
  const onPointerDown = (e: Press, event: E): void => {
    heldRef.current = undefined;
    isDragRef.current = false;
    if (e.button !== 0 || onMove === undefined) return;
    const el = e.currentTarget;
    const from = dayOfChip(el);
    const start = { x: e.clientX, y: e.clientY };
    const follow = (): void => {
      stopRef.current = followDrag(
        start.y,
        {
          move: (y, x) => {
            isDragRef.current = true;
            setDragged({ id: event.id, x: x - start.x, y: y - start.y });
          },
          drop: (y, x) => {
            const boxes = [
              ...(rootRef.current?.querySelectorAll<HTMLElement>('[data-day]') ?? []),
            ].map((box) => {
              const { left, right, top, bottom } = box.getBoundingClientRect();
              return { day: box.dataset['day'] ?? '', left, right, top, bottom };
            });
            const to = dayAt(boxes, x, y);
            if (from === undefined || to === undefined) return;
            const step = { days: daysBetween(from, to), minutes: minutesDown(el, y - start.y) };
            change(event, (before) => shifted(before, step), onMove, [from, step.days]);
          },
          stop: () => {
            stopRef.current = undefined;
            isLiftedRef.current = false;
            setDragged(undefined);
          },
        },
        start.x,
      );
    };
    stopRef.current?.();
    if (e.pointerType !== 'touch') {
      follow();
      return;
    }
    // A finger that moves scrolls the days. One that rests on an event lifts it, and then moves it
    stopRef.current = afterHold(start, () => {
      isLiftedRef.current = true;
      isDragRef.current = true;
      setDragged({ id: event.id, x: 0, y: 0 });
      follow();
    });
  };
  const onGripDown = (e: Press, event: E): void => {
    if (e.button !== 0 || onResize === undefined) return;
    const el = e.currentTarget;
    const start = e.clientY;
    stopRef.current?.();
    stopRef.current = followDrag(start, {
      move: (y) => setResized({ id: event.id, y: y - start }),
      drop: (y) => {
        const step = { days: 0, minutes: minutesDown(el, y - start) };
        change(event, (before) => stretched(before, step), onResize, [dayPart(event.start), 0]);
      },
      stop: () => {
        stopRef.current = undefined;
        setResized(undefined);
      },
    });
  };
  const wasDrag = (): boolean => {
    const was = isDragRef.current;
    isDragRef.current = false;
    return was;
  };
  return {
    canMove,
    canResize: onResize !== undefined,
    dragged,
    resized,
    said,
    onKeyDown,
    onPointerDown,
    onGripDown,
    wasDrag,
  };
}
