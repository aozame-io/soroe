/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { Meter, Skeleton, Spinner, Stack, type MeterProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * 終わりのある量が、いまどれだけかを見せます。空き容量や、使った回数など。
 *
 * - 作業の進み具合は `Progress`。`Meter` は、増えたり減ったりしながら続くもの
 * - 色だけに意味を持たせない。多すぎることは `text` にも書く
 */
const meta: Meta<MeterProps> = {
  title: '部品/Meter',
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

/** 読み込む前の形です。読み上げは `Spinner` の `label` に任せます。 */
export const Loading: StoryObj<MeterProps> = {
  render: () => (
    <Stack>
      <Spinner label="Loading the text" />
      <Skeleton lines={3} />
    </Stack>
  ),
};
