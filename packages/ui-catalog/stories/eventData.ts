/** The events of a made-up server, for the stories of the event timeline. */
import type { EventKind, EventPeriod, TimelineEvent } from '@soroe/ui/preact';

export const kinds: readonly EventKind[] = [
  { key: 'deploy', label: 'Deploy', tone: 'accent' },
  { key: 'alert', label: 'Alert', tone: 'danger' },
  { key: 'fix', label: 'Fixed', tone: 'success', shape: 'ring' },
];

export const outage: EventPeriod = {
  id: 'outage',
  label: 'Outage',
  start: '2026-12-22T09:40',
  end: '2026-12-22T11:20',
};

export const events: readonly TimelineEvent[] = [
  { id: '1', at: '2026-12-22T08:05', title: 'Release 4.2 is out', kind: 'deploy', size: 'm' },
  { id: '2', at: '2026-12-22T09:38', title: 'Slow answers', kind: 'alert' },
  {
    id: '3',
    at: '2026-12-22T09:40',
    title: 'The shop does not answer',
    detail: 'All 12 servers, in both regions.',
    kind: 'alert',
    size: 'l',
  },
  { id: '4', at: '2026-12-22T09:52', title: 'Payments fail', kind: 'alert', size: 'm' },
  { id: '5', at: '2026-12-22T10:30', title: 'Back to release 4.1', kind: 'deploy', size: 'm' },
  { id: '6', at: '2026-12-22T11:12', title: 'Payments work again', kind: 'fix' },
  { id: '7', at: '2026-12-22T11:20', title: 'The shop answers', kind: 'fix', size: 'l' },
  { id: '8', at: '2026-12-22T17:45', title: 'Release 4.3 is out', kind: 'deploy', size: 'm' },
  { id: '9', at: '2026-12-23T09:10', title: 'Report of the outage', size: 'm' },
];

const SIZES = ['s', 's', 's', 's', 'm', 's', 's', 'l'] as const;
const two = (n: number): string => String(n).padStart(2, '0');
const dayAfter = (count: number): string =>
  new Date(Date.UTC(2025, 10, 20 + count)).toISOString().slice(0, 10);

/** So many days, each with up to 100 events. Every seventh day and one longer stretch are quiet. */
export function busyDays(days: number): TimelineEvent[] {
  return Array.from({ length: days }, (_, day) => {
    const isQuiet = day % 7 === 6 || (day > 9 && day < 14);
    return Array.from({ length: isQuiet ? 0 : 5 + ((day * 37) % 96) }, (_event, i) => ({
      id: `${String(day)}-${String(i)}`,
      at: `${dayAfter(day)}T${two(Math.floor(i / 5))}:${two((i * 11) % 60)}`,
      title: `Job ${String(i + 1)}`,
      kind: kinds[(day + i * i) % 5]?.key ?? 'deploy',
      size: SIZES[(day * 3 + i * 5) % 8] ?? 's',
    }));
  }).flat();
}
/** What went on during the busy days, two of them at the same time. */
export const busyPeriods: readonly EventPeriod[] = [
  { id: 'slow', label: 'Slow', tone: 'warning', start: dayAfter(3), end: dayAfter(8) },
  { id: 'outage', label: 'Outage', start: dayAfter(5), end: dayAfter(5) },
  { id: 'freeze', label: 'No releases', tone: 'neutral', start: dayAfter(12), end: dayAfter(18) },
];
