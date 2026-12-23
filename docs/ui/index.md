---
layout: home
title: Components for React, Preact and hono/jsx
hero:
  name: Soroe UI
  text: Components for React, Preact and hono/jsx
  tagline: More than 80 accessible components for everyday web apps. No dependencies, no CSS to import, nothing to set up in your bundler.
  actions:
    - theme: brand
      text: Install
      link: /ui/install
    - theme: alt
      text: See the components
      link: /ui/components/
    - theme: alt
      text: Open the catalog
      link: /demo/ui/
      target: _self
---

## Try it

```tsx file=src/Invite.tsx live
import { Badge, Button, Card, FormField, Heading, Stack, TextField } from '@soroe/ui/react';
import { useState } from 'react';

export default function Invite() {
  const [members, setMembers] = useState(['Aoi']);
  const [error, setError] = useState('');

  function invite(form: FormData) {
    const name = String(form.get('name')).trim();
    setError(name === '' ? 'Write a name.' : '');
    if (name !== '') setMembers((all) => [...all, name]);
  }

  return (
    <Card>
      <Stack>
        <Heading level={2}>Members</Heading>
        <Stack row gap="s">
          {members.map((name) => (
            <Badge key={name}>{name}</Badge>
          ))}
        </Stack>
        <form action={invite} noValidate>
          <Stack>
            <FormField label="Name" required="Required" error={error}>
              {(control) => <TextField {...control} name="name" />}
            </FormField>
            <Stack row>
              <Button type="submit" tone="primary">
                Invite
              </Button>
            </Stack>
          </Stack>
        </form>
      </Stack>
    </Card>
  );
}
```

On the website, the examples in this guide run in the page, with exactly the code below them, inside a `UiProvider` for `en-US`. Try them with
the keyboard, and in the dark theme.

## What you get

- **Accessible by default.** Names, roles, focus and keys follow the ARIA patterns. The goal is WCAG 2.2 AA; see
  [Accessibility](./accessibility.md) for what is tested and what is not yet
- **Your language.** Dates, digits and direction follow the country. The words of the components come in English,
  Japanese and Simplified Chinese, and you can give any other; see [Languages](./languages.md)
- **Your look.** Give `UiProvider` your colors, corners and fonts, in light and dark, and a component a `size` or an `accent` of its own; see [Theming](./theming.md).
  Your CSS always wins over the CSS of the components
- **The browser first.** Dialogs, popovers and disclosures are the browser's own. Some of them work before
  the JavaScript of the page has loaded

Soroe's own screens are built with it. You do not need Soroe, the component catalog, to use Soroe UI, and the other way round.

## When something else is a better fit

- You need charts, a rich text editor or a scheduler. They are not part of it, and not planned
- You want components without any style, to draw everything yourself. Soroe UI has a look of its own
- You support browsers from before 2025; see [Browsers](./install.md#browsers)
- You need a stable API today. Until 1.0, names and props can still change between versions

## Next

1. [Install it](./install.md) in your app
2. Look through the [components](./components/index.md)
3. Build a [form](./forms.md)

The [Soroe UI catalog](https://aozame-io.github.io/soroe/demo/ui/) shows every component in every state.
