/** The numbers of a made-up shop, for the sample dashboard. The same on every visit. */
const MS_A_DAY = 86_400_000;

/** The last day there are numbers for. A real app takes `todayIn(timeZone)`. */
export const TODAY = '2026-12-22';

export type Period = { start: string; end: string };

const numberOf = (day: string): number => Date.parse(`${day}T00:00:00Z`) / MS_A_DAY;
const dayAt = (number: number): string => new Date(number * MS_A_DAY).toISOString().slice(0, 10);

export const lengthOf = ({ start, end }: Period): number => numberOf(end) - numberOf(start) + 1;

/** The period that ends today and is so many days long. */
export const lastDays = (count: number): Period => ({
  start: dayAt(numberOf(TODAY) - count + 1),
  end: TODAY,
});

export const thisMonth = (): Period => ({ start: `${TODAY.slice(0, 8)}01`, end: TODAY });

/** The same number of days right before a period: what it is compared with. */
export function before(period: Period): Period {
  const [start, length] = [numberOf(period.start), lengthOf(period)];
  return { start: dayAt(start - length), end: dayAt(start - 1) };
}

const daysOf = (period: Period): number[] =>
  Array.from({ length: Math.max(0, lengthOf(period)) }, (_, at) => numberOf(period.start) + at);

/** Something between 0 and 1 that looks like chance and is always the same for a day. */
const chance = (day: number, of: number): number => {
  const wave = Math.sin(day * 12.9898 + of * 78.233) * 43_758.5453;
  return wave - Math.floor(wave);
};

/** Slowly more, more at the weekend, and a little by chance. */
const ordersOn = (day: number): number =>
  Math.round(42 + (day - 20_700) * 0.11 + ((day + 4) % 7 > 4 ? 18 : 0) + chance(day, 1) * 16);
const salesOn = (day: number): number => Math.round(ordersOn(day) * (26 + chance(day, 2) * 7));
const visitsOn = (day: number): number => Math.round(ordersOn(day) * (21 + chance(day, 3) * 8));
const returnsOn = (day: number): number => Math.round(ordersOn(day) * chance(day, 4) * 0.09);

const MEASURES = { orders: ordersOn, sales: salesOn, visits: visitsOn, returns: returnsOn };
export type Measure = keyof typeof MEASURES;

/** One number for each day of a period. */
export const daily = (measure: Measure, period: Period): number[] =>
  daysOf(period).map(MEASURES[measure]);

export const sum = (numbers: readonly number[]): number =>
  numbers.reduce((all, number) => all + number, 0);

/** The names of the days of a period, short, in the language of the page. */
export function dayNames(period: Period, locale: string): string[] {
  const format = new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
  return daysOf(period).map((day) => format.format(new Date(day * MS_A_DAY)));
}

/** A total cut into shares, in whole numbers that add up to it again. */
export function split(total: number, shares: readonly number[]): number[] {
  const parts = shares.slice(1).map((share) => Math.round(total * share));
  return [total - sum(parts), ...parts];
}

/** Orders by weekday, Monday first, and by hour. */
export function byHour(period: Period, hours: readonly number[]): number[][] {
  const week = Array.from({ length: 7 }, () => 0);
  daysOf(period).forEach((day) => {
    const weekday = (day + 3) % 7;
    week[weekday] = (week[weekday] ?? 0) + ordersOn(day);
  });
  const weights = hours.map(
    (hour) => 0.3 + 2 * Math.exp(-((hour - 12) ** 2) / 3) + 1.6 * Math.exp(-((hour - 19) ** 2) / 4),
  );
  return week.map((orders, weekday) =>
    weights.map((weight, at) =>
      Math.round((orders * weight * (0.8 + chance(weekday * 31 + at, 5) * 0.4)) / sum(weights)),
    ),
  );
}
