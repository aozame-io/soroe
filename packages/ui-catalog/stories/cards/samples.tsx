/** @jsxImportSource #jsx */
import { MemberCard, PaymentCard, Ticket } from '@soroe/ui/preact';

import { FACE, NIGHT } from '../pictures';
import { MemberCode, TicketCode } from './codes';

/** How a card is shown: in the pocket, or taken out. */
export type Shown = { still?: boolean; appears?: boolean };

export function Bank(shown: Shown) {
  return (
    <PaymentCard
      {...shown}
      label="Northlight Bank"
      issuer="Northlight Bank"
      logo="Debit"
      last4="4242"
      holder="Mika Sato"
      expires="09/29"
      contactless
      finish="metal"
      color="#23262e"
    >
      Lost it? Call the number in the app at any time.
    </PaymentCard>
  );
}

export function Club(shown: Shown) {
  return (
    <MemberCard
      {...shown}
      label="Harbor Climbing"
      organization="Harbor Climbing"
      holder="Mika Sato"
      photo={FACE}
      number="2048-1177"
      rank="Gold"
      details={[{ label: 'Since', value: '2021' }]}
      code={<MemberCode />}
      finish="holo"
      color="#0b4a4f"
    >
      Hold the code to the reader at the door.
    </MemberCard>
  );
}

export function Concert(shown: Shown & { used?: boolean }) {
  return (
    <Ticket
      {...shown}
      kind="Admit one"
      title="Northern Lights Live"
      image={NIGHT}
      details={[
        { label: 'Date', value: 'Jul 31' },
        { label: 'Doors', value: '18:30' },
        { label: 'Seat', value: 'A 12' },
      ]}
      code={<TicketCode />}
      stub="NL-0731-A12"
      color="#f6efe2"
    >
      <strong>Getting there</strong>
      <span>Harbor station, exit 3, then five minutes on foot along the water.</span>
    </Ticket>
  );
}
