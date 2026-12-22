# Text and numbers

_Added after 0.0.3 ([what's new](../../whats-new.md))._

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
        {(control) => (
          <NumberField
            {...control}
            name="guests"
            min={1}
            max={8}
            defaultValue={2}
            decreaseLabel="Decrease"
            increaseLabel="Increase"
          />
        )}
      </FormField>
      <FormField label="Search the orders">
        {(control) => <SearchField {...control} name="search" clearLabel="Clear" />}
      </FormField>
      <FormField label="Password">
        {(control) => (
          <PasswordField
            {...control}
            name="password"
            autoComplete="current-password"
            showLabel="Show password"
          />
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

Set `autoComplete` wherever the browser may know the answer: `name`, `email`, `street-address`. It saves typing, and WCAG asks for it.

<!-- props: TextField TextArea NumberField SearchField PasswordField CodeField -->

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
