/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, waitFor } from '@soroe/soroe/test';
import { Badge, Muted, Tab, TabList, TabPanel, Tabs, type TabsProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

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
  subcomponents: { Tab, TabList, TabPanel },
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
  play: inEnglish(async ({ canvas, userEvent, args }) => {
    await expect(canvas.getByRole('tab', { selected: true })).toHaveTextContent('Controls');
    await userEvent.click(canvas.getByRole('tab', { name: 'Actions' }));
    await expect(args.onSelect).toHaveBeenCalledWith('actions');
  }),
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
  play: inEnglish(async ({ canvas, userEvent }) => {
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
  }),
};

function OwnTabs() {
  const [view, setView] = useState('errors');
  return (
    <TabList aria-label="Results">
      <Tab selected={view === 'errors'} onClick={() => setView('errors')}>
        Errors <Badge tone="danger">2</Badge>
      </Tab>
      <Tab selected={view === 'passes'} onClick={() => setView('passes')} title="All that passed">
        Passes <Badge>31</Badge>
      </Tab>
    </TabList>
  );
}
/** `Tabs` の引数で足りないときは、`TabList` と `Tab` で組む。 */
export const Own: StoryObj<TabsProps> = {
  render: () => <OwnTabs />,
  play: inEnglish(async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('tab', { name: /Errors/u }));
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() =>
      expect(canvas.getByRole('tab', { name: /Passes/u, selected: true })).toHaveFocus(),
    );
  }),
};
