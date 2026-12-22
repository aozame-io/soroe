<script lang="ts">
  import { products } from '../../../shared/data';
  import ProductCard from './ProductCard.svelte';

  let { currency = 'USD', onAddToCart }: { currency?: string; onAddToCart?: (id: string) => void } =
    $props();
</script>

<div class="product-grid">
  {#each products as p (p.id)}<ProductCard product={p} {currency} {onAddToCart} />{/each}
</div>
