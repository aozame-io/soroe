/** The words of a timeline of many events. They are part of `TimeWords` (./wordsTime.ts). */
export type EventWords = {
  /** `3 events` */
  eventCount: (count: number) => string;
  /** In the row for all the hours or days in which nothing happened. */
  eventNone: string;
  /** Where a period begins: `Outage from 9:40`. A period of whole days has no time. */
  eventBegins: (label: string, time: string | undefined) => string;
  eventEnds: (label: string, time: string | undefined) => string;
  /** Where it begins and ends in the same row: `Outage 9:10 – 9:20`. */
  eventWithin: (label: string, start: string | undefined, end: string | undefined) => string;
  /** For screen readers, in a row in the middle of a period. */
  eventDuring: (label: string) => string;
};

const within: EventWords['eventWithin'] = (label, start, end) =>
  start === undefined || end === undefined ? label : `${label} ${start} – ${end}`;

export const enEvents: EventWords = {
  eventCount: (count) => (count === 1 ? '1 event' : `${String(count)} events`),
  eventNone: 'Nothing happened',
  eventBegins: (label, time) => (time === undefined ? `${label} begins` : `${label} from ${time}`),
  eventEnds: (label, time) => (time === undefined ? `${label} ends` : `${label} until ${time}`),
  eventWithin: within,
  eventDuring: (label) => `during ${label}`,
};

export const jaEvents: EventWords = {
  eventCount: (count) => `${String(count)} 件`,
  eventNone: '何もなし',
  eventBegins: (label, time) => (time === undefined ? `${label}の始まり` : `${label} ${time} から`),
  eventEnds: (label, time) => (time === undefined ? `${label}の終わり` : `${label} ${time} まで`),
  eventWithin: within,
  eventDuring: (label) => `${label}の間`,
};

export const zhHansEvents: EventWords = {
  eventCount: (count) => `${String(count)} 件`,
  eventNone: '无事件',
  eventBegins: (label, time) => (time === undefined ? `${label}开始` : `${label} ${time} 起`),
  eventEnds: (label, time) => (time === undefined ? `${label}结束` : `${label} 至 ${time}`),
  eventWithin: within,
  eventDuring: (label) => `${label}期间`,
};
