/** VitePress の既定のテーマに、カタログの画面と同じ色と、トップページの画面写真、訳が古いときの知らせを足す。 */
import { useData, withBase, type Theme } from 'vitepress';
import DefaultTheme from 'vitepress/theme';
import { defineComponent, h } from 'vue';

import dark from '../../../docs/images/showcase-dark.png';
import light from '../../../docs/images/showcase-light.png';
import { ENGLISH, LOCALES, translationOf } from '../../locales';
import { DEMO_DIR } from '../../meta';

import './style.css';

const Layout = defineComponent(() => {
  const { page, frontmatter } = useData();

  /** トップページの画面写真。押すと、写っているカタログの実物が開く */
  const screenshot = () => {
    const code = translationOf(page.value.relativePath)?.code;
    const { alt, open } =
      (code === undefined ? undefined : LOCALES[code])?.screenshot ?? ENGLISH.screenshot;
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

  return () =>
    h(DefaultTheme.Layout, null, { 'home-hero-after': screenshot, 'doc-before': outdated });
});

export default { extends: DefaultTheme, Layout } satisfies Theme;
