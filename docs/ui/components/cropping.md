# Cropping and profile pictures

`AvatarUpload` sets the picture of a person or a team, from choosing a file to saving it. `ImageCrop` and `useImageCrop` are the
frame inside it, for any other picture that has to be cut to a shape: a cover, a banner, a product photo.

## A profile picture

```tsx file=src/ProfilePicture.tsx live=300
import { AvatarUpload } from '@soroe/ui/react';
import { useState } from 'react';

export default function ProfilePicture() {
  const [src, setSrc] = useState<string>();

  async function save(picture: Blob) {
    // Send it where your app keeps pictures, then show the address it has there:
    // const { url } = await upload('/api/me/picture', picture);
    setSrc(URL.createObjectURL(picture));
  }

  return (
    <AvatarUpload
      name="Aiko Tanaka"
      src={src}
      onSave={save}
      onRemove={() => setSrc(undefined)}
      hint="PNG, JPEG or WebP"
    />
  );
}
```

- A picture comes in four ways: the button opens the files of the device, a file is dropped on the picture, a picture is pasted
  while the focus is in the component, and with `camera` a photo is taken. `accept` and `maxFileSize` are for files: a photo that is
  taken here is not refused
- A dialog then shows the picture behind a round frame. The person moves it, makes it larger and turns it, and presses `Save`
- `onSave` gets the result as a `Blob`: a square of `size` pixels (512 if you say nothing), in the first of the formats in `type`
  that the browser can write (WebP, then JPEG). Where it goes is your code: a `fetch`, a signed address, a form
- While the promise of `onSave` is not settled, the button turns and the dialog cannot be closed. When it rejects, the dialog stays
  with the picture as it was set, says that it was not saved, and `Save` tries again. `onRemove` waits and fails the same way
- After a save the new picture shows at once. Give its address as `src` when your server has it
- `square` is for a team, a project or a company. Its corners stay round

### What leaves the browser

Only the small picture that `onSave` gets. The file that was chosen is read and cut in the browser and is not sent anywhere.

- The new file is drawn pixel by pixel, so nothing else of the old one is in it: not the place and the time a photo carries, not the
  name of the camera
- A photo that a phone stored on its side is turned upright first
- A large photo is made smaller before it is shown (to 4,096 pixels on its longer side), so a phone does not run out of memory.
  `maxFileSize` is rarely needed for that reason
