<script lang="ts">
  import type { Snippet } from 'svelte';

  let { theme = 'light', children }: { theme?: string; children?: Snippet } = $props();
</script>

<section class="wrap" data-theme={theme}>{@render children?.()}</section>
