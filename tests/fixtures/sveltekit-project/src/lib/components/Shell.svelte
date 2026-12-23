<script lang="ts">
  import { browser, dev } from '$app/environment';
  import { enhance } from '$app/forms';
  import { goto, invalidateAll } from '$app/navigation';
  import { base, resolve } from '$app/paths';
  import { page } from '$app/state';
  import Card from '$components/Card.svelte';
  import { env } from '$env/dynamic/public';
  import { PUBLIC_API } from '$env/static/public';
  import badge from '$lib/badge.png';
  import { shout } from '$utils/format';

  declare const __BUILD__: string;
  let status = $state('idle');
</script>

<Card title={shout('shell')} tone="loud">
  <p data-testid="env">
    {PUBLIC_API}
    {env.PUBLIC_API}
    {browser ? 'browser' : 'server'}
    {typeof dev}
    {__BUILD__}
  </p>
  <p data-testid="route">
    {page.url.pathname}
    {page.params.id ?? '-'}
    {page.data.user ?? 'nobody'}
  </p>
  <a href="{base}/about">About</a>
  <a href={resolve('/posts/[id]', { id: '7' })}>Post</a>
  <img src={badge} alt="imported" />
  <img src="/badge.png" alt="static" />
  <button onclick={() => goto('/next')}>Go</button>
  <button onclick={() => invalidateAll()}>Refresh</button>
  <form
    method="POST"
    action="?/save"
    use:enhance={() =>
      async ({ result }) => {
        status = result.type;
      }}
  >
    <button>Save</button>
    <output>{status}</output>
  </form>
  {#snippet footer(name: string)}
    <footer>end of {name}</footer>
  {/snippet}
</Card>
