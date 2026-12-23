# @soroe/markdown

Markdown shown in the look of [Soroe UI](https://github.com/aozame-io/soroe/tree/main/packages/ui),
for React, Preact and hono/jsx.

This is an early version: names and props can still change.

```sh
bun add @soroe/markdown @soroe/ui   # or npm i, pnpm add, yarn add
```

```tsx
import { Markdown } from '@soroe/markdown/react';

export function Comment({ text }: { text: string }) {
  return <Markdown text={text} headingLevel={3} breaks />;
}
```

For Preact import from `@soroe/markdown/preact`, for hono/jsx from `@soroe/markdown/hono`. The colors
and sizes are the tokens of Soroe UI, so the page needs its `UiProvider`.

- **Safe for a text from anybody.** The text becomes elements, never HTML that the browser reads.
  HTML in it is shown as it was written. A link or a picture goes only to `https:`, `http:`, a mail
  address, a phone number or a path of the same site
- **What GitHub reads.** CommonMark, with tables, task lists, strikethrough and bare links
- **Drawn on a server.** Nothing waits for a script in the browser. In React it is a server component
- **Read without seeing it.** Headings start at the level you give, a wide table or a long line of
  code scrolls with the keyboard, and the box of a task is named by its words

[marked](https://github.com/markedjs/marked) reads the Markdown and comes inside the package; there
is nothing else to install.

Guide and props: <https://aozame-io.github.io/soroe/ui/markdown>.

## License

MIT. `THIRD_PARTY_NOTICES.md` has the license of marked.
