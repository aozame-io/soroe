import type { Meta, StoryObj } from '@soroe/soroe';

import { weeklySales } from '../lib/shop';
import { SalesChart } from './SalesChart';

const meta = {
  title: 'Components/SalesChart',
  component: SalesChart,
  args: { sales: weeklySales, weeks: 12, kind: 'bars', showAverage: true },
  argTypes: {
    weeks: { control: { type: 'range', min: 4, max: 24, step: 1 } },
    color: { control: 'color' },
  },
  parameters: {
    tools: ['themes', 'vision'],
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
} satisfies Meta<typeof SalesChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Bars: Story = {};
export const Line: Story = { args: { kind: 'line', weeks: 24 } };
/** A loader fetches the numbers before the story renders. */
export const FromLoader: Story = {
  loaders: [async () => ({ sales: await Promise.resolve(weeklySales.toReversed()) })],
  render: (args, { loaded }) => {
    const given: unknown = loaded?.['sales'];
    return <SalesChart {...args} sales={Array.isArray(given) ? given.map(Number) : []} />;
  },
};
