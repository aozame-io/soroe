import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, fn } from '@soroe/soroe/test';

import { projects } from '../lib/projects';
import { openPage } from './links';
import { Projects } from './Projects';

const meta = {
  title: 'Pages/Projects',
  component: Projects,
  tags: ['status:ready'],
  args: { projects, onPin: fn(), onOpen: openPage },
  parameters: {
    layout: 'fullscreen',
    tryThis: {
      feature: 'Themes, languages and screen sizes',
      steps: [
        'Theme menu: Indigo, Forest or Sunset.',
        'Sun / moon button: the catalog and the page turn dark together.',
        'Locale menu: Japanese, Chinese, or Arabic, which also turns the page right to left.',
        'Viewport menu: look at it on a phone, or choose Custom size and drag the edges.',
      ],
      docs: 'essentials/themes',
    },
  },
} satisfies Meta<typeof Projects>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Japanese: Story = { globals: { locale: 'ja' } };
export const ArabicRightToLeft: Story = { globals: { locale: 'ar' } };
export const Phone: Story = {
  globals: { viewport: { value: 'phone', isRotated: false } },
  parameters: {
    tryThis: {
      feature: 'In a device, from any side',
      steps: [
        'Device button above the canvas: puts the page in a phone.',
        'With the frame on, turn the device by dragging, or pick an angle. The page keeps working.',
        'Open Default to choose real devices, from phones to monitors, in the Viewport menu.',
      ],
      docs: 'essentials/viewport',
    },
  },
};
export const FilterAndPin: Story = {
  // The test looks for English words
  globals: { locale: 'en' },
  play: async ({ args, canvas, step, userEvent }) => {
    await step('Show the launched projects only', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Launched' }));
      await expect(canvas.getAllByRole('article')).toHaveLength(1);
    });
    await step('Pin one', async () => {
      await userEvent.click(canvas.getByRole('button', { name: 'Pin' }));
      await expect(args.onPin).toHaveBeenCalledWith('onboarding');
      await expect(canvas.getByRole('status')).toHaveTextContent('Pinned (1)');
    });
  },
};
