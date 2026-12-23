# Feedback

## A message in the page

`Notice` is a sentence that the user should not miss, at the place it is about. It stays.

```tsx file=src/Notices.tsx live
import { Button, Notice, Stack } from '@soroe/ui/react';

export default function Notices() {
  return (
    <Stack>
      <Notice>The shop is closed on Monday.</Notice>
      <Notice tone="success">Your order is on its way.</Notice>
      <Notice tone="warning" actions={<Button>Renew</Button>}>
        Your card expires this month.
      </Notice>
      <Notice tone="danger">The payment did not go through. Try another card.</Notice>
    </Stack>
  );
}
```

For an error of one field, use the `error` of its [`FormField`](../forms.md).

<!-- props: Notice -->

## A longer message

More than a sentence gets a `title`. With `onClose` the notice has a button to close it, and you take it away when it is pressed.
What has to be solved first gets no such button.

```tsx file=src/PlanEnds.tsx live
import { Notice } from '@soroe/ui/react';
import { useState } from 'react';

export default function PlanEnds() {
  const [shown, setShown] = useState(true);
  if (!shown) return null;
  return (
    <Notice tone="warning" title="Your plan ends in 3 days" onClose={() => setShown(false)}>
      After that, new members cannot be invited. What is already there stays as it is.
    </Notice>
  );
}
```

<!-- props: Notice -->

## A message that goes away

A toast says that something is done. Put `Toasts` around your app, inside `UiProvider`, and call `useToast` anywhere in it:

```tsx file=src/Archive.tsx live=160
import { Button, Toasts, useToast } from '@soroe/ui/react';

function ArchiveButton() {
  const toast = useToast();
  return (
    <Button
      onClick={() =>
        toast('The order is archived.', {
          tone: 'success',
          action: { label: 'Undo', onPress: () => toast('The order is back.') },
        })
      }
    >
      Archive
    </Button>
  );
}

export default function Archive() {
  return (
    <Toasts>
      <ArchiveButton />
    </Toasts>
  );
}
```

- A screen reader reads it out, and the focus stays where it is
- The time stops while the pointer or the focus is on the message
- With an `action`, or with `tone="danger"`, it stays until it is closed. Nobody can be sure to reach a button in 6 seconds
- Something the user needs later has to be in the page as well

To keep the list of messages yourself, show each as a `Toast` in a `NoticeArea`. Have one area in your app, and leave it on the page while it is
empty: a screen reader only reads what appears in an area it already knows.

<!-- props: ToastOptions Toast NoticeArea -->

## Waiting

- `Progress`: you know how much is done
- `Spinner`: you do not. Under a second, show nothing at all
- `Skeleton`: a page or a part of it is loading, and you know its shape

```tsx file=src/Waiting.tsx live
import { Card, Progress, Skeleton, Spinner, Stack, VisuallyHidden } from '@soroe/ui/react';

export default function Waiting() {
  return (
    <Stack>
      <Progress label="Upload" value={3} max={8} />
      <Stack row gap="s">
        <Spinner /> Searching…
      </Stack>
      <Card aria-busy="true">
        <VisuallyHidden>Loading the order</VisuallyHidden>
        <Skeleton lines={3} />
      </Card>
    </Stack>
  );
}
```

A `Skeleton` is lines of text. With `shape="circle"` it stands for a face or an icon, with `shape="box"` for a picture: `<Skeleton shape="box" height="120px" />`.

With `text`, a `Progress` shows its label and the value in words over the bar: `<Progress label="Upload" value={3} max={8} text="3 of 8" />`.

<!-- props: Progress Spinner Skeleton -->

## Progress as a ring

`ProgressCircle` is a `Progress` for places where a bar has no room, such as a card or a row. A large one can show a few
characters in its middle. They are for the eye: screen readers get the value itself.

```tsx file=src/Uploading.tsx live
import { ProgressCircle, Stack } from '@soroe/ui/react';

export default function Uploading() {
  return (
    <Stack row gap="xl">
      <Stack row gap="s">
        <ProgressCircle label="Upload" value={7} max={10} /> 7 of 10 files
      </Stack>
      <ProgressCircle label="Upload" value={7} max={10} size="l">
        70%
      </ProgressCircle>
    </Stack>
  );
}
```

<!-- props: ProgressCircle -->

## How much there is

`Meter` measures something with an end, such as storage. `text` is what is read out, so say there what the color says:

```tsx file=src/Storage.tsx live
import { Meter } from '@soroe/ui/react';

export default function Storage() {
  return (
    <Meter label="Storage" value={4.6} max={5} text="4.6 of 5 GB, almost full" tone="warning" />
  );
}
```

<!-- props: Meter -->

## A state in a word

```tsx file=src/States.tsx live
import { Badge, Dot, Stack } from '@soroe/ui/react';

export default function States() {
  return (
    <Stack row>
      <Badge>Draft</Badge>
      <Badge tone="success">Paid</Badge>
      <Badge tone="warning">Waiting</Badge>
      <Badge tone="danger">Refused</Badge>
      <span>
        <Dot tone="success" /> Online
      </span>
    </Stack>
  );
}
```

A `Dot` is only a color, so there is always a word next to it. `icon` puts an icon before the words of a `Badge`: `<Badge tone="success" icon={<CheckIcon />}>`.

<!-- props: Badge Dot -->

## Nothing, or an error

`Empty` stands where a list would be. Say what will be there, and how to get it: `title` says what is missing, the text says why or
what to do, and `actions` holds the button that does it. An `icon` above them is only for the eye. `ErrorBox` shows a technical message in full, with
its line breaks. For people who do not write code, a `Notice` with a plain sentence is better.

```tsx file=src/NoOrders.tsx live
import { Button, Empty, ErrorBox, Stack } from '@soroe/ui/react';

export default function NoOrders() {
  return (
    <Stack>
      <Empty title="No orders yet" actions={<Button>Open the shop</Button>}>
        They show here as soon as someone buys something.
      </Empty>
      <ErrorBox>{'TypeError: price is undefined\n    at total (cart.ts:12)'}</ErrorBox>
    </Stack>
  );
}
```

<!-- props: Empty ErrorBox -->
