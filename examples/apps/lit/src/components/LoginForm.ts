import { html, LitElement } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';

import { validateLogin } from '../../../shared/data';
import { shared } from '../styles';
import './Button';
import './TextField';
import type { UiTextField } from './TextField';

export class UiLoginForm extends LitElement {
  static override styles = shared;
  static override properties = {
    submitting: { type: Boolean },
    error: {},
    errors: { state: true },
  };

  // `declare` + the constructor, not class fields: a field would shadow Lit's reactive accessor.
  declare error: string | undefined;
  declare submitting: boolean;
  declare private errors: { email?: string; password?: string };

  constructor() {
    super();
    this.submitting = false;
    this.errors = {};
  }

  // The fields live in their own shadow roots, so the form reads them instead of FormData.
  #value(name: string) {
    return this.renderRoot.querySelector<UiTextField>(`ui-text-field[name="${name}"]`)?.value ?? '';
  }

  readonly #submit = (e: Event) => {
    e.preventDefault();
    const email = this.#value('email');
    const password = this.#value('password');
    this.errors = validateLogin(email, password);
    if (this.errors.email === undefined && this.errors.password === undefined)
      this.dispatchEvent(
        new CustomEvent('ui-submit', {
          detail: { email, password },
          bubbles: true,
          composed: true,
        }),
      );
  };

  override render() {
    return html`<form class="login" novalidate @submit=${this.#submit}>
      <h1 class="login__title">Sign in</h1>
      ${(this.error ?? '') === '' ? null : html`<div class="alert" role="alert">${this.error}</div>`}
      <ui-text-field
        label="Email"
        name="email"
        type="email"
        placeholder="you@shop.dev"
        error=${ifDefined(this.errors.email)}
      ></ui-text-field>
      <ui-text-field
        label="Password"
        name="password"
        type="password"
        error=${ifDefined(this.errors.password)}
      ></ui-text-field>
      <button
        type="submit"
        class="btn btn--primary btn--md"
        ?disabled=${this.submitting}
        aria-busy=${this.submitting}
      >
        ${this.submitting ? html`<span class="spinner" aria-hidden="true"></span>` : null}Sign in
      </button>
    </form>`;
  }
}

customElements.define('ui-login-form', UiLoginForm);
