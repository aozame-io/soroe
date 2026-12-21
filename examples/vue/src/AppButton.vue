<script setup lang="ts">
withDefaults(
  defineProps<{
    variant?: 'primary' | 'secondary' | 'danger';
    size?: 'small' | 'medium' | 'large';
    disabled?: boolean;
  }>(),
  { variant: 'primary', size: 'medium', disabled: false },
);
defineEmits<{ click: [event: MouseEvent] }>();
</script>

<template>
  <button
    type="button"
    class="button"
    :class="[variant, size]"
    :disabled="disabled"
    @click="$emit('click', $event)"
  >
    <slot>Button</slot>
  </button>
</template>

<style scoped>
.button {
  padding: 8px 16px;
  font: 600 14px system-ui;
  color: #fff;
  cursor: pointer;
  background: #42b883;
  border: 0;
  border-radius: 8px;
}

.secondary {
  color: #213547;
  background: #e3e6ea;
}

.danger {
  background: #d93f3f;
}

.small {
  padding: 4px 10px;
  font-size: 12px;
}

.large {
  padding: 12px 22px;
  font-size: 16px;
}

.button:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}
</style>
