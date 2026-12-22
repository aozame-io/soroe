import type { Meta, StoryObj } from '@soroe/soroe';

import { SalesChart } from './SalesChart';

const sales = [
  42, 51, 48, 60, 57, 66, 71, 64, 78, 82, 75, 88, 93, 86, 97, 104, 99, 112, 108, 121, 117, 126, 134,
  129,
];

const meta = {
  title: 'Components/SalesChart',
  component: SalesChart,
  args: { sales, weeks: 12, kind: 'bars', showAverage: true },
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
} satisfies Meta<typeof SalesChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Bars: Story = {};
export const Line: Story = { args: { kind: 'line', weeks: 24, color: '#c2410c' } };
/** A loader fetches the numbers before the story renders. */
export const FromLoader: Story = {
  loaders: [async () => ({ sales: await Promise.resolve(sales.toReversed()) })],
  render: (args, { loaded }) => {
    const given: unknown = loaded?.['sales'];
    return <SalesChart {...args} sales={Array.isArray(given) ? given.map(Number) : []} />;
  },
};
