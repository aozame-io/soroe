import { html, LitElement } from 'lit';
import { customElement, property } from 'lit/decorators.js';

@customElement('tag-input')
export class TagInput extends LitElement {
  @property() label = '';
  @property({ type: Array }) tags: string[] = [];

  override render() {
    return html`<label>${this.label} <input .value=${this.tags.join(', ')} /></label>`;
  }
}
