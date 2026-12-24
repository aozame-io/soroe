/** @jsxImportSource #jsx */
import type { Meta, StoryObj } from '@soroe/soroe';
import { Ticket, type TicketProps } from '@soroe/ui/preact';

import { TicketCode } from './cards/codes';
import { NIGHT } from './pictures';

/**
 * A ticket for an event, a train or a flight, with a stub that is torn off at the gate.
 *
 * - The code lies on white in the dark too, and no light moves over it, so a scanner reads it at any angle a hand holds it
 * - `used` tears the stub off and puts a stamp on it
 * - With something on the back it can be turned over; without, it only leans
 */
const meta: Meta<TicketProps> = {
  title: 'Components/Ticket',
  component: Ticket,
  args: {
    kind: 'Admit one',
    title: 'Northern Lights Live',
    image: NIGHT,
    details: [
      { label: 'Date', value: 'Jul 31' },
      { label: 'Doors', value: '18:30' },
      { label: 'Seat', value: 'A 12' },
    ],
    code: <TicketCode />,
    stub: 'NL-0731-A12',
    color: '#f6efe2',
    children: 'Harbor station, exit 3, then five minutes on foot along the water.',
  },
};
export default meta;
type Story = StoryObj<TicketProps>;

export const Default: Story = {};
export const Used: Story = { args: { used: true } };
export const Train: Story = {
  args: {
    kind: 'Coast Line',
    title: 'Harbor → Old Town',
    image: undefined,
    details: [
      { label: 'Departs', value: '9:12' },
      { label: 'Car', value: '4' },
      { label: 'Seat', value: '7 C' },
    ],
    color: '#123f63',
    finish: 'gloss',
    children: undefined,
  },
};
