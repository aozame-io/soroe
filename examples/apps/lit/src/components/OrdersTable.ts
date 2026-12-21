import { html, LitElement } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';

import { money, sortOrders, type Order, type SortKey } from '../../../shared/data';
import { shared } from '../styles';
import './Button';
import './StatusBadge';

const COLUMNS: { key: SortKey; label: string; num: boolean }[] = [
  { key: 'customer', label: 'Customer', num: false },
  { key: 'date', label: 'Date', num: false },
  { key: 'total', label: 'Total', num: true },
];

export class UiOrdersTable extends LitElement {
  static override styles = shared;
  static override properties = {
    pageSize: { type: Number },
    page: { state: true },
    rows: { attribute: false },
    sort: { state: true },
  };

  // `declare` + the constructor, not class fields: a field would shadow Lit's reactive accessor.
  declare rows: Order[];
  declare pageSize: number;
  declare page: number;
  declare private sort: { key: SortKey; dir: 'asc' | 'desc' } | null;

  constructor() {
    super();
    this.pageSize = 5;
    this.page = 0;
    this.rows = [];
    this.sort = null;
  }

  #toggle(key: SortKey) {
    this.sort =
      this.sort?.key === key
        ? { key, dir: this.sort.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: 'asc' };
    this.page = 0;
  }

  override render() {
    if (this.rows.length === 0) return html`<p class="table__empty">No orders yet</p>`;
    const { sort, page, pageSize } = this;
    const sorted = sort ? sortOrders(this.rows, sort.key, sort.dir) : this.rows;
    const pages = Math.ceil(sorted.length / pageSize);
    const visible = sorted.slice(page * pageSize, page * pageSize + pageSize);
    return html`<div>
      <table class="table">
        <thead>
          <tr>
            <th>Order</th>
            ${COLUMNS.map(
              (c) =>
                html`<th
                  class=${ifDefined(c.num ? 'num' : undefined)}
                  aria-sort=${ifDefined(sort?.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined)}
                >
                  <button type="button" @click=${() => this.#toggle(c.key)}>
                    ${c.label + (sort?.key === c.key ? (sort.dir === 'asc' ? ' ▲' : ' ▼') : '')}
                  </button>
                </th>`,
            )}
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${visible.map(
            (o) =>
              html`<tr>
                <td>${o.id}</td>
                <td>${o.customer}</td>
                <td>${o.date}</td>
                <td class="num">${money(o.total)}</td>
                <td><ui-status-badge status=${o.status}></ui-status-badge></td>
              </tr>`,
          )}
        </tbody>
      </table>
      <div class="table__footer">
        <span role="status"
          >${`${page * pageSize + 1}–${Math.min((page + 1) * pageSize, sorted.length)} of ${sorted.length}`}</span
        >
        <ui-button
          label="Previous"
          size="sm"
          ?disabled=${page === 0}
          @click=${() => (this.page -= 1)}
        ></ui-button>
        <ui-button
          label="Next"
          size="sm"
          ?disabled=${page >= pages - 1}
          @click=${() => (this.page += 1)}
        ></ui-button>
      </div>
    </div>`;
  }
}

customElements.define('ui-orders-table', UiOrdersTable);
