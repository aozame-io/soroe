/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { Meter, Skeleton, Spinner, Stack, type MeterProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * How much there is now of something that has an end, such as free space or calls used.
 *
 * - For the progress of a task use `Progress`. A `Meter` goes up and down for as long as it is
 *   there
 * - Color is never the only signal: write in `text` that it is too much
 */
const meta: Meta<MeterProps> = {
  title: 'Components/Meter',
  component: Meter,
  subcomponents: { Skeleton, Spinner },
  args: { label: 'Storage', value: 3, max: 5, text: '3 of 5 GB' },
  argTypes: {
    tone: { options: ['neutral', 'warning', 'danger'], control: 'inline-radio' },
  },
};
export default meta;

export const Default: StoryObj<MeterProps> = {
  play: inEnglish(async ({ canvas }) => {
    const meter = canvas.getByRole('meter', { name: 'Storage' });
    await expect(meter).toHaveAttribute('aria-valuenow', '3');
    await expect(meter).toHaveAttribute('aria-valuetext', '3 of 5 GB');
  }),
};
export const Full: StoryObj<MeterProps> = {
  args: { value: 5, text: '5 of 5 GB: full', tone: 'danger' },
};

/**
 * The shape before the content is there. Leave the words for screen readers to the `label` of a
 * `Spinner`.
 */
export const Loading: StoryObj<MeterProps> = {
  render: () => (
    <Stack>
      <Spinner label="Loading the text" />
      <Skeleton lines={3} />
    </Stack>
  ),
};

/** A circle for a face and a box for a picture, beside the lines of text. */
export const Shapes: StoryObj<MeterProps> = {
  render: () => (
    <Stack>
      <Stack row gap="m">
        <Skeleton shape="circle" width="40px" />
        <div style={{ flex: 1 }}>
          <Skeleton lines={2} />
        </div>
      </Stack>
      <Skeleton shape="box" height="96px" />
    </Stack>
  ),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll('[aria-hidden="true"]')).toHaveLength(3);
  },
};
