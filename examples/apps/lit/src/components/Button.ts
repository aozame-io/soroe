import { html, LitElement } from 'lit';

import { shared } from '../styles';

export class UiButton extends LitElement {
  static override styles = shared;
  static override properties = {
    label: {},
    disabled: { type: Boolean },
    loading: { type: Boolean },
    variant: {},
    size: {},
    type: {},
  };

  // `declare` + the constructor, not class fields: a field would shadow Lit's reactive accessor.
  declare variant: 'primary' | 'secondary' | 'danger';
  declare size: 'sm' | 'md' | 'lg';
  declare type: 'button' | 'submit';
  declare label: string;
  declare disabled: boolean;
  declare loading: boolean;

  constructor() {
    super();
    this.label = '';
    this.disabled = false;
    this.loading = false;
    this.variant = 'secondary';
    this.size = 'md';
    this.type = 'button';
  }

  override render() {
    return html`<button
      type=${this.type}
      class="btn btn--${this.variant} btn--${this.size}"
      ?disabled=${this.disabled || this.loading}
      aria-busy=${this.loading}
    >
      ${this.loading ? html`<span class="spinner" aria-hidden="true"></span>` : null}${this.label}
    </button>`;
  }
}

customElements.define('ui-button', UiButton);
