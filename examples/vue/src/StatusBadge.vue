<script lang="ts">
import { defineComponent, type PropType } from 'vue';

type Status = 'online' | 'away' | 'offline';

/** The Options API (`<script>` without `setup`) works too: the template is compiled separately. */
export default defineComponent({
  name: 'StatusBadge',
  props: {
    status: { type: String as PropType<Status>, default: 'online' },
    name: { type: String, required: true },
  },
  computed: {
    color(): string {
      return { online: '#16a34a', away: '#d97706', offline: '#9ca3af' }[this.status];
    },
  },
});
</script>

<template>
  <span class="badge">
    <span class="dot" :style="{ background: color }" />
    {{ name }} · {{ status }}
  </span>
</template>

<style>
.badge {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  font: 13px system-ui;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}
</style>
