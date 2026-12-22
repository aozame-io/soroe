/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { Progress, Spinner, Stack, type ProgressProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * 待っている間に出します。どこまで進んだか分かるなら `Progress`、分からないなら `Spinner`。
 *
 * すぐ横に「読み込み中」などの文字があるときは、`Spinner` の `label` を省きます。
 */
const meta: Meta<ProgressProps> = {
  title: '部品/Progress',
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
