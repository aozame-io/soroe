import { useTranslation } from 'react-i18next';

import { hours } from '../lib/projects';
import type { period } from '../lib/tasks';
import { StatCard } from './StatCard';

export type FiguresProps = Omit<ReturnType<typeof period>, 'rows'> & { days: number };

/** The hours, the tasks and the average of the last days. */
export function Figures({ days, spent, count, average }: FiguresProps) {
  const { t, i18n } = useTranslation();
  return (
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
  );
}
