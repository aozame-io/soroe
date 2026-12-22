<script lang="ts">
  // $app/state の page（SvelteKit 2.12 以降の書き方）で今のページを見る
  import { page } from '$app/state';

  const links = [
    { href: '/', label: 'ホーム' },
    { href: '/blog', label: 'ブログ' },
    { href: '/about', label: 'このサイトについて' },
  ];
</script>

<nav aria-label="メイン">
  {#each links as link (link.href)}
    <a href={link.href} aria-current={page.url.pathname === link.href ? 'page' : undefined}
      >{link.label}</a
    >
  {/each}
</nav>

<style>
  nav {
    display: flex;
    gap: 16px;
    font-family: 'Noto Sans JP Variable', system-ui, sans-serif;
  }

  a[aria-current='page'] {
    font-weight: 700;
  }
</style>
