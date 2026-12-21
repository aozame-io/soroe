import type { Meta, StoryObj } from 'web-catalog';

type Args = { name: string };

const meta: Meta<Args> = {
  title: 'HMR/Greeting',
  args: { name: 'world' },
  render: ({ name }) => `<p class="greeting">Hello, ${name}!</p>`,
};
export default meta;

export const Default: StoryObj<Args> = {};
