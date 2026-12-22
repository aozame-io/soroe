<script setup lang="ts">
const route = useRoute();
const cart = useCartStore();
const config = useRuntimeConfig();
const theme = useAppConfig().theme;
const discount = useDiscount();
const token = useCookie('token');
const { $hello } = useNuxtApp();
const { data } = await useFetch<{ name: string }>(() => `/api/products/${route.params.id}`, {
  query: { lang: 'en' },
});
const release = __RELEASE__;
const side = import.meta.client ? 'client' : 'server';
const leave = () => navigateTo('https://example.com/pay', { external: true });
</script>

<template>
  <article v-mark class="product">
    <h2>{{ data?.name }}</h2>
    <UiBadge>-{{ discount }}%</UiBadge>
    <LazyLayerNote />
    <ul>
      <li>{{ $hello('shop') }}</li>
      <li>{{ config.public }}</li>
      <li>{{ theme }}</li>
      <li>{{ token }} {{ release }} {{ side }} {{ route.name }}</li>
    </ul>
    <button @click="cart.add">Add ({{ cart.count }})</button>
    <button @click="leave">Pay</button>
    <NuxtLink :to="{ name: 'products-id', params: { id: 8 } }">Next</NuxtLink>
  </article>
</template>

<style scoped lang="scss">
.product {
  h2 {
    border-left: 3px solid $brand;
  }
}
</style>
