<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    title: string;
    tone?: 'plain' | 'loud';
    children?: Snippet;
    footer?: Snippet<[string]>;
  }
  let { title, tone = 'plain', children, footer }: Props = $props();
  let count = $state(0);
  const double = $derived(count * 2);
</script>

<section class="card p-4" data-tone={tone}>
  <h2>{title}</h2>
  {@render children?.()}
  <button onclick={() => (count += 1)}>clicked {count} / {double}</button>
  {#if footer}{@render footer(title)}{/if}
</section>

<style lang="scss">
  .card {
    color: $brand;
    h2 {
      margin: 0;
      text-decoration: underline;
    }
  }
</style>
