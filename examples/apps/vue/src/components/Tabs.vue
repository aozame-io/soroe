<script setup lang="ts">
import { computed, ref } from 'vue';

type Tab = { id: string; label: string; content: string };
const props = defineProps<{ tabs: Tab[]; initial?: string }>();
const emit = defineEmits<{ change: [id: string] }>();
const current = ref(props.initial ?? props.tabs[0]?.id);
const active = computed(() => props.tabs.find((t) => t.id === current.value) ?? props.tabs[0]);
function select(id: string) {
  current.value = id;
  emit('change', id);
}
</script>

<template>
  <div class="tabs">
    <div class="tabs__list" role="tablist">
      <button
        v-for="t in tabs"
        :key="t.id"
        type="button"
        role="tab"
        :id="`tab-${t.id}`"
        class="tabs__tab"
        :aria-selected="t.id === active?.id"
        :aria-controls="`panel-${t.id}`"
        @click="select(t.id)"
      >
        {{ t.label }}
      </button>
    </div>
    <div
      v-if="active"
      class="tabs__panel"
      role="tabpanel"
      :id="`panel-${active.id}`"
      :aria-labelledby="`tab-${active.id}`"
    >
      {{ active.content }}
    </div>
  </div>
</template>
