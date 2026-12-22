# Forms

_Added after 0.0.3 ([what's new](../whats-new.md))._

`FormField` gives a control its label, its hint and its error, and ties them together for screen readers. It
hands your function an object: spread that on the control.

```tsx file=src/Email.tsx live
import { FormField, TextField } from '@soroe/ui/react';

export default function Email() {
  return (
    <FormField label="Email" required="Required" hint="We only write about your order.">
      {(control) => <TextField {...control} type="email" name="email" autoComplete="email" />}
    </FormField>
  );
}
```

- `label` is always there. A placeholder does not replace it: it goes away when the user types
- `required` is the word that is shown, in your language. It also marks the control as required
- `hint` says what to write, before anything goes wrong
- `error` says what is wrong and what to do. While it is there, the control is marked as invalid

<!-- props: FormField -->

## Check and send

Check when the form is sent, not at every key. Say what is wrong at each field, and move the focus to
the first one that needs a change:

```tsx file=src/SignUp.tsx live
import {
  Button,
  Choice,
  Fieldset,
  FormField,
  Notice,
  PasswordField,
  Stack,
  TextField,
} from '@soroe/ui/react';
import { useRef, useState } from 'react';

type Errors = { email?: string; password?: string; terms?: string };

function check(form: FormData): Errors {
  const errors: Errors = {};
  if (!String(form.get('email')).includes('@')) errors.email = 'Write an address with an @.';
  if (String(form.get('password')).length < 8) errors.password = 'Use 8 characters or more.';
  if (form.get('terms') === null) errors.terms = 'Accept the terms to go on.';
  return errors;
}

export default function SignUp() {
  const form = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [accepted, setAccepted] = useState(false);
  const [done, setDone] = useState(false);

  function send() {
    if (form.current === null) return;
    const found = check(new FormData(form.current));
    setErrors(found);
    const [first] = Object.keys(found);
    setDone(first === undefined);
    if (first !== undefined) {
      form.current.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();
    }
  }

  return (
    <form
      ref={form}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      <Stack>
        <FormField label="Email" required="Required" error={errors.email}>
          {(control) => <TextField {...control} type="email" name="email" autoComplete="email" />}
        </FormField>
        <FormField
          label="Password"
          required="Required"
          hint="8 characters or more"
          error={errors.password}
        >
          {(control) => (
            <PasswordField
              {...control}
              name="password"
              autoComplete="new-password"
              showLabel="Show password"
            />
          )}
        </FormField>
        <Fieldset legend="Terms" error={errors.terms}>
          <Choice type="checkbox" name="terms" checked={accepted} onChange={setAccepted}>
            I accept the terms
          </Choice>
        </Fieldset>
        <Stack row>
          <Button type="submit" tone="primary">
            Create account
          </Button>
        </Stack>
        {done ? <Notice tone="success">Your account is ready.</Notice> : null}
      </Stack>
    </form>
  );
}
```

- `noValidate` turns off the bubbles of the browser, so that your own words show
- `Button` is `type="button"` unless you say otherwise. The one that sends the form needs `type="submit"`
- Check again on the server. The page can be changed by anyone who opens it

## Values

Two kinds of controls:

- **Like in HTML**: `TextField`, `TextArea`, `Select`, `Switch`, `NumberField`, `SearchField`, `PasswordField`, `CodeField`
  and `FileField` take the attributes of the element they are. Leave them alone and read a `FormData`, or
  hold the value yourself with `value` and an event
- **With a value**: all others, such as `Choice`, `Slider`, `ComboBox` and `DatePicker`, take a `value` (or `checked`) and
  call `onChange` with the new value, not with an event

In React, listen to a text field with `onChange` or `onInput`. In Preact and hono/jsx use `onInput`.

In a `FormData`, give the control a `name`. `ComboBox`, `MultiSelect`, `ListBox`, `ColorPicker` and `DateRangePicker` have none. Add a
hidden field for them:

```tsx file=src/CountryField.tsx
import { ComboBox, FormField, type ListItem } from '@soroe/ui/react';
import { useState } from 'react';

export function CountryField({ countries }: { countries: ListItem[] }) {
  const [country, setCountry] = useState<ListItem>();
  return (
    <>
      <FormField label="Country">
        {(control) => (
          <ComboBox
            {...control}
            items={countries}
            value={country}
            onChange={setCountry}
            openLabel="Show the list"
            countText={(count) => (count === 0 ? 'No results' : `${count} results`)}
          />
        )}
      </FormField>
      <input type="hidden" name="country" value={country?.id ?? ''} />
    </>
  );
}
```

## Several controls, one question

A `FormField` is for one control. For radio buttons, checkboxes, or the two ends of a range, the name of the
group matters as much as the name of each. That is what `Fieldset` is for:

```tsx file=src/Delivery.tsx live
import { Choice, Choices, Fieldset } from '@soroe/ui/react';
import { useState } from 'react';

const WAYS = [
  { id: 'post', title: 'By post, 2 to 3 days' },
  { id: 'shop', title: 'Pick up in the shop' },
];

export default function Delivery() {
  const [way, setWay] = useState('post');
  return (
    <Fieldset legend="Delivery" hint="You can change this until we send it.">
      <Choices>
        {WAYS.map(({ id, title }) => (
          <Choice
            key={id}
            type="radio"
            name="way"
            value={id}
            checked={way === id}
            onChange={() => setWay(id)}
          >
            {title}
          </Choice>
        ))}
      </Choices>
    </Fieldset>
  );
}
```

<!-- props: Fieldset -->

## With a form library

Anything that gives you a value, an error and a way to report a change fits. Pass its error to `FormField`, and
its value and handler to the control. The components keep no state that a library would have to know about.
