// From the Svelte page of the guide: tsc does not read `.svelte` files
declare module '*.svelte' {
  import type { Component } from 'svelte';

  const component: Component<Record<string, unknown>>;
  export default component;
}
