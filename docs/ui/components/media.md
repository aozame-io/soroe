# Pictures and video

## A picture

`Image` is an `<img>` that keeps its room while it loads, says so when it cannot be loaded, and can be shown large.

```tsx file=src/Cover.tsx live=260
import { Image } from '@soroe/ui/react';

// Your own file goes here: '/hills.jpg'
const HILLS = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="640" height="360" fill="#bcd7f5"/>' +
    '<circle cx="500" cy="96" r="44" fill="#fff3c4"/><path d="M0 250 Q150 120 320 230 T640 190 V360 H0Z" fill="#3f8f6b"/></svg>',
)}`;

export default function Cover() {
  return (
    <div style={{ maxWidth: 320 }}>
      <Image
        src={HILLS}
        alt="Green hills under a pale sun"
        ratio={16 / 9}
        caption="The hills behind the roastery."
        zoom
      />
    </div>
  );
}
```

- `alt` has to be written: TypeScript refuses an `Image` without it. Say what the picture shows in a few words. Write `alt=""` only
  where the picture adds nothing to the text beside it, such as a drawing next to a heading that says the same
- Give a `ratio`, or the `width` and `height` of the file. The room is then kept, and the page does not jump when the picture arrives.
  With a `ratio` the picture fills the box and its edges are cut (`fit="contain"` shows all of it); with `width` and `height` it keeps
  its own shape
- A picture loads when it comes near the window. Give the main picture at the top of a page `eager`, so that it does not wait
- A `caption` is a line below the picture. It does not replace the `alt`

## Showing it large

With `zoom` the picture is a button, and a press shows it as large as the window allows. Escape, the button in the corner, or a press
beside the picture closes it, and the focus goes back to the picture. `zoomSrc` names a larger file, which loads only when it is asked
for.

The browser opens and closes it, as it does a [`Dialog`](./overlays.md), so it also works on a page a server wrote.

## Other formats

Newer formats such as AVIF and WebP are smaller, and not every browser shows every format. `sources` lists the same picture in other
formats, the best first. The browser takes the first it can show, without loading the others, and `src` is what is left: keep a
JPEG or a PNG there.

```tsx file=src/Hero.tsx
import { Image } from '@soroe/ui/react';

export default function Hero() {
  return (
    <Image
      src="/hills.jpg"
      sources={[
        { src: '/hills.avif', type: 'image/avif' },
        { src: '/hills.webp', type: 'image/webp' },
      ]}
      alt="Green hills under a pale sun"
      ratio={16 / 9}
      eager
    />
  );
}
```

## When it does not load

The box turns gray while the file is on its way. When it cannot be loaded, an icon and the `alt` stand in its place. `fallback` puts
something else there:

```tsx file=src/Portrait.tsx
import { Button, Image } from '@soroe/ui/react';

export default function Portrait({ src, onRetry }: { src: string; onRetry: () => void }) {
  return (
    <Image
      src={src}
      alt="Aiko at the counter"
      width={400}
      height={500}
      fallback={<Button onClick={onRetry}>Try again</Button>}
    />
  );
}
```

With `onRetry`, a button under the `alt` tries the same file again. Another `src` gets its own try. `onLoad` and `onError` tell the app.

<!-- props: Image -->

## Many pictures

`Gallery` puts pictures in a grid, as many columns as fit. A press shows one large, and from there the others follow: with the
buttons, the left and right arrow keys, or a finger. Escape, the button in the corner, or a press beside the picture closes it.

```tsx file=src/Trip.tsx live=320
import { Gallery } from '@soroe/ui/react';

