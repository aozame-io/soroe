<script lang="ts">
  import { goto } from '$app/navigation';
  import { PUBLIC_SUPPORT_EMAIL } from '$env/static/public';
  import { postHref } from '$lib/slug';

  let { slug, title, excerpt }: { slug: string; title: string; excerpt: string } = $props();
</script>

<article>
  <h2>{title}</h2>
  <p>{excerpt}</p>
  <button type="button" onclick={() => goto(postHref(slug))}>続きを読む</button>
  <small>問い合わせ: {PUBLIC_SUPPORT_EMAIL}</small>
</article>

<style>
  article {
    display: flex;
    flex-direction: column;
    gap: 8px;
    max-width: 24rem;
    padding: 12px;
    font-family: 'Noto Sans JP Variable', system-ui, sans-serif;
    border: 1px solid #e4e4ec;
    border-radius: 8px;
  }

  h2,
  p {
    margin: 0;
  }

  button {
    font: inherit;
  }
</style>
