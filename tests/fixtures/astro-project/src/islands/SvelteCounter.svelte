<script lang="ts">
  let { start = 0 }: { start?: number } = $props();
  let n = $state(start);
</script>

<button class="svelte-counter" onclick={() => n++}>svelte {n}</button>
