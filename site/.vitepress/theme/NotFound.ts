/** 無いページを開いたときの画面。絵は カタログのエラー画面と同じもの（packages/ui/src/errorArt.ts）で、文は VitePress の notFound（site/locales.ts） */
import { useData, withBase } from 'vitepress';
import { defineComponent, h, onMounted } from 'vue';

import { errorArtSvg } from '../../../packages/ui/src/errorArt';
import { BASE, SITE } from '../../meta';
import { movedTo } from '../../moved';
import type { ThemeConfig } from '../config';

export const NotFound = defineComponent(() => {
  const { theme, site, localeIndex } = useData<ThemeConfig>();
  onMounted(() => {
    const { pathname, search, hash } = location;
    const to = movedTo(pathname.slice(BASE.length - 1), SITE);
    if (to !== undefined) location.replace(`${to}${search}${hash}`);
  });
  return () => {
    const words = theme.value.notFound;
    const home = site.value.locales[localeIndex.value]?.link ?? '/';
    return h('div', { class: 'soroe-not-found' }, [
      // 絵は自分で書いた決まった文字列で、外から来る値は入らない
      h('div', { class: 'soroe-not-found-art', innerHTML: errorArtSvg('notFound') }),
      h('p', { class: 'soroe-not-found-code' }, '404'),
      h('h1', { class: 'soroe-not-found-title' }, words?.title ?? 'Page not found'),
      h(
        'p',
        { class: 'soroe-not-found-text' },
        words?.quote ?? 'The link may have changed, or the page has been removed.',
      ),
      h(
        'a',
        { class: 'soroe-not-found-link', href: withBase(home) },
        words?.linkText ?? 'Back to the top page',
      ),
    ]);
  };
});
