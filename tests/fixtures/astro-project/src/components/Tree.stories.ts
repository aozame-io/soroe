import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';

import Tree from './Tree.astro';

const meta = { component: Tree } satisfies Meta;
export default meta;

export const Nested: StoryObj = {
  args: {
    node: { name: 'a', children: [{ name: 'b', children: [{ name: 'c' }] }, { name: 'd' }] },
  },
  play: async ({ canvasElement: c }) => {
    await waitFor(() => expect(c.querySelectorAll('.node')).toHaveLength(4));
  },
};
