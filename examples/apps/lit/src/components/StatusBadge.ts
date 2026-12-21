import { html, LitElement } from 'lit';

import type { OrderStatus } from '../../../shared/data';
import { shared } from '../styles';

const LABEL: Record<OrderStatus, string> = {
  paid: 'Paid',
  pending: 'Pending',
  refunded: 'Refunded',
};

export class UiStatusBadge extends LitElement {
  static override styles = shared;
  static override properties = {
    status: {},
  };

  // `declare` + the constructor, not class fields: a field would shadow Lit's reactive accessor.
  declare status: OrderStatus;

  constructor() {
    super();
    this.status = 'paid';
  }
  override render() {
    return html`<span class="badge badge--${this.status}">${LABEL[this.status]}</span>`;
  }
}

customElements.define('ui-status-badge', UiStatusBadge);
