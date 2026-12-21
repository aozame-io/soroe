import { initials, loadUsers } from '../../../shared/data';
import { h } from '../dom';

export function UserList({ endpoint = '/api/users' }: { endpoint?: string }) {
  const root = h('div', {}, h('p', { 'aria-busy': 'true' }, 'Loading users…'));
  const show = (...nodes: Node[]) => root.replaceChildren(...nodes);
  void (async () => {
    const state = await loadUsers(endpoint);
    if (state.kind === 'error') {
      show(
        h(
          'div',
          { className: 'alert', role: 'alert' },
          `Could not load users (${String(state.status)})`,
        ),
      );
      return;
    }
    const { users } = state;
    if (users.length === 0) {
      show(h('p', {}, 'No users yet'));
      return;
    }
    show(
      h(
        'ul',
        { className: 'users' },
        users.map((u) =>
          h(
            'li',
            { className: 'users__item' },
            h('span', { className: 'avatar', 'aria-hidden': 'true' }, initials(u.name)),
            h(
              'span',
              { className: 'users__meta' },
              h('strong', {}, u.name),
              h('span', { className: 'users__email' }, u.email),
            ),
          ),
        ),
      ),
    );
  })();
  return root;
}
