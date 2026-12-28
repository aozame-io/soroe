import type { Meta, StoryObj } from '@soroe/soroe';

import { weeklyDone } from '../lib/projects';
import { ProgressChart } from './ProgressChart';

const meta = {
  title: 'Components/ProgressChart',
  component: ProgressChart,
  args: { done: weeklyDone, weeks: 12, kind: 'bars', showAverage: true },
  argTypes: {
    weeks: { control: { type: 'range', min: 4, max: 24, step: 1 } },
    color: { control: 'color' },
  },
  parameters: {
    tryThis: {
      feature: 'Live props',
      steps: [
        'Controls: drag weeks and switch kind. The chart redraws without a reload.',
        'Theme: without a color of its own, the chart takes the brand color.',
        'Vision simulator in the toolbar: see it as people with color blindness do.',
      ],
      docs: 'writing-stories/args',
    },
  },
} satisfies Meta<typeof ProgressChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Bars: Story = {};
export const Line: Story = { args: { kind: 'line', weeks: 24 } };
/** A loader fetches the numbers before the story renders. */
export const FromLoader: Story = {
  loaders: [async () => ({ done: await Promise.resolve(weeklyDone.toReversed()) })],
  render: (args, { loaded }) => {
    const given: unknown = loaded?.['done'];
    return <ProgressChart {...args} done={Array.isArray(given) ? given.map(Number) : []} />;
  },
};
