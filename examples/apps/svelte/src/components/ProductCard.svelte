<script lang="ts">
  import { money, type Product } from '../../../shared/data';
  import Button from './Button.svelte';

  let {
    product,
    currency = 'USD',
    onAddToCart,
  }: { product: Product; currency?: string; onAddToCart?: (id: string) => void } = $props();
  const soldOut = $derived(product.stock === 0);
</script>

<article class="product" aria-label={product.name}>
  <div class="product__image" role="img" aria-label="Photo of {product.name}"></div>
  <h3 class="product__name">{product.name}</h3>
  <div class="product__price">
    {money(product.salePrice ?? product.price, currency)}
    {#if product.salePrice !== undefined}<s>{money(product.price, currency)}</s>{/if}
  </div>
  <div>
    {#if soldOut}<span class="badge badge--refunded">Sold out</span
      >{:else if product.stock < 5}<span class="badge badge--pending"
        >{`Only ${product.stock} left`}</span
      >{:else}<span class="badge badge--paid">In stock</span>{/if}
  </div>
  <Button
    label="Add to cart"
    variant="primary"
    disabled={soldOut}
    onClick={() => onAddToCart?.(product.id)}
  />
</article>
