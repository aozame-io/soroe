import { css, html, LitElement } from 'lit';

/**
 * `<tag-input>`: type a word and press Enter to add a tag. Fires `change` with the tags.
 * Written without decorators (`static properties`), so it needs no compile step.
 */
export class TagInput extends LitElement {
  static override properties = {
    label: { type: String },
    tags: { type: Array },
    max: { type: Number },
    disabled: { type: Boolean, reflect: true },
  };

  static override styles = css`
    :host {
      display: inline-grid;
      gap: 6px;
      width: 320px;
      font: 14px system-ui;
    }

    .box {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      padding: 6px;
      border: 1px solid #d0d4da;
      border-radius: 8px;
    }

    .tag {
      display: inline-flex;
      gap: 4px;
      align-items: center;
      padding: 2px 8px;
      color: #fff;
      background: #324fff;
      border-radius: 999px;
    }

    .tag button {
      padding: 0;
      color: inherit;
      cursor: pointer;
      background: none;
      border: 0;
    }

    input {
      flex: 1;
      min-width: 80px;
      border: 0;
      outline: none;
    }
  `;

  // `declare` + the constructor, not class fields: with `useDefineForClassFields` a field
  // would shadow the reactive accessor Lit defines for each property.
  declare label: string;
  declare tags: string[];
  declare max: number;
  declare disabled: boolean;

  constructor() {
    super();
    this.label = 'Tags';
    this.tags = [];
    this.max = 5;
    this.disabled = false;
  }

  private addTag(value: string): void {
    const tag = value.trim();
    if (tag === '' || this.tags.includes(tag) || this.tags.length >= this.max) return;
    this.tags = [...this.tags, tag];
    this.dispatchEvent(new CustomEvent('change', { detail: this.tags }));
  }

  private removeTag(tag: string): void {
    this.tags = this.tags.filter((t) => t !== tag);
    this.dispatchEvent(new CustomEvent('change', { detail: this.tags }));
  }

  override render() {
    return html`
      <label for="input">${this.label}</label>
      <div class="box">
        ${this.tags.map(
          (tag) =>
            html`<span class="tag"
              >${tag}<button
                type="button"
                aria-label=${`remove ${tag}`}
                ?disabled=${this.disabled}
                @click=${() => {
                  this.removeTag(tag);
                }}
              >
                ×
              </button></span
            >`,
        )}
        <input
          id="input"
          placeholder=${this.tags.length >= this.max ? 'Full' : 'Add a tag'}
          ?disabled=${this.disabled || this.tags.length >= this.max}
          @keydown=${(e: KeyboardEvent) => {
            if (e.key !== 'Enter' || !(e.target instanceof HTMLInputElement)) return;
            this.addTag(e.target.value);
            e.target.value = '';
          }}
        />
      </div>
    `;
  }
}

if (customElements.get('tag-input') === undefined) customElements.define('tag-input', TagInput);

declare global {
  // oxlint-disable-next-line typescript/consistent-type-definitions -- DOM の型への宣言のマージは interface でしか書けない
  interface HTMLElementTagNameMap {
    'tag-input': TagInput;
  }
}
