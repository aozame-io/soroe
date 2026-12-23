<script setup lang="ts">
defineProps<{ start: number }>();
</script>
<template>
  <button class="vue-counter">vue {{ start }}</button>
</template>
<style scoped>
.vue-counter {
  color: green;
}
</style>
