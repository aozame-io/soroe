# Markdown

`@soroe/markdown` shows a text written in Markdown in the look of Soroe UI. It is a package of its own, so an app
without Markdown carries none of it.

> `@soroe/markdown` is not on npm yet. It comes with the first version after its name is registered; until then it is
> in the repository, in `packages/markdown`. The [Markdown editor](./markdown-editor.md) and the
> [rich text editor](./rich-text-editor.md) are in the same package.

```sh
bun add @soroe/markdown @soroe/ui
```

```tsx file=src/Recipe.tsx live=340
import { Markdown } from '@soroe/markdown/react';

const recipe = `# Brewing tea

Good tea needs **fresh water** and a little patience.

1. Warm the pot with hot water, then pour it out
2. Add the leaves and the water
3. Wait, then pour through a strainer

> Water that is still boiling makes green tea bitter.

More in the [guide to tea](https://example.com/tea).`;

export default function Recipe() {
  return <Markdown text={recipe} />;
}
```

For Preact import from `@soroe/markdown/preact`, for hono/jsx from `@soroe/markdown/hono`. The colors and sizes are
the tokens of Soroe UI, so the page needs the [`UiProvider`](./install.md) of your app.

- **Safe for a text from anybody.** The text becomes elements, never HTML that the browser reads; see
  [A text from anybody](#a-text-from-anybody)
- **Complete in the HTML.** A server writes the whole text, and no script waits in the browser. In a React framework
  with server components, `Markdown` is one
- **Read without seeing it.** Headings keep their order, a wide table and a long line of code scroll with the
  keyboard, and the box of a task is named by its words

`Markdown` takes these props:

<!-- props: MarkdownProps -->

## What it reads

It reads [CommonMark](https://commonmark.org/), and what GitHub adds to it: tables, task lists, strikethrough, and
addresses that are links without any mark.

```tsx file=src/Week.tsx live=330
import { Markdown } from '@soroe/markdown/react';

const week = `| Tea | Water | Minutes |
| :-- | :-: | --: |
| Green | 80 °C | 2 |
| Black | 95 °C | 4 |

- [x] Order green tea
- [ ] Try the ~~oolong~~ herbal blend

Questions to tea@example.com, or see https://example.com/tea.`;

export default function Week() {
  return <Markdown text={week} />;
}
```

- A table says how each column is aligned. When it is wider than its place it scrolls there, also with the keyboard,
  and its columns are its name for screen readers
- The box of a task shows what is done. It cannot be pressed: the text is shown, not edited
- Code keeps every character as it was typed. The language after the fence is the class `language-…` of the
  `<code>`, which is what highlighters look for; `Markdown` colors nothing itself. `code` hands the blocks over to a viewer
  with colors: see [In a chat and in Markdown](./code.md#markdown)
- A line end in a paragraph is a space, as in HTML. Between two characters of Japanese or Chinese it is nothing,
  because those are written without spaces
- Of the named character references, those of HTML 4 are read (`&copy;`, `&nbsp;`, `&rarr;` and 250 more), and all
  numeric ones (`&#169;`). Another name is shown as it was written

Not read: footnotes, math, and the alerts of GitHub (`> [!NOTE]`). A footnote is shown as its text.

## Headings in a page {#headings}

A page has one `<h1>`, and a text from a field in a database should not bring a second one. `headingLevel` is the
level a `#` gets: with `headingLevel={3}`, `#` is an `<h3>` and `##` an `<h4>`. The sizes stay those of the text,
so a `#` is still the largest. No heading goes past `<h6>`.

## A text from anybody

`Markdown` is made for texts that your visitors wrote: comments, descriptions, answers of a language model. Whatever
the text is, nothing in it runs.

```tsx file=src/Comment.tsx live=300
import { Markdown } from '@soroe/markdown/react';

const comment = `# Thanks!
This worked for me.

<img src="x" onerror="alert('hello')">

[Click here](javascript:alert('hello')) to see what I mean.
![A photo of my cup](https://example.com/cup.jpg)`;

export default function Comment() {
  return <Markdown text={comment} headingLevel={3} breaks images={false} newTab />;
}
```

- **HTML is never run.** HTML in the text is shown as it was written, in the letters of code. A comment
  (`<!-- … -->`) is left out, and `<br>` breaks the line, which is the only way to do so in a table. The text is
  never given to the browser as HTML, so there is nothing to sanitize and nothing to get past
- **A link goes only where a text from anybody may lead**: to `https:` and `http:`, to a mail address (`mailto:`), a
  phone number (`tel:`), or a path of your own site. A link to anything else, such as `javascript:` or `data:`, is
  only its words. Capitals, tabs and character references in the address do not get it through
- **A picture comes only from `https:`, `http:` or your own site.** A picture from elsewhere tells its server who
  opened the text, and when. With `images={false}` no picture is loaded; each is a link with its description
- **A text that cannot be read is shown as it was written.** A text nested thousands of levels deep does not stop
  the page

`breaks` makes every line end a line break, as in a comment on GitHub or in a chat. `newTab` opens links in a new
tab, with `rel="noopener noreferrer"`.

What the app still decides: where the links of strangers may go. `Markdown` lets through every address on the web,
also one that pretends to be your site.

## hono/jsx on a server

A page that hono/jsx draws on a server without a bundler for CSS puts `<MarkdownStyles />` on the page once, inside
`UiProvider`. Everywhere else importing `Markdown` brings its styles, and `MarkdownStyles` draws nothing. A page
without a build at all links `@soroe/markdown/styles.css` after `@soroe/ui/styles.css`.

<!-- props: MarkdownStylesProps -->

## What is inside

[marked](https://github.com/markedjs/marked) reads the Markdown; only its reader is used, not the part that writes
HTML. It comes inside the package, so there is nothing else to install. An app that shows Markdown gets about 22 KB
more script, compressed.