// Your own files go here: '/trip/hills.jpg'
const drawing = (color: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="640" height="360" fill="${color}"/>` +
      '<circle cx="500" cy="96" r="44" fill="#fff3c4"/><path d="M0 250 Q150 120 320 230 T640 190 V360 H0Z" fill="#3f8f6b"/></svg>',
  )}`;

const PICTURES = [
  { src: drawing('#bcd7f5'), alt: 'Green hills in the morning', caption: 'The first morning.' },
  { src: drawing('#f6c9a0'), alt: 'Green hills at dusk' },
  { src: drawing('#1f2a44'), alt: 'Green hills at night' },
];

export default function Trip() {
  return (
    <div style={{ maxWidth: 420 }}>
      <Gallery label="Photos of the trip" pictures={PICTURES} ratio={4 / 3} />
    </div>
  );
}
```

- Every picture needs its own `alt`. `caption` adds a line below the large picture
- `thumb` names a smaller file for the grid. The large files then load only when they are asked for
- `column` sets the least width of a picture in the grid, and `ratio` its shape

<!-- props: Gallery -->

## Slides

`Carousel` shows slides side by side that are scrolled through. A finger or the wheel moves it, and so do the buttons, the dots, and
the arrow keys while the row has the focus. Nothing in it needs a swipe.

```tsx file=src/Offers.tsx live=260
import { Card, Carousel, Heading, Muted, Stack } from '@soroe/ui/react';

const OFFERS = [
  { name: 'House blend', price: '$12' },
  { name: 'Dark roast', price: '$14' },
  { name: 'Decaf', price: '$13' },
  { name: 'Reserve', price: '$18' },
];

export default function Offers() {
  return (
    <div style={{ maxWidth: 420 }}>
      <Carousel
        label="Offers"
        perView={2}
        slides={OFFERS.map(({ name, price }) => (
          <Card key={name}>
            <Stack gap="s">
              <Heading level={3}>{name}</Heading>
              <Muted>{price}</Muted>
            </Stack>
          </Card>
        ))}
      />
    </div>
  );
}
```

- Use it for a few things of the same kind, where seeing one at a time is enough. What everyone has to see does not belong on the
  second slide: many people never get there
- `perView` shows several side by side. Give fewer in a narrow place
- With `autoplay` it goes on by itself after that many seconds. A button, the first in it, stops it; it waits while the pointer or the
  focus is in it; and it does not start for people who asked their device for less motion. Leave it out unless the slides are
  decoration

<!-- props: Carousel -->

## A small window that keeps playing

`MiniWindowHost` keeps a video, a player or a call going in a corner while the person scrolls on or opens another page. It goes once
around the pages, inside `UiProvider`. `useMiniWindow().show()` gives it what plays, and `MiniWindowSlot` marks the place of that
content on a page.

```tsx file=src/Watch.tsx live=320
import { Button, MiniWindowHost, MiniWindowSlot, useMiniWindow } from '@soroe/ui/react';

function Talk() {
  const mini = useMiniWindow();
  const play = () =>
    mini.show({
      name: 'talk',
      title: 'Harbor talk',
      ratio: '16 / 9',
      content: <p style={{ margin: 'auto' }}>Playing</p>,
    });
  return (
    <MiniWindowSlot name="talk">
      <Button onClick={play}>Play</Button>
    </MiniWindowSlot>
  );
}

export default function App() {
  return (
    <MiniWindowHost>
      <Talk />
      <div style={{ height: 600 }} />
    </MiniWindowHost>
  );
}
```

- While half of the slot is on the screen the content sits there. Scrolled away, or on a page without the slot, it is in the corner
- In the corner it has a bar with its `title` and buttons: back to its place, to another corner, larger or smaller, close. The bar
  can be dragged too; nothing needs dragging
- The content is drawn once, by the host, and is never moved in the document. So a video does not start again, and what was typed
  into it stays
- `show()` with another `name` puts that content in its place. With the same `name` it only brings the content up to date
- "Back to its place" scrolls to the slot. When the slot's page is not open it calls `onReturn`: go to that page there. Without
  either, the button is not shown
- Close takes the content away and calls `onClose`. The slot then shows its own children again: a button that starts it
- It sits after the pages in the document. The slot holds a button, seen only with the keyboard focus, that moves the focus to the
  content

Where the browser can keep one box over another by itself (CSS anchor positioning: Chrome 125, Firefox 147, Safari 26), the content
follows its slot without a script, also inside a part of the page that scrolls. In older browsers a script moves it, which can lag
a little behind fast scrolling.

<!-- props: MiniWindowHost -->

<!-- props: MiniWindowSlot -->

## Other shapes

- A face or a logo with a name: [`Avatar`](./data.md)
- A video, a map or a frame that should keep its shape: [`AspectRatio`](./layout.md#a-box-that-keeps-its-shape)
