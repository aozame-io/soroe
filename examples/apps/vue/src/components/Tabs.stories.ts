import type { Meta, StoryObj } from '@soroe/soroe';
import { fn } from '@soroe/soroe/test';

import { tabs } from '../../../shared/data';
import { tabsSwitch } from '../../../shared/plays';
import Tabs from './Tabs.vue';

const meta = {
  title: 'Components/Tabs',
  component: Tabs,
  args: { tabs, onChange: fn() },
} satisfies Meta<typeof Tabs>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const StartsOnSettings: Story = { args: { initial: 'settings' } };
export const ClickSwitchesPanel: Story = { play: tabsSwitch };
