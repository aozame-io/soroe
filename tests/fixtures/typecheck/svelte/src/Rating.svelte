<script lang="ts">
  let { label, max = 5 }: { label: string; max?: number } = $props();
</script>

<p>{label}: {max}</p>
