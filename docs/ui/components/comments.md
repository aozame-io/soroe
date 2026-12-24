# Comments on files

People can comment on a file in its viewer: on words, on a place, or on a whole page. The marks stand in the
file, and a list with the replies is at its side. The app keeps the comments; the viewer draws them and says what
people did.

## In the PDF viewer

[`PdfViewer`](../pdf.md) has comments built in. Give it `comments`:

```tsx file=src/Report.tsx
import { PdfViewer, type PdfPlace } from '@soroe/pdf/react';
import type { CommentEntry, CommentThread } from '@soroe/ui/react';
import { useState } from 'react';

type Thread = CommentThread<PdfPlace>;

/** Here the app asks its server. This one only makes an id. */
const save = async (text: string): Promise<CommentEntry> =>
  Promise.resolve({ id: crypto.randomUUID(), name: 'You', mine: true, date: new Date(), text });

export default function Report() {
  const [threads, setThreads] = useState<Thread[]>([]);
  const change = (id: string, next: Partial<Thread>) =>
    setThreads((all) => all.map((one) => (one.id === id ? { ...one, ...next } : one)));
  return (
    <PdfViewer
      src="/files/report.pdf"
      label="Quarterly report"
      comments={{
        threads,
        onAdd: async (text, place) => {
          const entry = await save(text);
          setThreads((all) => [...all, { id: entry.id, place, entries: [entry] }]);
        },
        onReply: async (text, thread) =>
          change(thread.id, { entries: [...thread.entries, await save(text)] }),
        onResolve: (thread, resolved) => change(thread.id, { resolved }),
      }}
    />
  );
}
```

To comment, select text and press the button beside it, or press the plus in the list and then the place. With the
keyboard, the plus offers the page you are on. Ctrl or ⌘ with Enter sends.

