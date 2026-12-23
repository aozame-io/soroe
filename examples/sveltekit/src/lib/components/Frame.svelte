<script lang="ts">
  import type { Snippet } from 'svelte';

  // デコレーターで使う枠。中のストーリーは children として描く
  const { children }: { children: Snippet } = $props();
</script>

<div data-frame style="padding: 12px; border: 1px dashed #94a3b8">
  {@render children()}
</div>
