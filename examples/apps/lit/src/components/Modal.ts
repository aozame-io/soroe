import { html, LitElement } from 'lit';

import { shared } from '../styles';
import './Button';

export class UiModal extends LitElement {
  static override styles = shared;
  static override properties = {
    title: {},
    body: {},
    confirmLabel: {},
    destructive: { type: Boolean },
  };

  // `declare` + the constructor, not class fields: a field would shadow Lit's reactive accessor.
  declare body: string;
  declare confirmLabel: string;
  declare destructive: boolean;

  constructor() {
    super();
    this.title = '';
    this.body = '';
    this.confirmLabel = 'Confirm';
    this.destructive = false;
  }

  #emit(name: string) {
    this.dispatchEvent(new CustomEvent(name, { bubbles: true, composed: true }));
  }

  override render() {
    return html`<div class="modal-backdrop">
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="title">
        <h2 id="title" class="modal__title">${this.title}</h2>
        <p>${this.body}</p>
        <div class="modal__footer">
          <ui-button label="Cancel" @click=${() => this.#emit('ui-close')}></ui-button>
          <ui-button
            label=${this.confirmLabel}
            variant=${this.destructive ? 'danger' : 'primary'}
            @click=${() => this.#emit('ui-confirm')}
          ></ui-button>
        </div>
      </div>
    </div>`;
  }
}

customElements.define('ui-modal', UiModal);
