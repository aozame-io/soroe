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

## Between pages

`PageProgress` is a line that runs along the top of the window while the app goes to another page. Put it once in the layout, and set `busy` from
your router: with React Router it is `useNavigation().state !== 'idle'`.

```tsx file=src/Layout.tsx
import { PageProgress } from '@soroe/ui/react';
import type { ReactNode } from 'react';

export default function Layout({ busy, children }: { busy: boolean; children: ReactNode }) {
  return (
    <>
      <PageProgress busy={busy} label="Loading the page" />
      {children}
    </>
  );
}
```

It shows after 0.3 seconds, so a page that opens quickly shows nothing. It does not say how far it is, because nobody knows. Keep the page before on the
screen until the next one is there.

<!-- props: PageProgress -->

## Downloads

`useDownloads` fetches files, lets the browser save them, and keeps how far each one is. `DownloadList` shows them, with buttons to stop,
to try again and to take away.

```tsx file=src/Report.tsx
import { Button, DownloadList, Stack, useDownloads } from '@soroe/ui/react';

export default function Report() {
  const { items, start, cancel, retry, remove } = useDownloads();
  return (
    <Stack gap="l">
      <Button onClick={() => start('/reports/2026.pdf', 'Report 2026.pdf')}>Download</Button>
      <DownloadList
        label="Downloads"
        items={items}
        onCancel={cancel}
        onRetry={retry}
        onRemove={remove}
      />
    </Stack>
  );
}
```

- The bar needs the size, which the server says with `Content-Length`. Without it, or when the answer is compressed on the way, a ring turns and the
  text counts what has come
- To send a header or a body, give `start` a function: `(signal) => fetch(url, { method: 'POST', body, signal })`. Without the `signal` it cannot be
  stopped
- `onArrive` gets the file in place of saving it. `describeError` says why one did not arrive, and is given the `Response` when the server refused
- Call `useDownloads` high up in the app: downloads stop when its component goes away
- A file is held in memory until all of it is there. For one of several hundred megabytes, use a link with `download`: the browser shows its own
  progress

`DownloadStatus` shows one download, in a narrow place such as a bar of buttons. If your app fetches in its own way, `readFile` reads the `Response` and
tells how much has come, and `saveFile` saves the result. Or give the components your own `items`, and leave out `progress` while the size is not known.
`done` puts a check on a file that arrived.

<!-- props: DownloadList DownloadStatus Download -->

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

## Loading and failing inside a component

Content that comes from a server has four states: on its way, failed, none, and there. Say each of them where the content goes, and
keep the rest of the page working.

- `Loading` goes where the content will be. It shows after 0.3 seconds, so a quick answer does not flicker. Screen readers hear it at once
- `LoadError` says what could not be loaded, with a button to try again. Write what failed in the user's words, not the status code
- `Skeleton` is for a part whose shape you know. It says nothing to screen readers, so `Loading` or `aria-busy` goes with it

```tsx file=src/Members.tsx live=220
import { Card, LoadError, Loading } from '@soroe/ui/react';
import { useState } from 'react';

export default function Members() {
  const [state, setState] = useState<'loading' | 'failed'>('failed');
  const again = () => {
    setState('loading');
    setTimeout(() => setState('failed'), 1500);
  };
  return (
    <Card title="Members">
      {state === 'loading' ? (
        <Loading block>Loading the members</Loading>
      ) : (
        <LoadError block onRetry={again}>
          The members could not be loaded.
        </LoadError>
      )}
    </Card>
  );
}
```

<!-- props: Loading LoadError -->

Components that show fetched content take the same props, so you do not put anything around them:

- `loading`: `true`, or the words to say it with. `error`: the sentence for the user. `onRetry`: shows `Try again` beside the error
- With nothing there yet, the line takes the place of the content. With some already there, they stay as they are and the line follows
  them: nothing is taken away or dimmed while more comes
- An error counts before loading: take the error away when you try again. `empty` only shows when nothing is loading and nothing failed
- When `Try again` goes away, the keyboard focus goes on to what says that it loads, and then to the content. An app that moves the focus itself has the last word
- The component sets `aria-busy` and says the words once to screen readers. In a `ComboBox`, a `RichSelect` and a `CommandPalette` the
  focus stays in the field, and Enter tries again while nothing is under the arrows

```tsx file=src/MemberList.tsx
import { ListBox, type ListItem } from '@soroe/ui/react';
import { useState } from 'react';

type Props = { members: ListItem[] | undefined; failed: boolean; reload: () => void };

export function MemberList({ members, failed, reload }: Props) {
  const [selected, setSelected] = useState<string[]>([]);
  return (
    <ListBox
      label="Members"
      items={members ?? []}
      selected={selected}
      onSelect={setSelected}
      loading={members === undefined && !failed}
      error={failed ? 'The members could not be loaded.' : undefined}
      onRetry={reload}
      empty="No members yet"
    />
  );
}
```

Which name says what, in all components:

