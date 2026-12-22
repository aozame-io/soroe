import type { Meta, StoryObj } from '@soroe/soroe';
import { h, icon, ICON_NAMES, type IconName, type IconSize } from '@soroe/ui';

import { row } from './row';

import s from '../../stories/layout.module.css';

type Args = { name: IconName; size: IconSize };

/**
 * 16×16 のマスに、太さ 1.3 の線で描いた Soroe のアイコン。色は文字の色をそのまま使います。
 *
 * - 大きさは `s`・`m`・`l` だけ。数字では渡さない
 * - アイコンは読み上げない（`aria-hidden`）。意味は隣の文字かボタンの名前で伝える
 * - 足すときは自分で描く。ほかの製品のアイコンを写さない
 */
const meta: Meta<Args> = {
  title: '部品/Icon',
  args: { name: 'component', size: 'm' },
  argTypes: {
    name: { options: ICON_NAMES, control: 'select' },
    size: { options: ['s', 'm', 'l'], control: 'inline-radio' },
  },
  render: ({ name, size }) => icon(name, size),
};
export default meta;

export const Default: StoryObj<Args> = {};
export const Sizes: StoryObj<Args> = {
  render: ({ name }) => row(icon(name, 's'), icon(name, 'm'), icon(name, 'l')),
};
export const All: StoryObj<Args> = {
  render: ({ size }) =>
    h(
      'div',
      { class: s['icons'] },
      ICON_NAMES.map((name) => h('div', { class: s['icon'] }, icon(name, size), name)),
    ),
};
