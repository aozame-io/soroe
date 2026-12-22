import { LitElement } from 'lit';
import { property } from 'lit/decorators.js';

/** Base of every field. */
export class FieldBase extends LitElement {
  /** The form name. */
  @property({ type: String }) name = '';
  /** Not usable. */
  @property({ type: Boolean, reflect: true }) disabled = false;
  /** Checks it. */
  validate(strict: boolean, note?: string): boolean { return strict && !!note; }
}
