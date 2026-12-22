import type { OrderStatus } from '../lib/orders';

const LABELS: Record<OrderStatus, string> = {
  paid: 'Paid',
  pending: 'Pending',
  refunded: 'Refunded',
};

export type StatusBadgeProps = { status: OrderStatus };

/** Where an order stands. Status is the one place that uses more than the accent color. */
export function StatusBadge({ status }: StatusBadgeProps) {
  return <span className={`badge badge--${status}`}>{LABELS[status]}</span>;
}
