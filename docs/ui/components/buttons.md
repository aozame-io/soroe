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

`CopyButton` puts a text or a picture on the clipboard and says that it did. Browsers allow it only on `https` and
`localhost`. When another site shows your page in an `<iframe>`, that `<iframe>` needs `allow="clipboard-write"`.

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

For a picture, give `image`: a file, an address the page may read, or a function that makes the file when the button is
pressed. It is copied as a PNG, the one format that every browser takes, with no side longer than 4096 pixels. A file
that is a PNG already is copied as it is.

```tsx file=src/CopyChart.tsx
import { CopyButton } from '@soroe/ui/react';

export default function CopyChart() {
  const draw = async () => {
    const answer = await fetch('/charts/sales.png');
    return answer.blob();
  };
  return <CopyButton label="Copy the chart" image={draw} />;
}
```

When nothing was copied, the reason shows beside the button as an alert, with what to do next. `errors` gives other
words for a reason, and `onError` gets what the browser said and one of three words:

- `denied`: the browser, or the page around an `<iframe>`, said no
- `unsupported`: the page is not on `https`, or the browser cannot copy a picture
- `failed`: anything else, such as a picture that did not load

<!-- props: CopyButton -->

`useCopy` is the same without anything drawn, for a button in a row or an item of a menu. Its `copy` takes a text, or
`{ text, image }`. Call it from a press, and say yourself that it worked: `state` is `copied` for 3 seconds.

```tsx file=src/CopyRow.tsx live
import { CopyIcon } from '@soroe/icons/react';
import { IconButton, useCopy } from '@soroe/ui/react';

export default function CopyRow() {
  const { state, error, copy } = useCopy();
  return (
    <p>
      ORDER-1024{' '}
      <IconButton icon={<CopyIcon />} label="Copy the number" onClick={() => copy('ORDER-1024')} />
      <span role="status">{state === 'copied' ? 'Copied' : ''}</span>
      <span role="alert">{error === undefined ? '' : 'Select the number and copy it.'}</span>
    </p>
  );
}
```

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
