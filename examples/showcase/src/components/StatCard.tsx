import { useTranslation } from 'react-i18next';

export type StatCardProps = {
  label: string;
  value: string;
  /** Percent, compared with the period before */
  change?: number;
};

/** One figure of the dashboard. */
export function StatCard({ label, value, change }: StatCardProps) {
  const { t } = useTranslation();
  return (
    <div className="stat">
      <p className="stat__label">{label}</p>
      <p className="stat__value">{value}</p>
      {change === undefined ? null : (
        <p className="stat__change">
          {change === 0
            ? t('noChange')
            : t('change', { change: `${change > 0 ? '+' : '−'}${String(Math.abs(change))}` })}
        </p>
      )}
    </div>
  );
}
