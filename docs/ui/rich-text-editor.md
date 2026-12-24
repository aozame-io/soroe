# Rich text editor

`RichTextEditor` is a field for writing a text as it will look: bold is bold, a list is a list. What the app gets is
Markdown, the same as from the [Markdown editor](./markdown-editor.md), so [`Markdown`](./markdown.md) shows what
was written and nothing new has to be stored.

> `@soroe/markdown` is not on npm yet. It comes with the first version after its name is registered; until then it is
> in the repository, in `packages/markdown`.

```tsx file=src/Note.tsx live=330
import { RichTextEditor } from '@soroe/markdown/react/rich';
import { useState } from 'react';

export default function Note() {
  const [text, setText] = useState('Tea for the meeting\n\n- Order **green tea**\n- Wash the cups');
  return <RichTextEditor aria-label="Note" value={text} onChange={setText} />;
}
```

The editor is on a path of its own: `@soroe/markdown/react/rich`, `@soroe/markdown/preact/rich` or
`@soroe/markdown/hono/rich`. It brings an editing engine ([ProseMirror](https://prosemirror.net/)), about 110 KB
compressed together with the reader of Markdown and the buttons, and only a page that imports this path loads it. In
a React framework with server components it is a client component.

- **Markdown in, Markdown out.** `value` and `onChange` are Markdown text. An app can change between this editor and
  the Markdown editor, or offer both, over the same stored text
- **Japanese and other input methods work.** Keys pressed while a word is composed are left to the input method;
  see [Japanese and other input methods](#input-methods)
- **Nothing in the text runs.** HTML in the Markdown is shown as letters, and a link gets only an address that a
  link may have; see [What is kept](#what-is-kept)
- **Usable without a mouse.** The row of buttons is a toolbar with one stop for the Tab key, and the Tab key is
  never taken by the field

`RichTextEditor` takes these props:

<!-- props: RichTextEditorProps -->

## Buttons and keys

| Button        | Shortcut           | Typed at the start of a line |
| ------------- | ------------------ | ---------------------------- |
| Bold          | `Ctrl` `B`         |                              |
| Italic        | `Ctrl` `I`         |                              |
| Strikethrough | `Ctrl` `Shift` `X` |                              |
| Heading       |                    | `#` to `######` and a space  |
| Quote         |                    | `>` and a space              |
| Code          | `Ctrl` `E`         | three backticks              |
| Link          | `Ctrl` `K`         |                              |
| Bulleted list |                    | `-` and a space              |
| Numbered list |                    | `1.` and a space             |
| Task list     |                    | `[ ]` and a space            |

On a Mac, an iPhone and an iPad the shortcuts are pressed with `⌘` in place of `Ctrl`.

While the caret is in the field, these keys belong to the editor and not to the browser: in Firefox `Ctrl` `K`, for one,
no longer goes to the search bar. Anywhere else on the page they do what they always do.

- **The buttons show where the caret is.** In bold words the Bold button is pressed (`aria-pressed`), in a list the
  button of its kind. Pressed again, a button takes its format away
- **Code** with words selected marks them as code. With nothing selected it turns the paragraph into a block of
  code, and a block of code back into a paragraph. `Ctrl` `E` is for words only: it marks the selection, or what
  is typed next. `Shift` `Enter` leaves a block of code
- **A link** opens a row for its address under the buttons. Enter or Apply makes the link, Escape closes the row,
  and the caret is back in the text. `example.com` becomes `https://example.com`. On a link, the row shows its
  address and a button that removes the link
- **In a list** Enter starts the next item, and Enter on an empty item ends the list. `Ctrl` `]` moves an item one
  level in, `Ctrl` `[` one level out. `Ctrl` `Enter` checks a task, and so does its box
- **`Shift` `Enter`** breaks the line inside a paragraph
- **`Ctrl` `Z`** takes back the last change, `Ctrl` `Shift` `Z` or `Ctrl` `Y` does it again. Backspace right after
  a line turned into a list or a heading gives the typed signs back

The Tab key leaves the field, as in every other field: a field that keeps it holds people who use only the
keyboard. In the row of buttons the arrow keys, Home and End move from button to button, and Tab comes back to the
one that was used last.

To a screen reader the field is a text box of several lines (`role="textbox"`, `aria-multiline`). It takes its name
from `aria-label` or from the label of a `FormField`, and says when it is required, wrong or read-only.

## Japanese and other input methods {#input-methods}

An input method composes a word before it is in the text: Japanese is typed as kana and turned into kanji with the
space bar, and Enter takes the word. The editor does nothing of its own until the word is taken:

- Enter that takes a word does not start a paragraph or a list item
- A shortcut pressed in the middle of a word does not change it
- An app that keeps the text (`value`) does not break the word that is being composed: a new `value` waits until
  the word is taken

Bold and italic work inside Japanese and Chinese text, where words are not parted by spaces. The Markdown is
`これは**強調**です`.

This was checked in Chromium, with compositions sent the way an input method sends them, in React, Preact and
hono/jsx. It was not yet checked with a real input method on each system, in Safari and Firefox, with a screen reader
or on a phone.

## What is kept {#what-is-kept}

The Markdown that the editor writes reads back as the same text: the same blocks, words, links and code, and the
same emphasis on every letter and digit. And a text that was not written with the editor is not damaged by going
through it: `Markdown` shows the same letters in the same look, the same links and pictures, and as many headings,
list items, quotes, tables and boxes as before.

- **Markdown without a button stays as it was written.** A table, HTML, a picture, the line that gives the address
  of a link apart (`[1]: https://…`): the editor shows them as their Markdown, in a dashed frame, and writes them
  back letter by letter. They can be changed there as text
- **Spelling may change.** A list with `*` is written with `-`, a heading underlined with `===` is written with
  `#`, a link that names its address apart (`[words][1]`) is written with the address in it, and the room between
  list items is made even. The text reads the same
- **Emphasis is on words.** Markdown does not read `**「強調」**です` as bold, because the signs must touch a letter
  on one side. So the editor writes spaces, brackets and other punctuation at the ends of bold, italic and
  struck-through words outside the signs: `「**強調**」です`. The same goes for code at the end of bold words
- **Code inside a link** that has a backtick or `]:` in it is written as plain words
- **Empty paragraphs** and line breaks at the end of a block are not written: Markdown has no way to say them

A link made in the editor takes `http:`, `https:`, `mailto:`, `tel:` and addresses inside the site. Anything else,
such as `javascript:`, is refused in the row for the address. One that comes in with the Markdown stays in the
Markdown and gets no address in the page, here as in `Markdown`.

## In a form

In a [`FormField`](./forms.md) the editor gets its label, a hint and what is wrong. With `name`, the Markdown is
sent with the form.

```tsx file=src/CommentForm.tsx live=330
import { RichTextEditor } from '@soroe/markdown/react/rich';
import { Button, FormField } from '@soroe/ui/react';

export default function CommentForm() {
  return (
    <form action="/comments" method="post">
      <FormField label="Comment" hint="Lists and links work here.">
        {(control) => <RichTextEditor {...control} name="comment" rows={4} />}
      </FormField>
      <Button type="submit">Send</Button>
    </form>
  );
}
```

Without `value`, the editor keeps the text itself and begins with `defaultValue`. `readOnly` shows a text that can
be read and selected, and not changed; `disabled` turns the whole editor off.

A page written by a server shows the buttons and the text before any script runs, and sends the text with the form.
Editing begins when the script of the page has loaded.

## Words

The names of the buttons are English, Japanese or Chinese, by the locale of the [`UiProvider`](./install.md) or the
`lang` of the page. `words` gives others, or those of another language:

```tsx file=src/Notiz.tsx
import { RichTextEditor } from '@soroe/markdown/react/rich';

export default function Notiz() {
  return (
    <RichTextEditor
      aria-label="Notiz"
      words={{ bold: 'Fett', italic: 'Kursiv', linkAddress: 'Adresse des Links' }}
    />
  );
}
```

## What it does not do

- It has no buttons for tables, pictures, colors, sizes or alignment. Markdown has no colors and sizes, and what it
  has without a button is [kept as written](#what-is-kept)
- It does not upload pictures or files
- It does not let several people write in one text at the same time
- It gives no HTML. To show the text, give the Markdown to [`Markdown`](./markdown.md)
