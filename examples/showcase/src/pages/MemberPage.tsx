import { Avatar, Card } from '@najimu/ui/react';
import { useTranslation } from 'react-i18next';

import { AppBar, type AppBarProps } from '../components/AppBar';
import { Figures } from '../components/Figures';
import { TasksTable, type TasksTableProps } from '../components/TasksTable';
import { period, type Member, type Task } from '../lib/tasks';

export type MemberPageProps = {
  member: Member;
  /** Tasks of the whole team */
  tasks: Task[];
  onOpen?: AppBarProps['onOpen'];
  onOpenTask?: TasksTableProps['onOpenTask'];
};

const DAYS = 30;

/** One person of the team: the figures and the tasks of the last 30 days. */
export function MemberPage({ member: { name, role }, tasks, onOpen, onOpenTask }: MemberPageProps) {
  const { t } = useTranslation();
  const { rows, ...figures } = period(
    tasks.filter(({ assignee }) => assignee === name),
    DAYS,
  );
  return (
    <div className="admin">
      <AppBar appName={t('app')} onOpen={onOpen} />
      <main className="admin__main">
        <div className="person">
          <Avatar name={name} isNamed square size="l" />
          <div>
            <h1>{name}</h1>
            <p>{t(role)}</p>
          </div>
        </div>
        <Figures days={DAYS} {...figures} />
        <Card title={t('recentTasks')} level={2}>
          <TasksTable key={name} tasks={rows} pageSize={8} onOpenTask={onOpenTask} />
        </Card>
      </main>
    </div>
  );
}
