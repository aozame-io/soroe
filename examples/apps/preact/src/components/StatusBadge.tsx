import type { OrderStatus } from '../../../shared/data';

const LABEL: Record<OrderStatus, string> = {
  paid: 'Paid',
  pending: 'Pending',
  refunded: 'Refunded',
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`badge badge--${status}`}>{LABEL[status]}</span>;
}
