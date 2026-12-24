# On-screen keyboard

`Keyboard` is a keyboard on the screen: for a kiosk, a PIN, a touch screen without a keyboard of its own, or a game.

```tsx file=src/NameEntry.tsx live=300
import { Keyboard, TextField, latinKeys } from '@soroe/ui/react';

export default function NameEntry() {
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <TextField id="name" aria-label="Name" />
      <Keyboard layout={latinKeys} for="name" />
    </div>
  );
}
```

- `for` is the id of the field it types into, an `<input>` or a `<textarea>`
- `layout` is the keys. Four come along, and an app writes [its own](#a-layout-of-your-own)
- A phone or a tablet would show its own keyboard as well. For the field named by `for`, `Keyboard` keeps it away (`inputmode="none"`)
  while it is on the screen. `deviceKeyboard` lets both come up

## How it types

- What is typed goes in at the caret, and replaces what is selected
- The delete key takes away what is selected, or the character before the caret. Held down, it goes on deleting
- The focus stays in the field, so the caret stays visible and a second press goes to the same place
- The app hears it as typing: `onInput` (`onChange` in React) is called for each key. A `maxLength` is kept: a key past it types nothing
- The enter key starts a new line in a `<textarea>`. In an `<input>` it calls `onEnter`, and without one it sends the form of the field

Without `for`, it types into the field that has the focus, or had it last. Give those fields `inputMode="none"` yourself where the
device's keyboard should stay away.

It does not type into an element with `contenteditable`, such as a rich text editor.

## The keys that come along

| Layout        | Keys                                                                   |
| ------------- | ---------------------------------------------------------------------- |
| `numberKeys`  | The digits, as for a PIN                                               |
| `decimalKeys` | The digits and a decimal point, as for an amount                       |
| `latinKeys`   | Letters in the QWERTY order, capitals, and a plane of digits and signs |
| `kanaKeys`    | Hiragana in the order of the table of fifty sounds                     |

Use a text field with `decimalKeys`, `<input type="text" inputMode="decimal">`. An `<input type="number">` takes whole numbers from
`Keyboard`, and no decimal point: the browser does not hold a number that ends in a point.

On `latinKeys` the shift key gives one capital, and the small letters come back after it.

### Hiragana

```tsx file=src/Furigana.tsx
import { Keyboard, TextField, kanaKeys } from '@soroe/ui/react';

export default function Furigana() {
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <TextField id="furigana" aria-label="Name in hiragana" lang="ja" />
      <Keyboard layout={kanaKeys} for="furigana" />
    </div>
  );
}
```

The marks are keys of their own, pressed after the letter: か, then ゛, gives が. ゜ gives ぱ, and 小 gives the small letters (っ, ゃ).
A second press takes the mark away again.

`Keyboard` types hiragana as they are. It does not turn them into kanji: that needs a dictionary, which would be far heavier than
the rest of Soroe UI. Where kanji are needed, let the device's own keyboard come up.

## A PIN

```tsx file=src/Pin.tsx
import { Keyboard, PasswordField, numberKeys } from '@soroe/ui/react';

export default function Pin() {
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <PasswordField id="pin" aria-label="PIN" maxLength={4} autoComplete="off" />
      <Keyboard layout={numberKeys} for="pin" shuffle />
    </div>
  );
}
```

`shuffle` puts the digits at other places each time the keyboard comes, so that nobody reads the PIN from where the fingers go or
from the marks they leave. The order is made in the browser; a page that a server wrote shows the keys a moment later.

Each key still says its digit, so a screen reader finds them, in the order they stand on the screen. That takes longer than a pad in
the usual order. Where people can ask for it, offer the pad without `shuffle` too.

## A layout of your own

A layout is data: planes, each a list of rows, each a list of keys. A key is a character, or an object.

```tsx file=src/HexKeys.tsx
import { Keyboard, TextField, type KeyboardLayout } from '@soroe/ui/react';

const hexKeys: KeyboardLayout = {
  planes: {
    hex: [
      ['7', '8', '9', 'A'],
      ['4', '5', '6', 'B'],
      ['1', '2', '3', 'C'],
      ['0', 'F', 'E', 'D'],
      [
        { act: 'backspace', span: 2 },
        { act: 'enter', label: 'OK', span: 2 },
      ],
    ],
  },
};

export default function HexKeys() {
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <TextField id="color" aria-label="Color code" maxLength={6} />
      <Keyboard layout={hexKeys} for="color" />
    </div>
  );
}
```

What a key can have:

| Part      | What it does                                                                                       |
| --------- | -------------------------------------------------------------------------------------------------- |
| `type`    | The text it types. `'a'` is short for `{ type: 'a' }`                                              |
| `act`     | `'backspace'` deletes, `'enter'` ends the entry                                                    |
| `change`  | Changes the character before the caret: `{ か: 'が', が: 'か' }`                                   |
| `to`      | Shows another plane. With `once`, the plane before comes back after one character                  |
| `shift`   | With `to`: drawn and named as the key for capitals                                                 |
| `pressed` | For a key that is on                                                                               |
| `label`   | What stands on it, where that is not what it types                                                 |
| `name`    | What a screen reader says, where the label is a sign or an icon. Keep the words of the label in it |
| `span`    | How many columns wide it is. `1.5` is fine                                                         |
| `tone`    | `'strong'` for a key that does something, `'accent'` for the one that ends the entry               |

`''`, or an object with only a `span`, leaves a gap. A row with fewer columns than the widest one stands in the middle. `lang` on the
layout says which language the keys are in.

## Without a field

`onKey` hears every key, also where there is no field: the buttons of a game, a pad that an app handles itself.

```tsx file=src/Moves.tsx
import { Keyboard, type KeyboardLayout } from '@soroe/ui/react';
import { useState } from 'react';

const moveKeys: KeyboardLayout = {
  planes: {
    moves: [
      ['', { type: 'up', label: '↑', name: 'Up' }, ''],
      [
        { type: 'left', label: '←', name: 'Left' },
        { type: 'down', label: '↓', name: 'Down' },
        { type: 'right', label: '→', name: 'Right' },
      ],
    ],
  },
};

export default function Moves() {
  const [last, setLast] = useState('');
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <p aria-live="polite">{last}</p>
      <Keyboard layout={moveKeys} label="Moves" onKey={(key) => setLast(key.type ?? '')} />
    </div>
  );
}
```

## With a real keyboard

Tab reaches the keyboard as one stop, and the arrow keys go from key to key, as a game pad or a remote control does. Enter or Space
presses the key. The keys go from left to right in every language.

<!-- props: Keyboard -->

## Other shapes

- A number with buttons to raise and lower it: [`NumberField`](./text-fields.md)
- The keys of a shortcut, shown in a text: [`Kbd`](./data.md)
