/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, waitFor } from '@soroe/soroe/test';
import { Badge, Muted, Tab, TabList, TabPanel, Tabs, type TabsProps } from '@soroe/ui/preact';

import { useState } from '#jsx';

import { inEnglish } from './language';

/**
 * Switch what is shown in one place. One of them is always selected.
 *
 * - Put the content of the selected tab in a `TabPanel`, and give its `tabs` the `id` of the `Tabs`
 * - The Tab key goes to the selected tab only. Left and right arrows, Home and End choose another
 * - Without room, they scroll sideways
 */
const meta: Meta<TabsProps> = {
  title: 'Components/Tabs',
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
/** When the props of `Tabs` are not enough, build it from `TabList` and `Tab`. */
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

/** One that cannot be chosen now. The arrow keys pass it. */
export const Disabled: StoryObj<TabsProps> = {
  args: {
    items: [
      { id: 'controls', title: 'Controls' },
      { id: 'actions', title: 'Actions', disabled: true },
      { id: 'tests', title: 'Tests' },
    ],
  },
  play: inEnglish(async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('tab', { name: 'Actions' })).toBeDisabled();
    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getByRole('tab', { name: 'Tests' })).toHaveFocus();
  }),
};
