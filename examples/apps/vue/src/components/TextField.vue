<script setup lang="ts">
import { computed, useId } from 'vue';

const props = withDefaults(
  defineProps<{
    label: string;
    name?: string;
    type?: 'text' | 'email' | 'password';
    value?: string;
    placeholder?: string;
    hint?: string;
    error?: string;
  }>(),
  { type: 'text' },
);
const emit = defineEmits<{ input: [value: string] }>();
const id = useId();
const describedBy = computed(() =>
  props.error ? `${id}-error` : props.hint ? `${id}-hint` : undefined,
);
</script>

<template>
  <label class="field">
    <span class="field__label">{{ label }}</span>
    <input
      class="field__input"
      :name="name"
      :type="type"
      :value="value"
      :placeholder="placeholder"
      :aria-invalid="error ? true : undefined"
      :aria-describedby="describedBy"
      @input="emit('input', ($event.target as HTMLInputElement).value)"
    />
    <span v-if="error" :id="`${id}-error`" class="field__error">{{ error }}</span>
    <span v-else-if="hint" :id="`${id}-hint`" class="field__hint">{{ hint }}</span>
  </label>
</template>
