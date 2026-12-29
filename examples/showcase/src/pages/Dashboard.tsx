import { useTranslation } from 'react-i18next';

import { AppBar, type AppBarProps } from '../components/AppBar';
import { Figures } from '../components/Figures';
import { ProgressChart } from '../components/ProgressChart';
import { TasksTable, type TasksTableProps } from '../components/TasksTable';
import { TeamList, type TeamListProps } from '../components/TeamList';
import { Workload } from '../components/Workload';
import { period, team, type Task } from '../lib/tasks';

export type DashboardProps = {
  appName: string;
  /** Days to look back */
  days: 7 | 30;
  /** Lists who works here, next to the tasks */
  showTeam: boolean;
  tasks: Task[];
  /** Tasks done each week, oldest first */
  done: number[];
  onOpen?: AppBarProps['onOpen'];
  onOpenTask?: TasksTableProps['onOpenTask'];
  onOpenMember?: TeamListProps['onOpen'];
};

/** What the team sees first: the figures, the latest tasks, the progress and who has time. */
export function Dashboard({
  appName,
  days,
  showTeam,
  tasks,
  done,
  onOpen,
  onOpenTask,
  onOpenMember,
}: DashboardProps) {
  const { t } = useTranslation();
  const { rows, ...figures } = period(tasks, days);
  return (
    <div className="admin">
      <AppBar appName={appName} current="dashboard" onOpen={onOpen} />
      <main className="admin__main">
        <Figures days={days} {...figures} />
        <div className={showTeam ? 'admin__columns' : undefined}>
          <section aria-label={t('recentTasks')}>
            <h2>{t('recentTasks')}</h2>
            <TasksTable key={days} tasks={rows} onOpenTask={onOpenTask} />
          </section>
          {showTeam ? (
            <section aria-label={t('team')}>
              <h2>{t('team')}</h2>
              <TeamList members={team} onOpen={onOpenMember} />
            </section>
          ) : null}
        </div>
        <div className="admin__columns">
          <section aria-label={t('progress')}>
            <h2>{t('progress')}</h2>
            <ProgressChart done={done} />
          </section>
          <section aria-label={t('workload')}>
            <h2>{t('workload')}</h2>
            <Workload />
          </section>
        </div>
      </main>
    </div>
  );
}
