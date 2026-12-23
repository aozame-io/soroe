/** VitePress の既定のテーマに、カタログの画面と同じ色と、トップページの画面写真、訳が古いとき・正式版でないときの知らせを足す。 */
import { useData, withBase, type Theme } from 'vitepress';
import DefaultTheme from 'vitepress/theme-without-fonts';
import { defineAsyncComponent, defineComponent, h, onMounted, watch } from 'vue';

import dark from '../../../docs/images/showcase-dark.png';
import light from '../../../docs/images/showcase-light.png';
import { LANGUAGE_KEY } from '../../firstLanguage';
import { ENGLISH, LOCALES, translationOf } from '../../locales';
import { DEMO_DIR } from '../../meta';
import { partOf } from '../../parts';
import type { ThemeConfig } from '../config';
import { Gallery } from './Gallery';
import { NotFound } from './NotFound';
import { UiExample } from './UiExample';

import './style.css';

const Layout = defineComponent(() => {
  const { page, frontmatter, theme, localeIndex } = useData<ThemeConfig>();
  // 言語を切り替えたら覚えて、次に来たときもその言語で開く（site/firstLanguage.ts）
  watch(localeIndex, (code) => {
    try {
      localStorage.setItem(LANGUAGE_KEY, code);
    } catch {
      // 保存を禁じているブラウザ
    }
  });
  // 入りきらないメニューを VitePress が畳み終えたら、読み込み中の見た目（style.css）をやめる。
  // 畳むのは次のコマなので、その次まで待つ（先にやめると、1 コマだけ検索の上に重なる）
  onMounted(() => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.documentElement.classList.add('soroe-ready');
      });
    });
  });
  const labels = () => LOCALES[translationOf(page.value.relativePath)?.code ?? ''] ?? ENGLISH;

  const isUi = () => partOf(page.value.relativePath) === 'ui/';

  /** Soroe のトップページの画面写真。押すと、写っているカタログの実物が開く */
  const screenshot = () => {
    if (isUi()) return undefined;
    const { alt, open } = labels().screenshot;
    return h(
      'a',
      { class: 'soroe-shot', href: withBase(`/${DEMO_DIR}/showcase/`), target: '_self' },
      [
        h('img', { class: 'soroe-shot-light', src: light, alt, width: 1280, height: 800 }),
        h('img', { class: 'soroe-shot-dark', src: dark, alt, width: 1280, height: 800 }),
        h('span', { class: 'soroe-shot-label' }, open),
      ],
    );
  };

  const outdated = () => {
    const translation = translationOf(page.value.relativePath);
    if (translation === undefined || frontmatter.value['outdated'] !== true) return undefined;
    const { text, link } = LOCALES[translation.code]?.outdated ?? {};
    const href = withBase(`/${translation.source.replace(/(?:(^|\/)index)?\.md$/u, '$1')}`);
    return h('p', { class: 'soroe-outdated' }, [text, ' ', h('a', { href, lang: 'en' }, link)]);
  };

  /** まだ正式版でないものを見ているときの断り書き。本文の頭と、トップページの一番上に出す */
  const channelNotice = () => {
    const { notice } = theme.value;
    if (notice === undefined) return undefined;
    const text = labels().channel;
    if (notice.kind === 'prerelease') {
      const { version, tag } = notice;
      return h('p', { class: 'soroe-notice' }, [
        text.prerelease.replace('{version}', version),
        ' ',
        h('code', isUi() ? `bun add @soroe/ui@${tag}` : `bun add -d @soroe/soroe@${tag}`),
      ]);
    }
    const released =
      isUi() && notice.released !== undefined ? `${notice.released}ui/` : notice.released;
    return h('p', { class: 'soroe-notice' }, [
      text.unreleased,
      ' ',
      released === undefined ? null : h('a', { href: released, target: '_self' }, text.released),
    ]);
  };

  return () =>
    h(DefaultTheme.Layout, null, {
      'home-hero-before': () => [channelNotice(), outdated()],
      'home-hero-after': screenshot,
      'doc-before': () => [channelNotice(), outdated()],
      'not-found': () => h(NotFound),
    });
});

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    app.component('CatalogGallery', Gallery); // docs/gallery.md
    // docs/ui/icons.md だけで使う。全部の絵を、ほかのページでは読み込まない
    app.component(
      'IconList',
      defineAsyncComponent(async () => {
        const { IconList } = await import('./IconList');
        return IconList;
      }),
    );
    app.component('UiExample', UiExample); // docs/ui/ の動く見本
  },
} satisfies Theme;
