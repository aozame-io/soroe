/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';

import { useState } from '#jsx';

import { Muted, TabPanel, Tabs, type TabsProps } from '../index';

/**
 * 同じ場所で表示を切り替えます。いつも 1 つだけ選ばれています。
 *
 * - 選んだタブの中身は `TabPanel` に入れ、`Tabs` の `id` を `tabs` に渡して結ぶ
 * - Tab キーで行くのは選んだタブだけ。左右の矢印・Home・End で、ほかのタブを選ぶ
 * - 幅が足りなければ横にスクロールする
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

const VIEWS = ['First', 'Second', 'Third'].map((title) => ({ id: title.toLowerCase(), title }));

function Views() {
  const [view, setView] = useState('first');
  return (
    <>
      <Tabs id="views" label="Views" items={VIEWS} selected={view} onSelect={setView} />
      <TabPanel tabs="views" selected={view}>
        <Muted>The {view} view.</Muted>
      </TabPanel>
    </>
  );
}
export const Keyboard: StoryObj<TabsProps> = {
  render: () => <Views />,
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab();
    await expect(canvas.getByRole('tab', { name: 'First' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getByRole('tab', { name: 'Second' })).toHaveFocus();
    await expect(await canvas.findByRole('tabpanel', { name: 'Second' })).toHaveTextContent(
      'The second view.',
    );
    await userEvent.keyboard('{End}{ArrowRight}');
    await expect(await canvas.findByRole('tabpanel', { name: 'First' })).toBeVisible();
    await userEvent.tab({ shift: true });
    await expect(canvas.getByRole('tab', { name: 'First' })).not.toHaveFocus();
  },
};
