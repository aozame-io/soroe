import type { Meta, StoryObj } from '@soroe/soroe';
import { fn } from '@soroe/soroe/test';

import { Button } from './Button';

/** Tailwind のユーティリティだけで作ったボタン。 */
const meta = {
  title: 'Components/Button',
  component: Button,
  tags: ['autodocs'],
  args: { label: 'Button', onClick: fn() },
  argTypes: {
    variant: { options: ['primary', 'secondary', 'ghost'], control: 'select' },
    size: { options: ['sm', 'md', 'lg'], control: 'radio' },
    disabled: { control: 'boolean' },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { variant: 'primary' } };

export const Secondary: Story = { args: { variant: 'secondary' } };

export const Ghost: Story = { args: { variant: 'ghost' } };

export const Large: Story = { args: { size: 'lg', label: 'Large button' } };

/** `dark:` のクラスは `data-theme="dark"` の中で効く（ツールバーの Theme でも切り替わる）。 */
export const Dark: Story = {
  args: { variant: 'secondary' },
  decorators: [
    (Story) => (
      <div data-theme="dark" className="rounded-lg bg-slate-900 p-6">
        <Story />
      </div>
    ),
  ],
};
