<script setup lang="ts">
withDefaults(
  defineProps<{
    label: string;
    variant?: 'primary' | 'secondary' | 'danger';
    size?: 'sm' | 'md' | 'lg';
    disabled?: boolean;
    loading?: boolean;
    type?: 'button' | 'submit';
  }>(),
  { variant: 'secondary', size: 'md', disabled: false, loading: false, type: 'button' },
);
const emit = defineEmits<{ click: [] }>();
</script>

<template>
  <button
    :type="type"
    :class="['btn', `btn--${variant}`, `btn--${size}`]"
    :disabled="disabled || loading"
    :aria-busy="loading"
    @click="emit('click')"
  >
    <span v-if="loading" class="spinner" aria-hidden="true" />
    {{ label }}
  </button>
</template>
