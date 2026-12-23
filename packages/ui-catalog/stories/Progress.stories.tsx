/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { Progress, ProgressCircle, Spinner, Stack, type ProgressProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * For waiting: `Progress` when it is known how far it is, `Spinner` when it is not.
 *
 * `ProgressCircle` is the same as a ring, for a card or a row where a bar has no room.
 *
 * With text such as "Loading" right beside it, leave out the `label` of the `Spinner`.
 */
const meta: Meta<ProgressProps> = {
  title: 'Components/Progress',
  component: Progress,
  subcomponents: { ProgressCircle, Spinner },
  args: { label: 'Tests', value: 12, max: 30 },
};
export default meta;

export const Default: StoryObj<ProgressProps> = {
  play: inEnglish(async ({ canvas }) => {
    await expect(canvas.getByRole('progressbar', { name: 'Tests' })).toHaveValue(12);
  }),
};
/** With `text`, the label and the value in words show over the bar. */
export const Labelled: StoryObj<ProgressProps> = {
  args: { label: 'Uploading pictures', text: '12 of 30' },
  play: inEnglish(async ({ canvas }) => {
    const bar = canvas.getByRole('progressbar', { name: 'Uploading pictures' });
    await expect(bar).toHaveAttribute('aria-valuetext', '12 of 30');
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
/** A small one beside text, and a large one with the value in its middle. */
export const Circle: StoryObj<ProgressProps> = {
  render: ({ label, value, max }) => (
    <Stack row gap="xl">
      <ProgressCircle label={label} value={value} max={max} />
      <ProgressCircle label={label} value={value} max={max} size="l">
        {Math.round((value / max) * 100)}%
      </ProgressCircle>
    </Stack>
  ),
  play: inEnglish(async ({ canvas }) => {
    const [small] = canvas.getAllByRole('progressbar', { name: 'Tests' });
    await expect(small).toHaveAttribute('aria-valuenow', '12');
  }),
};
