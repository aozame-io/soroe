import type { Meta, StoryObj } from '@soroe/soroe';

import { Greeting } from './Greeting';

type Args = { name: string };

const meta: Meta<Args> = {
  title: 'HMR/Greeting',
  component: Greeting,
  args: { name: 'world' },
};
export default meta;

export const Default: StoryObj<Args> = {};
