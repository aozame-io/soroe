import { definePreview, type Meta, type StoryObj } from '@soroe/soroe';
import { fn } from '@soroe/soroe/test';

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

// --- Nothing gives `label`, which the component requires
const bare = { component: Stepper } satisfies Meta<typeof Stepper>;
export const Given: StoryObj<typeof bare> = { args: { label: 'x' } };
// @ts-expect-error -- no `label`
export const Forgotten: StoryObj<typeof bare> = {};

const factory = definePreview({}).meta({ component: Stepper });
export const Factory = factory.story({ args: { label: 'x' } });
// @ts-expect-error -- no `label`
export const ForgottenFactory = factory.story();
