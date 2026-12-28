import { useTranslation } from 'react-i18next';

import type { TaskStatus } from '../lib/tasks';

export type StatusBadgeProps = { status: TaskStatus };

/** Where a task stands. Status is the one place that uses more than the accent color. */
export function StatusBadge({ status }: StatusBadgeProps) {
  const { t } = useTranslation();
  return <span className={`badge badge--${status}`}>{t(status)}</span>;
}
