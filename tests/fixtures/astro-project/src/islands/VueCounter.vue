<script setup lang="ts">
import { ref } from 'vue';
const props = defineProps<{ start?: number }>();
const n = ref(props.start ?? 0);
</script>
<template>
  <button class="vue-counter" @click="n++">vue {{ n }}</button>
</template>
