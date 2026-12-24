# Device frames

`DeviceFrame` draws a phone, a tablet, a laptop or a monitor around a picture or a part of your app: for the page that presents your
app, or to show how something looks on a phone.

```tsx file=src/Hero.tsx live=520
import { DeviceFrame } from '@soroe/ui/react';

// A screenshot of your app goes here: '/screens/home.png'
const SCREEN = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="402" height="874"><rect width="402" height="874" fill="#eef3ff"/>' +
    '<rect x="24" y="24" width="354" height="220" rx="16" fill="#5b7cfa"/><rect x="24" y="268" width="354" height="96" rx="16" fill="#fff"/>' +
    '<rect x="24" y="380" width="354" height="96" rx="16" fill="#fff"/><rect x="24" y="492" width="354" height="96" rx="16" fill="#fff"/></svg>',
)}`;

export default function Hero() {
  return (
    <DeviceFrame device="iphone18pro" width={220} background="#eef3ff">
      <img src={SCREEN} alt="The home screen: a banner and three orders" />
    </DeviceFrame>
  );
}
```

- `device` is the id of one of 83 devices, from `iphone18pro` to `monitor4k`. Your editor lists them
- `width` is how wide the whole device is drawn. It is never wider than its place on the page, and needs no script for that, so a page
  that a server wrote is right at once
- The devices are simple drawings of Soroe's own, without the logos or pictures of a maker

## What is on the screen

A picture, a video or an `<iframe>` fills the screen, and is cut at the bottom where it is longer. Anything else is laid out on a screen as
large as the real one, then gets smaller together with the device. A phone's camera has a strip of its own above the screen, so it never
covers your app. `background` is the color of both.

```tsx file=src/Preview.tsx live=420
import { DeviceFrame, Heading, Muted, Stack } from '@soroe/ui/react';

export default function Preview() {
  return (
    <DeviceFrame device="ipadair11" landscape width={480}>
      <Stack style={{ padding: 32 }}>
        <Heading level={2}>Orders</Heading>
        <Muted>Nothing to pack. All 12 orders are on their way.</Muted>
      </Stack>
    </DeviceFrame>
  );
}
```

- `landscape` lays a phone or a tablet on its side
- `@media` in your CSS still asks for the width of the window. `@container` asks for that of the screen, and a page in an `<iframe>`, such
  as a [`Frame`](./frames.md), sees the screen as its window
- What is longer than the screen is cut. To scroll it, put it in an element with `height: 100%` and `overflow: auto`
- Drawn small, buttons and texts are small too. For something people have to use or read, give it more `width`

## From another side

`angle` turns the device: `left`, `right`, `above`, `below`, `corner`, or degrees of your own. With `onAngle` the user can turn it too, by
dragging or with the arrow keys. A double click or `Home` shows the front.

```tsx file=src/Turn.tsx live=520
import { DeviceFrame, type DeviceAngle } from '@soroe/ui/react';
import { useState } from 'react';

export default function Turn() {
  const [angle, setAngle] = useState<DeviceAngle>({ x: 0, y: 30 });
  return (
    <DeviceFrame device="pixel11" width={220} background="#d8f3dc" angle={angle} onAngle={setAngle}>
      <p style={{ padding: 24 }}>Drag me</p>
    </DeviceFrame>
  );
}
```

- While `onAngle` is given, a press turns the device and does not reach what is on the screen. Leave it out to use the app in it
- On a touch screen, a swipe to the side turns it, and one up or down scrolls the page
- For who asked for less motion, it goes to a new `angle` at once

## A menu of devices

`devices` has all of them with `id`, `name`, `group`, `kind`, `width` and `height`.

```tsx file=src/Pick.tsx live=460
import { DeviceFrame, devices, Select, Stack } from '@soroe/ui/react';
import { useState } from 'react';

const phones = devices.filter(({ group }) => group === 'iPhone' || group === 'Android phones');

export default function Pick() {
  const [id, setId] = useState('iphone17');
  const device = phones.find((one) => one.id === id) ?? { width: 390, height: 844 };
  return (
    <Stack>
      <Select aria-label="Device" value={id} onChange={(e) => setId(e.currentTarget.value)}>
        {phones.map((one) => (
          <option key={one.id} value={one.id}>
            {one.name}
          </option>
        ))}
      </Select>
      <DeviceFrame device={device} width={160}>
        <p style={{ padding: 24 }}>Your app</p>
      </DeviceFrame>
    </Stack>
  );
}
```

For a device that is not in the list, give the size of its screen in CSS pixels. `kind` says what it is drawn as: `island`, `notch`,
`punch` or `home` for phones, `tablet`, `laptop` or `monitor`. Left out, the size decides.

```tsx file=src/Own.tsx
import { DeviceFrame } from '@soroe/ui/react';

export default function Own() {
  return (
    <DeviceFrame device={{ width: 1280, height: 800, kind: 'tablet', name: 'Till' }}>
      <iframe src="/till" title="The till" />
    </DeviceFrame>
  );
}
```

<!-- props: DeviceFrame -->