[`CodeViewer` and `DiffViewer`](../code.md#comments) take the same `comments`, for lines of code and of a change.

## In the viewers for CSV and JSON

[`CsvViewer`](./viewers.md) and [`JsonViewer`](./viewers.md#a-tree-of-json) take the same `comments`. Only the place is another one:

```tsx file=src/Prices.tsx
import { CsvViewer, type CommentThread, type CsvPlace } from '@soroe/ui/react';
import { useState } from 'react';

type Thread = CommentThread<CsvPlace>;

export default function Prices({ text }: { text: string }) {
  const [threads, setThreads] = useState<Thread[]>([]);
  const onAdd = (words: string, place: CsvPlace) => {
    const id = crypto.randomUUID();
    setThreads([
      ...threads,
      { id, place, entries: [{ id, name: 'You', mine: true, text: words }] },
    ]);
  };
  return <CsvViewer label="Prices" text={text} comments={{ threads, onAdd }} />;
}
```

- In a table people choose a cell or a title and press `Comment` below it. A `CsvPlace` has the `row` as it is
  numbered in the file, with the titles in row 0, and the `column` from 1
- In JSON they choose a value. A `JsonPlace` has the `path` to it: `$.items[0].price`, or `$` for the whole file
- The plus in the list takes what is chosen, and asks for a cell or a value while nothing is. With the keyboard, the
  arrows go there and Enter takes it in a table; in both, the button in the question takes what is chosen
- A comment goes with its cell when the rows are sorted, and choosing it in the list ends a search that left it out
- Several comments on one cell have one mark. The list has them all

For files in a [`FilePreview`](./files.md#with-viewers), give `comments` where the viewer is drawn:
`{ ...csvFiles, view: (text, file) => <CsvViewer text={text} label={file.name} comments={commentsOf(file)} /> }`.

The [viewers for Excel and Word](../office.md#comments) take `comments` too, with places of their own, and so does the
[viewer for fonts](./fonts.md#comments).

## What the app gives

`comments` has the `threads` and a function for each thing that people can do. A function that is left out takes
its button away, so with `threads` alone the comments can only be read.

| In `comments` | What happens                                                                     |
| ------------- | -------------------------------------------------------------------------------- |
| `threads`     | The comments, each with its `place` and its `entries`: the comment, then replies |
| `onAdd`       | Somebody commented on a place. Save it, and add a thread with that `place`       |
| `onReply`     | Somebody replied to a thread                                                     |
| `onResolve`   | A thread was dealt with, or opened again. Set its `resolved`                     |
| `onEdit`      | Somebody changed a text of their own (`mine`)                                    |
| `onDelete`    | Somebody deleted a text of their own, after a question                           |
| `people`      | Who can be mentioned with `@`                                                    |
| `loading`     | The comments are on their way. `error` and `onRetry` say that they did not come  |

- A function may return a promise. The button waits for it, and if it is rejected the viewer says so and keeps
  what was written.
- `place` is plain data. Save it as JSON and give it back as it was.
- `mine` only decides which buttons are shown. Who may change or delete a comment is for your server to check.
- New comments of other people appear when you give new `threads`; what somebody is writing meanwhile stays.

A resolved comment leaves the file and is kept under `Resolved` in the list.

## In a newer file

Text moves when a file is replaced by a newer one. So a comment on words keeps the words with it, and up to 32
characters on each side, in `place.quote`. The viewer looks for them in the file that is open:

- Text that was added before or after does not matter, and neither does where the lines break. In a PDF the
  comment also follows its words to another page.
- Where the same words stand several times, those with the same text around them are taken.
- A comment is never moved to a place that only looks the same. When its words are gone, or only short words in
  other surroundings are left, the comment stays in the list, which says that its place is no longer in the file.

A comment on a point of a page has no words to go by: it stays at the same point of the same page, whatever is
there now. A point on a [3D model](../model.md) stays too, as long as something of the model is there.

In a table and in JSON the words are the text of the cell or the value, and what is around it are its neighbours in the
same row or object. So a comment on a `0` goes with its row when others are put before it, and is not put on the `0` of
another row. A title is looked for among the titles, and a value in JSON under the same key. When the text itself was
changed, the comment stays in the list and says that its place is gone. An empty cell, an object and a list have no text
of their own: a comment on one stays at its row and column, or at its path.

## In a viewer of your own

`CommentArea` goes around the file and draws the list. `useComments` keeps what is chosen and what is being
written. `CommentToggle` shows the list, and `CommentPin` marks a place. You decide what a place is: any plain
data, here the number of a line.

```tsx file=src/Notes.tsx live=420
import {
  CommentArea,
  CommentPin,
  CommentToggle,
  useComments,
  type CommentPlace,
  type CommentThread,
} from '@soroe/ui/react';
import { useState } from 'react';

type Line = CommentPlace & { line: number };

const LINES = ['The door is 90 cm wide.', 'The roof is red.', 'There are two windows.'];

export default function Notes() {
  const [threads, setThreads] = useState<CommentThread<Line>[]>([
    { id: 'roof', place: { line: 2 }, entries: [{ id: '1', name: 'Ada', text: 'Not blue?' }] },
  ]);
  const state = useComments<Line>();
  const comments = {
    threads,
    onAdd: (text: string, place: Line) => {
      const id = crypto.randomUUID();
      setThreads([...threads, { id, place, entries: [{ id, name: 'You', mine: true, text }] }]);
    },
  };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 380 }}>
      <CommentToggle comments={comments} state={state} />
      <CommentArea
        comments={comments}
        state={state}
        placeLabel={({ line }) => `Line ${line}`}
        orderOf={({ place }) => place.line}
        onShow={() => undefined}
        onNew={() => state.pick(true)}
        pickHint="Press a line."
        whole={{ label: 'Comment on line 1', place: { line: 1 } }}
      >
        <ol>
          {LINES.map((text, index) => (
            <li key={text} onClick={() => state.isPicking && state.start({ line: index + 1 })}>
              {text}{' '}
              {threads
                .filter(({ place }) => place.line === index + 1)
                .map((thread) => (
                  <CommentPin key={thread.id} thread={thread} state={state} />
                ))}
            </li>
          ))}
        </ol>
      </CommentArea>
    </div>
  );
}
```

- `onNew` is called by the plus. Call `state.start(place)` with what is selected in the file, or
  `state.pick(true)` to ask for a place. While `state.isPicking`, the next press on the file is that place.
- `whole` is for people who cannot point: a place that needs no pointer, such as the page or the chosen cell.
- `onShow` is called when a comment is chosen in the list: scroll to its place.
- `state.draft` is the place that is being written about, to mark it in the file.
- `CommentOffer` is a button to put beside text that was just selected.
- `CommentArea` fills an element with `display: flex` and a height. Where it is narrower than 600 pixels, the list
  goes below the file.

For words that are found again in a newer file, save what `quoteAt` gives and look for it with `findQuote`. A
thread that is not found is one for `isLost`:

```ts file=src/places.ts
import { findQuote, quoteAt } from '@soroe/ui/react';

const old = 'Orders grew by 12% in June.';
const place = { quote: quoteAt(old, 15, 18) };

const newer = 'A short summary. Orders grew by 12% in June.';
export const found = place.quote && findQuote(newer, place.quote); // [32, 35]
```

## Words and screen readers

The words of the list are in English unless `UiProvider` has others: `words={{ ja }}`, as for the other components
([Languages](../languages.md)). This holds in `PdfViewer` too, also with a `locale` of its own.

Each mark is a button that says who wrote the comment and what ("Comment by Ada: Is this right?"). A press opens
the list there, and the keyboard goes on in it. What was added, resolved or deleted is said aloud.

## Props of CommentArea

<!-- props: CommentArea -->

## Props of CommentPin

<!-- props: CommentPin -->

## Props of CommentToggle

<!-- props: CommentToggle -->

## Props of CommentOffer

<!-- props: CommentOffer -->
