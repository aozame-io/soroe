import type { Meta, StoryObj } from '@soroe/soroe';
import { fn } from '@soroe/soroe/test';

import { modalButtons } from '../../../shared/plays';
import { Modal } from './Modal';

const meta = {
  title: 'Components/Modal',
  component: Modal,
  parameters: { layout: 'fullscreen' },
  args: {
    title: 'Publish product?',
    body: 'It will be visible in your store right away.',
    confirmLabel: 'Publish',
    onConfirm: fn(),
    onClose: fn(),
  },
} satisfies Meta<typeof Modal>;
export default meta;
type Story = StoryObj<typeof meta>;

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
