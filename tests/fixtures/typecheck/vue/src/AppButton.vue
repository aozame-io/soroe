<script setup lang="ts">
defineProps<{ variant: 'primary' | 'secondary'; disabled?: boolean }>();
</script>

<template>
  <button type="button" :data-variant="variant" :disabled="disabled"><slot /></button>
</template>
