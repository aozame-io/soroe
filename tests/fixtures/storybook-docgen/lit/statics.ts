import { html, LitElement } from 'lit';
/** Written without decorators. */
export class FxStatics extends LitElement {
  static override properties = {
    label: { type: String },
    maxCount: { type: Number, attribute: 'max-count' },
    tags: { type: Array },
    open: { type: Boolean, reflect: true },
    hiddenOne: { state: true },
    noAttr: { attribute: false },
    bare: {},
  };
  /** The label. */
  declare label: string;
  declare maxCount: number;
  declare tags: string[];
  declare open: boolean;
  declare hiddenOne: string;
  declare noAttr: { a: string };
  constructor() {
    super();
    this.label = 'Tags';
    this.maxCount = 5;
    this.tags = [];
    this.open = false;
    this.bare = 'b';
  }
  static get observedThing() { return 1; }
  private add(tag: string): void { this.dispatchEvent(new CustomEvent('change', { detail: tag })); }
  override render() { return html``; }
}
if (customElements.get('fx-statics') === undefined) customElements.define('fx-statics', FxStatics);
declare global { interface HTMLElementTagNameMap { 'fx-statics': FxStatics } }
