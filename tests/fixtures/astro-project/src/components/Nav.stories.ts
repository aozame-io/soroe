import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';

import Nav from './Nav.astro';

export default { component: Nav } satisfies Meta;

export const Default: StoryObj = {
  play: async ({ canvasElement: c }) => {
    await waitFor(() => expect(c.querySelector('.ja')).toHaveAttribute('href', '/ja/about/'));
    await expect(c.querySelector('.nav')).toHaveAttribute('data-astro-transition-scope');
    await expect(c.querySelector('meta[name="astro-view-transitions-enabled"]')).not.toBeNull();
  },
};
