import { useTranslation } from 'react-i18next';
import { Link, useLoaderData, useSearchParams } from 'react-router';

import { AppBar, type AppBarProps } from '../components/AppBar';
import { StatusBadge } from '../components/StatusBadge';
import { hours } from '../lib/projects';
import type { Task } from '../lib/tasks';

export type TaskPageProps = { onOpen?: AppBarProps['onOpen'] };

const TABS = ['details', 'activity'] as const;

/** `/tasks/:taskId`: the task comes from the route's loader, the open tab from the URL. */
export function TaskPage({ onOpen }: TaskPageProps) {
  const { t, i18n } = useTranslation();
  const task = useLoaderData<Task>();
  const [search] = useSearchParams();
  const open = search.get('tab') ?? 'details';
  const day = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'long', timeZone: 'UTC' });
  const facts = [
    { name: 'assignee', value: task.assignee },
    { name: 'date', value: day.format(new Date(task.date)) },
    { name: 'hours', value: hours(task.hours, i18n.language) },
  ];
  return (
    <div className="admin">
      <AppBar appName={t('app')} current="tasks" onOpen={onOpen} />
      <main className="admin__main">
        <div>
          <p className="task__id">{task.id}</p>
          <div className="task__title">
            <h1>{t(task.title)}</h1>
            <StatusBadge status={task.status} />
          </div>
        </div>
        <nav className="task__tabs" aria-label={t('task')}>
          {TABS.map((tab) => (
            <Link
              key={tab}
              className="task__tab"
              to={`?tab=${tab}`}
              aria-current={open === tab ? 'page' : undefined}
            >
              {t(tab)}
            </Link>
          ))}
        </nav>
        {open === 'details' ? (
          <dl className="task__facts">
            {facts.map(({ name, value }) => (
              <div key={name}>
                <dt>{t(name)}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p>{t(`${task.status}Activity`, { name: task.assignee })}</p>
        )}
      </main>
    </div>
  );
}
