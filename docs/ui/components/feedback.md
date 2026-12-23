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

## A page that cannot be shown

`ErrorPage` stands for a whole page that cannot be shown: the address leads nowhere, the reader may not see it, the server failed, the
connection is gone. `kind` picks the drawing and the words, and the words come in the language of the `UiProvider`.

```tsx file=src/Missing.tsx live=420
import { ButtonLink, ErrorPage } from '@soroe/ui/react';

export default function Missing() {
  return (
    <ErrorPage
      kind="notFound"
      code="404"
      actions={
        <ButtonLink href="/" tone="primary">
          Back to the start
        </ButtonLink>
      }
    />
  );
}
```

- `notFound` (404): the address leads nowhere
- `forbidden` (403): the reader is signed in and may not see the page
- `signedOut` (401): the session has ended
- `serverError` (500): the server failed. This is the kind when you give none
- `maintenance` (503): closed on purpose, for a while
- `offline`: the device has no connection
- `busy` (429): too many requests at once
- `loadFailed`: something the page needs did not arrive

Your own `title` and text replace the words of the kind. Say what happened in the reader's words, then what to do next, and do not blame the
reader. Always give a way out in `actions`: try again, go back, sign in. A `code` above the title and the technical message in `details` are for
those who report the error or look into it. `details` stay folded until someone opens them.

<!-- props: ErrorPage -->

## A part of a page that failed

When only one part fails, the rest of the page still works. Keep the rest, and put a `compact` `ErrorPage` where the part would be. Its title is
a `level` below the title of the page. With `alert`, a screen reader reads it when it appears: use that when it follows something the user did.

```tsx file=src/OrdersFailed.tsx live=300
import { Button, Card, ErrorPage } from '@soroe/ui/react';

export default function OrdersFailed() {
  return (
    <Card>
      <ErrorPage
        kind="loadFailed"
        compact
        level={2}
        title="The orders could not be loaded"
        actions={<Button>Try again</Button>}
        details="GET /api/orders 502"
      />
    </Card>
  );
}
```

`ErrorArt` is the drawing alone, for a layout of your own: `<ErrorArt kind="offline" />`. It says nothing to screen readers, so put the words
beside it.

<!-- props: ErrorArt -->

## An error page without JavaScript

The page for a 500 is sent when the app itself is broken, and the page for being offline is shown when nothing can be loaded. Both have to be
one HTML file that needs nothing else. `ErrorPage` uses no client JavaScript, so you can write such a file when you build: with
[hono/jsx](../install.md#honojsx), `UiProvider` puts the styles into the page.

```tsx nocheck
/** @jsxImportSource hono/jsx */
import { ButtonLink, ErrorPage, UiProvider } from '@soroe/ui/hono';

const page = (
  <html lang="en">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>Offline</title>
    </head>
    <body style="margin:0">
      <UiProvider theme="system">
        <ErrorPage kind="offline" fill actions={<ButtonLink href="">Try again</ButtonLink>} />
      </UiProvider>
    </body>
  </html>
);

await Bun.write('public/offline.html', `<!doctype html>${page.toString()}`);
```

`fill` makes the page as high as the window and paints its background. `theme="system"` follows the light or dark setting of the device, without
JavaScript. The file is about 100 KB, as it carries the styles of all components. Let your server send it for a 500, and let your service worker
keep it for when the device is offline.
