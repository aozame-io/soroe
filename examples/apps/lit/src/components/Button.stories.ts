import type { Meta, StoryObj } from '@soroe/soroe';
import { fn } from '@soroe/soroe/test';
import { html } from 'lit';

import { buttonClicks } from '../../../shared/plays';
import './Button';

type Args = {
  label: string;
  variant: 'primary' | 'secondary' | 'danger';
  size: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  loading?: boolean;
  onClick: () => void;
};

const meta = {
  title: 'Components/Button',
  component: 'ui-button',
  args: { label: 'Save changes', variant: 'primary', size: 'md', onClick: fn() },
  argTypes: {
    variant: { control: 'inline-radio', options: ['primary', 'secondary', 'danger'] },
    size: { control: 'select', options: ['sm', 'md', 'lg'] },
  },
  render: (a) =>
    html`<ui-button
      label=${a.label}
      variant=${a.variant}
      size=${a.size}
      ?disabled=${a.disabled ?? false}
      ?loading=${a.loading ?? false}
      @click=${() => a.onClick()}
    ></ui-button>`,
} satisfies Meta<Args>;
export default meta;
type Story = StoryObj<Args>;

export const Primary: Story = {};
export const Secondary: Story = { args: { variant: 'secondary', label: 'Cancel' } };
export const Danger: Story = { args: { variant: 'danger', label: 'Delete store' } };
export const Small: Story = { args: { size: 'sm' } };
export const Large: Story = { args: { size: 'lg' } };
export const Loading: Story = { args: { loading: true, label: 'Saving…' } };
export const Disabled: Story = { args: { disabled: true } };
export const ClickCallsHandler: Story = { play: buttonClicks };
