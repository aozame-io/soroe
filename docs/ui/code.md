# Code and changes

`@soroe/code` shows code in the look of Soroe UI, in the colors of its language and with line numbers. It also shows
what changed between two texts. It is a package of its own, so an app without code carries none of it.

> `@soroe/code` is not on npm yet. It comes with the first version after its name is registered; until then it is
> in the repository, in `packages/code`.

```sh
bun add @soroe/code @soroe/ui
```

```tsx file=src/Source.tsx live=330
import { CodeViewer } from '@soroe/code/react';

const text = `type Item = { price: number; count: number };

/** The sum of a basket, in the smallest unit of the currency. */
export function sumOf(items: readonly Item[]): number {
  let sum = 0;
  for (const { price, count } of items) sum += price * count;
  return sum;
}
`;

export default function Source() {
  return <CodeViewer name="src/price.ts" text={text} marked={[6]} />;
}
```

For Preact import from `@soroe/code/preact`, for hono/jsx from `@soroe/code/hono`. The colors and sizes are the
tokens of Soroe UI, so the page needs the [`UiProvider`](./install.md) of your app.

- **You load the languages you show.** The language comes from the end of `name`, or from `language`. It is fetched
  when a text in it first appears. Until then, and without a connection, the text shows in one color
- **Long files stay light.** Only the lines that came near the window are drawn one by one. The search of the browser
  still finds the others. A text of more than 200,000 characters has no colors, because reading it would hold the page
  up
- **Safe for a text from anybody.** The code never becomes HTML that the browser reads
- **A copy is only the code.** The line numbers are not part of the text, also not for screen readers

It is as high as the code. `className` can give it a height, and `fill` makes it as high as the box it is in; then it
scrolls inside. `marked` points lines out, and `line` scrolls to one. For a piece from the middle of a file,
`startLine` is the number of its first line.

<!-- props: CodeViewerProps -->

## What changed {#changes}

`DiffViewer` compares two texts. The user chooses between one column and two, side by side. In a place narrower than
640 pixels it is always one column.

```tsx file=src/Change.tsx live=360
import { DiffViewer } from '@soroe/code/react';

const before = `export function sumOf(items) {
  let sum = 0;
  for (const { price } of items) sum += price;
  return sum;
}
`;
const after = `export function sumOf(items) {
  let sum = 0;
  // One line of a basket can hold several of the same thing
  for (const { price, count } of items) sum += price * count;
  return sum;
}
`;

export default function Change() {
  return <DiffViewer name="src/price.js" before={before} after={after} />;
}
```

- Lines that did not change are folded, except the three around each change. `context` sets how many stay
- The changed words of a line are marked. A line that became a different one has no marks
- The signs `+` and `−` say the same as the colors, and screen readers hear “Added” and “Removed” before the lines
- Side by side, a copy takes only the side where the selection began
- When more than 5,000 lines were added or removed, the whole text can show as replaced: finding what stayed would
  hold the page up

### From git {#patch}

In place of the two texts, `patch` takes what `git diff` or `diff -u` wrote. It can hold several files, also new,
deleted and renamed ones. A patch does not have the lines between the changes, so they cannot be opened; the viewer
says from which line each piece is. A text that is not a patch is shown as it is.

```tsx file=src/Patch.tsx live=300
import { DiffViewer } from '@soroe/code/react';

const patch = `diff --git a/config.json b/config.json
--- a/config.json
+++ b/config.json
@@ -8,3 +8,3 @@
   "name": "tea-shop",
-  "currency": "USD",
+  "currency": "JPY",
   "open": true
diff --git a/notes/old.txt b/notes/new.txt
similarity index 100%
rename from notes/old.txt
rename to notes/new.txt
`;

export default function Patch() {
  return <DiffViewer patch={patch} />;
}
```

<!-- props: DiffViewerProps -->

## In a chat and in Markdown {#markdown}

[`Markdown`](./markdown.md) draws a block of code in one color. Its `code` hands the blocks over to a viewer, such as
in the answers of an assistant.

```tsx file=src/Answer.tsx live=260
import { CodeViewer } from '@soroe/code/react';
import { Markdown } from '@soroe/markdown/react';

const answer = `Add the \`count\` of each item:

\`\`\`ts
const sum = items.reduce((all, { price, count }) => all + price * count, 0);
\`\`\``;

const drawCode = (text: string, language?: string) => (
  <CodeViewer text={text} language={language} lineNumbers={false} />
);

