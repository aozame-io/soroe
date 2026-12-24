# Sign in

Screens for everything around signing in, to copy into an app and change: 44 of them, in every state. They are made
of the components of Soroe UI only, without any CSS, and they do not sign anyone in: your app talks to its server or
to its sign-in service, and passes in what that answered.

See them in the [catalog](https://aozame-io.github.io/soroe/demo/ui/?path=/docs/examples-sign-in-sign-in--docs), under
"Examples / Sign in". The code is in
[`packages/ui-catalog/stories/auth/`](https://github.com/aozame-io/soroe/tree/main/packages/ui-catalog/stories/auth).

| Group                 | Screens                                                                                                             | File                           |
| --------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| Sign in               | Sign in, with other services and a passkey, mistakes, refused, sending, too many tries                              | `signIn.tsx`, `providers.tsx`  |
| Sign up               | Sign up, check your email, code from the email, joining from an invitation, first setup                             | `signUp.tsx`, `firstSetup.tsx` |
| Two-step verification | Code from an app, by text message or by email, passkey or security key, backup code, choosing another way           | `twoSteps.tsx`, `resend.tsx`   |
| Company sign-in       | Work address first, only through the company, on the way there, back without being signed in                        | `sso.tsx`                      |
| Password reset        | Ask, the mail is sent, the new password, done, a link that does not work any more                                   | `reset.tsx`, `strength.ts`     |
| Accounts and sessions | Choose an account, remove one, switch while signed in, choose a team, sign in again, signed out, an account on hold | `accounts.tsx`, `sessions.tsx` |

Every screen is a component that takes what happened as props (`busy`, `error`, `mistakes`) and tells what the user
did (`onSubmit`). `frame.tsx` holds the page they share, and `flow.tsx` joins some of them with a made-up server.

Turning two-step verification on, changing a password while signed in and the list of devices are settings screens.
For a dead end such as "You have no access", use an error screen.

## The form

The page is an `AppLayout` with `width="s"` and `center`, and the form is a `Card`. A `Stack` makes the buttons as
wide as the fields.

```tsx file=src/SignIn.tsx live=460
import {
  Button,
  Card,
  FormField,
  Heading,
  Link,
  Notice,
  PasswordField,
  Separator,
  Stack,
  TextField,
} from '@soroe/ui/react';
import { useState, type FormEvent } from 'react';

export default function SignIn() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    // Your server answers here. This one always says no.
    setTimeout(() => {
      setBusy(false);
      setError('The email or the password is not right.');
    }, 600);
  }

  return (
    <Stack style={{ maxWidth: 360 }}>
      <Heading level={2}>Sign in</Heading>
      <Card>
        <form noValidate onSubmit={send}>
          <Stack>
            {error && (
              <Notice tone="danger" alert>
                {error}
              </Notice>
            )}
            <FormField label="Email">
              {(control) => (
                <TextField
                  {...control}
                  name="email"
                  type="email"
                  autoComplete="username"
                  readOnly={busy}
                />
              )}
            </FormField>
            <FormField label="Password">
              {(control) => (
                <PasswordField
                  {...control}
                  name="password"
                  autoComplete="current-password"
                  readOnly={busy}
                />
              )}
            </FormField>
            <Button type="submit" tone="primary" busy={busy}>
              Sign in
            </Button>
            <Separator>or</Separator>
            <Button disabled={busy}>Sign in with a passkey</Button>
            <Link href="#forgot">Forgot your password?</Link>
          </Stack>
        </form>
      </Card>
    </Stack>
  );
}
```

- Give each field its `autoComplete`, and never stop pasting. Then a password manager fills the form in, and
  nothing has to be remembered or typed over ([WCAG 3.3.8](https://www.w3.org/TR/WCAG22/#accessible-authentication-minimum))
- While the form is sent, the fields are `readOnly` and the button is `busy`: what was typed stays readable, the
  focus stays where it is, and a second press does nothing
- What the server refused is a `Notice` with `alert` above the fields. What is wrong with one field is the `error`
  of its `FormField`, and the first such field gets the focus
- `noValidate` turns the browser's own bubbles off, so that the messages are yours and stay while they are corrected

| Field                           | `autoComplete`     | Component       |
| ------------------------------- | ------------------ | --------------- |
| Address, when signing in        | `username`         | `TextField`     |
| Password, when signing in       | `current-password` | `PasswordField` |
| Address, when signing up        | `email`            | `TextField`     |
| A new password                  | `new-password`     | `PasswordField` |
| A code from an app or a message | `one-time-code`    | `CodeField`     |
| A backup code                   | `off`              | `TextField`     |

Where only a new password is asked, as after a reset, put the address in the form too, read-only and with
`autoComplete="username"`. The password manager then saves the password under the right account.

## What the screens say

A screen must not tell a stranger who has an account.

- Signing in: one sentence for a wrong address and for a wrong password. "The email or the password is not right."
- Password reset: the same sentence for every address. "If an account uses this address, we have sent a link to it."
- Signing up: an address that already has an account goes on to "Check your email" like any other. The mail says
  that there is an account
- An account on hold: say so only after the password was right
- Too many tries: say how long to wait, and offer the password reset, which needs no waiting

The list of accounts on a device shows each address with most of it hidden (`a•••@example.com`). Where computers are
shared as a rule, keep no such list.

## The second step

`CodeField` is one field with `autoComplete="one-time-code"`. A phone offers the code from the message, a password
manager fills in its own, and six digits can be pasted at once. Six fields of one digit each can do none of that
reliably.

```tsx file=src/Code.tsx live=300
import { Button, Card, Choice, CodeField, FormField, Link, Stack } from '@soroe/ui/react';

export default function Code() {
  return (
    <Stack style={{ maxWidth: 360 }}>
      <Card>
        <form onSubmit={(event) => event.preventDefault()}>
          <Stack>
            <FormField label="Verification code" hint="Sent to •••• 5678">
              {(control) => <CodeField {...control} name="code" />}
            </FormField>
            <Choice type="checkbox" name="trust" value="yes">
              Do not ask again on this device for 30 days
            </Choice>
            <Button type="submit" tone="primary">
              Verify
            </Button>
          </Stack>
        </form>
      </Card>
      <Link href="#other-ways">Use another way</Link>
    </Stack>
  );
}
```

- Every screen of the second step leads to the other ways the account has, and from there to getting the account back
- "Do not ask again on this device" starts off
- The button that sends a code again is off for a while after each sending (`resend.tsx`). The server has to keep to
  the same wait
- For a passkey or a security key the browser shows its own window: the screen has one button that asks for it, and
  says what to do when that did not work

## A new password

Ask for it once: the button in `PasswordField` shows what was typed, so a second field to type it again only adds
work. Say the rule before a mistake, and make the rule a length. `PasswordStrength` shows how strong the password is
while it is typed, as four steps and in words; screen readers hear the words when they change.

```tsx file=src/NewPassword.tsx live
import { FormField, PasswordField, PasswordStrength } from '@soroe/ui/react';
import { useState } from 'react';

const TEXTS = [
  '',
  'Too easy to guess. Use 12 or more characters.',
  'Weak. Make it longer.',
  'Good. A few more characters make it strong.',
  'Strong.',
] as const;

// Only the length: an app takes a library that knows common passwords.
function scoreOf(password: string): 0 | 1 | 2 | 3 | 4 {
  if (password === '') return 0;
  if (password.length >= 16) return 4;
  if (password.length >= 12) return 3;
  return password.length >= 8 ? 2 : 1;
}

export default function NewPassword() {
  const [password, setPassword] = useState('');
  const score = scoreOf(password);
  return (
    <FormField
      label="New password"
      hint={
        <>
          At least 8 characters.
          <PasswordStrength score={score} text={TEXTS[score]} />
        </>
      }
    >
      {(control) => (
        <PasswordField
          {...control}
          name="password"
          autoComplete="new-password"
          onChange={(event) => setPassword(event.currentTarget.value)}
        />
      )}
    </FormField>
  );
}
```

`PasswordStrength` only shows a score. Your app works it out: with a library such as zxcvbn-ts, and on the server,
which can also refuse a password that is known from a leak.

<!-- props: PasswordStrength -->

## Other services

The buttons of other services are plain `Button`s with a drawing and a text that the app passes in. No logo comes
with Soroe UI: the marks of such services have rules of their own for their colors, their sizes and the words beside
them. Take the drawing from the service, and follow its rules.

For signing in through a company's own page, ask for the work address first. Where the company allows nothing else,
show no password field, and when its page sends the user back without signing them in, say whom to ask and keep the
answer of that page for that person.
