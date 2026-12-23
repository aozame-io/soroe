import type { Meta, StoryObj } from '@soroe/soroe';

import { PromoBanner } from './PromoBanner';

const meta = {
  title: 'Components/PromoBanner',
  component: PromoBanner,
  args: {
    title: 'Winter roast is here',
    discount: 25,
    backgroundColor: '#23262f',
    align: 'start',
    audience: ['Members', 'New customers'],
    showDeadline: true,
    endsAt: new Date('2027-01-31T00:00:00Z'),
    action: { label: 'Shop the roast', href: '#shop' },
  },
  argTypes: {
    title: { table: { category: 'Content' } },
    discount: {
      control: { type: 'range', min: 0, max: 70, step: 5 },
      table: { category: 'Content' },
    },
    action: { table: { category: 'Content' } },
    audience: {
      control: 'inline-check',
      options: ['Members', 'New customers', 'Wholesale'],
      table: { category: 'Content' },
    },
    backgroundColor: { control: 'color', table: { category: 'Look' } },
    align: {
      control: { type: 'inline-radio', labels: { start: 'Left', center: 'Center' } },
      options: ['start', 'center'],
      table: { category: 'Look' },
    },
    showDeadline: { table: { category: 'Deadline' } },
    endsAt: { control: 'date', if: { arg: 'showDeadline' }, table: { category: 'Deadline' } },
  },
  parameters: {
    tools: ['zoom', 'link', 'remount'],
    tryThis: {
      feature: 'Every kind of control',
      steps: [
        'Drag the discount, pick a color, check another audience, change the date.',
        'Turn showDeadline off: the date control goes away with it.',
        'Copy the link from the toolbar: your values are in it, so a colleague sees the same banner.',
      ],
      docs: 'essentials/controls',
    },
  },
} satisfies Meta<typeof PromoBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
export const Centered: Story = {
  args: {
    align: 'center',
    title: 'Free shipping week',
    discount: 10,
    backgroundColor: '#4646b8',
    audience: ['Wholesale'],
    showDeadline: false,
  },
};
/** The `experimental` tag keeps it out of the sidebar until the filter asks for it. */
export const SplitTest: Story = {
  tags: ['experimental'],
  args: { title: 'Two bags, one price', discount: 50, backgroundColor: '#1f7a4d' },
};
/** Fixed on the phone viewport, whatever the toolbar says. */
export const OnPhone: Story = {
  globals: { viewport: { value: 'phone', isRotated: false } },
  parameters: { layout: 'padded' },
};
