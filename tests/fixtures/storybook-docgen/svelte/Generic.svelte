<script lang="ts" generics="T extends { id: string }">
  import type { Snippet } from 'svelte';
  let { items, render, pick = $bindable() }: { items: T[]; render: Snippet<[T]>; pick?: T } = $props();
</script>
