import { useTranslation } from 'react-i18next';

import { ProgressChart } from '../components/ProgressChart';
import { StatCard } from '../components/StatCard';
import { TasksTable } from '../components/TasksTable';
import { Workload } from '../components/Workload';
import { hours } from '../lib/projects';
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
};

const NAV = ['dashboard', 'tasks', 'projects'];

/** What the team sees first: the figures, the latest tasks, the progress and who has time. */
export function Dashboard({ appName, days, showTeam, tasks, done }: DashboardProps) {
  const { t, i18n } = useTranslation();
  const { rows, spent, count, average } = period(tasks, days);
  return (
    <div className="admin">
      <header className="admin__bar">
        <strong>{appName}</strong>
        <nav aria-label={t('mainMenu')}>
          {NAV.map((name, i) => (
            <a key={name} href="#root" aria-current={i === 0 ? 'page' : undefined}>
              {t(name)}
            </a>
          ))}
        </nav>
      </header>
      <main className="admin__main">
        <section className="admin__stats" aria-label={t('lastDays', { days })}>
          <StatCard
            label={t('hoursLogged')}
            value={hours(spent.value, i18n.language)}
            change={spent.change}
          />
          <StatCard label={t('tasks')} value={String(count.value)} change={count.change} />
          <StatCard
            label={t('averageTask')}
            value={hours(average.value, i18n.language)}
            change={average.change}
          />
        </section>
        <div className={showTeam ? 'admin__columns' : undefined}>
          <section aria-label={t('recentTasks')}>
            <h2>{t('recentTasks')}</h2>
            <TasksTable key={days} tasks={rows} />
          </section>
          {showTeam ? (
            <section aria-label={t('team')}>
              <h2>{t('team')}</h2>
              <ul className="team">
                {team.map(({ name, role }) => (
                  <li key={name}>
                    <span className="team__initials" aria-hidden="true">
                      {name.replaceAll(/(?<=\p{L})\p{L}+|\s/gu, '')}
                    </span>
                    <span>
                      <strong>{name}</strong>
                      <small>{t(role)}</small>
                    </span>
                  </li>
                ))}
              </ul>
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
