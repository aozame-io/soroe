<script>
  let { start = 0 } = $props();
</script>

<button class="svelte-counter">svelte {start}</button>

<style>
  .svelte-counter {
    color: blue;
  }
</style>
