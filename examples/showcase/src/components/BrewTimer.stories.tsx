import type { Meta, StoryObj } from '@soroe/soroe';

import { BrewTimer } from './BrewTimer';

const meta = {
  title: 'Components/BrewTimer',
  component: BrewTimer,
  parameters: {
    tools: ['rendering'],
    devtools: { disable: false },
    tryThis: {
      feature: 'Slow motion, media features and the console',
      steps: [
        'Rendering in the toolbar: play the animation at a tenth of its speed.',
        'Rendering again: with reduced motion the ring stands still, with more contrast it gets darker.',
        'Print styles: the button is not on paper.',
        'Rendering once more: set Browser zoom to 200% and pick a larger Text size, as people do on their own devices.',
        'Press the button, then open Console: the messages of the story, without the browser tools.',
      ],
      docs: 'addons/bundled/devtools',
    },
  },
} satisfies Meta<typeof BrewTimer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Brewing: Story = { args: { running: true } };
export const Ready: Story = {};
/** The story fixes the setting itself. */
export const ReducedMotion: Story = {
  args: { running: true },
  globals: { rendering: { reducedMotion: 'reduce' } },
};
