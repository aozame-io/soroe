import { fn, type Meta, type StoryObj } from '@soroe/soroe';

import { Stepper } from './Stepper';

const meta = {
  component: Stepper,
  args: { label: 'Guests', onChange: fn() },
} satisfies Meta<typeof Stepper>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Framed: Story = {
  render: (args) => (
    <section>
      <Stepper {...args} />
    </section>
  ),
};

// @ts-expect-error -- `max` is a number
export const Wrong: Story = { args: { max: 'many' } };
