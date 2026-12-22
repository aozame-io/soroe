import { html, LitElement } from 'lit';
/**
 * JS element.
 * @fires pick - Picked
 */
export class FxJs extends LitElement {
  static get properties() {
    return { label: { type: String }, size: { type: Number }, kind: { type: String } };
  }
  constructor() {
    super();
    /** The label. */
    this.label = 'x';
    /**
     * How big.
     * @type {number}
     */
    this.size = 1;
    /** @type {'a' | 'b'} */
    this.kind = 'a';
  }
  render() { return html``; }
}
window.customElements.define('fx-js', FxJs);
