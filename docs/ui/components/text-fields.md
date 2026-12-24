# Text and numbers

All of these take the attributes of an `<input>` or a `<textarea>`, and go into a
[`FormField`](../forms.md), which gives them their label.

```tsx file=src/Fields.tsx live
import {
  CodeField,
  FormField,
  NumberField,
  PasswordField,
  SearchField,
  Stack,
  TextArea,
  TextField,
} from '@soroe/ui/react';

export default function Fields() {
  return (
    <Stack>
      <FormField label="Name">
        {(control) => <TextField {...control} name="name" autoComplete="name" />}
      </FormField>
      <FormField label="Message" hint="A few lines are enough.">
        {(control) => <TextArea {...control} name="message" rows={4} />}
      </FormField>
      <FormField label="Guests">
        {(control) => <NumberField {...control} name="guests" min={1} max={8} defaultValue={2} />}
      </FormField>
      <FormField label="Search the orders">
        {(control) => <SearchField {...control} name="search" />}
      </FormField>
      <FormField label="Password">
        {(control) => (
          <PasswordField {...control} name="password" autoComplete="current-password" />
        )}
      </FormField>
      <FormField label="Code from the email">
        {(control) => <CodeField {...control} name="code" />}
      </FormField>
    </Stack>
  );
}
```

- `TextField`: one line. Set `type` to `email`, `url` or `tel`, so that phones show the right keyboard
- `TextArea`: several lines. With `code`, in a font of fixed width
- `NumberField`: an amount. Not for numbers that are names, such as a phone number or a zip code. Those are a
  `TextField` with `inputMode="numeric"`
- `SearchField`: Escape empties it
- `PasswordField`: a button shows what was typed. Set `autoComplete`, so that password managers know what to do
- `CodeField`: the digits from an email or a message, in one field, so that they can be pasted and filled in
- `PasswordStrength`: how strong a new password is while it is typed, below a `PasswordField`. See
  [A new password](../screens/sign-in.md#a-new-password)

Set `autoComplete` wherever the browser may know the answer: `name`, `email`, `street-address`. It saves typing, and WCAG asks for it.

<!-- props: TextField TextArea NumberField SearchField PasswordField CodeField -->

## An icon or a unit in the field

`before` and `after` of a `TextField` put an icon, a unit or a few characters into the field. A press on them goes to the field.

```tsx file=src/Parcel.tsx live
import { MailIcon } from '@soroe/icons/react';
import { FormField, Stack, TextField } from '@soroe/ui/react';

export default function Parcel() {
  return (
    <Stack>
      <FormField label="Mail address">
        {(control) => <TextField {...control} name="mail" type="email" before={<MailIcon />} />}
      </FormField>
      <FormField label="Weight (kg)">
        {(control) => <TextField {...control} name="weight" inputMode="decimal" after="kg" />}
      </FormField>
      <FormField label="Site">
        {(control) => <TextField {...control} name="site" before="https://" />}
      </FormField>
    </Stack>
  );
}
```

Screen readers do not read them with the name of the field, so the label says the unit too. A small button can go in `after`, and keeps its own press.

## Text that is changed where it stands

`InlineEdit` shows text that turns into a field: the title of a page, a name in a row. A press or Enter starts. Enter or leaving the field saves, and Escape takes the old text back.

```tsx file=src/Heading.tsx live
import { Heading, InlineEdit } from '@soroe/ui/react';
import { useState } from 'react';

export default function PageTitle() {
  const [title, setTitle] = useState('Quarterly report');
  return (
    <Heading level={2}>
      <InlineEdit label="Title" value={title} onSave={setTitle} placeholder="Add a title" />
    </Heading>
  );
}
```

`onSave` gets the new text, and is not called when nothing changed. It needs JavaScript in the browser, so on a page that hono draws on the server alone, use a `TextField` in a form.

While the text is sent to the server, set `busy`: the new text shows already, and cannot be changed until the answer is there. With an `error`, `value`
shows again with the sentence beside it, and the field starts with the text that was not saved.

<!-- props: InlineEdit -->

## Files

`FileField` is the file field of the browser. `DropZone` is a larger place to drop files on, and has the button of the browser in it for people
who do not drag.

```tsx file=src/Pictures.tsx live
import { DropZone, Notice, Stack } from '@soroe/ui/react';
import { useState } from 'react';

export default function Pictures() {
  const [files, setFiles] = useState<File[]>([]);
  const [refused, setRefused] = useState<File[]>([]);
  return (
    <Stack>
      <DropZone
        title="Drop pictures here, or choose them"
        hint="PNG or JPEG"
        accept="image/png,image/jpeg"
        multiple
        onFiles={(added) => {
          setFiles((all) => [...all, ...added]);
          setRefused([]);
        }}
        onRefuse={setRefused}
      />
      {refused.length > 0 ? (
        <Notice tone="warning">
          Not a PNG or JPEG: {refused.map(({ name }) => name).join(', ')}
        </Notice>
      ) : null}
      {files.length > 0 ? <span>{files.map(({ name }) => name).join(', ')}</span> : null}
    </Stack>
  );
}
```

The browser goes by the name of the file, so look at the content on the server.

<!-- props: DropZone FileField -->

### Files on their way

`UploadList` shows the files that were chosen: how far each has come, which ones failed, and buttons to stop, to try again and to take away. It sends
nothing. Your code does that, and tells it with `busy`, `progress`, `done` and `error`.

```tsx file=src/Attachments.tsx live=330
import { DropZone, Stack, UploadList, type Upload } from '@soroe/ui/react';
import { useState } from 'react';

export default function Attachments() {
  const [items, setItems] = useState<Upload[]>([
    { id: 'plan', name: 'plan.pdf', detail: '2.4 MB', busy: true, progress: 0.4 },
    { id: 'photo', name: 'photo.png', error: 'The connection was lost.' },
    { id: 'budget', name: 'budget.xlsx', detail: '48 KB', done: true },
  ]);
  const remove = (gone: Upload) => setItems((all) => all.filter(({ id }) => id !== gone.id));
  const send = (again: Upload) =>
    setItems((all) =>
      all.map((item) =>
        item.id === again.id ? { id: item.id, name: item.name, busy: true } : item,
      ),
    );
  return (
    <Stack gap="l">
      <DropZone
        title="Drop files here, or choose them"
        multiple
        onFiles={(files) =>
          setItems((all) => [
            ...all,
            ...files.map(({ name }) => ({ id: crypto.randomUUID(), name, busy: true })),
          ])
        }
      />
      <UploadList
        label="Attachments"
        items={items}
        onCancel={remove}
        onRemove={remove}
        onRetry={send}
      />
    </Stack>
  );
}
```

- `progress` goes from 0 to 1. Without it a ring turns, for when the size is not known
- `done` puts a check on a file that arrived. Leave it out while a file is only chosen and not sent
- What arrived and what failed is said to screen readers once
- People can add files while others are on their way. Where that must not be, give the `DropZone` `busy`: it takes no more, and keeps the focus

<!-- props: UploadList Upload -->
