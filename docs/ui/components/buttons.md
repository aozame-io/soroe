# Buttons

```tsx file=src/Buttons.tsx live
import { SettingsIcon } from '@soroe/icons/react';
import { Button, IconButton, Stack } from '@soroe/ui/react';

export default function Buttons() {
  return (
    <Stack row>
      <Button tone="primary">Save</Button>
      <Button>Cancel</Button>
      <Button tone="danger">Delete…</Button>
      <Button disabled>Publish</Button>
      <Button busy>Sending</Button>
      <IconButton icon={<SettingsIcon />} label="Settings" />
    </Stack>
  );
}
```

- `primary` is for the one thing to do in a view. With two of them, neither stands out
- `danger` is for what cannot be undone. Ask before you do it, with a [`ConfirmDialog`](./overlays.md#ask-before-you-delete)
- Say what happens: "Delete the report", not "OK". End with `…` when a dialog comes first
- A disabled button does not say why. Often it is better to leave it on, and to explain what is missing after the press
- `busy` is for the time after the press. The button keeps the focus and does nothing when it is pressed again

A `Button` does not send a form unless it has `type="submit"`.

<!-- props: Button IconButton -->

## A link that looks like a button

`ButtonLink` goes to another address. For all other links, use [`Link`](./navigation.md#links).

```tsx file=src/GetStarted.tsx live
import { ButtonLink } from '@soroe/ui/react';

export default function GetStarted() {
  return (
    <ButtonLink href="https://aozame-io.github.io/soroe/ui/install" target="_blank" tone="primary">
      Get started
    </ButtonLink>
  );
}
```

<!-- props: ButtonLink -->

## On and off

`ToggleButton` stays pressed. Its label is the same in both states: a screen reader says "Bold, pressed".

```tsx file=src/Format.tsx live
import { Stack, ToggleButton } from '@soroe/ui/react';
import { useState } from 'react';

export default function Format() {
  const [bold, setBold] = useState(true);
  const [italic, setItalic] = useState(false);
  return (
    <Stack row gap="s">
      <ToggleButton pressed={bold} onChange={setBold}>
        Bold
      </ToggleButton>
      <ToggleButton pressed={italic} onChange={setItalic}>
        Italic
      </ToggleButton>
    </Stack>
  );
}
```

For a setting, use a [`Switch`](./choosing.md#on-or-off). To choose one of several, use a
[`SegmentedControl`](./choosing.md#one-of-a-few).

<!-- props: ToggleButton -->

## Copy

`CopyButton` puts a text on the clipboard and says that it did. Browsers allow it only on `https` and `localhost`.

```tsx file=src/CopyLink.tsx live
import { Code, CopyButton, Stack } from '@soroe/ui/react';

export default function CopyLink() {
  return (
    <Stack row>
      <Code>https://example.com/r/8f2k</Code>
      <CopyButton text="https://example.com/r/8f2k" />
    </Stack>
  );
}
```

<!-- props: CopyButton -->

## Buttons that belong together

`ButtonGroup` joins buttons for one thing into one shape, such as back and forward. `label` says what they share. To choose one of
several, use a [`SegmentedControl`](./choosing.md#one-of-a-few).

```tsx file=src/History.tsx live
import { Button, ButtonGroup } from '@soroe/ui/react';

export default function History() {
  return (
    <ButtonGroup label="History">
      <Button>Undo</Button>
      <Button>Redo</Button>
    </ButtonGroup>
  );
}
```

<!-- props: ButtonGroup -->
