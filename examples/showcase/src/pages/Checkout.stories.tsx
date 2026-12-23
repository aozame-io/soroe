import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';

import { Checkout } from './Checkout';

const meta = {
  title: 'Pages/Checkout',
  component: Checkout,
  args: { onOrder: fn() },
  parameters: {
    tools: ['remount', 'rendering'],
    devtools: { disable: false },
    tryThis: {
      feature: 'Interaction tests',
      steps: [
        'Open Interactions: every click and check of the play function is listed, in steps.',
        'Step back and forward through them and watch the form change.',
        'Run it again with the rerun button. `soroe test` runs the same in CI.',
        'Turn off "Run when a story opens" in the panel: stories then wait until you press Run.',
        'Docs, above the stories: every screen the tests pass through, drawn as a flow.',
        'Rendering in the toolbar: ask for reduced motion, more contrast or print styles.',
        'The number at the right of the toolbar is the render time. A catalog turns it on in its settings.',
      ],
      docs: 'writing-tests/interaction-testing',
    },
  },
} satisfies Meta<typeof Checkout>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const WrongEmail: Story = {
  // The test looks for English words
  globals: { locale: 'en' },
  play: async ({ canvas, userEvent }) => {
    await userEvent.type(canvas.getByLabelText('Email'), 'ada');
    await userEvent.click(canvas.getByRole('button', { name: 'Continue' }));
    await expect(canvas.getByRole('alert')).toHaveTextContent('Enter an email address');
  },
};

export const FromCartToOrder: Story = {
  // The test looks for English words
  globals: { locale: 'en' },
  play: async ({ args, canvas, step, userEvent }) => {
    await step('Contact', async () => {
      await userEvent.type(canvas.getByLabelText('Email'), 'ada@example.com');
      await userEvent.click(canvas.getByRole('button', { name: 'Continue' }));
    });
    await step('Delivery', async () => {
      await userEvent.type(canvas.getByLabelText('Address'), '12 Harbor Street');
      await userEvent.click(canvas.getByRole('button', { name: 'Place order' }));
    });
    await step('The order is sent', async () => {
      await expect(args.onOrder).toHaveBeenCalledWith({
        email: 'ada@example.com',
        address: '12 Harbor Street',
      });
      await expect(canvas.getByRole('heading')).toHaveTextContent('Thank you!');
    });
  },
};
