<script setup lang="ts">
const n = ref(1);
const double = computed(() => n.value * 2);
const files = Object.keys(import.meta.glob('@/components/*.vue')).join();
</script>

<template>
  <div class="counter" data-testid="counter">
    <button type="button" @click="n++">n {{ n }} {{ double }}</button>
    <small>{{ files }}</small>
    <img src="@/assets/dot.svg" alt="dot" />
    <AutoLabel text="auto" />
  </div>
</template>

<style scoped lang="scss">
.counter {
  color: v.$c;
}
</style>
