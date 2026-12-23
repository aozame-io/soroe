import type { Meta, StoryObj } from '@soroe/soroe';

import { StatCard } from './StatCard';

const meta = {
  title: 'Components/StatCard',
  component: StatCard,
  args: { label: 'Revenue', value: '$2,418.00' },
  parameters: {
    tools: ['zoom', 'link', 'notes'],
    tryThis: {
      feature: 'Notes for a design review',
      steps: [
        'Press N and click the figure, then write what should change.',
        'Open another story and add a second note: the Notes panel lists them all.',
        'Copy as Markdown: paste the notes into a pull request, an issue or a chat with an AI agent.',
        'The notes stay in your browser. Nobody else sees them.',
      ],
      docs: 'addons/bundled/pin-notes',
    },
  },
} satisfies Meta<typeof StatCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Up: Story = { args: { change: 12 } };
export const Down: Story = { args: { change: -4 } };
export const WithoutChange: Story = { args: { label: 'Coffees', value: '4' } };
