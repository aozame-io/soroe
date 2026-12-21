<script setup lang="ts">
import { computed } from 'vue';

import { money, type Product } from '../../../shared/data';
import Button from './Button.vue';

const props = withDefaults(defineProps<{ product: Product; currency?: string }>(), {
  currency: 'USD',
});
const emit = defineEmits<{ addToCart: [id: string] }>();
const soldOut = computed(() => props.product.stock === 0);
</script>

<template>
  <article class="product" :aria-label="product.name">
    <div class="product__image" role="img" :aria-label="`Photo of ${product.name}`" />
    <h3 class="product__name">{{ product.name }}</h3>
    <div class="product__price">
      {{ money(product.salePrice ?? product.price, currency) }}
      <s v-if="product.salePrice !== undefined">{{ money(product.price, currency) }}</s>
    </div>
    <div>
      <span v-if="soldOut" class="badge badge--refunded">Sold out</span>
      <span v-else-if="product.stock < 5" class="badge badge--pending">{{
        `Only ${product.stock} left`
      }}</span>
      <span v-else class="badge badge--paid">In stock</span>
    </div>
    <Button
      label="Add to cart"
      variant="primary"
      :disabled="soldOut"
      @click="emit('addToCart', product.id)"
    />
  </article>
</template>
