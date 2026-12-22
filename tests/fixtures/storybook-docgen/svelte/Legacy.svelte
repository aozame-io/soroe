<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import type { Tone } from './types';
  const dispatch = createEventDispatcher<{ close: string; /** Opened. */ open: { id: number } }>();
  /** The label. */
  export let label: string;
  export let tone: Tone = 'info';
  export let count = 0;
  export let flag = false;
  export let items: string[] = [];
  export let optional: string | undefined = undefined;
  export let cb: () => void = () => {};
  export const constant = 5;
  export function focus() {}
  let inner = 1;
</script>

<button on:click on:click={() => dispatch('close', 'x')}>{label}</button>
<!-- Header content. -->
<slot name="header" title={label} />
<slot {count} />
