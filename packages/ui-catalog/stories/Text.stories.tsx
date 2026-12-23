/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { Disclosure, Link, type DisclosureProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * - `Link`: 文や一覧の中のリンク。ボタンのように見せるなら `ButtonLink`
 * - `Disclosure`: 読みたい人だけが開く詳しい話。無いと困ることは入れない
 */
const meta: Meta<DisclosureProps> = {
  title: '部品/Text',
  component: Disclosure,
  subcomponents: { Link },
  args: { title: 'Details', open: false, children: 'It ran on Chrome 141.' },
};
export default meta;

export const Details: StoryObj<DisclosureProps> = {
  play: inEnglish(async ({ canvas, userEvent }) => {
    await expect(canvas.getByText('It ran on Chrome 141.')).not.toBeVisible();
    await userEvent.click(canvas.getByText('Details'));
    await expect(canvas.getByText('It ran on Chrome 141.')).toBeVisible();
  }),
};
export const InAText: StoryObj<DisclosureProps> = {
  render: () => (
    <span>
      See the <Link href="https://aozame-io.github.io/soroe/">documentation</Link> first.
    </span>
  ),
};
