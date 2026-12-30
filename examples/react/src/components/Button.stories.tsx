import type { Meta, StoryObj } from '@soroe/soroe';
import { linkTo } from '@soroe/soroe/addons/links';
import { fn } from '@soroe/soroe/test';

import { Button } from './Button';

/**
 * Buttons trigger an action. Use **one** `primary` button per view.
 *
 * - `secondary` for neutral actions
 * - `danger` for destructive ones
 */
const meta = {
  title: 'Components/Button',
  component: Button,
  tags: ['autodocs'],
  args: { label: 'Button', onClick: fn() },
  argTypes: {
    variant: {
      options: ['primary', 'secondary', 'danger', 'ghost'],
      control: 'select',
      description: 'Visual style',
    },
    size: {
      options: ['small', 'medium', 'large'],
      description: 'How large should the button be? (hidden for `ghost`)',
      if: { arg: 'variant', neq: 'ghost' },
    },
    icon: {
      description: 'Icon before the label (option keys are mapped to elements)',
      options: ['none', 'star', 'heart'],
      mapping: {
        none: undefined,
        star: <span aria-hidden>★</span>,
        heart: <span aria-hidden>♥</span>,
      },
      control: 'select',
    },
    label: { description: 'Button contents' },
    disabled: { control: 'boolean' },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: { variant: 'primary' },
  parameters: {
    // Design addon: shown in the "Design" panel next to the story.
    design: { type: 'image', name: 'Spec', url: './button-spec.svg' },
  },
};

export const Secondary: Story = {
  args: { variant: 'secondary' },
};

/** Destructive actions, e.g. deleting data. Ask for confirmation first. */
export const Danger: Story = {
  args: { variant: 'danger', label: 'Delete' },
};

export const Large: Story = {
  args: { size: 'large', label: 'Large button' },
};

export const WithIcon: Story = {
  name: 'With icon',
  args: { icon: 'star', label: 'Starred' },
};

export const AllVariants: Story = {
  parameters: { docs: { description: { story: 'Every variant side by side.' } } },
  render: (args) => (
    <div style={{ display: 'flex', gap: 8 }}>
      <Button {...args} variant="primary" />
      <Button {...args} variant="secondary" />
      <Button {...args} variant="danger" />
      <Button {...args} variant="ghost" />
    </div>
  ),
};

/** Pseudo-states addon: forces `:hover` / `:focus-visible` without a pointer. */
export const States: Story = {
  parameters: { pseudo: { hover: ['#hovered button'], focusVisible: ['#focused button'] } },
  render: (args) => (
    <div style={{ display: 'flex', gap: 8 }}>
      <Button {...args} label="Default" />
      <span id="hovered">
        <Button {...args} label="Hover" />
      </span>
      <span id="focused">
        <Button {...args} label="Focus visible" />
      </span>
    </div>
  ),
};

/** Links addon: clicking opens the Secondary story. */
export const LinkToSecondary: Story = {
  name: 'Link to Secondary',
  args: { label: 'Go to Secondary', onClick: linkTo('Components/Button', 'Secondary') },
};

/** `globals` fix the toolbar for this story: it always renders on the dark theme. */
export const OnDark: Story = {
  name: 'On dark',
  globals: { theme: 'dark', backgrounds: { value: 'dark' } },
};
