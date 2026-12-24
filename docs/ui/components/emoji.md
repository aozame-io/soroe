# Emoji picker

`EmojiPicker` shows all emoji to choose from: a search by name, the groups of Unicode, the ones used
lately, and skin tones. `EmojiButton` is a button that opens it beside itself, for the bar of a chat
field or of an editor, or under a message for a reaction.

```tsx file=src/Reaction.tsx live=460
import { EmojiPicker } from '@soroe/ui/react';
import { useState } from 'react';

export default function Reaction() {
  const [chosen, setChosen] = useState('');
  return (
    <>
      <p>Chosen: {chosen === '' ? 'nothing yet' : chosen}</p>
      <EmojiPicker onSelect={(emoji, { name }) => setChosen(`${emoji} ${name}`)} />
    </>
  );
}
```

`onSelect` gets the emoji as it is put in, and with it the name in the language of the picker and the
emoji without a skin tone (`plain`), which is the one to count reactions by.

The picker is as wide as its place, up to nine emoji in a row. Give it another height with `style` or
`className`.

<!-- props: EmojiPicker -->

## What the device draws

The emoji are text, and the device draws them: Soroe UI ships no pictures and no font. A phone from
2021 has no picture for an emoji of 2025 and would show an empty box. So the picker tries one emoji of
each year on the device when it opens, and leaves out the years, and the flags, that the device does
not draw. Where it cannot find that out, it shows everything.

## What is loaded

The names and the search words are about 30 KB for a language, compressed. They are not part of the
components: the picker loads them when it first shows, and an app that draws no picker never loads
them. Until they are there the picker says that it is loading; if they do not come, it says so and
offers to try again.

## Search {#search}

The names and the search words come in English, Japanese and Chinese, by the `locale` of the picker,
of the [`UiProvider`](../languages.md) or of the page. Any other language gets English. In Japanese
and Chinese, English words find emoji too.

- Capitals and small letters, wide and narrow forms, and hiragana and katakana count as the same
- The emoji of that name comes first, then the ones whose name starts so, then the ones with that
  search word
- With several words, every word has to fit
- An emoji that is pasted into the field finds itself

## Skin tones {#skin-tones}

The hand beside the search field opens the six skin tones. The one that is chosen is set for every
emoji that takes one, and `onSelect` gets the emoji in that tone. Keep the choice of the user with
`tone` and `onToneChange`, or start with `defaultTone`.

## Recently used {#recently-used}

The picker keeps nothing by itself. `onRecentChange` gives the list after each choice; save it where
the app saves such things and give it back as `recent` (or as `defaultRecent` the next time).

```tsx file=src/Remembered.tsx
import { EmojiPicker } from '@soroe/ui/react';
import { useState } from 'react';

const KEY = 'recent-emoji';

export default function Remembered({ onSelect }: { onSelect: (emoji: string) => void }) {
  const [recent, setRecent] = useState<string[]>(() =>
    JSON.parse(localStorage.getItem(KEY) ?? '[]'),
  );
  return (
    <EmojiPicker
      recent={recent}
      onRecentChange={(next) => {
        setRecent(next);
        localStorage.setItem(KEY, JSON.stringify(next));
      }}
      onSelect={onSelect}
    />
  );
}
```

A new emoji comes first, and the oldest of 16 goes. One that is in the list already keeps its place,
so that nothing moves under the pointer.

## Keyboard {#keyboard}

- In the search field, the down arrow goes to the emoji, and Enter takes the first one that was found.
  The Enter that ends a conversion of Japanese or Chinese takes none
- In the emoji, the arrow keys move as in a grid, Home and End go to the ends of the row, and the up
  arrow in the first row goes back to the search field
- The Tab key stops at one emoji only, the one that was left last

Every emoji is a button with its name, and each group has its heading. A search says how many it found.

## A button that opens it {#button}

`EmojiButton` draws the picker in a popup when it is pressed, with the focus in the search field. A
choice closes it, and so do Escape and a press elsewhere. With `keepOpen` it stays for more than one
emoji. Its `label` is the name of the button: say what it is for.

To put the emoji into a text, `insertAtCaret` types it where the caret of a field was. The field hears
it as typing, so `onChange` runs and undo takes it back. It works for an `<input>`, a `<textarea>` and
an element with `contenteditable`.

```tsx file=src/Comment.tsx live=140
import { EmojiButton, insertAtCaret, Stack, TextArea } from '@soroe/ui/react';
import { useRef } from 'react';

export default function Comment() {
  const ref = useRef<HTMLTextAreaElement>(null);
  return (
    <Stack row gap="s">
      <TextArea ref={ref} aria-label="Comment" defaultValue="Thank you" />
      <EmojiButton
        onSelect={(emoji) => {
          if (ref.current !== null) insertAtCaret(ref.current, emoji);
        }}
      />
    </Stack>
  );
}
```

In a [chat](./chat.md), the button goes in the `tools` of `ChatInput`. For reactions, put it in the
`actions` of a `ChatMessage` beside the app's own buttons with the counts, and count by `plain`:

```tsx file=src/AddReaction.tsx
import { EmojiButton } from '@soroe/ui/react';

export function AddReaction({ onReact }: { onReact: (emoji: string) => void }) {
  return (
    <EmojiButton label="Add a reaction" size="s" onSelect={(_, { plain }) => onReact(plain)} />
  );
}
```

<!-- props: EmojiButton -->

## Where the data comes from {#data}

The list of emoji, its order and its groups are those of `emoji-test.txt` of Unicode (Emoji 17.0). The
names and the search words are the annotations of CLDR 49. Both are from the Unicode Consortium under
the Unicode License v3, which comes with the package (`emoji/LICENSE-UNICODE.txt`). Emoji that differ
only in the skin tones of two people are left out.

Not there yet: names in other languages than these three, Traditional Chinese names (a `zh-Hant`
locale gets the Simplified ones), and emoji of the app's own.
