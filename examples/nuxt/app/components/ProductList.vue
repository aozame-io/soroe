<script setup lang="ts">
// トップレベルの await useFetch（カタログでは <Suspense> の中で描く）。応答はストーリーの parameters から
const route = useRoute();
const { data: products, error } = await useFetch<{ id: number; name: string; price: number }[]>(
  '/api/products',
  { query: { category: route.query.category ?? 'all' } },
);
const { total, items } = useCart();
</script>

<template>
  <section>
    <p v-if="error" role="alert">読み込めませんでした: {{ error.message }}</p>
    <ul v-else class="grid">
      <li v-for="p in products" :key="p.id">
        <ProductCard v-bind="p" />
      </li>
    </ul>
    <p class="total">カート: {{ items.length }} 点 / {{ formatYen(total) }}</p>
  </section>
</template>

<style scoped>
.grid {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  padding: 0;
  list-style: none;
}

.total {
  font-family: 'Noto Sans JP Variable', system-ui, sans-serif;
}
</style>