- A format the browser does not open, such as HEIC outside Safari, is said by name in the dialog. Soroe UI does not convert it.
  With `decode` your app does, in the browser too: see [Pictures the browser does not know](#pictures-the-browser-does-not-know).
  Without it, the person chooses another file
- An SVG is drawn as a picture and comes out as pixels. Scripts in it do not run

Check on the server too. What arrives there is whatever a client sends: measure the size, read the format from the bytes, and
write the file again if it is shown to other people.

<!-- props: AvatarUpload -->

## Cutting any picture

`useImageCrop` reads the file and holds what the person has set. `ImageCrop` draws it with its buttons and sliders.
`controls.toBlob()` writes the part in the frame.

```tsx file=src/CoverCrop.tsx live=640
import { Button, ImageCrop, Stack, useImageCrop } from '@soroe/ui/react';
import { useState } from 'react';

// Your own file goes here: a `File` from a field, or an address such as '/hills.jpg'
const HILLS = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="720"><rect width="960" height="720" fill="#bcd7f5"/>' +
    '<circle cx="720" cy="170" r="70" fill="#fff3c4"/><path d="M0 470 Q230 240 480 440 T960 370 V720 H0Z" fill="#3f8f6b"/></svg>',
)}`;

export default function CoverCrop() {
  const crop = useImageCrop(HILLS, { ratio: 16 / 9 });
  const [size, setSize] = useState('');

  async function save() {
    const cover = await crop.controls.toBlob({ width: 1280, type: ['image/webp', 'image/jpeg'] });
    setSize(`${cover.type}, ${Math.round(cover.size / 1024)} KB`);
  }

  return (
    <Stack gap="m" style={{ maxWidth: 420 }}>
      <ImageCrop crop={crop} label="Cover picture" />
      <Stack row gap="m">
        <Button tone="primary" disabled={crop.state.status !== 'ready'} onClick={save}>
          Use this part
        </Button>
        <span>{size}</span>
      </Stack>
    </Stack>
  );
}
```

- The first argument is a `File`, a `Blob`, or an address. An address on another site has to be sent with CORS headers, or the
  browser does not let a page read its pixels
- `ratio` is the shape of the frame, width by height. `ratios` on `ImageCrop` lets the person choose among several
- `round` shows the circle an `Avatar` shows. The file is still a square, so that it can be shown in another shape later
- `state.status` is `'empty'`, `'loading'`, `'ready'` or `'failed'`. With `'failed'`, `state.error.kind` says why: `'unsupported'`
  with the `format`, or `'unreadable'`. `ImageCrop` says both in the frame, with `Try again` for an address
- `toBlob` takes `width` in pixels (left out: every pixel that is in the frame), `type`, `quality` from 0 to 1, and `background`,
  the color behind a JPEG, which has no clear pixels

### Pictures the browser does not know

A photo of an iPhone is often HEIC, which most browsers do not open. `decode` on `AvatarUpload`, and in the options of
`useImageCrop`, is the same function as on [`Image`](./media.md#formats-the-browser-does-not-know): it gets the address of the file
and gives back one the browser can show, or a `Blob` with a PNG, a JPEG or a WebP. This one uses
[heic-to](https://github.com/hoppergee/heic-to) (LGPL-3.0, 3 MB, and HEVC has patent terms):

```tsx nocheck
import { AvatarUpload, type ImageDecode } from '@soroe/ui/react';

const heic: ImageDecode = async (src) => {
  const { heicTo } = await import('heic-to');
  const file = await (await fetch(src)).blob();
  return heicTo({ blob: file, type: 'image/jpeg', quality: 0.9 });
};

export default function Photo({ save }: { save: (picture: Blob) => Promise<void> }) {
  return (
    <AvatarUpload name="Aiko Tanaka" onSave={save} decode={heic} accept="image/*,.heic,.heif" />
  );
}
```

- It is asked only after the browser failed, once for each file, and again on `retry()`. Until it is done the picture is loading
- When it throws, or gives something the browser does not show either, the dialog says so as it does without it
- `accept` with the endings lets the person choose such files where the system does not know them as pictures

### Moving, zooming and turning

| With                | Move                 | Larger and smaller        | Turn                                |
| ------------------- | -------------------- | ------------------------- | ----------------------------------- |
| A finger or a mouse | Drag                 | Two fingers, or the wheel | Two fingers                         |
| Buttons and sliders | The four arrows      | `+`, `−` and the slider   | The quarter turns, and `Straighten` |
| A keyboard          | The arrow keys there | The arrow keys there      | The arrow keys on `Straighten`      |

- Every gesture has a button that does the same, for those who use a keyboard, a switch, or one finger only. Nothing needs a drag
- The frame never shows anything but the picture. However it is moved or turned, it is pushed back until it covers the frame, so
  no empty corner is ever saved
- Two fingers, or the wheel, make it larger around where they are: what is under the fingers stays under them
- Two fingers turn the picture only after they have turned more than 10 degrees, so that a pinch does not tilt it by accident
- `Flip` mirrors it, `Undo` takes back one step, and `Reset` goes back to how it started
- Screen readers hear what a change did: how large the picture is and how far it is turned

### Your own buttons

`ImageCrop` is one way to draw it. `controls` has everything it does: `moveBy(x, y)` in widths of the frame, `zoomBy(times)`,
`zoomTo(zoom)`, `turn(1)` and `turn(-1)` for quarter turns, `tiltTo(degrees)`, `flip()`, `setRatio(ratio)`, `undo()`, `reset()` and
`retry()`. `state.crop` is what is set now: `x` and `y` name the point of the picture at the middle of the frame, from 0 to 1,
`zoom` is 1 when as much as fits is shown, `rotation` is in degrees. `state.tilt` is the part of that which
`tiltTo` set, from -45 to 45: the value for a slider of your own. Keep `state.crop`, and give it back as `start` to go on later.

<!-- props: ImageCrop -->
