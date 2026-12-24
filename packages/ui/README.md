# @soroe/ui

The components of [Soroe](https://github.com/aozame-io/soroe)'s own screens, for React, Preact and
hono/jsx. One package, no dependencies, and the same props and CSS in all three.

This is an early version: names and props can still change.

```sh
bun add @soroe/ui   # or npm i, pnpm add, yarn add
```

Import the components from the entry of your framework. Their styles come with them:

```tsx
import { Button, FormField, TextField } from '@soroe/ui/react';

export function Invite() {
  return (
    <form>
      <FormField label="Name">{(control) => <TextField {...control} name="name" />}</FormField>
      <Button type="submit" tone="primary">
        Invite
      </Button>
    </form>
  );
}
```

| Framework        | Import from        |
| ---------------- | ------------------ |
| React 19         | `@soroe/ui/react`  |
| Preact 11        | `@soroe/ui/preact` |
| hono/jsx, hono 5 | `@soroe/ui/hono`   |

- Put `UiProvider` around the app once, inside `<body>`. When hono renders on a server without a
  bundler for CSS, it writes the styles into the page. Everywhere else the bundler brings them, and
  `UiProvider` adds none.
- Give it the language, the country and the theme of your app:
  `<UiProvider locale="ja-JP" theme="system" words={{ ja }}>`. The components speak English; `ja` and
  `zhHans` are ready to import, and any other language is an object of the same shape. Inside,
  `useUi()` returns `{ locale, theme, setLocale, setTheme }` for a switch in your header.
- A bundler keeps only the components you use, and only their styles.
- With a strict Content-Security-Policy, give the nonce of `style-src` to hono's provider:
  `<UiProvider nonce={nonce}>`.
- `@soroe/ui/styles.css` has all the styles in one file, for a page that no bundler makes, such as
  React or Preact drawn only on a server. Link it only there (in hono with
  `<UiProvider styles={false}>`), or the page gets the styles twice.
- All CSS is in `@layer soroe`, so your own CSS wins.

For the text and background of the page, use the same values:

```css
body {
  margin: 0;
  font: var(--soroe-text-m) / 1.45 var(--soroe-font);
  color: var(--soroe-text);
  background: var(--soroe-bg);
}
```

## License

MIT

The names and search words of the emoji picker (`emoji/`) are data of the Unicode Consortium (emoji-test.txt of Emoji 17.0, the
annotations of CLDR 49) under the Unicode License v3: `emoji/LICENSE-UNICODE.txt`. The fonts (`fonts/`) are under the SIL Open
Font License 1.1: `fonts/OFL.txt`.
