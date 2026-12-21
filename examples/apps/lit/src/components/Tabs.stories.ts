import type { Meta, StoryObj } from '@soroe/soroe';
import { fn } from '@soroe/soroe/test';
import { html } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';

import { tabs } from '../../../shared/data';
import { tabsSwitch } from '../../../shared/plays';
import './Tabs';

type Args = { tabs: typeof tabs; initial?: string; onChange: (id: string) => void };

const meta = {
  title: 'Components/Tabs',
  component: 'ui-tabs',
  args: { tabs, onChange: fn() },
  render: (a) =>
    html`<ui-tabs
      .tabs=${a.tabs}
      initial=${ifDefined(a.initial)}
      @ui-change=${(e: CustomEvent<string>) => a.onChange(e.detail)}
    ></ui-tabs>`,
} satisfies Meta<Args>;
export default meta;
type Story = StoryObj<Args>;

export const Default: Story = {};
export const StartsOnSettings: Story = { args: { initial: 'settings' } };
export const ClickSwitchesPanel: Story = { play: tabsSwitch };
