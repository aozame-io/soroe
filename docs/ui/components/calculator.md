# Calculator

`Calculator` is a desk calculator: the four sums, percent and the sign. It is for working out a number on the way, such as a
price with tax, beside the field the number goes into.

```tsx file=src/Sums.tsx live=380
import { Calculator } from '@soroe/ui/react';

export default function Sums() {
  return <Calculator onResult={(value, text) => console.log(value, text)} />;
}
```

- Each sum is done when the next key is pressed, from left to right. `2 + 3 × 4 =` is 20, as on a calculator on a desk, and not
  14 as in a formula
- Another `=` does the last sum again: `2 + 3 = =` is 8
- `%` after plus or minus is a part of what stands on the left: `200 + 10 % =` is 220. Anywhere else it is a hundredth
- A division by zero, and a number with more than 12 digits before the point, give a message in place of a number. Only `C` goes
  on from there
- `onResult` is called at each `=` with the result as a number and as text. The text has all the digits that are shown and `.`
  as the point, whatever the language

## Tenths are exact

A computer keeps fractions in halves, quarters and eighths, so in JavaScript `0.1 + 0.2` is `0.30000000000000004`. The calculator
works in decimal digits as a person does, and gets `0.3`. Plus, minus and times lose nothing.

A division keeps more digits than it shows: 30, of which 12 are shown, the last one rounded. So `1 ÷ 3 × 3 =` is 1 and not
`0.999999999999`.

Nothing is evaluated from text. There is no `eval`, and no formula to type: each key changes a state, and the sums are done on
whole numbers of any size.

## The keyboard

The keys work while the focus is in the calculator: on its display, or on one of its keys. A press with the mouse or a finger
leaves the focus on the display, so one can go on typing. Holding down the key that deletes a digit goes on
deleting.

| Key                       | What it does                                                                    |
| ------------------------- | ------------------------------------------------------------------------------- |
| `0` to `9`, `.` or `,`    | Types the number                                                                |
| `+` `-` `*` (or `x`) `/`  | The four sums                                                                   |
| `Enter` or `=`            | The result                                                                      |
| `%`                       | Percent                                                                         |
| `F9`                      | Changes the sign                                                                |
| `Backspace`               | Takes away the last digit                                                       |
| `Escape`, `Delete` or `c` | Clears. `Escape` with nothing to clear closes what is around, such as a popover |

Screen readers get the display as a field that cannot be typed into, with its number. A result and a message are read out
when they come. The keys with a sign have their names: `Divide`, `Change sign`, `Delete last digit`.

## Beside a field

With `onUse` the calculator has a button that gives the number to the app. Here it opens with the price that stands in the
field, and puts the result back:

```tsx file=src/Price.tsx live=120
import { Calculator, FormField, NumberField, Popover, Stack } from '@soroe/ui/react';
import { useState } from 'react';

export default function Price() {
  const [price, setPrice] = useState('1200');
  return (
    <FormField label="Price">
      {(control) => (
        <Stack row gap="s">
          <NumberField
            {...control}
            value={price}
            onInput={(e) => setPrice(e.currentTarget.value)}
          />
          <Popover label="Calculator" title="Calculator">
            <Calculator
              key={price}
              defaultValue={price}
              onUse={(_value, text) => {
                setPrice(text);
                document.querySelector<HTMLElement>(':popover-open')?.hidePopover();
              }}
            />
          </Popover>
        </Stack>
      )}
    </FormField>
  );
}
```

- `defaultValue` is read once. The `key` makes the calculator start again with the new price when the field changes
- A sum that still waits for its `=` is finished before the number is handed over. While a message stands in the display, the
  button is off
- Take the text and not the number for money: `0.1` as text is exactly a tenth

## A language

The display writes the number as the language of the app does: the point, the grouping, the minus sign and the digits. The key
for the point shows the same sign. `locale` asks for another language.

```tsx file=src/German.tsx
import { Calculator } from '@soroe/ui/react';

export default function German() {
  return <Calculator locale="de-DE" defaultValue="1234567.5" />;
}
```

This shows `1.234.567,5`. `onResult` and `onUse` still get `"1234567.5"`.

## What it does not do

No brackets and no order of the sums, no memory keys, no roots or powers, no history of sums, and no pasting of a number. A
number has at most 12 digits.

<!-- props: Calculator -->
