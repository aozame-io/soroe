import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';

import Snippet from './Snippet.astro';

export default { component: Snippet } satisfies Meta;

export const Default: StoryObj = {
  play: async ({ canvasElement: c }) => {
    await waitFor(() => expect(c.querySelector('pre')).toHaveTextContent('const a = 1;'));
    await expect(c.querySelector('pre')).toHaveAttribute('data-language', 'js');
  },
};
