import type { Meta, StoryObj } from 'soroe';
import { fn } from 'soroe/test';

import { tabs } from '../../../shared/data';
import { tabsSwitch } from '../../../shared/plays';
import Tabs from './Tabs.svelte';

const meta = {
  title: 'Components/Tabs',
  component: Tabs,
  args: { tabs, onChange: fn() },
} satisfies Meta;
export default meta;
type Story = StoryObj;

export const Default: Story = {};
export const StartsOnSettings: Story = { args: { initial: 'settings' } };
export const ClickSwitchesPanel: Story = { play: tabsSwitch };
