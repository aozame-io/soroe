import { css, html, LitElement } from 'lit';
import { customElement, property, query, state } from 'lit/decorators.js';
import { FieldBase } from './base.js';
import { Sized } from './mixin.js';

export type Tone = 'info' | 'warning';
export interface Item { id: string }

/**
 * A kitchen sink.
 *
 * Second paragraph.
 *
 * @summary Everything at once
 * @element fx-kitchen
 *
 * @slot - The default content
 * @slot header - The header
 * @csspart base - The wrapper
 * @cssprop [--fx-color=red] - The text color
 * @cssproperty {<length>} --fx-gap - The gap
 * @cssproperty --fx-plain
 * @cssstate loading - While loading
 * @fires {CustomEvent<string>} fx-select - When selected
 * @event fx-close - When closed
 * @fires fx-bare
 */
@customElement('fx-kitchen')
export class FxKitchen extends Sized(FieldBase) {
  static styles = css`:host { color: var(--fx-color, red); }`;
  static version = '1';

  /** The label. */
  @property() label = 'Hi';
  @property({ type: Number }) count = 3;
  @property({ type: Boolean }) open = false;
  @property({ type: Array }) items: Item[] = [];
  @property({ attribute: 'tone-name', reflect: true }) tone: Tone = 'info';
  @property({ attribute: false }) data?: Record<string, string>;
  @property({ type: Object }) config: { a: number } = { a: 1 };
  /**
   * Old one.
   * @deprecated Use label
   */
  @property() old?: string;
  @property() declare nothing: string | null;
  @property({ type: String }) untyped;
  @property({ type: Number, useDefault: true }) private secret = 1;
  @property()
  get computedValue(): string { return this.label; }
  set computedValue(v: string) { this.label = v; }
  @state() private _hidden = false;
  @state() internal = false;
  @query('#x') input!: HTMLInputElement;
  /** Just a field. */
  plain = 5;
  readonly fixed: string = 'f';
  formatter: (n: number) => string = (n) => String(n);
  protected prot = 1;
  #priv = 1;
  camelCase = true;

  constructor() { super(); this.count = 4; }

  /** Opens it. */
  show(animate = true, ...rest: string[]): Promise<void> { return Promise.resolve(); }
  hide() { this.open = false; }
  private _go() {}
  connectedCallback() { super.connectedCallback(); }
  protected updated() {}
  private emit() {
    /** Emitted on change. */
    this.dispatchEvent(new CustomEvent('fx-change', { detail: this.count }));
    this.dispatchEvent(new CustomEvent<string>('fx-typed', { detail: 'x' }));
    this.dispatchEvent(new Event('fx-plain'));
    this.dispatchEvent(new CustomEvent('fx-select', { detail: '1' }));
  }
  render() { return html`<slot></slot>`; }
}
