import { html, LitElement } from 'lit';

import { shared } from '../styles';

type Tab = { id: string; label: string; content: string };

export class UiTabs extends LitElement {
  static override styles = shared;
  static override properties = {
    tabs: { attribute: false },
    initial: {},
    current: { state: true },
  };

  // `declare` + the constructor, not class fields: a field would shadow Lit's reactive accessor.
  declare tabs: Tab[];
  declare initial: string | undefined;
  declare current: string | undefined;

  constructor() {
    super();
    this.tabs = [];
  }

  #select(id: string) {
    this.current = id;
    this.dispatchEvent(new CustomEvent('ui-change', { detail: id, bubbles: true, composed: true }));
  }

  override render() {
    const id = this.current ?? this.initial ?? this.tabs[0]?.id;
    const active = this.tabs.find((t) => t.id === id) ?? this.tabs[0];
    return html`<div class="tabs">
      <div class="tabs__list" role="tablist">
        ${this.tabs.map((t) => html`<button type="button" role="tab" id="tab-${t.id}" class="tabs__tab" aria-selected=${t.id === active?.id} aria-controls="panel-${t.id}" @click=${() => this.#select(t.id)}>${t.label}</button>`)}
      </div>
      ${active ? html`<div class="tabs__panel" role="tabpanel" id="panel-${active.id}" aria-labelledby="tab-${active.id}">${active.content}</div>` : null}
    </div>`;
  }
}

customElements.define('ui-tabs', UiTabs);
