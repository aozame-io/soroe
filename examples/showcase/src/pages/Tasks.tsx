import { Button } from '@najimu/ui/react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AppBar, type AppBarProps } from '../components/AppBar';
import { TasksTable, type TasksTableProps } from '../components/TasksTable';
import { STATUSES, type Task, type TaskStatus } from '../lib/tasks';

export type TasksProps = {
  tasks: Task[];
  onOpen?: AppBarProps['onOpen'];
  onOpenTask?: TasksTableProps['onOpenTask'];
};

/** All tasks of the team: filter them by status, turn the pages. */
export function Tasks({ tasks, onOpen, onOpenTask }: TasksProps) {
  const { t } = useTranslation();
  const [status, setStatus] = useState<TaskStatus | 'all'>('all');
  return (
    <div className="admin">
      <AppBar appName={t('app')} current="tasks" onOpen={onOpen} />
      <main className="admin__main">
        <div className="admin__head">
          <h1>{t('tasks')}</h1>
          <div className="filter" role="group" aria-label={t('status')}>
            {(['all', ...STATUSES] as const).map((value) => (
              <Button
                key={value}
                size="s"
                emphasis={status === value ? 'strong' : 'normal'}
                aria-pressed={status === value}
                onClick={() => {
                  setStatus(value);
                }}
              >
                {t(value)}
              </Button>
            ))}
          </div>
        </div>
        <TasksTable
          key={status}
          tasks={tasks.filter((task) => status === 'all' || task.status === status)}
          pageSize={12}
          onOpenTask={onOpenTask}
        />
      </main>
    </div>
  );
}
