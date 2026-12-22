/** VitePress の既定のテーマに、カタログの画面と同じ色と、トップページの画面写真を足す。 */
import { withBase, type Theme } from 'vitepress';
import DefaultTheme from 'vitepress/theme';
import { h } from 'vue';

import dark from '../../../docs/images/showcase-dark.png';
import light from '../../../docs/images/showcase-light.png';
import { DEMO_DIR } from '../../meta';

import './style.css';

const alt =
  'A Soroe catalog: the components in a sidebar, a coffee shop page in the canvas and a panel of things to try below';

/** トップページの画面写真。押すと、写っているカタログの実物が開く */
const screenshot = () =>
  h('a', { class: 'soroe-shot', href: withBase(`/${DEMO_DIR}/showcase/`), target: '_self' }, [
    h('img', { class: 'soroe-shot-light', src: light, alt, width: 1280, height: 800 }),
    h('img', { class: 'soroe-shot-dark', src: dark, alt, width: 1280, height: 800 }),
    h('span', { class: 'soroe-shot-label' }, 'Open this catalog'),
  ]);

export default {
  extends: DefaultTheme,
  Layout: () => h(DefaultTheme.Layout, null, { 'home-hero-after': screenshot }),
} satisfies Theme;
