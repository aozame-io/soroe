/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { PlusIcon } from '#icons';
import type { ReactNode } from '#jsx';

import type { Tone } from '../../src/badge';
import { cx } from '../../src/dom';
import { IconButton } from '../button';
import type { Moving } from './scheduleMoving';
import { isWholeDay, type ScheduleView, type Times } from './scheduleTimes';

import s from './schedule.module.css';

export type ScheduleEvent = {
  id: string;
  title: string;
  /**
   * `2026-12-22T09:30`, as the clock on the wall shows it, or `2026-12-22` for whole days. Both ends
   * are written the same way.
   */
  start: string;
  /** When it is over. For whole days the last of them. */
  end: string;
  tone?: Tone;
};

/** What the views get from the schedule around them. */
export type ViewProps<E extends ScheduleEvent> = {
  locale: string;
  events: readonly E[];
  today: string;
  onOpen: ((event: E) => void) | undefined;
  onCreate: ((times: Times) => void) | undefined;
  /** Shows a day alone. Undefined where the app has no other views. */
  goTo: ((day: string, view: ScheduleView) => void) | undefined;
  addLabel: (day: string) => string;
  /** Undefined where the events stay where they are. */
  moving: Moving<E> | undefined;
};

type ChipProps<E extends ScheduleEvent> = {
  event: E;
  onOpen: ((event: E) => void) | undefined;
  moving: Moving<E> | undefined;
  /** Whether up and down move it too: among the hours, and in the month. */
  upDown?: boolean;
  className?: string | undefined;
  style?: Record<string, string>;
  children: ReactNode;
};

type Key = Parameters<Moving<ScheduleEvent>['onKeyDown']>[0];
type Press = Parameters<Moving<ScheduleEvent>['onPointerDown']>[0];
const UP_DOWN = ['ArrowUp', 'ArrowDown'];
const ASIDE = ['ArrowLeft', 'ArrowRight'];

/** The keys that change an event, for `aria-keyshortcuts`. `inMonth`: its chip is in a month. */
function shortcuts(
  { canMove, canResize }: Pick<Moving<ScheduleEvent>, 'canMove' | 'canResize'>,
  isWhole: boolean,
  inMonth: boolean,
): string | undefined {
  const move = canMove ? [...(isWhole && !inMonth ? [] : UP_DOWN), ...ASIDE] : [];
  const stretch = isWhole ? ASIDE : UP_DOWN;
  const length = canResize && (isWhole || !inMonth) ? stretch : [];
  const all = [...move.map((key) => `Shift+${key}`), ...length.map((key) => `Alt+Shift+${key}`)];
  return all.length > 0 ? all.join(' ') : undefined;
}

/** An event as it is drawn: a button where it can be opened or moved. */
export function Chip<E extends ScheduleEvent>(props: ChipProps<E>) {
  const { event, onOpen, moving, children } = props;
  const { tone = 'accent' } = event;
  const drag = moving?.dragged?.id === event.id ? moving.dragged : undefined;
  const className = cx(
    s['event'],
    tone !== 'neutral' && s[`is-${tone}`],
    moving?.canMove === true && s['is-movable'],
    drag !== undefined && s['is-dragged'],
    props.className,
  );
  const style = drag
    ? { ...props.style, transform: `translate(${String(drag.x)}px, ${String(drag.y)}px)` }
    : props.style;
  if (onOpen === undefined && moving === undefined)
    return (
      <div className={className} style={style}>
        {children}
      </div>
    );
  const keys = moving ? shortcuts(moving, isWholeDay(event), props.upDown === true) : undefined;
  return (
    <button
      className={className}
      style={style}
      type="button"
      data-event={event.id}
      aria-keyshortcuts={keys}
      onClick={() => {
        if (moving?.wasDrag() !== true) onOpen?.(event);
      }}
      {...(moving
        ? {
            onKeyDown: (e: Key) => moving.onKeyDown(e, event),
            onPointerDown: (e: Press) => moving.onPointerDown(e, event),
          }
        : {})}
    >
      {children}
    </button>
  );
}

type AddProps = { label: string; onAdd: (() => void) | undefined };

/** The button that adds an event to a day, also for those who cannot point at an hour. */
export function Add({ label, onAdd }: AddProps) {
  if (onAdd === undefined) return null;
  return (
    <IconButton className={s['add']} icon={<PlusIcon />} label={label} size="s" onClick={onAdd} />
  );
}

type DayNumberProps = {
  day: string;
  long: string;
  isToday: boolean;
  onGo: (() => void) | undefined;
};

/** The number of a day. Where there is a view for one day, it leads there. */
export function DayNumber({
  day,
  long,
  isToday,
  onGo,
  children,
}: DayNumberProps & { children: ReactNode }) {
  const className = cx(s['number'], isToday && s['is-today']);
  return onGo === undefined ? (
    <time className={className} dateTime={day} aria-current={isToday ? 'date' : undefined}>
      {children}
    </time>
  ) : (
    <button
      className={className}
      type="button"
      aria-label={long}
      aria-current={isToday ? 'date' : undefined}
      onClick={onGo}
    >
      {children}
    </button>
  );
}
