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

## Other shapes

- A face or a logo with a name: [`Avatar`](./data.md)
- A video, a map or a frame that should keep its shape: [`AspectRatio`](./layout.md#a-box-that-keeps-its-shape)
