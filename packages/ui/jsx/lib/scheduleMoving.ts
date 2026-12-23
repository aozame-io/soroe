/** Moving the events of a schedule: with a pointer that drags them, or with Shift and an arrow key. */
import { useEffect, useRef, useState } from '#jsx';

import { takeKey, type ListKeyEvent } from '../listNav';
import { addDays } from './dates';
import { followDrag } from './reorder';
import { dayAt, daysBetween, minutesFor, shifted, stepForKey, type Step } from './scheduleMoves';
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
  /** The event under the pointer, and how far the pointer took it, in pixels. */
  dragged: { id: string; x: number; y: number } | undefined;
  /** Said to screen readers after a move. */
  said: string;
  onKeyDown: (e: Key, event: E) => void;
  onPointerDown: (e: Press, event: E) => void;
  /** Whether the press that ends now was a drag, which opens nothing. Asked once for each press. */
  wasDrag: () => boolean;
};

type Given<E> = {
  events: readonly E[];
  view: ScheduleView;
  onMove: ((event: E, times: Times) => void) | undefined;
  /** Shows a day that an event was moved to with a key. */
  onShow: (day: string) => void;
  say: (event: E, times: Times) => string;
  /** The element around the days, which carry `data-day`. */
  root: () => HTMLElement | null;
};

/** How long the next move of an event goes on from the last one, in milliseconds. */
const TAKEN_WITHIN = 400;

const dayOfChip = (el: EventTarget | null): string | undefined =>
  el instanceof HTMLElement ? el.closest<HTMLElement>('[data-day]')?.dataset['day'] : undefined;

/** The chip of an event on a day. */
const chipOn = (root: HTMLElement | null, day: string, id: string): HTMLElement | undefined =>
  [...(root?.querySelectorAll<HTMLElement>(`[data-day="${day}"] [data-event]`) ?? [])].find(
    (el) => el.dataset['event'] === id,
  );

export function useMoving<E extends Movable>(given: Given<E>): Moving<E> | undefined {
  const { events, view, onMove, onShow, say, root } = given;
  const [dragged, setDragged] = useState<Moving<E>['dragged']>(undefined);
  const [said, setSaid] = useState('');
  /** The event a key moved, with the start and the day it is expected at: its chip gets the focus back. */
  const heldRef = useRef<{ id: string; start: string; day: string } | undefined>(undefined);
  /**
   * The last move: keys may come faster than the app and the schedule draw it, with the event as
   * it was, or as it was some moves ago. `day` is where its chip is expected.
   */
  const lastRef = useRef<{ id: string; times: Times; day: string; at: number } | undefined>(
    undefined,
  );
  const isDragRef = useRef(false);
  const stopRef = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => stopRef.current?.(), []);
  useEffect(() => {
    const held = heldRef.current;
    if (held === undefined) return;
    // Not before the app has taken the move and the day is drawn: an effect may come early or late
    if (events.find(({ id }) => id === held.id)?.start !== held.start) return;
    const chip = chipOn(root(), held.day, held.id);
    if (chip === undefined) return;
    heldRef.current = undefined;
    chip.focus();
  });
  if (onMove === undefined) return undefined;

  /** `day`: the day its chip is on. Returns the times and the day of the chip after the move. */
  const move = (event: E, step: Step, day: string): { times: Times; day: string } | undefined => {
    const last = lastRef.current;
    // The next move goes on from the last one. After a while it starts from what the app shows,
    // which may have refused the move
    const isFresh = last !== undefined && Date.now() - last.at < TAKEN_WITHIN;
    const before = isFresh && last.id === event.id ? last : undefined;
    const base = before?.times ?? event;
    const times = shifted(base, step);
    if (times.start === base.start) return undefined;
    const to = addDays(before?.day ?? day, step.days);
    lastRef.current = { id: event.id, times, day: to, at: Date.now() };
    onMove(event, times);
    setSaid(say(event, times));
    return { times, day: to };
  };
  const onKeyDown = (e: Key, event: E): void => {
    heldRef.current = undefined;
    if (!e.shiftKey || e.altKey || e.ctrlKey || e.metaKey) return;
    const el = e.currentTarget;
    const isRtl = el instanceof Element && getComputedStyle(el).direction === 'rtl';
    const step = stepForKey(e.key, { view, isRtl, isWhole: isWholeDay(event) });
    if (step === undefined) return;
    takeKey(e);
    // A later day of a long event keeps the focus on that part of it
    const moved = move(event, step, dayOfChip(el) ?? dayPart(event.start));
    if (moved === undefined) return;
    heldRef.current = { id: event.id, start: moved.times.start, day: moved.day };
    if (root()?.querySelector(`[data-day="${moved.day}"]`) === null) onShow(moved.day);
  };
  const onPointerDown = (e: Press, event: E): void => {
    heldRef.current = undefined;
    isDragRef.current = false;
    // A finger scrolls the days; it moves an event with the form of the app
    if (e.button !== 0 || e.pointerType === 'touch') return;
    const el = e.currentTarget instanceof HTMLElement ? e.currentTarget : undefined;
    const from = dayOfChip(e.currentTarget);
    const hours = el?.closest<HTMLElement>('[data-minutes]');
    const start = { x: e.clientX, y: e.clientY };
    stopRef.current?.();
    stopRef.current = followDrag(
      start.y,
      {
        move: (y, x) => {
          isDragRef.current = true;
          setDragged({ id: event.id, x: x - start.x, y: y - start.y });
        },
        drop: (y, x) => {
          const boxes = [...(root()?.querySelectorAll<HTMLElement>('[data-day]') ?? [])].map(
            (box) => {
              const { left, right, top, bottom } = box.getBoundingClientRect();
              return { day: box.dataset['day'] ?? '', left, right, top, bottom };
            },
          );
          const to = dayAt(boxes, x, y);
          if (from === undefined || to === undefined) return;
          const minutes = hours
            ? minutesFor(
                y - start.y,
                hours.getBoundingClientRect().height,
                Number(hours.dataset['minutes']),
              )
            : 0;
          move(event, { days: daysBetween(from, to), minutes }, from);
        },
        stop: () => {
          stopRef.current = undefined;
          setDragged(undefined);
        },
      },
      start.x,
    );
  };
  const wasDrag = (): boolean => {
    const was = isDragRef.current;
    isDragRef.current = false;
    return was;
  };
  return { dragged, said, onKeyDown, onPointerDown, wasDrag };
}
