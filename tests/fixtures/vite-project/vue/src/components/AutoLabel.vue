<script setup lang="ts">
defineProps<{ text: string }>();
</script>

<template>
  <em>label {{ text }}</em>
</template>
