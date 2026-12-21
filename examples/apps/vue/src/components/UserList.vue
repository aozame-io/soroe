<script setup lang="ts">
import { onMounted, ref } from 'vue';

import { initials, loadUsers, type UsersState } from '../../../shared/data';

const props = withDefaults(defineProps<{ endpoint?: string }>(), { endpoint: '/api/users' });
const state = ref<UsersState>({ kind: 'loading' });
onMounted(async () => {
  state.value = await loadUsers(props.endpoint);
});
</script>

<template>
  <p v-if="state.kind === 'loading'" aria-busy="true">Loading users…</p>
  <div v-else-if="state.kind === 'error'" class="alert" role="alert">
    {{ `Could not load users (${state.status})` }}
  </div>
  <p v-else-if="state.users.length === 0">No users yet</p>
  <ul v-else class="users">
    <li v-for="u in state.users" :key="u.id" class="users__item">
      <span class="avatar" aria-hidden="true">{{ initials(u.name) }}</span>
      <span class="users__meta"
        ><strong>{{ u.name }}</strong
        ><span class="users__email">{{ u.email }}</span></span
      >
    </li>
  </ul>
</template>
