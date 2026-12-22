/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';

import { ICON_NAMES } from '../../src/icons';
import { Icon, type IconProps } from '../index';

import s from '../../stories/layout.module.css';

/**
 * 16×16 のマスに描いた Soroe のアイコンです。色は文字の色をそのまま使います。
 *
 * 読み上げられないので、意味は隣の文字か、ボタンの `aria-label` で伝えます。
 */
const meta: Meta<IconProps> = {
  title: '部品/Icon',
  component: Icon,
  args: { name: 'component', size: 'm' },
  argTypes: {
    name: { options: ICON_NAMES, control: 'select' },
    size: { options: ['s', 'm', 'l'], control: 'inline-radio' },
  },
};
export default meta;

export const Default: StoryObj<IconProps> = {};
export const Sizes: StoryObj<IconProps> = {
  render: ({ name }) => (
    <div className={s['row']}>
      <Icon name={name} size="s" />
      <Icon name={name} size="m" />
      <Icon name={name} size="l" />
    </div>
  ),
};
