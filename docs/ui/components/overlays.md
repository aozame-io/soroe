# Menus, dialogs and popovers

- A list of actions: `Menu`
- Something the user has to answer or fill in before going on: `Dialog`
- A yes or no before something that cannot be undone: `ConfirmDialog`
- Details, or a menu on a small screen: `Drawer`
- Some settings or an explanation, while the page stays in reach: `Popover`
- A few words about a control: `Tooltip`
- A preview of what a link leads to: `HoverCard`
- The actions of a row or a card, on a right click: `ContextMenu`

Escape closes all of them, and the focus goes back to where it was.

## A list of actions

```tsx file=src/OrderMenu.tsx live=240
import { LinkIcon, TrashIcon } from '@soroe/icons/react';
import { Menu, MenuItem, MenuSeparator } from '@soroe/ui/react';
import { useState } from 'react';

export default function OrderMenu() {
  const [starred, setStarred] = useState(false);
  return (
    <Menu label="Actions">
      <MenuItem title="Copy the link" icon={<LinkIcon />} onClick={() => {}} />
      <MenuItem title="Starred" checked={starred} onClick={() => setStarred(!starred)} />
      <MenuSeparator />
      <MenuItem title="Delete…" icon={<TrashIcon />} onClick={() => {}} />
    </Menu>
  );
}
```

With `icon`, the button shows the icon and the label is its name: `icon={<EllipsisIcon />}`. In a list, say what the menu is for:
`label={'Actions for ' + name}`.

An item with `checked` turns something on and off, and leaves the menu open. To choose a value, use a [`Select`](./choosing.md).

<!-- props: Menu MenuItem -->

## The same actions on a right click

`ContextMenu` opens a list of `MenuItem`s where the context menu is asked for: a right click, a long press, Shift+F10 or the menu key.

```tsx file=src/FileCard.tsx live=200
import { CopyIcon, PencilIcon } from '@soroe/icons/react';
import { Card, ContextMenu, MenuItem } from '@soroe/ui/react';
import { useState } from 'react';

export default function FileCard() {
  const [last, setLast] = useState('nothing yet');
  return (
    <ContextMenu
      label="Actions for report.pdf"
      menu={
        <>
          <MenuItem title="Duplicate" icon={<CopyIcon />} onClick={() => setLast('Duplicate')} />
          <MenuItem title="Rename" icon={<PencilIcon />} onClick={() => setLast('Rename')} />
        </>
      }
    >
      <Card title="report.pdf">Right-click here. Last action: {last}</Card>
    </ContextMenu>
  );
}
```

Not everybody looks for actions there, and a touch screen may not have a long press for it. Keep the same actions in sight too, for example in a `Menu` on the row.

<!-- props: ContextMenu -->

## A dialog

Give the dialog an `id`. The button with the same `opens` opens it, and the one with the same `closes` closes it. There is no state to keep:

```tsx file=src/Rename.tsx live=320
import { Button, Dialog, DialogActions, FormField, TextField } from '@soroe/ui/react';
import { useState } from 'react';

export default function Rename() {
  const [name, setName] = useState('Report');
  return (
    <>
      <Button opens="rename">Rename “{name}”…</Button>
      <Dialog id="rename" title="Rename the file">
        <form
          method="dialog"
          onSubmit={(event) => setName(String(new FormData(event.currentTarget).get('name')))}
        >
          <FormField label="Name">
            {(control) => <TextField {...control} name="name" defaultValue={name} />}
          </FormField>
          <DialogActions>
            <Button closes="rename">Cancel</Button>
            <Button type="submit" tone="primary">
              Rename
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </>
  );
}
```

- A form with `method="dialog"` closes the dialog when it is sent
- `id`s are for the whole page, so two dialogs cannot share one
- To open it from code, such as after a menu item, take the element and call the browser's own method. See the next example
- The button that goes on is the last one in `DialogActions`

<!-- props: Dialog -->

## Ask before you delete

`ConfirmDialog` starts with the focus on the button that does nothing.

```tsx file=src/DeleteFile.tsx live=260
import { TrashIcon } from '@soroe/icons/react';
import { ConfirmDialog, Menu, MenuItem, Notice, Stack } from '@soroe/ui/react';
import { useState } from 'react';

export default function DeleteFile() {
  const [deleted, setDeleted] = useState(false);
  return (
    <Stack>
      <Menu label="Report.pdf">
        <MenuItem title="Delete…" icon={<TrashIcon />} opens="delete-file" />
      </Menu>
      {deleted ? <Notice>Report.pdf is deleted.</Notice> : null}
      <ConfirmDialog
        id="delete-file"
        title="Delete “Report.pdf”?"
        description="It is gone for everyone, and cannot be brought back."
        confirmLabel="Delete"
        cancelLabel="Keep it"
        onConfirm={() => setDeleted(true)}
      />
    </Stack>
  );
}
```

