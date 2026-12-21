import type { Meta, StoryObj } from '@soroe/soroe';

import { Button } from './Button';
import { Card } from './Card';

const meta = {
  title: 'Components/Card',
  component: Card,
  tags: ['autodocs'],
  args: {
    title: 'Tailwind CSS v4',
    description: 'ストーリーの中のクラスも、dev ではその場で CSS になる。',
  },
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Basic: Story = {};

export const WithActions: Story = {
  args: {
    footer: (
      <>
        <Button label="Save" size="sm" />
        <Button label="Cancel" size="sm" variant="ghost" />
      </>
    ),
  },
};
