# @soroe/street-map

A street map in the look of [Soroe UI](https://github.com/aozame-io/soroe/tree/main/packages/ui), for React,
Preact and hono/jsx: pins with bubbles, pins that become one where they lie close together, where the person is,
and a field to choose a place.

This is an early version: names and props can still change.

```sh
bun add @soroe/street-map @soroe/ui maplibre-gl   # or npm i, pnpm add, yarn add
```

```tsx
import { StreetMap } from '@soroe/street-map/react';

const SHOPS = [
  { id: 'station', title: 'Station shop', latitude: 35.6812, longitude: 139.7671 },
  { id: 'park', title: 'Park shop', latitude: 35.6852, longitude: 139.7528 },
];

export function Shops() {
  return (
    <StreetMap
      label="Our shops"
      map={{ tiles: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png' }}
      pins={SHOPS}
    />
  );
}
```

| Framework        | Import from                |
| ---------------- | -------------------------- |
| React 19         | `@soroe/street-map/react`  |
| Preact 11        | `@soroe/street-map/preact` |
| hono/jsx, hono 5 | `@soroe/street-map/hono`   |

- **You choose where the map comes from.** Nothing is loaded from anywhere the app does not name. The tile
  servers of OpenStreetMap are run by volunteers and may refuse an app without notice: read
  [the guide](https://github.com/aozame-io/soroe/blob/main/docs/ui/street-map.md) before you go live.
- **OpenStreetMap is named on the map** unless you name somebody else. Its licence asks for that.
- **MapLibre paints the map.** [MapLibre GL JS](https://maplibre.org/) (`maplibre-gl`, BSD-3-Clause) is installed
  beside this package and loaded when the first map appears.
- **The map can be used without seeing it**: a list has all the pins, and `PlaceField` takes a place as numbers too.

For countries and regions painted by numbers, use `@soroe/maps`.
