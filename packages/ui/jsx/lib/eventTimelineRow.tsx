/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
/** One row of an event timeline (./eventTimeline.tsx): its bands, its dots, and its events when it is open. */
import { ChevronDownIcon } from '#icons';
import { useId, useState, type ReactNode } from '#jsx';

import { cx } from '../../src/dom';
import { ariaBool } from '../aria';
import { Icon } from '../icon';
import { useWords } from './context';
import { drawnOf, type Band, type EventRow } from './eventRows';
import type { EventKind, EventPeriod, TimelineEvent } from './eventTimeline';
import type { EventTimes } from './eventTimes';
import { VisuallyHidden } from './layout';

import s from './eventTimeline.module.css';

export type Row = EventRow<TimelineEvent, EventPeriod>;
type KindOf = (event: TimelineEvent) => EventKind | undefined;

/** The mark of an event or a kind. It says nothing by itself: the words are beside it or in the open row. */
export function Mark({
  kind,
  size = 's',
}: {
  kind?: EventKind | undefined;
  size?: 's' | 'm' | 'l' | undefined;
}) {
  const { tone = 'neutral', shape = 'dot' } = kind ?? {};
  return (
    <span
      className={cx(
        s['mark'],
        size !== 's' && s[`size-${size}`],
        tone !== 'neutral' && s[`is-${tone}`],
        shape === 'ring' && s['is-ring'],
      )}
      aria-hidden="true"
    />
  );
}

/** A part of a closed row, so that an open one does not move where a band begins or ends. */
const partOfRow = (part: number): string => `calc(var(--row) * ${part.toFixed(3)})`;

function Bands({ bands, lanes }: { bands: readonly Band<EventPeriod>[]; lanes: number }) {
  return (
    <div className={s['bands']} aria-hidden="true">
      {Array.from({ length: lanes }, (_, lane) => (
        <span className={s['lane']} key={lane}>
          {bands
            .filter((band) => band.lane === lane)
            .map(({ period, from, to, begins, ends }) => (
              <span
                className={cx(
                  s['band'],
                  s[`is-${period.tone ?? 'danger'}`],
                  begins && s['begins'],
                  ends && s['ends'],
                  to === 1 && s['is-through'],
                )}
                key={period.id}
                style={{
                  insetBlockStart: from === 0 ? 0 : partOfRow(from),
                  height: to === 1 ? undefined : partOfRow(to - from),
                }}
              />
            ))}
        </span>
      ))}
    </div>
  );
}

/** Which periods begin and end in this row. Those that go on through it are said, but not shown. */
function Periods({ bands, times }: { bands: readonly Band<EventPeriod>[]; times: EventTimes }) {
  const words = useWords();
  return (
    <>
      {bands.map(({ period, begins, ends }) => {
        const { id, label, start, end } = period;
        const started = times.clock(start);
        const ended = end === undefined ? undefined : times.clock(end);
        let text: string | undefined;
        if (begins && ends) text = words.eventWithin(label, started, ended);
        else if (begins) text = words.eventBegins(label, started);
        else if (ends) text = words.eventEnds(label, ended);
        return text === undefined ? (
          <VisuallyHidden key={id}>{words.eventDuring(label)} </VisuallyHidden>
        ) : (
          <span className={s['period']} key={id}>
            {text}{' '}
          </span>
        );
      })}
    </>
  );
}

function Events({ events, kindOf, times, id }: Shared & { events: Row['events']; id: string }) {
  return (
    <ul className={s['events']} id={id}>
      {events.map((event) => {
        const kind = kindOf(event);
        return (
          <li className={s['event']} key={event.id}>
            <span className={s['clock']}>{times.clock(event.at)} </span>
            <span className={s['sign']}>
              <Mark kind={kind} size={event.size} />
            </span>
            <span className={s['what']}>
              <span className={s['title']}>{event.title} </span>
              {kind !== undefined && <span className={s['kind']}>{kind.label} </span>}
              {event.detail !== undefined && <span className={s['detail']}>{event.detail}</span>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

type KeyDown = Partial<Record<'altKey' | 'ctrlKey' | 'metaKey' | 'shiftKey', boolean>> & {
  key: string;
  currentTarget: EventTarget | null;
  preventDefault: () => void;
};
/** The arrow keys go from row to row, as in an accordion. The Tab key works as ever. */
function onKeyDown(e: KeyDown): void {
  if (e.altKey === true || e.ctrlKey === true || e.metaKey === true || e.shiftKey === true) return;
  const head = e.currentTarget;
  if (!(head instanceof HTMLElement)) return;
  const rows = head.closest('ol');
  const heads = [...(rows?.querySelectorAll<HTMLElement>('[data-row]') ?? [])];
  const at = heads.indexOf(head);
  const places: Partial<Record<string, number>> = {
    ArrowDown: Math.min(at + 1, heads.length - 1),
    ArrowUp: Math.max(at - 1, 0),
    Home: 0,
    End: heads.length - 1,
  };
  const place = places[e.key];
  if (place === undefined) return;
  e.preventDefault();
  heads[place]?.focus();
}

type Shared = { kindOf: KindOf; times: EventTimes };

export type EventTimelineRowProps = Shared & {
  row: Row;
  lanes: number;
  /** The date above the time: in the first row of a day. */
  date?: string | undefined;
};

export function EventTimelineRow({ row, lanes, date, kindOf, times }: EventTimelineRowProps) {
  const words = useWords();
  const id = useId();
  const [isOpen, setIsOpen] = useState(false);
  const { events, bands, isEmpty } = row;
  const drawn = drawnOf(events);
  const left = events.length - drawn.length;
  const canOpen = events.length > 0;

  const when = (
    <span className={s['when']}>
      {date !== undefined && <span className={s['date']}>{date} </span>}
      <span>{times.rowName(row)}</span>{' '}
    </span>
  );
  const what: ReactNode = (
    <span className={s['main']}>
      <Periods bands={bands} times={times} />
      {isEmpty ? <span className={s['none']}>{words.eventNone}</span> : null}
      {canOpen ? (
        <span className={s['marks']} aria-hidden="true">
          {drawn.map((event) => (
            <Mark key={event.id} kind={kindOf(event)} size={event.size} />
          ))}
          {left > 0 ? <span className={s['left']}>+{times.count(left)} </span> : null}
        </span>
      ) : null}
    </span>
  );

  return (
    <li className={cx(s['row'], isEmpty && s['is-empty'])}>
      <Bands bands={bands} lanes={lanes} />
      <div className={s['body']}>
        {canOpen ? (
          <button
            type="button"
            data-row=""
            className={s['head']}
            aria-expanded={ariaBool(isOpen)}
            aria-controls={isOpen ? id : undefined}
            onKeyDown={onKeyDown}
            onClick={() => setIsOpen(!isOpen)}
          >
            {when}
            {what}
            <span className={s['count']}>
              <span aria-hidden="true">{times.count(events.length)} </span>
              <VisuallyHidden>{words.eventCount(events.length)}</VisuallyHidden>
              <Icon name={<ChevronDownIcon />} size="s" />
            </span>
          </button>
        ) : (
          <div className={s['head']}>
            {when}
            {what}
          </div>
        )}
        {isOpen && canOpen ? (
          <Events id={id} events={events} kindOf={kindOf} times={times} />
        ) : null}
      </div>
    </li>
  );
}
