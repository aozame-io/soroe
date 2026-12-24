# Settings

_Added after 0.0.5 ([what's new](../../whats-new.md))._

The settings of an account and its team: nine pages, made of the components alone. Open them in the
[catalog](https://aozame-io.github.io/soroe/demo/ui/?path=/story/examples-account-settings--profile), and copy the
files from
[`packages/ui-catalog/stories/settings/`](https://github.com/aozame-io/soroe/tree/main/packages/ui-catalog/stories/settings).
Nothing is sent anywhere: `later` in `shared.ts` stands where the requests of your app go.

## The pages

| Page              | What is on it                                                            | How it is saved                                            |
| ----------------- | ------------------------------------------------------------------------ | ---------------------------------------------------------- |
| Profile           | Picture, name, a few lines about you, website                            | With a button, all together; the picture in its own dialog |
| Account           | Email address, password, deleting the account                            | Each in its own form or dialog                             |
| Appearance        | Theme, language, text size                                               | At once                                                    |
| Notifications     | A switch for all, and email and push for each topic; a summary by email  | At once                                                    |
| Security          | Two-step verification with backup codes, passkeys, the devices signed in | Each step asks or confirms                                 |
| Privacy and data  | Who sees the profile, usage data, a copy of your data                    | At once; the copy comes by mail                            |
| Members           | Roles, removing a member, invitations                                    | At once, with a way back                                   |
| Plan and billing  | Plan, payment method, invoices                                           | With a button that asks first                              |
| Apps and API keys | Connected apps, API keys                                                 | Each in its own dialog                                     |

A wide window has the pages at the side, with a search that also finds a page by the settings on it. Under 760px
there is no side: the screen starts with the list of pages and goes into one page at a time, with a link back.

## A row for each setting

`SettingRow` is one setting: its title, what it changes, and its control at the end. Rows that follow each other
get a line between them, so they go straight into a `Card`. Where there is no room, the control goes below the
text by itself.

```tsx file=src/Notifications.tsx live
import { Button, Card, Select, SettingRow, Switch } from '@soroe/ui/react';

export default function Notifications() {
  return (
    <Card>
      <SettingRow title="Weekly summary" description="One email on Monday morning.">
        {(control) => <Switch {...control} defaultChecked />}
      </SettingRow>
      <SettingRow title="First day of the week">
        {(control) => (
          <Select {...control} defaultValue="Monday">
            <option>Monday</option>
            <option>Sunday</option>
          </Select>
        )}
      </SettingRow>
      <SettingRow title="Password" description="Changed 3 months ago.">
        <Button>Change…</Button>
      </SettingRow>
    </Card>
  );
}
```

- A control that needs a label is drawn by a function. The title becomes its label, so a press on the title
  works the switch, and the description is read with it
- A `Button` names itself: give it as it is
- Two controls in one row, such as email and push, each get their own label, in a group named after the row

<!-- props: SettingRow -->

## At once, or with a button

A setting either works at once or is saved with a button. One page has only one of the two, and says which:

- **At once**: a `Switch`, a `Select` or a `SegmentedControl`. No button and no bar. If the server refuses, the
  control goes back to what it was and a toast says so: it must never show what the server does not have
- **With a button**: text fields, and whatever belongs together. Nothing is sent until the button is pressed
- **In its own form**: a password, an email address, a plan. Each has its own button, and is never saved along
  with something else

## Unsaved changes

`UnsavedBar` appears when something on the page is changed, and stays at the bottom of the window while the page
scrolls. Inside a form, its button sends the form.

```tsx file=src/TeamName.tsx live=220
import { BusyArea, Card, FormField, Stack, TextField, UnsavedBar } from '@soroe/ui/react';
import { useState } from 'react';

export default function TeamName() {
  const [saved, setSaved] = useState('Our team');
  const [name, setName] = useState(saved);
  const [busy, setBusy] = useState(false);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setBusy(true);
        // Your request goes here
        setTimeout(() => {
          setSaved(name);
          setBusy(false);
        }, 800);
      }}
    >
      <Stack>
        <BusyArea busy={busy}>
          <Card>
            <FormField label="Name of the team">
              {(control) => (
                <TextField
                  {...control}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              )}
            </FormField>
          </Card>
        </BusyArea>
        <UnsavedBar open={name !== saved} busy={busy} onReset={() => setName(saved)} />
      </Stack>
    </form>
  );
}
```

- `busy` while it is saved: the button waits, and a second press does nothing. Put the fields in
  a `BusyArea` with the same `busy`, so that what is sent is what the fields show, and the focus stays in its field
- `error` when it could not be saved: the bar says why, and what was typed stays
- When the bar goes while the focus is in it, the focus goes back to the field it came from
- Leaving the page with something unsaved asks first: a `ConfirmDialog` for the links of the app, and the
  browser's own question (`beforeunload`) for closing the tab. The sample does both in `settingsApp.tsx`

<!-- props: UnsavedBar -->

## Things that are shown once

An API key and the backup codes of two-step verification are shown once, right after they are made:

- The dialog says so before anything else, in a `Notice`
- The value is in a `CodeBlock` with a `CopyButton`, one press to copy
- The dialog closes only once a box is ticked (`I have copied the key`). Escape does not close it
- Afterwards the list shows only how a key starts, with when it was made and last used

## Things that cannot be undone

- Removing a passkey, signing out other devices, deleting a key: a `ConfirmDialog` whose button says what it does
- Deleting the account: the email address has to be typed, and the text says how long it can still be stopped
- Changing a role: no question, but the toast has a button to undo it

## The states

| State                 | What the sample shows                                                         |
| --------------------- | ----------------------------------------------------------------------------- |
| Loading               | `Skeleton`s in the place of the page, and `Loading` for screen readers        |
| The page did not come | `LoadError` with `onRetry`                                                    |
| Saving                | The button of the bar waits, and the fields are in a `BusyArea`               |
| Saved                 | The bar goes, and a toast says `Saved.`                                       |
| Not saved             | The bar says why. A setting that works at once goes back, and a toast says so |
| Leaving unsaved       | A dialog asks; the button that stays on the page has the focus                |

Each one is a story of its own under
[Examples / Account settings](https://aozame-io.github.io/soroe/demo/ui/?path=/story/examples-account-settings--saving).

## What the sample leaves to you

- The requests, and what your server allows: every `later` in the sample
- Keeping the picture: `onSave` of `AvatarUpload` gets it, cut and small, as a `Blob`
- The QR code of two-step verification: the address in [`QrCode`](../components/codes.md) comes from your server. Keep the key as text beside it
- Payment: the card is typed on the page of your payment service, never in your own form
