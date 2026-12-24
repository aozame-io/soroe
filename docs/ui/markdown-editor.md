# Markdown editor

`MarkdownEditor` is a field for writing Markdown, with buttons for the signs and a preview. It comes from
`@soroe/markdown`, the package of [`Markdown`](./markdown.md), which draws the preview.

> `@soroe/markdown` is not on npm yet. It comes with the first version after its name is registered; until then it is
> in the repository, in `packages/markdown`.

```tsx file=src/Note.tsx live=330
import { MarkdownEditor } from '@soroe/markdown/react';
import { useState } from 'react';

export default function Note() {
  const [text, setText] = useState('Tea for the meeting\n\n- Order **green tea**\n- Wash the cups');
  return <MarkdownEditor aria-label="Note" value={text} onChange={setText} />;
}
```

For Preact import from `@soroe/markdown/preact`, for hono/jsx from `@soroe/markdown/hono`. The editor keeps what is
typed and listens to keys, so in a React framework with server components it is a client component.

- **A plain text field.** What is typed is the Markdown itself, in a `<textarea>`. Input methods, undo, spell
  checking, dictation and the keyboard of a phone work as in any other field; see
  [Japanese and other input methods](#input-methods)
- **Buttons that write the signs.** Nobody has to know that bold is `**`. A button pressed again takes its signs
  away
- **Usable without a mouse.** The row of buttons is a toolbar with one stop for the Tab key, and the Tab key is
  never taken by the field

`MarkdownEditor` takes these props:

<!-- props: MarkdownEditorProps -->

## Buttons and keys

| Button        | Shortcut   | What it writes                                                                  |
| ------------- | ---------- | ------------------------------------------------------------------------------- |
| Bold          | `Ctrl` `B` | `**` around the selection                                                       |
| Italic        | `Ctrl` `I` | `*` around the selection                                                        |
| Strikethrough |            | `~~` around the selection                                                       |
| Heading       |            | `##` before the line                                                            |
| Quote         |            | `>` before each line                                                            |
| Code          | `Ctrl` `E` | `` ` `` around the selection; around several lines, a fence on lines of its own |
| Link          | `Ctrl` `K` | `[selection](url)`, with `url` selected to type or paste over                   |
| Bulleted list |            | `-` before each line                                                            |
| Numbered list |            | `1.`, `2.`, … before each line                                                  |
| Task list     |            | `- [ ]` before each line                                                        |

A sign before a line is followed by a space. On a Mac, an iPhone and an iPad the shortcuts are pressed with `⌘` in place of `Ctrl`. `Ctrl` with a letter moves
the caret there, and is left alone.

While the caret is in the field, these keys belong to the editor and not to the browser: in Firefox `Ctrl` `K`, for one,
no longer goes to the search bar. Anywhere else on the page they do what they always do.

- **Signs around words** go just around the words: spaces at the ends of the selection stay outside, because
  `** bold **` is not bold. With nothing selected, the pair is written and the caret stands between the two.
  Pressed again, the signs go, and the same words are selected
- **Signs before lines** are written before every line the selection touches. Empty lines between them are skipped.
  When all those lines already have the sign, the button takes it away. A list changes its kind: a numbered list on
  a bulleted one replaces the `-`, and keeps how far each line is indented
- **Enter in a list** starts the next item with the same sign: the next number, or an empty box. Enter on an item
  with nothing in it takes the sign away, which ends the list. A quote goes on in the same way
- **A link** made from a selected address (`https://…`) puts it in the brackets for the address, and the caret
  waits for the words

Every change is written as typing is, so the undo of the browser takes it back, one button at a time.

The Tab key leaves the field, as in every other field: a field that keeps it holds people who use only the
keyboard. In the row of buttons the arrow keys, Home and End move from button to button, and Tab comes back to the
one that was used last.

## Japanese and other input methods {#input-methods}

An input method composes a word before it is in the text: Japanese is typed as kana and turned into kanji with the
space bar, and Enter takes the word. The editor does nothing of its own until the word is taken:

- Enter that takes a word does not start a list item
- A shortcut pressed in the middle of a word writes no signs into it
- An app that keeps the text (`value`) does not break the word that is being composed

Bold and italic work inside Japanese and Chinese text, where words are not parted by spaces: `これは**強調**です`. For
that reason italic is written with `*` and not `_`, which Markdown reads only at the edge of a word.

One thing is left to Markdown: when the first or the last selected character is a bracket or another punctuation
mark, and a letter stands on its other side, CommonMark does not read the signs as bold (`これは**「強調」**です`).
The preview shows it.

## In a form

In a [`FormField`](./forms.md) the editor gets its label, a hint and what is wrong. With `name`, the text is sent
with the form, also while the preview is open.

```tsx file=src/CommentForm.tsx live=330
import { MarkdownEditor } from '@soroe/markdown/react';
import { Button, FormField } from '@soroe/ui/react';

export default function CommentForm() {
  return (
    <form action="/comments" method="post">
      <FormField label="Comment" hint="Markdown works here.">
        {(control) => <MarkdownEditor {...control} name="comment" rows={4} />}
      </FormField>
      <Button type="submit">Send</Button>
    </form>
  );
}
```

Without `value`, the editor keeps the text itself and begins with `defaultValue`. `readOnly` shows a text that can
be previewed and not changed; `disabled` turns the whole editor off.

## The preview

The last button shows the text as it will be read, and brings the field back when pressed again. It is drawn by
[`Markdown`](./markdown.md), so a text from anybody is as safe there as where it is shown later. Give `viewer` the
props that the page uses to show the text, so that both read it in the same way:

```tsx file=src/CommentField.tsx
import { MarkdownEditor } from '@soroe/markdown/react';

export default function CommentField() {
  return (
    <MarkdownEditor
      aria-label="Comment"
      name="comment"
      viewer={{ headingLevel: 3, breaks: true, images: false }}
    />
  );
}
```

While the preview is open, the buttons for the signs wait. `preview={false}` leaves the button out, for an app that
shows the text beside the field itself.

## Words

The names of the buttons are English, Japanese or Chinese, by the locale of the [`UiProvider`](./install.md) or the
`lang` of the page. `words` gives others, or those of another language:

```tsx file=src/Notiz.tsx
import { MarkdownEditor } from '@soroe/markdown/react';

export default function Notiz() {
  return (
    <MarkdownEditor
      aria-label="Notiz"
      words={{ bold: 'Fett', italic: 'Kursiv', preview: 'Vorschau' }}
    />
  );
}
```

## What it does not do

- It does not show the text formatted while it is typed: the field shows Markdown, the preview shows the result.
  The [rich text editor](./rich-text-editor.md) does, and gives the same Markdown
- It does not upload pictures or files. A picture is written as `![description](address)`
- It does not color the signs
- It writes no table. One typed by hand is read by `Markdown`
