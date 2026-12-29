/** Tasks of the last 60 days, the same on every run. */
export type TaskStatus = 'done' | 'review' | 'blocked';
export const STATUSES: readonly TaskStatus[] = ['done', 'review', 'blocked'];
export type Task = {
  id: string;
  /** A key of src/lib/messages.ts */
  title: string;
  assignee: string;
  /** ISO date */
  date: string;
  hours: number;
  status: TaskStatus;
};

/** `#1420` as it stands in an address: `1420` */
export const taskNumber = (id: Task['id']): string => id.slice(1);

export type Member = { name: string; role: string };

export const team = [
  { name: 'Aiko Tanaka', role: 'planner' },
  { name: 'Ben Carter', role: 'designer' },
  { name: 'Chloé Martin', role: 'developer' },
  { name: 'Daniel Kim', role: 'tester' },
  { name: 'Eva Novak', role: 'support' },
] satisfies [Member, ...Member[]];

const TITLES = ['login', 'invoices', 'export', 'icons', 'welcome', 'slowSearch'];
const CYCLE: TaskStatus[] = ['review', 'done', 'done', 'blocked', 'done', 'done', 'done'];
const TODAY = Date.UTC(2026, 11, 20);
const DAY = 86_400_000;

/** ISO date */
const daysAgo = (days: number): string => new Date(TODAY - days * DAY).toISOString().slice(0, 10);

/** Newest first, two a day */
export const tasks: Task[] = Array.from({ length: 112 }, (_, i) => ({
  id: `#${String(1420 - i)}`,
  title: TITLES[i % TITLES.length] ?? '',
  assignee: team[(i * 3) % team.length]?.name ?? '',
  date: daysAgo(Math.floor(i / 2)),
  hours: 2 + ((i * 7) % 5) + (i < 60 ? 1.5 : 1),
  status: CYCLE[i % CYCLE.length] ?? 'done',
}));

function summary(rows: Task[]) {
  const spent = rows.reduce((sum, task) => sum + task.hours, 0);
  return { spent, count: rows.length, average: spent / Math.max(rows.length, 1) };
}

/** Change from `before` to `now`, in whole percent */
const change = (now: number, before: number): number =>
  before === 0 ? 0 : Math.round((now / before - 1) * 100);

/** Tasks and figures of the last `days` days, and how they compare with the days before. */
export function period(all: Task[], days: number) {
  const rows = all.filter((task) => task.date > daysAgo(days));
  const now = summary(rows);
  const before = summary(
    all.filter((task) => task.date > daysAgo(days * 2) && task.date <= daysAgo(days)),
  );
  return {
    rows,
    spent: { value: now.spent, change: change(now.spent, before.spent) },
    count: { value: now.count, change: change(now.count, before.count) },
    average: { value: now.average, change: change(now.average, before.average) },
  };
}
