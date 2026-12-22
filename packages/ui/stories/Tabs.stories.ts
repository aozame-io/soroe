import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';

import { badge, tabs } from '../src';

type Id = 'controls' | 'actions' | 'accessibility';
type Args = { selected: Id; onSelect: (id: Id) => void };

/**
 * 同じ場所で表示を切り替えます。件数は `badge` で添えます。
 *
 * - いつも 1 つだけ選ばれている。表示の入・切には `toolButton` を使う
 * - 幅が足りなければ横にスクロールする。折り返さない
 */
const meta: Meta<Args> = {
  title: '部品/Tabs',
  args: { selected: 'controls', onSelect: fn() },
  argTypes: { selected: { options: ['controls', 'actions', 'accessibility'], control: 'radio' } },
  render: ({ selected, onSelect }) =>
    tabs<Id>({
      label: 'Addons',
      items: [
        { id: 'controls', title: 'Controls' },
        { id: 'actions', title: ['Actions', badge(3)] },
        { id: 'accessibility', title: ['Accessibility', badge(1, 'danger')] },
      ],
      selected,
      onSelect,
    }),
};
export default meta;

export const Default: StoryObj<Args> = {
  play: async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('tab', { selected: true })).toHaveTextContent('Controls');
    await userEvent.click(canvas.getByRole('tab', { name: /Actions/u }));
    await expect(args.onSelect).toHaveBeenCalledWith('actions');
  },
};
