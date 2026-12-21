import { html, LitElement } from 'lit';

import { initials, loadUsers, type UsersState } from '../../../shared/data';
import { shared } from '../styles';

export class UiUserList extends LitElement {
  static override styles = shared;
  static override properties = {
    endpoint: {},
    state: { state: true },
  };

  // `declare` + the constructor, not class fields: a field would shadow Lit's reactive accessor.
  declare state: UsersState;
  declare endpoint: string;

  constructor() {
    super();
    this.endpoint = '/api/users';
    this.state = { kind: 'loading' };
  }

  override connectedCallback() {
    super.connectedCallback();
    void this.#load();
  }

  async #load() {
    this.state = await loadUsers(this.endpoint);
  }

  override render() {
    const s = this.state;
    if (s.kind === 'loading') return html`<p aria-busy="true">Loading users…</p>`;
    if (s.kind === 'error')
      return html`<div class="alert" role="alert">${`Could not load users (${s.status})`}</div>`;
    if (s.users.length === 0) return html`<p>No users yet</p>`;
    return html`<ul class="users">
      ${s.users.map(
        (u) =>
          html`<li class="users__item">
            <span class="avatar" aria-hidden="true">${initials(u.name)}</span
            ><span class="users__meta"
              ><strong>${u.name}</strong><span class="users__email">${u.email}</span></span
            >
          </li>`,
      )}
    </ul>`;
  }
}

customElements.define('ui-user-list', UiUserList);
