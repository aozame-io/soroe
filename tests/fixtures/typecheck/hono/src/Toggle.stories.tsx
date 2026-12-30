import { definePreview, type Meta, type StoryObj } from '@soroe/soroe';
import { fn } from '@soroe/soroe/test';

import { Toggle } from './Toggle';

const meta = {
  component: Toggle,
  args: { label: 'Notifications', onToggle: fn() },
} satisfies Meta<typeof Toggle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Off: Story = {};
export const On: Story = { args: { defaultOn: true } };

// @ts-expect-error -- `defaultOn` is a boolean
export const Wrong: Story = { args: { defaultOn: 'yes' } };

// --- Nothing gives `label`, which the component requires
const bare = { component: Toggle } satisfies Meta<typeof Toggle>;
export const Given: StoryObj<typeof bare> = { args: { label: 'x' } };
// @ts-expect-error -- no `label`
export const Forgotten: StoryObj<typeof bare> = {};

const factory = definePreview({}).meta({ component: Toggle });
export const Factory = factory.story({ args: { label: 'x' } });
// @ts-expect-error -- no `label`
export const ForgottenFactory = factory.story();