| What is going on                                  | Where                                                                                                                                                                                                                                                                         | How                                               |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Content is on its way                             | `ListBox`, `RichSelect`, `ComboBox`, `MultiSelect`, `CommandPalette`, `DataGrid`, `Tree`, `TreeSelect`, `Board`, `Schedule`, `List`, `DataTable`, `VirtualList`, `TrackList`, `ChatMessages`, `ConversationList`, `BarChart`, `LineChart`, `DonutChart`, `BarList`, `Heatmap` | `loading`                                         |
| Content is on its way                             | A card, a panel, your own layout                                                                                                                                                                                                                                              | `Loading`, or a `Skeleton` with it                |
| Content could not be loaded                       | The same components                                                                                                                                                                                                                                                           | `error`, with `onRetry`                           |
| Content could not be loaded                       | A card, a panel, your own layout                                                                                                                                                                                                                                              | `LoadError`                                       |
| The page could not be shown                       | The whole page, or a large part of it                                                                                                                                                                                                                                         | `ErrorPage`                                       |
| The app goes to another page                      | The top of the window                                                                                                                                                                                                                                                         | `PageProgress`                                    |
| There is nothing                                  | `ListBox`, `DataGrid`, `DataTable`                                                                                                                                                                                                                                            | `empty`, often an `Empty`                         |
| Nothing was found                                 | `ComboBox`, `MultiSelect`, `CommandPalette`                                                                                                                                                                                                                                   | `countText`                                       |
| What the user did is under way                    | `Button`, `IconButton`, `Switch`, `InlineEdit`, `ConfirmDialog`, `DropZone`                                                                                                                                                                                                   | `busy`                                            |
| What the user did is under way                    | A form, a part of the page                                                                                                                                                                                                                                                    | `BusyArea`                                        |
| A message is being sent, or was not sent          | `ChatMessage`                                                                                                                                                                                                                                                                 | `busy`, `error` with `onRetry`                    |
| A file is being sent, or was not sent             | `UploadList`, `ChatAttachment`                                                                                                                                                                                                                                                | `busy` with `progress`, `error` with `onRetry`    |
| A file is being downloaded, or did not arrive     | `DownloadList`, `DownloadStatus`                                                                                                                                                                                                                                              | `busy` with `progress`, `error` with `onRetry`    |
| What the user did failed                          | Beside what they did                                                                                                                                                                                                                                                          | `Notice` with `alert`, or a toast                 |
| A value is wrong                                  | Fields, `FormField`, `Fieldset`                                                                                                                                                                                                                                               | `invalid` on the field, `error` with the sentence |
| A picture did not come                            | `Avatar`                                                                                                                                                                                                                                                                      | Nothing: it shows the initials                    |
| A picture did not come                            | `Image`                                                                                                                                                                                                                                                                       | `fallback`, with `onRetry`                        |
| A folder of a tree is on its way, or did not come | `Tree`, `TreeSelect`                                                                                                                                                                                                                                                          | `loading` and `error` of the item, `onRetryItem`  |
| More items are on their way                       | `List`, `DataTable`, `VirtualList`                                                                                                                                                                                                                                            | `onLoadMore`, with the same `loading` and `error` |

`loading` is never for what the user did, and `busy` never for fetching. Two components show loading in their own way: a `Board` that
has no card yet shows the shape of one card in each column, and a `Schedule` puts the words beside its title, so that the days do not
move.

Components whose content you write yourself take none of these props: `Card`, `Tabs`, `Accordion`, `Dialog`, `Table`, `DataList`,
`Timeline`, `Stat`. Put a `Loading`, a `LoadError` or a `Skeleton` inside them. A `Skeleton` says nothing, so one `VisuallyHidden` with
`status` beside it says the words.

## A form that is being saved

While what the user did is under way, the form has to stay as it is: a second press must not send it twice, and a change made now would
be lost or sent half. `BusyArea` goes around the form, or around the part of the page that waits.

- Nothing in the area can be pressed, typed or pasted while `busy` is set. Unlike `disabled`, the focus stays on the button that was
  pressed, what was typed stays, and Tab still moves on
- `label` says what is under way. Screen readers hear it at once, and it shows after 0.3 seconds, so what is over at once shows nothing.
  Leave it out where a `Button` with `busy` already says it
- When it is over, say the result: a toast when it went well, a `Notice` with `alert` beside the form when it did not. After a failure
  everything works again, with what was typed
- `onCancel` shows a button that stops it, the one thing in the area that still works
- `page` stops the whole page, as a dialog does, and gives the focus back when it is over. Keep it for what must not be interrupted, such
  as a payment, and give it `onCancel` whenever stopping is possible: Escape presses that button

```tsx file=src/ProfileForm.tsx live=260
import { BusyArea, Button, FormField, Notice, Stack, TextField } from '@soroe/ui/react';
import { useState } from 'react';

export default function ProfileForm() {
  const [state, setState] = useState<'editing' | 'saving' | 'failed'>('editing');
  const save = () => {
    setState('saving');
    setTimeout(() => setState('failed'), 1500);
  };
  return (
    <Stack gap="l">
      <BusyArea busy={state === 'saving'} label="Saving">
        <Stack gap="l">
          <FormField label="Name">
            {(control) => <TextField {...control} defaultValue="Aoki" />}
          </FormField>
          <Button tone="primary" busy={state === 'saving'} onClick={save}>
            Save
          </Button>
        </Stack>
      </BusyArea>
      {state === 'failed' ? (
        <Notice tone="danger" alert>
          It could not be saved. Your changes are still here: try again.
        </Notice>
      ) : null}
    </Stack>
  );
}
```

<!-- props: BusyArea -->

`BusyArea` stops what the user does in the page. It does not stop a request: a form that can be sent in another way, such as from a
second window, still needs the server to refuse a second copy.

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
