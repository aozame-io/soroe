import { html, LitElement } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';

import { shared } from '../styles';

export class UiTextField extends LitElement {
  static override styles = shared;
  static override properties = {
    label: {},
    value: {},
    name: {},
    type: {},
    placeholder: {},
    hint: {},
    error: {},
  };

  // `declare` + the constructor, not class fields: a field would shadow Lit's reactive accessor.
  declare name: string | undefined;
  declare type: 'text' | 'email' | 'password';
  declare placeholder: string | undefined;
  declare hint: string | undefined;
  declare error: string | undefined;
  declare label: string;
  declare value: string;

  constructor() {
    super();
    this.label = '';
    this.value = '';
    this.type = 'text';
  }

  readonly #input = (e: Event) => {
    if (e.target instanceof HTMLInputElement) this.value = e.target.value;
    this.dispatchEvent(
      new CustomEvent('ui-input', { detail: this.value, bubbles: true, composed: true }),
    );
  };

  // A removed attribute sets the property to null, so test for "has text" rather than undefined.
  override render() {
    const describedBy =
      (this.error ?? '') === '' ? ((this.hint ?? '') === '' ? undefined : 'hint') : 'error';
    return html`<label class="field">
      <span class="field__label">${this.label}</span>
      <input
        class="field__input"
        name=${ifDefined(this.name)}
        type=${this.type}
        .value=${this.value}
        placeholder=${ifDefined(this.placeholder)}
        aria-invalid=${ifDefined((this.error ?? '') === '' ? undefined : 'true')}
        aria-describedby=${ifDefined(describedBy)}
        @input=${this.#input}
      />
      ${(this.error ?? '') === '' ? ((this.hint ?? '') === '' ? null : html`<span id="hint" class="field__hint">${this.hint}</span>`) : html`<span id="error" class="field__error">${this.error}</span>`}
    </label>`;
  }
}

customElements.define('ui-text-field', UiTextField);