export default function Answer() {
  return <Markdown text={answer} code={drawCode} />;
}
```

Keep the function outside of the component, as here. A new one each time makes `Markdown` draw the whole text again.

## In a file preview {#files}

`codeFiles` opens files with code and plain text in a [`FilePreview`](./components/files.md), and shows a `.diff` or a
`.patch` as its changes. When another viewer opens some of the same files, put it first in `viewers`.

```tsx file=src/Files.tsx
import { codeFiles } from '@soroe/code/react';
import { FilePreview, type FileItem } from '@soroe/ui/react';

type Props = { files: FileItem[]; open: string | undefined; onOpen: (id?: string) => void };

export default function Files({ files, open, onOpen }: Props) {
  return (
    <FilePreview
      items={files}
      current={open}
      onCurrent={onOpen}
      viewers={[codeFiles]}
      source={(file) => `/files/${file.id}`}
    />
  );
}
```

## Comments {#comments}

With `comments`, people can comment on lines in both viewers, as in a review. The app keeps the comments;
[Comments on files](./components/comments.md) says what is in `comments` and what each function is for.

```tsx file=src/Review.tsx live=460
import { DiffViewer, type DiffPlace } from '@soroe/code/react';
import type { CommentThread } from '@soroe/ui/react';
import { useState } from 'react';

const before = 'const sum = price;\nshow(sum);\n';
const after = 'const sum = price * count;\nshow(sum);\n';

const first: CommentThread<DiffPlace> = {
  id: '1',
  place: {
    side: 'after',
    line: 1,
    file: 'price.js',
    quote: { text: 'const sum = price * count;' },
  },
  entries: [{ id: '1', name: 'Ada', text: 'Can the count be 0?' }],
};

export default function Review() {
  const [threads, setThreads] = useState([first]);
  const onAdd = (text: string, place: DiffPlace) => {
    const id = crypto.randomUUID();
    setThreads([...threads, { id, place, entries: [{ id, name: 'You', mine: true, text }] }]);
  };
  return (
    <div style={{ height: 420 }}>
      <DiffViewer {...{ before, after }} name="price.js" comments={{ threads, onAdd }} fill />
    </div>
  );
}
```

- To comment, select some code and press the button beside it, or press the plus in the list and then a line. The
  comment is on whole lines. With the keyboard, press the plus and choose the line with the up and down arrow keys
- The place is `{ line, quote }` in a `CodeViewer`, and `{ side, line, file, quote }` in a `DiffViewer`, where a file
  without a name has no `file`. `quote` has the text of the lines, so in a newer file the comment follows them. When
  they are gone, the comment stays in the list, which says so. An empty line has no `quote` and stays at its number
- In a diff, folded lines with an open comment are shown
- Give the viewer a height, so that the list scrolls beside the code
- With `bar={false}` there is no button for the list. It opens with a mark or a new comment

For files in a `FilePreview`, take `codeFiles` with a `view` of your own:
`{ ...codeFiles, view: (text, file) => <CodeViewer text={text} name={file.name} comments={comments} fill /> }`.

## Something beside a line {#gutter}

`gutter` draws something of yours before the number of a line, such as a mark or a small button. It is called with the
place: `{ line }` in a `CodeViewer`, and `{ side, line, file }` in a `DiffViewer`, where `side` is `before` or `after`.
A line that did not change is in both texts; its place is the one after. The place is plain data, so you can save it.

## Languages

Shell, C, C++, C#, CSS, Dart, Dockerfile, Elixir, Go, GraphQL, Haskell, HTML and XML, Java, JavaScript, JSON, Kotlin,
Less, Lua, Makefile, Markdown, Objective-C, Perl, PHP, PowerShell, Python, R, Ruby, Rust, Scala, SCSS, SQL, Swift,
TOML and INI, TypeScript, YAML, and patches. JSX is read with JavaScript and TypeScript. Vue, Svelte and Astro files are
read as HTML.

`languageOf` tells the language of a file name or of a word such as `tsx`; `undefined` means that there are no colors
for it.

## hono/jsx on a server

A page that hono/jsx draws on a server without a bundler for CSS puts `<CodeStyles />` on the page once, inside
`UiProvider`. Everywhere else importing a viewer brings its styles, and `CodeStyles` draws nothing. A page without a
build at all links `@soroe/code/styles.css` after `@soroe/ui/styles.css`. The HTML of a server has the text in one
color; the colors come in the browser.

<!-- props: CodeStylesProps -->

## What is inside

[highlight.js](https://highlightjs.org) (BSD-3-Clause) reads the languages, and
[jsdiff](https://github.com/kpdecker/jsdiff) (BSD-3-Clause) compares the texts. Both come inside the package, so there
is nothing else to install.
