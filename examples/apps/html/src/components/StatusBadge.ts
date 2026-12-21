import type { OrderStatus } from '../../../shared/data';
import { h } from '../dom';

const LABEL: Record<OrderStatus, string> = {
  paid: 'Paid',
  pending: 'Pending',
  refunded: 'Refunded',
};

export const StatusBadge = ({ status }: { status: OrderStatus }) =>
  h('span', { className: `badge badge--${status}` }, LABEL[status]);
