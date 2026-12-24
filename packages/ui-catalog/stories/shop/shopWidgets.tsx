/** @jsxImportSource #jsx */
/** What the widgets of the sample dashboard show. Each takes the period, and compares it with the one before. */
import { BarList, DonutChart, Heatmap, LineChart, Sparkline } from '@soroe/charts/preact';
import { Badge, DataTable, Stat, useLocale, type Column } from '@soroe/ui/preact';

import { translated } from '../language';
import {
  before,
  byHour,
  daily,
  dayNames,
  split,
  sum,
  type Measure,
  type Period,
} from './shopNumbers';

type Shown = { period: Period };

const MONEY = { style: 'currency', currency: 'USD', maximumFractionDigits: 0 } as const;

/** A number, how it changed against the period before, and its shape. */
export function Figure({
  period,
  measure,
  title,
  format,
  isLessBetter = false,
}: Shown & {
  measure: Measure;
  title: string;
  format?: Intl.NumberFormatOptions;
  isLessBetter?: boolean;
}) {
  const locale = useLocale(undefined);
  const numbers = daily(measure, period);
  const [now, then] = [sum(numbers), sum(daily(measure, before(period)))];
  const change = then === 0 ? 0 : (now - then) / then;
  const percent = new Intl.NumberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: 1,
    signDisplay: 'exceptZero',
  }).format(change);
  const direction = change > 0 ? 'up' : 'down';
  const isGood = change > 0 !== isLessBetter;
  return (
    <Stat
      label={translated(title)}
      value={new Intl.NumberFormat(locale, format).format(now)}
      change={translated('{n} from the period before').replace('{n}', percent)}
      trend={change === 0 ? 'flat' : direction}
      {...(change === 0 ? {} : { tone: isGood ? 'success' : 'danger' })}
      hint={<Sparkline label={translated('The days one by one')} values={numbers} />}
    />
  );
}

export function Sales({ period }: Shown) {
  const locale = useLocale(undefined);
  const [now, past] = [daily('sales', period), daily('sales', before(period))];
  const names = dayNames(period, locale);
  return (
    <LineChart
      label={translated('Revenue by day')}
      data={names.map((day, at) => ({ day, now: now[at], past: past[at] }))}
      x="day"
      xLabel={translated('Day')}
      series={[
        { key: 'now', label: translated('This period') },
        { key: 'past', label: translated('The period before'), color: 7, dashed: true },
      ]}
      marks={[{ value: 2000, label: translated('Goal') }]}
      format={MONEY}
      height={220}
    />
  );
}

export function Sources({ period }: Shown) {
  const [online, store, phone] = split(sum(daily('orders', period)), [0.68, 0.25, 0.07]);
  return (
    <DonutChart
      label={translated('Orders by where they came from')}
      totalLabel={translated('orders')}
      items={[
        { label: translated('Online'), value: online ?? 0 },
        { label: translated('Store'), value: store ?? 0 },
        { label: translated('Phone'), value: phone ?? 0 },
      ]}
    />
  );
}

const HOURS = Array.from({ length: 14 }, (_, at) => at + 8);

export function Hours({ period }: Shown) {
  const locale = useLocale(undefined);
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' });
  return (
    <Heatmap
      label={translated('Orders by day and hour')}
      rowLabel={translated('Weekday')}
      columns={HOURS.map(String)}
      // The 5th of January 1970 was a Monday
      rows={byHour(period, HOURS).map((values, at) => ({
        label: weekday.format(new Date(Date.UTC(1970, 0, 5 + at))),
        values,
      }))}
    />
  );
}

const PRODUCTS = [
  'House blend, 200 g',
  'Dark roast, 200 g',
  'Paper filters',
  'Glass dripper for two to four cups',
  'Gift box',
];

export function Products({ period }: Shown) {
  const parts = split(sum(daily('sales', period)), [0.41, 0.27, 0.14, 0.11, 0.07]);
  return (
    <BarList
      label={translated('Products by sales')}
      format={MONEY}
      items={PRODUCTS.map((name, at) => ({ label: translated(name), value: parts[at] ?? 0 }))}
    />
  );
}

type Order = { id: string; name: string; total: number; state: 'Sent' | 'Paid' | 'Sent back' };
const ORDERS: Order[] = [
  { id: '1048', name: 'Aoi Tanaka', total: 64, state: 'Paid' },
  { id: '1047', name: 'Ben Okafor', total: 28, state: 'Sent' },
  { id: '1046', name: 'Chloé Martin', total: 112, state: 'Sent' },
  { id: '1045', name: 'Grace Hopper', total: 36, state: 'Sent back' },
];
const TONES = { Sent: 'success', Paid: 'neutral', 'Sent back': 'warning' } as const;

export function Latest() {
  const locale = useLocale(undefined);
  const money = new Intl.NumberFormat(locale, MONEY);
  const columns: Column<Order>[] = [
    { id: 'id', title: translated('Order'), cell: ({ id }) => id, nowrap: true },
    { id: 'name', title: translated('Customer'), cell: ({ name }) => name },
    {
      id: 'state',
      title: translated('State'),
      // oxlint-disable-next-line react/no-unstable-nested-components -- `cell` is called as a function, not drawn as a component
      cell: ({ state }) => <Badge tone={TONES[state]}>{translated(state)}</Badge>,
    },
    {
      id: 'total',
      title: translated('Total'),
      cell: ({ total }) => money.format(total),
      end: true,
    },
  ];
  return <DataTable label={translated('Latest orders')} columns={columns} rows={ORDERS} />;
}
