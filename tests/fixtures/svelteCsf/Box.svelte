<script lang="ts">
  let { title = '', tone = 'plain', children = undefined } = $props();
</script>

<section class={tone}>
  <h2>{title}</h2>
  {@render children?.()}
</section>
