/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';

import { Tabs, type TabsProps } from '../index';

/**
 * 同じ場所で表示を切り替えます。いつも 1 つだけ選ばれています。
 *
 * 選んだタブの中身は、使う側が `role="tabpanel"` で置きます。幅が足りなければ横にスクロールします。
 */
const meta: Meta<TabsProps> = {
  title: '部品/Tabs',
  component: Tabs,
  args: {
    label: 'Addons',
    items: [
      { id: 'controls', title: 'Controls' },
      { id: 'actions', title: 'Actions' },
    ],
    selected: 'controls',
    onSelect: fn(),
  },
};
export default meta;

export const Default: StoryObj<TabsProps> = {
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('tab', { selected: true })).toHaveTextContent('Controls');
    await userEvent.click(canvas.getByRole('tab', { name: 'Actions' }));
    await expect(args.onSelect).toHaveBeenCalledWith('actions');
  },
};
