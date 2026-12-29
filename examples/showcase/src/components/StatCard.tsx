import { Card, Stat } from '@najimu/ui/react';
import { useTranslation } from 'react-i18next';

const trendOf = (percent: number) => (percent === 0 ? 'flat' : percent > 0 ? 'up' : 'down');

export type StatCardProps = {
  label: string;
  value: string;
  /** Percent, compared with the period before */
  change?: number;
};

/** One figure of the dashboard. */
export function StatCard({ label, value, change }: StatCardProps) {
  const { t } = useTranslation();
  const inWords = (percent: number): string =>
    percent === 0
      ? t('noChange')
      : t('change', { change: `${percent > 0 ? '+' : '−'}${String(Math.abs(percent))}` });
  return (
    <Card className="stat">
      <Stat
        label={<span className="stat__label">{label}</span>}
        value={<span className="stat__value">{value}</span>}
        {...(change === undefined ? {} : { change: inWords(change), trend: trendOf(change) })}
      />
    </Card>
  );
}
