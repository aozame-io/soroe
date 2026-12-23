/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { Progress, Spinner, Stack, type ProgressProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * For waiting: `Progress` when it is known how far it is, `Spinner` when it is not.
 *
 * With text such as "Loading" right beside it, leave out the `label` of the `Spinner`.
 */
const meta: Meta<ProgressProps> = {
  title: 'Components/Progress',
  component: Progress,
  args: { label: 'Tests', value: 12, max: 30 },
};
export default meta;

export const Default: StoryObj<ProgressProps> = {
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('progressbar', { name: 'Tests' })).toHaveValue(12);
  }),
};
export const Unknown: StoryObj<ProgressProps> = { render: () => <Spinner label="Loading" /> };
export const WithText: StoryObj<ProgressProps> = {
  render: () => (
    <Stack row gap="m">
      <Spinner />
      Loading…
    </Stack>
  ),
};
