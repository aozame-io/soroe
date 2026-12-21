<script lang="ts">
  import type { Snippet } from 'svelte';

  let { theme = 'light', children }: { theme?: string; children?: Snippet } = $props();
</script>

<div class="app-root" data-theme={theme}>{@render children?.()}</div>
