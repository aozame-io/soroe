/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';

import { ICON_NAMES } from '../../src/icons';
import { Button, Icon, IconButton, NavList, type IconProps } from '../index';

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

/** An icon as another set gives it: its own size, box and stroke. */
function Star() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.2L5.8 21 7 14.2l-5-4.9 6.9-1z" />
    </svg>
  );
}
/** ほかのアイコン集のものも、要素のまま渡せます。大きさと色は Soroe のアイコンとそろいます。 */
export const OtherSets: StoryObj<IconProps> = {
  render: () => (
    <div className={s['row']}>
      <Icon name={<Star />} size="s" />
      <Icon name={<Star />} />
      <Icon name={<Star />} size="l" />
      <IconButton icon={<Star />} label="Add a star" />
      <Button>
        <Icon name={<Star />} /> Add a star
      </Button>
      <NavList
        label="Pages"
        items={[
          { title: 'Stars', href: '#stars', icon: <Star /> },
          { title: 'Copies', href: '#copies', icon: 'copy' },
        ]}
      />
    </div>
  ),
};
