/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { expect } from '@soroe/soroe/test';
import { Disclosure, Link, type DisclosureProps } from '@soroe/ui/preact';

import { inEnglish } from './language';

/**
 * - `Link`: a link in a sentence or a list. To make it look like a button, use `ButtonLink`
 * - `Disclosure`: details for those who want them. Nothing that people need goes in here
 */
const meta: Meta<DisclosureProps> = {
  title: 'Components/Text',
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
