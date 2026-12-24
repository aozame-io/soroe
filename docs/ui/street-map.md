# Street map

`@soroe/street-map` shows a map to move and to zoom into, down to the streets, in the look of Soroe UI: pins with
bubbles, pins that become one where they lie close together, where the person is, and a field that asks for a
place. It is a package of its own, so an app without such a map carries none of it. For a map of the world whose
countries have colors, take [`@soroe/maps`](./maps.md).

> `@soroe/street-map` is not on npm yet. It comes with the first version after its name is registered; until then
> it is in the repository, in `packages/street-map`.

```sh
bun add @soroe/street-map @soroe/ui maplibre-gl
```

```tsx file=src/Shops.tsx
import { StreetMap } from '@soroe/street-map/react';

const map = { tiles: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png' };
const shops = [
  {
    id: 'station',
    title: 'Station shop',
    text: 'Open until 9 pm',
    latitude: 35.6812,
    longitude: 139.7671,
  },
  {
    id: 'park',
    title: 'Park shop',
    text: 'Closed on Mondays',
    latitude: 35.6852,
    longitude: 139.7528,
  },
];

export default function Shops() {
  return <StreetMap label="Our shops" map={map} pins={shops} />;
}
```

The map is drawn by [MapLibre GL JS](https://maplibre.org/) (`maplibre-gl`, BSD-3-Clause). It is not inside
`@soroe/street-map`: you install it beside it and update it when you like. It is loaded when the first map appears,
not with the app.

The [catalog](https://aozame-io.github.io/soroe/demo/ui/) shows the map with a made-up town.

## Where the map comes from

`map` says what the map is drawn from. There is no default: the map loads nothing from anywhere you do not name,
and whoever serves the map learns the address and the browser of the people who look at it.

| `map`                                    | What it is                                                                                                 |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `{ tiles: 'https://…/{z}/{x}/{y}.png' }` | Pictures, side by side. Works without any other setting                                                    |
| `{ style: 'https://…/style.json' }`      | Lines, areas and texts, drawn on the device. Sharp at every zoom. It needs [`worker`](#a-map-with-a-style) |

Four sources, as their own pages said in December 2026. Terms change: read them again before you go live.

| Source                                                 | Key  | Good for                                  | Mind                                         |
| ------------------------------------------------------ | ---- | ----------------------------------------- | -------------------------------------------- |
| [OpenStreetMap's own tiles](#openstreetmaps-own-tiles) | None | Trying things out, small apps             | Heavy use may be blocked without notice      |
| [OpenFreeMap](#openfreemap)                            | None | Apps in use that can do without a promise | No promise that it stays up                  |
| [GSI tiles](#gsi-tiles-japan)                          | None | Maps of Japan                             | Japan only, near a street                    |
| [Your own PMTiles](#your-own-pmtiles)                  | None | Apps that depend on nobody                | You store a file, 120 GB for the whole world |

Companies that sell maps give you an address of the same two kinds, with a key in it. Such a key is there for
everybody to read, so let it work for your site only.

### OpenStreetMap's own tiles

`https://tile.openstreetmap.org/{z}/{x}/{y}.png` is run by the OpenStreetMap Foundation with what volunteers give.
Its [policy](https://operations.osmfoundation.org/policies/tiles/) does not forbid apps that earn money, but it
promises nothing: an app that uses it heavily may be blocked without notice. It also asks for these:

- The credit is on the map, in sight. The map does that by itself.
- The browser says which site asks. A page that is sent with `Referrer-Policy: no-referrer` hides it, and is
  refused.
- Tiles are not loaded in advance or for use without a network.

### OpenFreeMap

[OpenFreeMap](https://openfreemap.org/) serves the data of OpenStreetMap as styles, without a key, without a limit
on requests, and for apps that earn money too. Its [terms](https://openfreemap.org/tos/) say that it can stop at
any time. It can also be run on a server of your own.

```tsx file=src/Open.tsx
import { StreetMap } from '@soroe/street-map/react';

const map = { style: 'https://tiles.openfreemap.org/styles/liberty' };

export default function Open() {
  return (
    <StreetMap
      label="Around the station"
      map={map}
      worker="/maplibre/maplibre-gl-worker.mjs"
      center={{ latitude: 35.6812, longitude: 139.7671 }}
      zoom={15}
    />
  );
}
```

### GSI tiles (Japan)

The Geospatial Information Authority of Japan serves its maps of Japan as tiles. A site or an app that loads them
live needs [no application](https://www.gsi.go.jp/LAW/2930-qa.html), only the credit with a link to the
[list of the tiles](https://maps.gsi.go.jp/development/ichiran.html). `credit` names it in place of OpenStreetMap:

```tsx file=src/Japan.tsx
import { StreetMap } from '@soroe/street-map/react';

const map = {
  tiles: 'https://cyberjapandata.gsi.go.jp/xyz/std/{z}/{x}/{y}.png',
  maxZoom: 18,
  credit: { text: '地理院タイル', href: 'https://maps.gsi.go.jp/development/ichiran.html' },
};

export default function Japan() {
  return (
    <StreetMap label="Our office" map={map} center={{ latitude: 35.6812, longitude: 139.7671 }} />
  );
}
```

### Your own PMTiles

[Protomaps](https://docs.protomaps.com/basemaps/downloads) offers the data of OpenStreetMap as one file
(`.pmtiles`), which any storage that answers range requests can serve: no server for tiles is needed. The whole
world is about 120 GB, and its tool cuts out the area you need. Copy the file to a storage of your own; linking to
theirs is discouraged.

MapLibre reads such a file with the `pmtiles` package, which you set up once, where the app starts:

```ts nocheck
import { addProtocol } from 'maplibre-gl';
import { Protocol } from 'pmtiles';

addProtocol('pmtiles', new Protocol().tile);
```

In the style, the address of the source is then `pmtiles://https://example.com/japan.pmtiles`. Protomaps has
[ready styles](https://docs.protomaps.com/basemaps/maplibre) for its files.

### Borders and names of places

Where a border runs, whether it is drawn, and what a place is called there are decided by whoever makes the map
you load. They differ from source to source, also for areas that several countries claim. Soroe UI draws what it is
given and takes no side. Look at the areas that matter to your readers before you choose a source.

## Whom the map is from

The credit is always in a corner of the map, with a link. It cannot be turned off, and nothing hides it on a small
screen: the licences of map data ask for it, [OpenStreetMap's](https://osmfoundation.org/wiki/Attribution) among
them.

- With `tiles`, it is `© OpenStreetMap`, or what you name in `credit`.
- With a `style`, it is what the style says of its sources, after what you name in `credit`. If nobody is named,
  it is `© OpenStreetMap`.

`credit` takes one or several: `credit: [{ text: 'City of Kyoto' }, { text: '© OpenStreetMap', href: '…' }]`.

## A map with a style

MapLibre reads the data of a style in a worker, a script that your app serves. Without it, a map with `tiles`
works and one with a `style` does not.

```sh
mkdir -p public/maplibre
cp node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs public/maplibre/
```

Then pass its address: `worker="/maplibre/maplibre-gl-worker.mjs"`. Copy it again when you update `maplibre-gl`:
the two have to be of the same version. MapLibre has one such address for a whole page, so if your app uses
MapLibre itself as well, both use that worker.

A map that a style tilts or draws as a globe is laid flat, so that the pins stand where they belong.

## The dark theme

`darkMap` is another `map` for the dark theme. It follows the theme of the page, as all of Soroe UI does. Without
it, the map stays as it is and only the pins and buttons turn dark. Many sources of styles have a dark one;
tiles that are pictures rarely do.

## Where the map opens

Without `center`, all the pins are in sight. With `center` and `zoom`, the map opens there; `zoom` is `0` for the
whole world, about `10` for a city and `16` for a few streets. When the app changes them later, the map goes
there. Pins that arrive later are brought into sight too, until a person moves the map.

`onMove` tells where the map came to rest, with its edges: ask your server for the places between them.

The map is 400 pixels high unless `className` gives it another height.

## Pins

A pin has an `id`, a `title`, a `latitude` and a `longitude`. A press opens a bubble with the title and the `text`
of the pin. `details` draws something else under the title, such as a picture and a button:

```tsx file=src/Tables.tsx
import { StreetMap } from '@soroe/street-map/react';
import { Button } from '@soroe/ui/react';

const map = { tiles: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png' };
const cafes = [
  { id: 'park', title: 'Cafe by the park', latitude: 35.6852, longitude: 139.7528, seats: 4 },
];

export default function Tables() {
  return (
    <StreetMap
      label="Cafes with free tables"
      map={map}
      pins={cafes}
      details={({ id }) => {
        const cafe = cafes.find((one) => one.id === id);
        return (
          <>
            <p>{cafe?.seats} seats are free</p>
            <Button>Reserve a table</Button>
          </>
        );
      }}
    />
  );
}
```

`color` gives a pin a color of its own. Say what the color stands for in words too, in `title` or `text`: not
everybody sees it.

The map keeps which bubble is open. To open one yourself, pass its `id` as `selected` and listen to `onSelect`.

A pin whose latitude or longitude is not a place on the earth is left out.

### Many pins

Pins closer than 48 pixels to each other are drawn as one, with their number on it. A press goes near enough to
tell them apart; those on the very same spot open as a list. `group={false}` keeps them all apart, up to 500 in
sight. Beyond that they become one again, so that the page stays quick.

A hundred thousand pins work, but they all have to reach the browser first. For more than a few thousand, load
those in sight with `onMove`.

## Where the person is

`location` marks a place as where the person is. With `accuracy`, in meters, a circle shows how far off it may be,
and the list of places says how far each one is. When `location` changes, the map goes there.

The map never asks the browser where the person is. Ask when the person presses a button, since the browser then
asks them for leave. `actions` puts such a button on the map. [`LocationButton`](./components/location.md) of
Soroe UI asks, and says why when there is no answer:

```tsx file=src/Near.tsx
import { StreetMap, type MapLocation } from '@soroe/street-map/react';
import { LocationButton } from '@soroe/ui/react';
import { useState } from 'react';

const map = { tiles: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png' };

export default function Near() {
  const [location, setLocation] = useState<MapLocation>();
  return (
    <StreetMap
      label="Shops near you"
      map={map}
      location={location}
      actions={<LocationButton onLocate={setLocation} />}
    />
  );
}
```

## Asking for a place

`PlaceField` asks where: for a delivery address, a meeting point, the place of a photo. A press on the map puts the
pin there. The place can also be written as latitude and longitude, or found with a search.

```tsx file=src/Meet.tsx
import { PlaceField, type GeoPoint } from '@soroe/street-map/react';
import { useState } from 'react';

const map = { tiles: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png' };

export default function Meet() {
  const [place, setPlace] = useState<GeoPoint | null>(null);
  return (
    <PlaceField
      label="Meeting point"
      name="place"
      map={map}
      center={{ latitude: 35.6812, longitude: 139.7671 }}
      zoom={14}
      value={place}
      onChange={setPlace}
    />
  );
}
```

`onChange` gives the place, or `null` when it was taken away. With `name`, a form sends it as
`35.6812, 139.7671`, with at most six decimals (about 10 cm).

### Finding a place by its address

This package knows no addresses and asks no service for them. `search` is a function of your app that does:

```tsx file=src/Find.tsx
import { PlaceField, type PlaceSearch } from '@soroe/street-map/react';

const map = { tiles: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png' };

// Your server asks the service you chose, and keeps its key
const search: PlaceSearch = async (query, { signal }) => {
  const answer = await fetch(`/api/places?q=${encodeURIComponent(query)}`, { signal });
  if (!answer.ok) throw new Error('The search failed');
  return answer.json();
};

export default function Find() {
  return <PlaceField label="Delivery address" map={map} search={search} />;
}
```

It returns places with a `title`, a `latitude` and a `longitude`, of which the first 20 are shown. It is called when
the person presses Enter or the button, and not while they write: many services count every question, and
[OpenStreetMap's Nominatim](https://operations.osmfoundation.org/policies/nominatim/) forbids asking at every
letter and allows one question a second for a whole app.

## Keyboard and screen readers

| With                   | What happens                                                                       |
| ---------------------- | ---------------------------------------------------------------------------------- |
| Arrow keys on the map  | The map moves                                                                      |
| `+` and `-` on the map | It zooms                                                                           |
| Enter on the map       | The same as a press in the middle, if `onPress` is there; in `PlaceField`, the pin |
| Tab                    | From the map to the pins, which are one stop, and on to the buttons                |
| Arrow keys on a pin    | To the next pin                                                                    |
| Enter on a pin         | Its bubble opens; Escape closes it and goes back to the pin                        |

What a map shows cannot be read out, so what matters is there in words too: the button at the top opens a list of
all the places, `list="open"` shows it from the start, and `PlaceField` takes the place as numbers.
`label` is the name of the map.

## In a long page

The wheel and one finger move the map, as people know it. In the middle of a long page that catches those who only
want to read on. With `polite` they move the page, and the map takes Ctrl or ⌘ with the wheel, or two fingers. It
says so when somebody tries.

## When there is no map

While the map is on its way, it says so, after a moment, so that a quick map does not flash. When a part of it does
not arrive, the rest stays, with a button to try again. When there is no map at all, it says why, and the list of
places takes its place. `onError` tells the app; `error.kind` is one of these:

| `kind`   | Why                                                                                          |
| -------- | -------------------------------------------------------------------------------------------- |
| `webgl`  | The browser cannot draw it: MapLibre needs WebGL 2, which some old or locked devices lack    |
| `engine` | MapLibre or its worker could not be loaded (is `maplibre-gl` installed, and `worker` right?) |
| `map`    | The style could not be read                                                                  |

## Words and language

The words follow `UiProvider`: English, Japanese or Chinese. `locale` sets the language for one map, and `words`
replaces single words: `words={{ here: 'Your van' }}`. The names on the map itself are those of the source.

## On a server

A server draws the frame of the map; the map itself appears in the browser. The styles come with the component when
a bundler builds the app. A page that hono/jsx draws on a server without a bundler for CSS puts
`<StreetMapStyles />` on the page once. A page without a build links `@soroe/street-map/styles.css` after
`@soroe/ui/styles.css`.

## Not here yet

Lines and areas of your own (a route, a delivery area), turning and tilting the map, and maps for use without a
network.

## Props

### StreetMap

<!-- props: StreetMapProps -->

A pin:

<!-- props: MapPin -->

`map` with tiles:

<!-- props: MapTiles -->

`map` with a style:

<!-- props: MapStyle -->

### PlaceField

<!-- props: PlaceFieldProps -->
