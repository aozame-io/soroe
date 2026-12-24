# @soroe/model

A viewer for 3D models in the look of [Soroe UI](https://github.com/aozame-io/soroe/tree/main/packages/ui),
for React, Preact and hono/jsx: a model to turn, to move and to look at from near, with a hand, with the
keyboard or with buttons.

This is an early version: names and props can still change.

```sh
bun add @soroe/model @soroe/ui three   # or npm i, pnpm add, yarn add
```

```tsx
import { ModelViewer } from '@soroe/model/react';

export function Chair() {
  return <ModelViewer src="/models/chair.glb" label="A wooden chair" />;
}
```

| Framework        | Import from           |
| ---------------- | --------------------- |
| React 19         | `@soroe/model/react`  |
| Preact 11        | `@soroe/model/preact` |
| hono/jsx, hono 5 | `@soroe/model/hono`   |

- **GLB and glTF, VRM, STL, OBJ, PLY and 3MF.** The format is told from the file, not from its name.
- **VRM avatars.** With `vrm={() => import('@pixiv/three-vrm')}` a person breathes, blinks and makes faces, and
  the details say who made them and what they may be used for.
- **three.js reads and draws the models.** [three.js](https://threejs.org/) (`three`, MIT) is not inside
  this package: you install it beside it and update it when you like. It is loaded when the first
  model appears, not with the app.
- **For everyone.** The keyboard and the buttons do what a hand does, and a screen reader hears from
  where the model is seen. Those who asked for less motion get no glides, and an avatar
  stands still for them.
- **Comments.** With `comments`, people comment on places of the model. The app keeps them, and the marks
  go along as the model turns.
- **Quiet.** A model that stands still is not painted again, and its memory is given back with the
  viewer.
- **Careful with files from others.** A model can only name files of the site that it came from.

The styles come with the viewer when a bundler builds the app. A page that hono/jsx draws on a
server without a bundler for CSS puts `<ModelStyles />` on the page once; a page without a build at all
links `@soroe/model/styles.css` after `@soroe/ui/styles.css`.

The guide is at <https://aozame-io.github.io/soroe/ui/model>.

## What is not here

KTX2 textures, the colors of an OBJ (its `.mtl`), FBX and USDZ, motions for avatars (`.vrma`).

## Licence

MIT.
