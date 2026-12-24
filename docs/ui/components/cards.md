# Cards and tickets

Cards one can take in the hand: a credit card, the card of a member, a ticket. Drag one, and it turns under your finger.
Flick it, and it turns over. The light moves over it as it does over a real one.

```tsx file=src/Pass.tsx live=330
import { MemberCard } from '@soroe/ui/react';

export default function Pass() {
  return (
    <MemberCard
      organization="Harbor Climbing"
      holder="Mika Sato"
      number="2048-1177"
      rank="Gold"
      details={[{ label: 'Since', value: '2021' }]}
      finish="holo"
      color="#0b4a4f"
    >
      Show it at the door, together with your ID.
    </MemberCard>
  );
}
```

- When it is let go, it comes to rest with one side to the front. A flick or a press turns it over
- A mouse over it lets it lean. A finger that goes up or down scrolls the page as usual
- The button below turns it over too, for the keyboard, for screen readers, and for anybody who cannot drag. With
  `withoutButton` it is gone: then give another way
- Screen readers read only the side that is seen
- For people who asked their system for less motion, nothing swings: the other side is there at once

## What it looks like

All cards take the same props for their look:

- `color`: the color of the card. The text becomes black or white by itself. Choose a dark or a light one: in between,
  small text is hard to read
- `image`: a picture over the whole front, or at the top of a ticket
- `finish`: `gloss` like plastic, `matte` like paper, `metal`, or `holo` with the colors of a rainbow
- `appears`: it comes in with a turn when it is first seen. Good for one card that was just added, too much for a list
- `still`: it only shows, for a list of cards

A card is as wide as its place, up to 22rem, and has the shape of a bank card. With more on it than fits, it grows.

## Payment card

`PaymentCard` shows the card that is kept, or the one that is being typed. With `side` the app turns it over, here while
the security code is typed.

```tsx file=src/Pay.tsx live=460
import { FormField, PaymentCard, TextField } from '@soroe/ui/react';
import { useState } from 'react';

export default function Pay() {
  const [number, setNumber] = useState('');
  const [code, setCode] = useState('');
  const [side, setSide] = useState<'front' | 'back'>('front');
  return (
    <form>
      <PaymentCard
        issuer="Northlight Bank"
        number={number}
        code={code}
        side={side}
        onSideChange={setSide}
      />
      <FormField label="Card number">
        {(control) => (
          <TextField
            {...control}
            inputMode="numeric"
            value={number}
            onFocus={() => setSide('front')}
            onChange={(e) => setNumber(e.currentTarget.value)}
          />
        )}
      </FormField>
      <FormField label="Security code">
        {(control) => (
          <TextField
            {...control}
            inputMode="numeric"
            value={code}
            onFocus={() => setSide('back')}
            onChange={(e) => setCode(e.currentTarget.value)}
          />
        )}
      </FormField>
    </form>
  );
}
```

- It only shows. It keeps no number, sends none, and does not check whether a number is right
- For a card that is kept, give `last4`. The whole number belongs with the company that handles your payments, and the
  security code must never be kept
- In a real payment the fields often come from that company, in a frame your page cannot read. Then the card cannot
  follow the typing: show it with `last4` afterwards
- `logo` is empty at first. The signs of Visa, Mastercard and the others belong to them, and have rules for their use

<!-- props: PaymentCard -->

## Member card

`MemberCard` is for members, students and employees. What a scanner reads goes on the back with `code`: a
[`QrCode` or a `Barcode`](./codes.md), or a picture of your own. It lies on white in the dark theme too, and no light
moves over it.

<!-- props: MemberCard -->

## Ticket

`Ticket` has a stub at the bottom. `used` tears it off and puts a stamp on the ticket.

```tsx file=src/Concert.tsx live=300
import { Button, Ticket } from '@soroe/ui/react';
import { useState } from 'react';

export default function Concert() {
  const [used, setUsed] = useState(false);
  return (
    <div>
      <Ticket
        kind="Admit one"
        title="Northern Lights Live"
        details={[
          { label: 'Doors', value: '18:30' },
          { label: 'Seat', value: 'A 12' },
        ]}
        stub="NL-0731-A12"
        color="#f6efe2"
        used={used}
      />
      <Button onClick={() => setUsed(!used)}>{used ? 'New ticket' : 'Let in'}</Button>
    </div>
  );
}
```

`used` is only a look. Whether a ticket still lets somebody in is for your server to say, when the code is scanned.

<!-- props: Ticket -->

## Your own card

`TiltCard` is the card with nothing on it: put anything on its front, and on its `back`. Without a back it leans and
swings back, but does not turn over.

```tsx file=src/Library.tsx live=300
import { TiltCard } from '@soroe/ui/react';

export default function Library() {
  return (
    <TiltCard label="Library card" color="#12355b" back="Return it at any desk.">
      <strong>City Library</strong>
      <span>Borrow up to ten books</span>
    </TiltCard>
  );
}
```

Links and buttons on a card work as usual: a press on them does not turn it.

<!-- props: TiltCard -->
