# 3D model viewer

`@soroe/model` shows a 3D model in the look of Soroe UI: to turn, to move and to look at from near, with a hand, with the
keyboard or with buttons. It is a package of its own, so an app without 3D carries none of it.

> `@soroe/model` is not on npm yet. It comes with the first version after its name is registered; until then it is
> in the repository, in `packages/model`.

```sh
bun add @soroe/model @soroe/ui three
```

```tsx file=src/Chair.tsx
import { ModelViewer } from '@soroe/model/react';

export default function Chair() {
  return <ModelViewer src="/models/chair.glb" label="A wooden chair" />;
}
```

The models are read and drawn by [three.js](https://threejs.org/) (`three`, MIT). It is not inside `@soroe/model`: you
install it beside it and update it when you like. It is loaded when the first model appears, not with the app, and is
about 170 kB of compressed script.

The viewer is 480 pixels high unless `className` gives it another height. The
[catalog](https://aozame-io.github.io/soroe/demo/ui/) shows it with a windmill that turns, a part for printing and a cloud
of points.

## Formats

| Format         | What is shown                                                                         |
| -------------- | ------------------------------------------------------------------------------------- |
| `.glb` `.gltf` | Everything glTF 2.0 has: materials, textures, animations. The best choice for the web |
| `.vrm`         | A person, as avatars are: VRM 1.0 and 0.x. See [Avatars](#avatars)                    |
| `.stl`         | The shape, in gray                                                                    |
| `.obj`         | The shape, in gray. Its colors are in another file (`.mtl`), which is not read        |
| `.ply`         | The shape or the cloud of points, with the colors of its points                       |
| `.3mf`         | The shape and its colors                                                              |

The format is told from the file itself, not from its name. `src` is an address, or the bytes of the file: a `Blob`, such as
the `File` that a user picked, an `ArrayBuffer` or a `Uint8Array`. Keep the same object while the file is the same: a new one
opens the file again. Only a `URL` with the same address and a `Uint8Array` over the same memory may be made anew.

STL and 3MF have z up and the others y up, as the programs that write them do. Give `up` for a model that lies on its side.

## With a hand, with the keyboard

| What               | Hand                                | Keys             | Buttons           |
| ------------------ | ----------------------------------- | ---------------- | ----------------- |
| Turn               | Drag, or one finger                 | Arrow keys       | Turn left, right  |
| Nearer and farther | The wheel, a pinch, two fingers     | `+` and `-`      | Zoom in, out      |
| Move               | Drag with Shift or the right button | Shift and arrows |                   |
| Look at a place    | Press it twice                      |                  |                   |
| Go to a side       |                                     | Home: the start  | The list of views |

A page scrolls past a model as past a picture: the wheel, and a finger that goes up or down, are for the page until the
model is pressed once or reached with Tab.

An animation in the file starts with its button and stops with it. Only the person in a VRM moves by itself, until the pause
button is pressed. For those who asked their device for less motion the person stands still until the play button is pressed,
and the glide to another view is left out.

## For those who do not see the picture

A picture of a model says nothing to a screen reader, so `label` has to: write what the model shows, not that it is one. After
each turn the viewer says from where it is seen now ("Front right, from above"). The details, behind the last button of the
bar, are text: the format, the size and how much there is to draw.

When the shape itself matters, such as in a shop, describe it in the page as well.

## Avatars

VRM is glTF for people: characters for streams, games and meetings. Such a file opens as it is, and stands there with its arms
stretched out. To bring the person to life, install [`@pixiv/three-vrm`](https://github.com/pixiv/three-vrm) (MIT) and hand it
over with `vrm`:

```sh
bun add @pixiv/three-vrm
```

```tsx file=src/Avatar.tsx
import { ModelViewer } from '@soroe/model/react';

export default function Avatar() {
  return (
    <ModelViewer
      src="/models/mina.vrm"
      label="Mina, a girl with purple hair"
      vrm={() => import('@pixiv/three-vrm')}
    />
  );
}
```

- The arms hang down, the person breathes and blinks, and hair and clothes swing. The pause button stops all of it, and a
  viewer that is scrolled out of sight stops by itself
- The list of expressions in the bar shows the faces that the file has, such as happy or surprised
- The details say who made the avatar and what it may be used for: by whom, for money, changed or passed on. They are
  the words of the file, and the viewer does not hold anybody to them. Read them before you show an avatar of somebody else

`vrm` is called when the first VRM is opened, so a page without one does not load the library, which is about 38 kB of
compressed script. Give the function as it is written here: a bundler then makes a file of its own from it.

Motions (`.vrma`) and eyes that follow the camera are not here yet.

## Comments

With `comments`, people can comment on places of the model. The app keeps the comments, as [Comments on files](./components/comments.md)
shows. Press the plus in the list, then the place on the model. With the keyboard, Enter takes the middle of the picture, and a
button comments on the model as it is seen now, without a place.

```tsx file=src/Reviewed.tsx
import { ModelViewer, type ModelPlace } from '@soroe/model/react';
import type { CommentThread } from '@soroe/ui/react';
import { useState } from 'react';

export default function Reviewed() {
  const [threads, setThreads] = useState<CommentThread<ModelPlace>[]>([]);
  return (
    <ModelViewer
      src="/models/bracket.stl"
      label="A bracket"
      comments={{
        threads,
        onAdd: (text, place) => {
          const id = crypto.randomUUID();
          setThreads((all) => [...all, { id, place, entries: [{ id, name: 'You', text }] }]);
        },
      }}
    />
  );
}
```

- The marks stay at their places while the model turns, and are fainter behind it
- `place` is plain data: a `point` in the numbers of the file, and the `camera` from which it was seen. Choosing the comment in the
  list goes back there
- In a newer file the point stays the same. When nothing of the model is there any more, the comment stays in the list, which says
  so. In a file with animations and in an avatar this cannot be told, and the mark stays where it was
- The marks do not go along with the parts of an animation

## A camera of your own

`view` is the name of a side (`corner`, which is the start but for avatars, `front`, `back`, `left`, `right`, `top`, `bottom`) or a camera. When it
changes, the viewer goes there.

```tsx file=src/Views.tsx
import { ModelViewer, type ModelCamera } from '@soroe/model/react';
import { Button } from '@soroe/ui/react';
import { useState } from 'react';

const HINGE: ModelCamera = { turn: 60, tilt: 10, distance: 0.3, target: [0.4, 0.2, 0] };

export default function Views() {
  const [view, setView] = useState<ModelCamera | 'front'>('front');
  return (
    <>
      <Button onClick={() => setView(HINGE)}>Show the hinge</Button>
      <ModelViewer src="/models/door.glb" label="A door" view={view} />
    </>
  );
}
```

- `turn` is around the model in degrees: 0 is the front, 90 the right side
- `tilt` is over it: 90 looks straight down
- `distance` is 1 when the whole model fits, and smaller nearer to it. It goes from 0.05 to 6
- `target` is what the camera looks at, from the middle of the model, where 1 is half its diagonal

The numbers do not depend on the size of the model or of the screen, so they can be saved. A camera that cannot be, such as
one below −90 degrees or far away from the model, becomes the nearest one that can.

## Compressed models

A glTF compressed with meshopt opens as it is. For one compressed with Draco, your app serves the decoder of three.js:

```sh
mkdir -p public/three
cp -r node_modules/three/examples/jsm/libs/draco public/three/
```

```tsx file=src/Packed.tsx
import { ModelViewer } from '@soroe/model/react';

export default function Packed() {
  return <ModelViewer src="/models/house.glb" label="A house" assets="/three/" />;
}
```

Copy it again when you update `three`. Textures in KTX2 cannot be shown.

## Models from other people

A model holds shapes, pictures and numbers, and nothing in it runs. Three things are still worth knowing:

- A glTF can name other files, such as its textures. The viewer fetches them only from the site that the model itself came
  from, so a model that someone sent cannot make a browser call another site. A `.gltf` that was given as bytes has to have
  everything inside it, and a `.glb` usually has
- A small file can ask for a great deal, such as one part drawn a million times. The viewer refuses a model that comes to
  more than 20 million triangles, 100,000 parts or two gigabytes of pictures, and says `large`
- The model is read on the page itself. A very large one holds the page up while it opens: check the size of files that
  others upload

## In a file preview

`modelFiles` opens models in a [`FilePreview`](./components/files.md#with-viewers), up to 50 MB.

```tsx file=src/Files.tsx
import { modelFiles } from '@soroe/model/react';
import { FilePreview, fontFiles, type FileItem } from '@soroe/ui/react';

type Props = { files: FileItem[]; open: string | undefined; onOpen: (id?: string) => void };

export default function Files({ files, open, onOpen }: Props) {
  return (
    <FilePreview
      items={files}
      current={open}
      onCurrent={onOpen}
      viewers={[modelFiles, fontFiles]}
      source={(file) => `/files/${file.id}`}
    />
  );
}
```

## Loading and failures

`onLoad` tells the size of the model, its triangles and its animations. When a model cannot be shown, the viewer says why, and
`onError` tells the app. `error.kind` is one of these:

| `kind`       | Why                                                                   |
| ------------ | --------------------------------------------------------------------- |
| `missing`    | The address answered 404 or 410                                       |
| `network`    | The file could not be fetched                                         |
| `invalid`    | Not a model of these formats, or damaged                              |
| `parts`      | It names other files that are not there, or that are on another site  |
| `compressed` | Draco without `assets`, or KTX2                                       |
| `large`      | It asks for more than a page can give                                 |
| `engine`     | three.js or what `vrm` gets could not be loaded, or there is no WebGL |
| `unknown`    | Anything else                                                         |

## Words and language

The words follow `UiProvider`: English, Japanese or Chinese. `locale` sets the language for one viewer, and `words` replaces
single words: `words={{ details: 'About it' }}`.

## On a server

The styles come with the viewer when a bundler builds the app. A page that hono/jsx draws on a server without a bundler for
CSS puts `<ModelStyles />` on the page once. A page without a build links `@soroe/model/styles.css` after
`@soroe/ui/styles.css`.

## Not here yet

Measuring, cutting through a model, shadows, AR, FBX and USDZ.

## Props

<!-- props: ModelViewerProps -->
