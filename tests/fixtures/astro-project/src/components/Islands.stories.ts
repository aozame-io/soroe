import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';

import Islands from './Islands.astro';

const meta = { component: Islands } satisfies Meta;
export default meta;

export const Three: StoryObj = {
  args: { start: 5 },
  play: async ({ canvasElement: c }) => {
    await waitFor(() => expect(c.querySelector('.react-counter')).toHaveTextContent('react 5'));
    await expect(c.querySelector('.vue-counter')).toHaveTextContent('vue 6');
    await expect(c.querySelector('.svelte-counter')).toHaveTextContent('svelte 7');
  },
};
