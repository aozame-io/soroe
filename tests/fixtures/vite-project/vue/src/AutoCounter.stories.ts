import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';

import AutoCounter from '@/components/AutoCounter.vue';

const meta = { component: AutoCounter } satisfies Meta<typeof AutoCounter>;
export default meta;

/** `ref`, `computed` and the component `AutoLabel` are auto-imported. A glob leaves its own file out. */
export const Default: StoryObj<typeof meta> = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button'));
    await expect(canvas.getByText('n 2 4')).toBeInTheDocument();
    await expect(canvas.getByText('label auto')).toBeInTheDocument();
    await expect(canvas.getByText('/src/components/AutoLabel.vue')).toBeInTheDocument();
    await expect(canvas.getByAltText<HTMLImageElement>('dot').src).toContain('svg');
  },
};

export const Styles: StoryObj<typeof meta> = {
  tags: ['browser-only'],
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByTestId('counter')).color).toBe('rgb(4, 5, 6)');
  },
};
