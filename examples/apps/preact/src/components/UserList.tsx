import { useEffect, useState } from 'preact/hooks';

import { initials, loadUsers, type UsersState } from '../../../shared/data';

export function UserList({ endpoint = '/api/users' }: { endpoint?: string }) {
  const [state, setState] = useState<UsersState>({ kind: 'loading' });
  useEffect(() => {
    const ctl = new AbortController();
    void (async () => {
      const next = await loadUsers(endpoint);
      if (!ctl.signal.aborted) setState(next);
    })();
    return () => ctl.abort();
  }, [endpoint]);
  if (state.kind === 'loading') return <p aria-busy="true">Loading users…</p>;
  if (state.kind === 'error')
    return <div className="alert" role="alert">{`Could not load users (${state.status})`}</div>;
  if (state.users.length === 0) return <p>No users yet</p>;
  return (
    <ul className="users">
      {state.users.map((u) => (
        <li key={u.id} className="users__item">
          <span className="avatar" aria-hidden="true">
            {initials(u.name)}
          </span>
          <span className="users__meta">
            <strong>{u.name}</strong>
            <span className="users__email">{u.email}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
