import { html, LitElement } from 'lit';

import { money, type Product } from '../../../shared/data';
import { shared } from '../styles';
import './Button';

export class UiProductCard extends LitElement {
  static override styles = shared;
  static override properties = {
    currency: {},
    product: { attribute: false },
  };

  // `declare` + the constructor, not class fields: a field would shadow Lit's reactive accessor.
  declare product: Product;
  declare currency: string;

  constructor() {
    super();
    this.currency = 'USD';
  }

  override render() {
    const p = this.product;
    const soldOut = p.stock === 0;
    return html`<article class="product" aria-label=${p.name}>
      <div class="product__image" role="img" aria-label="Photo of ${p.name}"></div>
      <h3 class="product__name">${p.name}</h3>
      <div class="product__price">
        ${money(p.salePrice ?? p.price, this.currency)}${p.salePrice === undefined ? null : html`<s>${money(p.price, this.currency)}</s>`}
      </div>
      <div>
        ${soldOut ? html`<span class="badge badge--refunded">Sold out</span>` : p.stock < 5 ? html`<span class="badge badge--pending">${`Only ${p.stock} left`}</span>` : html`<span class="badge badge--paid">In stock</span>`}
      </div>
      <ui-button
        label="Add to cart"
        variant="primary"
        ?disabled=${soldOut}
        @click=${() => this.dispatchEvent(new CustomEvent('ui-add-to-cart', { detail: p.id, bubbles: true, composed: true }))}
      ></ui-button>
    </article>`;
  }
}

customElements.define('ui-product-card', UiProductCard);
