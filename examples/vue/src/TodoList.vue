<script setup lang="ts">
import { computed, ref } from 'vue';

const props = withDefaults(defineProps<{ title: string; initial?: string[]; limit?: number }>(), {
  initial: () => [],
  limit: 5,
});
const emit = defineEmits<{ add: [item: string] }>();

const items = ref<string[]>([...props.initial]);
const draft = ref('');
const full = computed(() => items.value.length >= props.limit);

function add(): void {
  const item = draft.value.trim();
  if (item === '' || full.value) return;
  items.value.push(item);
  draft.value = '';
  emit('add', item);
}
</script>

<template>
  <section class="todo">
    <h2>{{ title }}</h2>
    <form @submit.prevent="add">
      <input v-model="draft" aria-label="New item" placeholder="Add an item" :disabled="full" />
      <button type="submit" :disabled="full">Add</button>
    </form>
    <ul>
      <li v-for="item in items" :key="item">{{ item }}</li>
    </ul>
    <p class="count">{{ items.length }} / {{ limit }}</p>
  </section>
</template>

<style scoped>
.todo {
  width: 280px;
  font: 14px system-ui;
}

h2 {
  margin: 0 0 8px;
  font-size: 16px;
}

form {
  display: flex;
  gap: 6px;
}

input {
  flex: 1;
  padding: 6px 8px;
  border: 1px solid #d0d4da;
  border-radius: 6px;
}

.count {
  color: #6b7280;
}
</style>
