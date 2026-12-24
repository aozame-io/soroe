# @soroe/markdown

Markdown shown and written in the look of [Soroe UI](https://github.com/aozame-io/soroe/tree/main/packages/ui),
for React, Preact and hono/jsx: `Markdown` shows a text, `MarkdownEditor` is the field to write one, and
`RichTextEditor` is the field to write one as it will look.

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

## The editor

```tsx
import { MarkdownEditor } from '@soroe/markdown/react';

export function CommentField() {
  return (
    <MarkdownEditor
      aria-label="Comment"
      name="comment"
      viewer={{ headingLevel: 3, breaks: true }}
    />
  );
}
```

- **A plain text field.** Japanese, Chinese and every other input method, undo and spell checking
  work as in any field
- **Buttons and shortcuts** write the signs of Markdown and take them away again; Enter goes on with
  a list
- **A preview** drawn by `Markdown`, with the same props as where the text is shown later
- **A toolbar for the keyboard**: one stop for the Tab key, the arrows between the buttons

## The rich text editor

```tsx
import { RichTextEditor } from '@soroe/markdown/react/rich';

export function CommentField() {
  return <RichTextEditor aria-label="Comment" name="comment" />;
}
```

- **Written as it will look, kept as Markdown.** Bold is bold and a list is a list, and what the app
  gets is Markdown: `Markdown` shows it, and `MarkdownEditor` can open the same text
- **Japanese, Chinese and every other input method**: keys during a composition are left alone
- **Nothing is lost.** Markdown without a button (a table, HTML, a picture) stays as it was written
- **On its own path** (`…/react/rich`, `…/preact/rich`, `…/hono/rich`): it brings an editing engine,
  [ProseMirror](https://prosemirror.net/), which only a page that edits loads

Guide and props: <https://aozame-io.github.io/soroe/ui/markdown>,
<https://aozame-io.github.io/soroe/ui/markdown-editor> and
<https://aozame-io.github.io/soroe/ui/rich-text-editor>.

## License

MIT. `THIRD_PARTY_NOTICES.md` has the licenses of marked and of ProseMirror.
