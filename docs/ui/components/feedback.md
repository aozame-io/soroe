# Feedback

_Added after 0.0.3 ([what's new](../../whats-new.md))._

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

## A message that goes away

`Toast` says that something is done. Show it in a `NoticeArea`, which floats over the page:

```tsx file=src/Archive.tsx live=160
import { Button, NoticeArea, Stack, Toast } from '@soroe/ui/react';
import { useState } from 'react';

export default function Archive() {
  const [archived, setArchived] = useState(false);
  return (
    <>
      <Stack row>
        <Button onClick={() => setArchived(true)}>Archive</Button>
      </Stack>
      <NoticeArea>
        {archived ? (
          <Toast
            actions={<Button onClick={() => setArchived(false)}>Undo</Button>}
            closeLabel="Close"
            onClose={() => setArchived(false)}
          >
            The order is archived.
          </Toast>
        ) : null}
      </NoticeArea>
    </>
  );
}
```

- Have one `NoticeArea` in your app, and leave it on the page while it is empty. A screen reader only reads what appears in an area it
  already knows
- The time stops while the pointer or the focus is on the message
- With `actions`, or with `tone="danger"`, it stays until it is closed. Nobody can be sure to reach a button in 6 seconds
- Something the user needs later has to be in the page as well

<!-- props: Toast NoticeArea -->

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

<!-- props: Progress Spinner Skeleton -->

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

A `Dot` is only a color, so there is always a word next to it.

<!-- props: Badge Dot -->

## Nothing, or an error

`Empty` stands where a list would be. Say what will be there, and how to get it. `ErrorBox` shows a technical message in full, with
its line breaks. For people who do not write code, a `Notice` with a plain sentence is better.

```tsx file=src/NoOrders.tsx live
import { Button, Empty, ErrorBox, Stack } from '@soroe/ui/react';

export default function NoOrders() {
  return (
    <Stack>
      <Empty>
        <p>No orders yet. They show here as soon as someone buys something.</p>
        <Button>Open the shop</Button>
      </Empty>
      <ErrorBox>{'TypeError: price is undefined\n    at total (cart.ts:12)'}</ErrorBox>
    </Stack>
  );
}
```

<!-- props: Empty ErrorBox -->
