<script setup lang="ts">
// import を書かずに formatYen（utils）・useCart（composables）・NuxtLink を使う（Nuxt の自動インポート）
const props = defineProps<{ id: number; name: string; price: number }>();
const { add } = useCart();
</script>

<template>
  <article class="card">
    <NuxtLink :to="`/products/${props.id}`" class="name">{{ props.name }}</NuxtLink>
    <p class="price">{{ formatYen(props.price) }}</p>
    <button type="button" @click="add({ id: props.id, name: props.name, price: props.price })">
      カートに入れる
    </button>
  </article>
</template>

<style scoped>
.card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 220px;
  padding: 12px;
  font-family: 'Noto Sans JP Variable', system-ui, sans-serif;
  border: 1px solid #e4e4ec;
  border-radius: 8px;
}

button {
  font: inherit;
}

.name {
  font-weight: 700;
  color: #1c1c28;
}

.price {
  margin: 0;
}
</style>