If you can undo it, do not ask. Do it, and offer "Undo" in a [`Toast`](./feedback.md#a-message-that-goes-away).

With `action` the dialog sends a form instead, also before your JavaScript has loaded. In React, `action` can be a server action:

```tsx nocheck
<ConfirmDialog
  id="delete-file"
  title="Delete “Report.pdf”?"
  confirmLabel="Delete"
  action="/files/delete"
>
  <input type="hidden" name="id" value="42" />
</ConfirmDialog>
```

With `busy` the dialog waits for the answer of the server. Give it always, `false` too: the dialog then does not close at the press. While `busy` is
`true` nothing in it can be pressed, and Escape does nothing. When it is over the dialog closes by itself, or stays open with the `error`. Set `busy` to
`false` and the `error` in the same step.

```tsx file=src/DeleteReport.tsx live=260
import { Button, ConfirmDialog } from '@soroe/ui/react';
import { useState } from 'react';

export default function DeleteReport() {
  const [state, setState] = useState<'ready' | 'deleting' | 'failed'>('ready');
  const remove = () => {
    setState('deleting');
    setTimeout(() => setState('failed'), 1500);
  };
  return (
    <>
      <Button opens="delete-report">Delete…</Button>
      <ConfirmDialog
        id="delete-report"
        title="Delete “Report.pdf”?"
        description="It is gone for everyone, and cannot be brought back."
        confirmLabel="Delete"
        onConfirm={remove}
        busy={state === 'deleting'}
        error={state === 'failed' ? 'It could not be deleted. Try again.' : undefined}
      />
    </>
  );
}
```

<!-- props: ConfirmDialog -->

## At the side

`Drawer` is a `Dialog` at the edge of the window.

```tsx file=src/OrderDetails.tsx live=320
import { Button, DataList, Drawer } from '@soroe/ui/react';

export default function OrderDetails() {
  return (
    <>
      <Button opens="order">Show the order</Button>
      <Drawer id="order" title="Order 1042">
        <DataList
          items={[
            { name: 'Customer', value: 'Aoi Tanaka' },
            { name: 'Total', value: '$48.00' },
          ]}
        />
      </Drawer>
    </>
  );
}
```

It closes when a link in it is followed, so it can hold the pages of your app. [`AppLayout`](./layout.md#the-page-around-an-app) does that for you.

With `side="bottom"` it is a sheet that comes up from the bottom, as phone apps have them; see
[Phones and tablets](../phones.md#a-sheet-from-the-bottom).

<!-- props: Drawer -->

## A small panel

```tsx file=src/ViewSettings.tsx live=220
import { Popover, Stack, Switch } from '@soroe/ui/react';

export default function ViewSettings() {
  return (
    <Popover label="View" title="View settings">
      <Stack>
        <Switch defaultChecked>Show pictures</Switch>
        <Switch>Show prices without tax</Switch>
      </Stack>
    </Popover>
  );
}
```

<!-- props: Popover -->

## A few words more

```tsx file=src/PublishHint.tsx live=140
import { Button, Tooltip } from '@soroe/ui/react';

export default function PublishHint() {
  return (
    <Tooltip text="Everyone with the link can see it">
      {(control) => <Button {...control}>Publish</Button>}
    </Tooltip>
  );
}
```

Touch screens may not show it, so nothing in it can be essential. An `IconButton` shows its `label` as a tooltip by itself.

<!-- props: Tooltip -->

## A card below a link

`HoverCard` shows a card while the pointer or the keyboard focus is on a link: who a person is, what a page is about.

```tsx file=src/OwnerLink.tsx live=160
import { Avatar, HoverCard, Link, Stack } from '@soroe/ui/react';

export default function OwnerLink() {
  return (
    <HoverCard
      card={
        <Stack row gap="m">
          <Avatar name="Ada Lovelace" />
          <span>
            <strong>Ada Lovelace</strong>
            <br />
            Design, Tokyo
          </span>
        </Stack>
      }
    >
      <Link href="#ada">Ada</Link>
    </HoverCard>
  );
}
```

Touch screens do not show it, and a screen reader goes straight on to the link. So everything in the card is also on the page that the link leads to, and nothing in it is to be pressed. For that, use a [`Popover`](#a-small-panel).

<!-- props: HoverCard -->

## All actions by name

`CommandPalette` finds actions by typing. Open it with a button, and with a shortcut of your app:

```tsx file=src/Commands.tsx live=420
import { MoonIcon, PlusIcon, SearchIcon } from '@soroe/icons/react';
import { Button, CommandPalette, Kbd, type Command } from '@soroe/ui/react';
import { useEffect, useState } from 'react';

const ID = 'commands';

export default function Commands() {
  const [last, setLast] = useState('nothing yet');
  const run = (title: string) => () => setLast(title);
  const commands: Command[] = [
    { id: 'new', title: 'New order', icon: <PlusIcon />, keys: 'N', onRun: run('New order') },
    { id: 'find', title: 'Find a customer', icon: <SearchIcon />, onRun: run('Find a customer') },
    { id: 'dark', title: 'Dark theme', icon: <MoonIcon />, onRun: run('Dark theme') },
  ];

  useEffect(() => {
    const open = (event: KeyboardEvent) => {
      if (event.key !== 'k' || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      const dialog = document.querySelector(`#${ID}`);
      if (dialog instanceof HTMLDialogElement && !dialog.open) dialog.showModal();
    };
    addEventListener('keydown', open);
    return () => removeEventListener('keydown', open);
  }, []);

  return (
    <>
      <Button opens={ID}>
        Commands <Kbd>Ctrl K</Kbd>
      </Button>
      <p>Last: {last}</p>
      <CommandPalette id={ID} title="Commands" searchLabel="Find a command" commands={commands} />
    </>
  );
}
```

`keys` only shows a shortcut. Listening to it is up to your app. Everything in here should be reachable another way, too.

<!-- props: CommandPalette Command -->
