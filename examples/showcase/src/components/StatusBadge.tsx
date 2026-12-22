import { useTranslation } from 'react-i18next';

import type { OrderStatus } from '../lib/orders';

export type StatusBadgeProps = { status: OrderStatus };

/** Where an order stands. Status is the one place that uses more than the accent color. */
export function StatusBadge({ status }: StatusBadgeProps) {
  const { t } = useTranslation();
  return <span className={`badge badge--${status}`}>{t(status)}</span>;
}
