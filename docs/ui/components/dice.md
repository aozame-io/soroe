# Dice

`Dice` throws dice onto a tray, where they roll and come to rest on what was rolled, and shows the total. For games, for
picking who goes first, and for tabletop role-playing.

```tsx file=src/TwoDice.tsx live=330
import { Dice } from '@soroe/ui/react';

export default function TwoDice() {
  return <Dice dice="2d6" onRoll={({ total }) => console.log(total)} />;
}
```

- The button rolls. So does a press on the tray, and a flick with the mouse or a finger sends the dice that way
- `onRoll` is called when the dice have come to rest, with the value of each die and the total
- While the dice roll, another press does nothing
- For those who asked their device for less motion, the dice lie there at once
- Screen readers get the button, and are told the sum and the total when the dice lie still
- `accent` is the color of the dice and of the button

## Which dice

`dice` is written as players write it: how many, `d`, and how many sides.

| `dice`       | What is rolled                              |
| ------------ | ------------------------------------------- |
| `d20`        | One die of 20 sides                         |
| `2d6 + 3`    | Two dice of 6 sides, and 3 more             |
| `1d8 + 2d4`  | Dice of different kinds together            |
| `d100`, `d%` | Two dice of 10 sides, the tens and the ones |

There are dice of 4, 6, 8, 10, 12, 20 and 100 sides, and up to 20 dice at once. `00` with `0` is 100. On the die of 4 sides, the
number at its upper point counts.

When `dice` cannot be read, a sentence that says so stands in place of the tray. For a field where people type their own, ask
`parseDice(text)` before: it gives `undefined` for such a text.

## Without the tray

`rollDice` gives the numbers alone. It works on a server too, and throws an error for what cannot be read.

```ts nocheck
import { rollDice } from '@soroe/ui/react';

const { dice, modifier, total } = rollDice('2d6 + 3');
// dice: [{ sides: 6, value: 4 }, { sides: 6, value: 1 }], modifier: 3, total: 8
```

Each side is as likely as any other: the numbers come from `crypto.getRandomValues`, not from `Math.random`. They are settled
before the dice move, and the way the dice are thrown changes nothing.

## The same dice for everyone

What the browser rolls, a player can change. Where that matters, or where several people must see the same dice, let your server
call `rollDice` and give the result as `roll`. The dice have no button then: your app decides when to roll.

```tsx file=src/SharedDice.tsx live=370
import { Button, Dice, rollDice, type DiceRoll } from '@soroe/ui/react';
import { useState } from 'react';

// In your app: a request to your server, which calls rollDice
const askServer = async (): Promise<DiceRoll> => rollDice('1d20 + 2');

export default function SharedDice() {
  const [roll, setRoll] = useState<DiceRoll | null>(null);
  return (
    <div>
      <Dice dice="1d20 + 2" roll={roll} />
      <Button onClick={async () => setRoll(await askServer())}>Roll for everyone</Button>
    </div>
  );
}
```

- `null` stands for no roll yet
- A new object is a new roll, also when the numbers are the same as before. So keep it in the state, and do not write the
  object into the JSX: that would be a new one at each draw
- A roll that is there from the start lies on the tray without being thrown

## What it does not do

No sound, no dice that are kept or rolled again one by one, and none of the special rules of a game, such as the higher of two
dice. `onRoll` gives each value, so your app can work those out.

<!-- props: Dice -->
