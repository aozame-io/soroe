import { html, LitElement } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';

import { stats, type Order } from '../../../shared/data';
import { shared } from '../styles';
import './OrdersTable';
import './UserList';

const NAV = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'orders', label: 'Orders' },
  { id: 'products', label: 'Products' },
];

export class UiDashboard extends LitElement {
  static override styles = shared;
  static override properties = {
    storeName: {},
    orders: { attribute: false },
    current: {},
  };

  // `declare` + the constructor, not class fields: a field would shadow Lit's reactive accessor.
  declare orders: Order[];
  declare current: 'dashboard' | 'orders' | 'products';
  declare storeName: string;

  constructor() {
    super();
    this.storeName = '';
    this.orders = [];
    this.current = 'dashboard';
  }

  override render() {
    const s = stats(this.orders);
    return html`<div class="shell">
      <header class="shell__header">
        <span class="shell__brand">${this.storeName}</span>
        <nav class="shell__nav" aria-label="Main">
          ${NAV.map((n) => html`<a href="#${n.id}" aria-current=${ifDefined(n.id === this.current ? 'page' : undefined)}>${n.label}</a>`)}
        </nav>
      </header>
      <main class="shell__main">
        <section class="stats" aria-label="Summary">
          <div class="stat">
            <div class="stat__label">Revenue</div>
            <div class="stat__value">${s.revenue}</div>
          </div>
          <div class="stat">
            <div class="stat__label">Orders</div>
            <div class="stat__value">${s.orders}</div>
          </div>
          <div class="stat">
            <div class="stat__label">Customers</div>
            <div class="stat__value">${s.customers}</div>
          </div>
        </section>
        <div class="columns">
          <section aria-label="Recent orders">
            <h2>Recent orders</h2>
            <ui-orders-table .rows=${this.orders}></ui-orders-table>
          </section>
          <section aria-label="Team">
            <h2>Team</h2>
            <ui-user-list></ui-user-list>
          </section>
        </div>
      </main>
    </div>`;
  }
}

customElements.define('ui-dashboard', UiDashboard);
