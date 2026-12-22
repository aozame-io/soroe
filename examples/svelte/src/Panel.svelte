<script lang="ts">
  import type { Snippet } from 'svelte';

  type Props = {
    title: string;
    tone?: 'plain' | 'accent';
    children?: Snippet;
    footer?: Snippet;
    ontoggle?: (open: boolean) => void;
  };

  let { title, tone = 'plain', children, footer, ontoggle }: Props = $props();
  let open = $state(true);
</script>

<section class={tone}>
  <button
    type="button"
    aria-expanded={open}
    onclick={() => {
      open = !open;
      ontoggle?.(open);
    }}
  >
    {title}
  </button>
  {#if open}
    <div>{@render children?.()}</div>
    {#if footer}<footer>{@render footer()}</footer>{/if}
  {/if}
</section>

<style>
  section {
    padding: 12px;
    font-family: system-ui, sans-serif;
    border: 1px solid #767676;
    border-radius: 8px;
  }

  .accent {
    border-color: #0b5fff;
  }

  button {
    padding: 0;
    font: inherit;
    font-weight: 600;
    color: #1f2328;
    background: none;
    border: 0;
  }

  footer {
    margin-top: 8px;
    font-size: 14px;
  }
</style>
