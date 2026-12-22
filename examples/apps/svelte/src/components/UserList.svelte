<script lang="ts">
  import { initials, loadUsers, type UsersState } from '../../../shared/data';

  let { endpoint = '/api/users' }: { endpoint?: string } = $props();
  let state = $state<UsersState>({ kind: 'loading' });
  $effect(() => {
    let live = true;
    void (async () => {
      const next = await loadUsers(endpoint);
      if (live) state = next;
    })();
    return () => {
      live = false;
    };
  });
</script>

{#if state.kind === 'loading'}
  <p aria-busy="true">Loading users…</p>
{:else if state.kind === 'error'}
  <div class="alert" role="alert">{`Could not load users (${state.status})`}</div>
{:else if state.users.length === 0}
  <p>No users yet</p>
{:else}
  <ul class="users">
    {#each state.users as u (u.id)}
      <li class="users__item">
        <span class="avatar" aria-hidden="true">{initials(u.name)}</span>
        <span class="users__meta"
          ><strong>{u.name}</strong><span class="users__email">{u.email}</span></span
        >
      </li>
    {/each}
  </ul>
{/if}
