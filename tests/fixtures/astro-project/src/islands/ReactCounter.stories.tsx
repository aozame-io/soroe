import type { Meta, StoryObj } from '@soroe/soroe';
import { expect, userEvent, within } from '@soroe/soroe/test';

import { ReactCounter } from './ReactCounter';

const meta = { component: ReactCounter } satisfies Meta<typeof ReactCounter>;
export default meta;

export const Clicks: StoryObj<typeof meta> = {
  args: { start: 2 },
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole('button');
    await userEvent.click(button);
    await expect(button).toHaveTextContent('react 3');
  },
};
