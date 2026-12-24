/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { MemberCard, type MemberCardProps } from '@soroe/ui/preact';

import { MemberCode } from './cards/codes';
import { FACE } from './pictures';

/**
 * The card of a member, a student or an employee.
 *
 * - What a scanner reads goes on the back with `code`: on white in the dark too, and without light over it
 * - Give `code` a `QrCode` or a `Barcode`, or a picture of your own
 * - `appears` lets it come in with a turn, right after somebody joined
 */
const meta: Meta<MemberCardProps> = {
  title: 'Components/MemberCard',
  component: MemberCard,
  args: {
    organization: 'Harbor Climbing',
    holder: 'Mika Sato',
    photo: FACE,
    number: '2048-1177',
    rank: 'Gold',
    details: [{ label: 'Since', value: '2021' }],
    finish: 'holo',
    color: '#0b4a4f',
    code: <MemberCode />,
    children: 'Hold the code to the reader at the door.',
  },
};
export default meta;
type Story = StoryObj<MemberCardProps>;

export const Default: Story = {};
export const Back: Story = { args: { defaultSide: 'back' } };
export const Plain: Story = {
  args: { photo: undefined, rank: undefined, details: [], color: undefined, finish: 'gloss' },
};
