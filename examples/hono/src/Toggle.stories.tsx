import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, userEvent, waitFor, within } from '@soroe/soroe/test';

import { Toggle } from './Toggle';

const meta = {
  tags: ['autodocs'],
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
    const button = within(canvasElement).getByRole('switch');
    await step('click', async () => {
      await userEvent.click(button);
    });
    await step('is on', async () => {
      await waitFor(() => expect(button).toBeChecked());
    });
  },
};
