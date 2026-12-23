import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, waitFor } from '@soroe/soroe/test';

import Hero from './Hero.astro';

const meta = { component: Hero } satisfies Meta;
export default meta;

export const Default: StoryObj = {
  play: async ({ canvasElement: c }) => {
    await waitFor(() => expect(c.querySelector('.site')).toHaveTextContent('Rich Site'));
    await expect(c.querySelector('img')).toHaveAttribute('src', '/logo.svg');
    await expect(c.querySelector('.n')).toHaveTextContent('3');
    await expect(c.querySelector('.build')).toHaveTextContent('b42');
    await expect(getComputedStyle(c.querySelector('.site') as Element).color).toBe(
      'rgb(10, 20, 30)',
    );
    await expect(getComputedStyle(c.querySelector('.hero') as Element).fontSize).toBe('22px');
    await expect(getComputedStyle(c.querySelector('.hero') as Element).padding).toBe('16px');
  },
};
