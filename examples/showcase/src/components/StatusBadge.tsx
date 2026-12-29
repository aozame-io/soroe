import { Badge, Dot } from '@najimu/ui/react';
import { useTranslation } from 'react-i18next';

import type { TaskStatus } from '../lib/tasks';

export type StatusBadgeProps = { status: TaskStatus };

const TONES = { done: 'success', review: 'warning', blocked: 'danger' } as const;

/** Where a task stands. Status is the one place that uses more than the accent color. */
export function StatusBadge({ status }: StatusBadgeProps) {
  const { t } = useTranslation();
  return (
    <Badge tone={TONES[status]} icon={<Dot tone={TONES[status]} />}>
      <span className={`badge--${status}`}>{t(status)}</span>
    </Badge>
  );
}
