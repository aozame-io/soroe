# Fonts

`FontViewer` is a look into the file of a font: a text to write over in several sizes, every character the font has, and what
it says of itself, such as its license.

```tsx file=src/OurFont.tsx
import { FontViewer } from '@soroe/ui/react';

export default function OurFont() {
  return <FontViewer src="/fonts/our-font.woff" />;
}
```

- `src` is an address, or the bytes of the file: a `Blob`, such as the `File` out of a [`FileField`](./text-fields.md#files), an
  `ArrayBuffer` or a `Uint8Array`
- TrueType (`.ttf`), OpenType (`.otf`), WOFF and WOFF2. Not a collection of fonts in one file (`.ttc`)
- A file on another origin needs the CORS headers that let your page read it
- The font is used in the viewer alone. The rest of the page keeps its own, and the font leaves the page with the viewer
- With a height on `className`, what does not fit scrolls inside

## The sample

The text starts as a sentence in the language of the app, if the font has all of its characters. A font of signs shows its own
first characters. `sample` gives another text to begin with, and the reader can write over it.

When the text has a character that the font does not have, the browser draws it with another font. The viewer names those
characters below the text, so that nobody takes them for a part of the font.

A variable font gets a slider for each of its axes, such as the weight, and the list of the styles it has names for.

## The characters

They are listed by script, 240 at a time. A press on one shows it large, with its code in Unicode, in HTML and in CSS, and a
button that copies it. The field finds a character by itself or by its code: `é`, `U+00E9`.

The characters are one stop of the Tab key. The arrow keys go from one to the next, and Home and End to the ends of the row.

## WOFF2 in Chrome

The browser draws a WOFF2 in any case, so the sample always works. To list the characters, the axes and the details, the viewer
has to unpack the file itself. Browsers that offer Brotli to a page do that for it. Chrome 159 does not, and there the viewer
says so in place of the characters and the details.

Give `unpack` to have them in every browser. Any package that unpacks Brotli will do. `brotli-dec-wasm` for example is about
200 kB, and is loaded only once a WOFF2 is opened when you import it inside the function:

```js nocheck
const unpack = async (packed) => {
  const { default: brotli } = await import('brotli-dec-wasm');
  return (await brotli).decompress(packed);
};
```

## Fonts from other people

The browser checks every font before it draws with it, and refuses one that is damaged. The viewer reads names and characters
from the file with checks of its own: bytes that make no sense count as not there. A name is shown as text, and the address of a
license becomes a link only if it starts with `http://` or `https://`.

`onError` tells why a font could not be shown: `missing`, `network` or `invalid`.

## Comments

With `comments`, people comment on single characters and on the font as a whole:

```tsx file=src/CommentedFont.tsx
import { FontViewer, type CommentThread, type FontPlace } from '@soroe/ui/react';
import { useState } from 'react';

export default function CommentedFont() {
  const [threads, setThreads] = useState<CommentThread<FontPlace>[]>([]);
  const onAdd = (words: string, place: FontPlace) => {
    const id = crypto.randomUUID();
    setThreads([
      ...threads,
      { id, place, entries: [{ id, name: 'You', mine: true, text: words }] },
    ]);
  };
  return <FontViewer src="/fonts/our-font.woff" comments={{ threads, onAdd }} />;
}
```

- Choose a character and press `Comment` below it. The plus in the list does the same while the characters show, and in the
  sample and the details it is for the font as a whole
- A `FontPlace` has the `character`, such as `{ character: 'Q' }`. For the font as a whole it is `{}`
- A character with open comments has a corner turned down. Choosing a comment in the list goes to its character
- When a newer font no longer has the character, the comment stays in the list, which says so
- With `comments` the viewer is 560 px high, unless `className` gives another height

What else `comments` takes is in [Comments](./comments.md#what-the-app-gives).

## In a file preview

`fontFiles` opens fonts in a [`FilePreview`](./files.md#with-viewers), up to 50 MB: `viewers={[fontFiles]}`.

## What it does not do

It does not show the drawings that have no character of their own, such as ligatures and small capitals, and has no switches
for the features of a font. It lists their names in the details.

<!-- props: FontViewer -->
