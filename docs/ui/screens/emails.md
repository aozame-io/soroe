# Account emails

The mails that an account sends: to confirm an address, to sign in, to say that something about the account changed.
Each one is a subject, the line that the list of mails shows after it, HTML and plain text, in English, Japanese and
Chinese.

They are a sample to copy, not a part of `@soroe/ui`. The code is in
[`packages/ui-catalog/stories/emails`](https://github.com/aozame-io/soroe/tree/main/packages/ui-catalog/stories/emails),
and the [catalog](https://aozame-io.github.io/soroe/demo/ui/?path=/docs/examples-account-emails--docs) shows every mail in
light and dark colors, wide and narrow, and as text. It needs no package: the files are plain TypeScript that returns
strings, and run wherever your server runs. Nothing in them sends a mail.

## The mails

| Name                         | Sent when                                       | What it holds                                                     |
| ---------------------------- | ----------------------------------------------- | ----------------------------------------------------------------- |
| `verifyEmail`                | Someone signs up                                | A link, for 24 hours                                              |
| `signInCode`                 | A sign-in asks for a code                       | A code of 6 digits, for 10 minutes                                |
| `resetPassword`              | Someone asks to reset a password                | A link, for 1 hour                                                |
| `passwordChanged`            | The password was changed                        | When, the device, the place; a link to reset it                   |
| `newSignIn`                  | A device that was not seen before signs in      | When, the device, the place; a link to the devices                |
| `twoStepOn`, `twoStepOff`    | Two-step verification is turned on or off       | The second step; a link to the security settings                  |
| `invite`                     | A member invites an address                     | Who invites, into what, as what; a link, for 7 days               |
| `changeEmail`                | Someone asks for a new address (to the new one) | A link, for 24 hours                                              |
| `emailChanged`               | The same moment (to the old one)                | The new address in part; a link to stop the change, for 7 days    |
| `deleteScheduled`, `deleted` | Deleting the account is asked for, and done     | The day; a link to keep the account                               |
| `welcome`                    | The address is confirmed                        | A link to the app, and one to two-step verification               |
| `paymentFailed`              | A payment does not go through                   | The amount, the day of the next try; a link to the payment method |
| `receipt`                    | A payment is received                           | Number, day, plan, period, amount                                 |

The times are values that you pass, not a part of the words.

## Send one

Copy the folder, then make a mail and hand it to whatever sends your mails. Send the HTML and the text together, as
the two versions of one mail.

```ts nocheck
import { email } from './emails/email';
import { en } from './emails/wordsEn';

const brand = {
  name: 'Example App',
  url: 'https://app.example.com/',
  // Links may only go to these hosts
  hosts: ['app.example.com'],
  helpUrl: 'https://app.example.com/help',
};

const mail = email('resetPassword', en, brand, {
  email: user.email,
  url: `https://app.example.com/reset?token=${token}`,
  hours: 1,
});
await send({ to: user.email, subject: mail.subject, html: mail.html, text: mail.text });
```

What to change in the copy:

- **The words** are in `wordsEn.ts`, `wordsJa.ts` and `wordsZh.ts`, one text for each part of each mail. `{name}`
  marks where a value goes
- **The colors and sizes** are in `theme.ts`. They are the tokens of Soroe UI as plain values; a test in the repository
  compares the two
- **The list of mails** is in `mails.ts`. A mail is a list of blocks: `text`, `button`, `code`, `facts` (label and
  value), `note` (in a box; `tone: 'warning'` for what must not be skipped) and `link`. The HTML and the text are both
  written from that list, so the two always say the same

Write dates, times and amounts of money as texts before you pass them, with `Intl` and the language of the receiver,
and say the time zone: "24 December 2026 at 09:30 JST". The receiver may be anywhere.

## Why not the components

A mail program is not a browser. What the sample is built around:

- **No CSS variables, and sometimes no `<style>` at all.** Gmail reads `<style>` only in `<head>`, and drops it for
  accounts of other providers in its phone app. So every color and size is written on its element, as a value. The
  components of Soroe UI get theirs from variables and CSS Modules, and cannot be used as they are
- **Tables for the layout.** The Outlook for Windows that draws mails with Word knows no `max-width` and no
  `border-radius`. The card is a table as wide as the window, at most 560px; in that Outlook a second table of a fixed
  width stands around it
- **Round corners where they are drawn.** The card, the button and the boxes have `border-radius`. Where it is not
  drawn they are the same boxes with square corners; nothing else moves
- **Dark colors as an offer.** The mail says that it has both (`color-scheme`) and gives the dark ones for
  `prefers-color-scheme`. Apple Mail follows that. Gmail removes the rule, and on phones changes the colors by itself.
  The mail holds no picture and no color that carries meaning alone, so it stays readable in both cases
- **No pictures.** The name of the product is text. If you add a logo, give it `alt`, `width` and `height`, and look at
  the mail with pictures turned off, which is how many programs first show it
- **Small.** A mail is under 20 KB; Gmail cuts a mail off after 102 KB

Three ways to write such HTML were compared. Components drawn to a string (JSX) keep the code familiar, but a mail
needs attributes and comments that JSX does not write (`bgcolor`, `<!--[if mso]>`), and it would tie the sample to one
of the three frameworks. Writing CSS and moving it into `style` attributes with a tool adds a package and a build
step. Functions that return strings need neither, and the whole mail can be read in one file, so the sample uses
those.

## Values from outside

A mail is written by you, but names, addresses and links come from elsewhere: from the receiver, and in an invitation
from somebody the receiver may not know.

- **A value is shown as one line of text.** Line ends and other control characters become a space, marks that turn the
  direction of the text around are removed, and more than 200 letters are cut. In the HTML it is escaped. A name
  such as `<a href="…">` shows as those letters
- **The subject is one line.** A line end in it would start a new header of the mail
- **A value is never read as words.** `{url}` typed as a name stays those five letters. A name without a value stops
  the mail, so that "Hello {name}" is never sent
- **A link is `https`, on one of your hosts, without a name or a password before the host.** Anything else throws, and
  no mail is made. Without `hosts` every `https` address is allowed
- **The button holds only your words**, not the name of a team or a person

Not handled: a name that only looks like an address. `evil.example` as the name of a team stays those letters, but
some mail programs make them a link. Refuse such names where they are typed in.

`maskEmail('aoi@example.org')` gives `a••@example.org`. The mail to the old address uses it: that address may belong
to somebody else by now.

## What the words do

Mails about an account are what phishing imitates. Each mail of the sample:

- says what happened and holds one thing to do, with the address written out below the button
- says how long the link or the code works
- says what to do when the mail is not expected, in a box of its own: mostly nothing, and "reset your password" when
  somebody else may be in the account
- never asks for a password, a code or a card number in reply, and the mails with a code or a payment say so
- says why it came, and to which address

Also: the code is not in the subject, which a locked phone shows. A change of the address goes to both addresses, and
the old one can stop it for 7 days. Send the mail to reset a password only when the address has an account, and let
the page that asks for it say the same in both cases, so that nobody learns from it who has an account.

The sample does not cover what makes a mail trusted before it is opened: SPF, DKIM and DMARC for the domain that
sends, and a sender address on that domain. It also holds no legal text. What a receipt or an invoice must say
differs by country.

## What was checked

- In Chromium: all 15 mails in the three languages, 320px, 375px and 700px wide, in light and dark colors, and once
  more with `<style>` removed. Nothing is wider than the window, and no text is smaller than 12px
- By tests: every value and every link from outside (above), the colors against the tokens, a contrast of 4.5 to 1 for
  every text, the same content in HTML and text, and the same parts in the three languages

Not checked: a real mail program. Not Gmail, Outlook (neither the one with Word nor the new one), Apple Mail or any
other, and not what the programs do when they change colors for a dark mode by themselves. What is written above about
them comes from their documentation and from published tables of what they support. Before you send these to people,
send them to yourself and look at them where your users read mail. The Chinese has not been read by a native speaker.
