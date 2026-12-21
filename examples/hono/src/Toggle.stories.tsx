import type { Meta, StoryObj } from 'web-catalog';
import { fn } from 'web-catalog';

import { Toggle } from './Toggle';

const meta = {
  title: 'hono/Toggle',
  component: Toggle,
  args: { label: 'Notifications', onToggle: fn() },
  argTypes: { accent: { control: 'color' } },
  parameters: { layout: 'centered' },
} satisfies Meta<typeof Toggle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Off: Story = {};
export const On: Story = { args: { defaultOn: true } };
export const CustomAccent: Story = { args: { defaultOn: true, accent: '#5b5bd6' } };

export const Group: Story = {
  render: (args) => (
    <div style={{ display: 'grid', gap: '8px' }}>
      <Toggle {...args} label="Wi-Fi" defaultOn />
      <Toggle {...args} label="Bluetooth" />
      <Toggle {...args} label="Airplane mode" />
    </div>
  ),
};

export const ClickToggles: Story = {
  play: async ({ canvasElement, step }) => {
    const button = canvasElement.querySelector('button');
    if (button === null) throw new Error('button not found');
    await step('click', async () => {
      button.click();
      await new Promise((r) => setTimeout(r, 20));
    });
    await step('is on', () => {
      if (button.getAttribute('aria-checked') !== 'true')
        throw new Error('expected aria-checked=true');
    });
  },
};
