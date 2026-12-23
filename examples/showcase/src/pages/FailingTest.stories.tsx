import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';

import { QuantityPicker } from '../components/QuantityPicker';

const meta = {
  title: 'Quality/Failing test',
  component: QuantityPicker,
  // It fails on purpose, so `soroe test` leaves it out
  tags: ['!test', '!autodocs'],
  args: { value: 2 },
  globals: { locale: 'en' },
  parameters: {
    tryThis: {
      feature: 'When a test fails',
      steps: [
        'Open Interactions: the failed check shows the expected and the received value.',
        'Step back to just before it and look at the canvas.',
        'The picker shows 2, because nobody keeps the new number. That is the mistake.',
      ],
      docs: 'writing-tests/interaction-testing',
    },
  },
} satisfies Meta<typeof QuantityPicker>;

export default meta;

export const ForgetsTheNumber: StoryObj<typeof meta> = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'One more' }));
    await expect(canvas.getByRole('status')).toHaveTextContent('3');
  },
};
