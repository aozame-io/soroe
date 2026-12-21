import type { Meta, StoryObj } from '@soroe/soroe';
import { fn } from '@soroe/soroe/test';
import { html } from 'lit';

import { modalButtons } from '../../../shared/plays';
import './Modal';

type Args = {
  title: string;
  body: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
  onClose: () => void;
};

const meta = {
  title: 'Components/Modal',
  component: 'ui-modal',
  parameters: { layout: 'fullscreen' },
  args: {
    title: 'Publish product?',
    body: 'It will be visible in your store right away.',
    confirmLabel: 'Publish',
    onConfirm: fn(),
    onClose: fn(),
  },
  render: (a) =>
    html`<ui-modal
      title=${a.title}
      body=${a.body}
      confirmLabel=${a.confirmLabel}
      ?destructive=${a.destructive ?? false}
      @ui-confirm=${() => a.onConfirm()}
      @ui-close=${() => a.onClose()}
    ></ui-modal>`,
} satisfies Meta<Args>;
export default meta;
type Story = StoryObj<Args>;

export const Default: Story = {};
export const Destructive: Story = {
  args: {
    title: 'Delete 3 orders?',
    body: 'This cannot be undone.',
    confirmLabel: 'Delete',
    destructive: true,
  },
};
export const ButtonsCallHandlers: Story = { play: modalButtons };
