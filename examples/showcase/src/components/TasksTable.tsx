import { Empty, Link, Table } from '@najimu/ui/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { hours as inHours } from '../lib/projects';
import type { Task } from '../lib/tasks';
import { Button } from './Button';
import { opens } from './opens';
import { StatusBadge } from './StatusBadge';

export type TasksTableProps = {
  tasks: Task[];
  /** Tasks on one page */
  pageSize?: number;
  /** Makes each title a link to the task */
  onOpenTask?: ((id: Task['id']) => void) | undefined;
};

/** Tasks, newest first, a page at a time. */
export function TasksTable({ tasks, pageSize = 5, onOpenTask }: TasksTableProps) {
  const { t, i18n } = useTranslation();
  const [page, setPage] = useState(0);
  if (tasks.length === 0) return <Empty>{t('noTasks')}</Empty>;
  const day = new Intl.DateTimeFormat(i18n.language, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
  const start = page * pageSize;
  const end = Math.min(start + pageSize, tasks.length);
  return (
    <div className="tasks">
      <Table label={t('tasks')}>
        <thead>
          <tr>
            <th>{t('task')}</th>
            <th>{t('assignee')}</th>
            <th>{t('date')}</th>
            <th className="number">{t('hours')}</th>
            <th>{t('status')}</th>
          </tr>
        </thead>
        <tbody>
          {tasks.slice(start, end).map(({ id, title, assignee, date, hours, status }) => (
            <tr key={id}>
              <th scope="row">
                {onOpenTask === undefined ? (
                  t(title)
                ) : (
                  <Link
                    {...opens(() => {
                      onOpenTask(id);
                    })}
                  >
                    {t(title)}
                  </Link>
                )}
              </th>
              <td>{assignee}</td>
              <td>{day.format(new Date(date))}</td>
              <td className="number">{inHours(hours, i18n.language)}</td>
              <td>
                <StatusBadge status={status} />
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
      <div className="tasks__pages">
        <span role="status">{t('range', { start: start + 1, end, total: tasks.length })}</span>
        <Button
          label={t('previous')}
          size="small"
          disabled={page === 0}
          onClick={() => {
            setPage(page - 1);
          }}
        />
        <Button
          label={t('next')}
          size="small"
          disabled={end === tasks.length}
          onClick={() => {
            setPage(page + 1);
          }}
        />
      </div>
    </div>
  );
}
