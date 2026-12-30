import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn, userEvent, within } from '@soroe/soroe/test';

import { Stepper } from './Stepper';

/** Preact components render through `preact`'s own `render`, so hooks keep their state across arg changes. */
const meta = {
  tags: ['autodocs'],
  title: 'preact/Stepper',
  component: Stepper,
  args: { label: 'Guests', min: 0, max: 5, onChange: fn() },
  argTypes: { step: { control: { type: 'range', min: 1, max: 3 } } },
  parameters: { layout: 'centered' },
} satisfies Meta<typeof Stepper>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const StartsAtMax: Story = { args: { defaultValue: 5 } };
export const BigSteps: Story = { args: { step: 2, max: 10 } };

export const Form: Story = {
  render: (args) => (
    <fieldset style={{ display: 'grid', gap: '12px', border: 0 }}>
      <Stepper {...args} label="Adults" defaultValue={2} />
      <Stepper {...args} label="Children" />
    </fieldset>
  ),
};

export const ClickIncrements: Story = {
  play: async ({ canvasElement, step, args }) => {
    const canvas = within(canvasElement);
    await step('click +', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'increase' }));
    });
    await step('shows 1', async () => {
      await expect(await canvas.findByText('1')).toBeVisible();
      await expect(args.onChange).toHaveBeenCalledWith(1);
    });
  },
};
