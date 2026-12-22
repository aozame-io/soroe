/** Plain element. @attr {string} color - The color */
export class FxVanilla extends HTMLElement {
  static observedAttributes = ['label', 'open'];
  /** The value */
  value = '';
  get label(): string { return this.getAttribute('label') ?? ''; }
  set label(v: string) { this.setAttribute('label', v); }
  connectedCallback(): void {}
  toggle(): void {}
}
customElements.define('fx-vanilla', FxVanilla);
