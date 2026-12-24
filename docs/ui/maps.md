# Maps

`@soroe/maps` draws a map of the world in the look of Soroe UI. Countries are colored by a number, by a kind, or one
by one. The map can show the whole world, a part of it or a single country, with any meridian in its middle. It is a
package of its own, so an app without a map carries none of it.

> `@soroe/maps` is not on npm yet. It comes with the first version after its name is registered; until then it is
> in the repository, in `packages/maps`.

```sh
bun add @soroe/maps @soroe/ui
```

```tsx file=src/Users.tsx live=420
import { WorldMap } from '@soroe/maps/react';

const users = [
  { country: 'US', users: 18_400 },
  { country: 'JP', users: 12_900 },
  { country: 'DE', users: 9600 },
  { country: 'FR', users: 7400 },
  { country: 'IN', users: 6900 },
  { country: 'BR', users: 5200 },
  { country: 'AU', users: 3900 },
  { country: 'ZA', users: 900 },
];

export default function Users() {
  return <WorldMap label="Users by country" data={users} value="users" valueLabel="Users" />;
}
```

For Preact import from `@soroe/maps/preact`, for hono/jsx from `@soroe/maps/hono`. The map reads the locale and the
theme from the [`UiProvider`](./install.md) of your app.

- **No map service.** The outlines come with the package, and the map is one SVG. Nothing is loaded from another
  site, and no key is needed.
- **Complete in the HTML.** A server writes the whole map, and it follows the width of its place. Hover, the
  keyboard and zooming start when the script of the page runs.
- **Read without seeing it.** Every country says its name and its number to screen readers, and the rows are in a
  table under the map.

## Data

`data` has one row for each country you know something about. A row names its country by the two letters of
[ISO 3166-1](https://www.iso.org/iso-3166-country-codes.html) (`JP`, `FR`), under the key `country` or the key you
name in `country`. A country without a row is drawn in a neutral color and says "No data". A row whose code is not
on the map is left out of the map and stays in the table.

The names of the countries are not in the package. The browser has them (`Intl.DisplayNames`), in the language of
`UiProvider`: "Japan", "日本", "Japon". Give `names` to say a name of your own for a code.

<!-- props: WorldMapProps -->

## Colors

One of three props says what colors a country. When a row has more than one, `color` comes before `category`, and
`category` before `value`.

### By a number

`value` is the key of a number. The countries are shaded in steps, and the legend says where each step begins and
ends. `steps` is how many there are (5 when left out), or the numbers where they begin and end:
`steps={[0, 100, 1000, 10000]}`. `tone` is the color of the shading, and `format` says how the numbers are written,
as in the [charts](./charts.md#the-value-axis).

### By a kind

`category` is the key of a kind, such as a plan or a status. Each kind has one of the eight
[chart colors](./charts.md#colors), in the order of `categories`. With `patterns`, lines and dots lie over the
colors, so that the kinds are told apart without color too.

```tsx file=src/Plans.tsx live=420
import { WorldMap } from '@soroe/maps/react';

const plans = [
  { country: 'US', plan: 'pro' },
  { country: 'JP', plan: 'pro' },
  { country: 'DE', plan: 'team' },
  { country: 'FR', plan: 'team' },
  { country: 'IN', plan: 'free' },
  { country: 'BR', plan: 'free' },
];

export default function Plans() {
  return (
    <WorldMap
      label="Most used plan by country"
      data={plans}
      category="plan"
      categoryLabel="Plan"
      categories={[
        { key: 'free', label: 'Free' },
        { key: 'team', label: 'Team' },
        { key: 'pro', label: 'Pro' },
      ]}
      patterns
    />
  );
}
```

An entry of `categories`:

<!-- props: MapCategory -->

### One by one

`color` is the key of a color that a row says for its country alone: a chart color by its number (`3`), or any CSS
color. Use it for a few countries that stand out, such as where your offices are.

## A part of the world

`focus` says what is in the frame.

| `focus`                                          | In the frame        |
| ------------------------------------------------ | ------------------- |
| `"europe"`                                       | A part of the world |
| `"JP"`                                           | One country         |
| `['FR', 'DE', 'NL']`                             | Several countries   |
| `{ west: 120, south: 20, east: 150, north: 50 }` | A frame in degrees  |

The parts of the world are `africa`, `antarctica`, `asia`, `europe`, `north-america`, `oceania` and
`south-america`. The map takes the shape of what is in the frame, and is never higher than wide; `aspect` gives it
another shape.

`only` draws nothing but what is in focus: the countries named, or the countries of that part of the world.

### One country

A country with far islands or territories makes a wide frame: France reaches to South America and the Pacific, the
United States to Alaska and Hawaii. With `fit="main"`, the frame is the largest piece of the country and what is
near it. The rest is still drawn where the frame reaches it.

The light map is coarse when one country fills the frame. Give the detailed one, which an app loads only where it
asks for it:

```tsx file=src/Japan.tsx live=420
import { detailed } from '@soroe/maps/detailed';
import { WorldMap } from '@soroe/maps/react';

export default function Japan() {
  return <WorldMap label="Japan" map={detailed} focus="JP" only aspect={4 / 3} />;
}
```

## A country in the middle

`center` says which meridian is in the middle of the map: a longitude (`150`), the code of a country (`"JP"`), which
puts that country there, or a place (`[139.7, 35.7]`), of which a flat map takes the longitude. The map is cut open on the other side of the globe. A country across the edge of the
sheet is drawn on both sides, neither stretched nor cut short: with Greenwich in the middle that is Russia and Fiji,
with Japan in the middle it is Brazil and Greenland.

```tsx file=src/Pacific.tsx live=420
import { WorldMap } from '@soroe/maps/react';

const users = [
  { country: 'US', users: 18_400 },
  { country: 'JP', users: 12_900 },
  { country: 'BR', users: 5200 },
  { country: 'AU', users: 3900 },
  { country: 'FJ', users: 60 },
];

export default function Pacific() {
  return (
    <WorldMap label="Users by country" data={users} value="users" valueLabel="Users" center="JP" />
  );
}
```

Without `center`, the middle is that of `focus`, so a frame around the Pacific is whole too.

## How the globe is laid flat

No flat map keeps everything the globe has. `projection` chooses what is kept:

| `projection`            | What it keeps                                                                                                                     |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `equal-earth`           | Areas. A country is as large on the map as it is on the globe. The default                                                        |
| `mollweide`             | Areas too, on an oval                                                                                                             |
| `winkel-tripel`         | Nothing exactly, and nothing is far off: the look of many atlases                                                                 |
| `equirectangular`       | Degrees: longitude and latitude are a plain grid                                                                                  |
| `mercator`              | Angles, as web maps do. Countries near the poles are far too large                                                                |
| `conic`                 | Areas, and nearly the shape of one country. It is fitted to the latitudes of a map of one country, and is not for the whole world |
| `orthographic`          | The look of the globe from outside. One half of it is on the map                                                                  |
| `azimuthal-equidistant` | Distances and directions from the middle, for the whole world on a disc                                                           |

For a map colored by numbers, keep `equal-earth` or `mollweide`: on the others, a large country far north takes more
of the color than it should.

### The globe

The last two are round, and have a place in their middle: `center` with a longitude and a latitude, or the code of a
country. Without `center` it is the middle of `focus`, or the equator at Greenwich.

```tsx file=src/Globe.tsx live=480
import { WorldMap } from '@soroe/maps/react';

const users = [
  { country: 'JP', users: 12_900 },
  { country: 'IN', users: 6900 },
  { country: 'AU', users: 3900 },
];

export default function Globe() {
  return (
    <WorldMap
      label="Users by country"
      data={users}
      value="users"
      projection="orthographic"
      center={[140, 20]}
      zoom
      aspect={2}
    />
  );
}
```

`orthographic` leaves out the countries behind the globe: they cannot be pointed at or reached with the keyboard.
Their rows are in the table. A country across the rim is drawn up to the rim.

With `zoom`, the globe also turns by hand:

- A drag with the mouse turns it, and it rolls on a little when you let go. On a touch screen, a finger that goes sideways
  turns it, and one that goes up or down scrolls the page. Once the map is zoomed in, one finger turns it in every direction.
- A click turns the globe to that place, for those who cannot drag.
- With the keyboard, the country that you go to comes to the middle, so the arrow keys lead around the globe.

`turn` says this apart from `zoom`: `turn` alone gives a globe that turns and does not zoom, `turn={false}` one that zooms and
does not turn. With "reduce motion" on, the globe goes to its place at once and does not roll on. `detailed` has eight times as
many corners as `light` and turns less smoothly.

`azimuthal-equidistant` answers "how far from here?": with `center={[139.7, 35.7]}`, places on the same circle around
Tokyo are equally far from it. The other side of the globe is stretched along the rim, so it is not a map to compare
areas on.

## The prefectures of Japan

`japan` of `@soroe/maps/japan` is a map of the 47 prefectures. Give it to `map`, and name a prefecture by its
ISO 3166-2 code: `JP-` and the two digits that Japan's own statistics use, from `JP-01` (Hokkaido) to `JP-47`
(Okinawa). Everything else works as on the map of the world.

```tsx file=src/Shops.tsx live=460
import { japan } from '@soroe/maps/japan';
import { WorldMap } from '@soroe/maps/react';

const shops = [
  { prefecture: 'JP-01', shops: 31 },
  { prefecture: 'JP-13', shops: 96 },
  { prefecture: 'JP-14', shops: 57 },
  { prefecture: 'JP-23', shops: 46 },
  { prefecture: 'JP-27', shops: 62 },
  { prefecture: 'JP-40', shops: 33 },
  { prefecture: 'JP-47', shops: 12 },
];

export default function Shops() {
  return (
    <WorldMap
      label="Shops by prefecture"
      map={japan}
      data={shops}
      country="prefecture"
      value="shops"
      valueLabel="Shops"
    />
  );
}
```

- The names are in the data in English, Japanese and Chinese. Any other language gets the English ones.
- Without `focus`, the frame has all of Japan. The islands south of 30° (Okinawa, Amami, Tokara) are drawn at the same
  scale in a frame of their own in the Sea of Japan, and the islands of Tokyo that far south (Ogasawara, Iwo Jima,
  Minamitorishima) are outside the frame. With `focus`, and on a round map, everything is where it really is.
- `focus` also takes a region: `hokkaido`, `tohoku`, `kanto`, `chubu`, `kinki`, `chugoku`, `shikoku` or `kyushu`
  (with Okinawa). `fit="main"` leaves the far islands out of the frame, which `kanto` needs because of Tokyo's.
- Lakes are not cut out: Lake Biwa is a part of Shiga.

## The states and provinces of other countries

Five more countries have a map like that of Japan, each with an import of its own, so an app carries only those it
uses.

| `map`                                           | Shapes                                                            | Codes                                                | `focus` also takes                                                                                          |
| ----------------------------------------------- | ----------------------------------------------------------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `unitedStates` of `@soroe/maps/united-states`   | 50 states and the District of Columbia                            | ISO 3166-2: `US-CA`                                  | `northeast`, `midwest`, `south`, `west`                                                                     |
| `china` of `@soroe/maps/china`                  | 31 provinces, regions and municipalities, Hong Kong and Macau     | ISO 3166-2: `CN-GD`                                  | `north-china`, `northeast-china`, `east-china`, `south-central-china`, `southwest-china`, `northwest-china` |
| `unitedKingdom` of `@soroe/maps/united-kingdom` | Scotland, Wales, Northern Ireland and the nine regions of England | Office for National Statistics: `E12000007` (London) | `england`                                                                                                   |
| `france` of `@soroe/maps/france`                | 18 regions                                                        | ISO 3166-2: `FR-IDF`                                 | `metropolitan`, `overseas`                                                                                  |
| `germany` of `@soroe/maps/germany`              | 16 states                                                         | ISO 3166-2: `DE-BY`                                  |                                                                                                             |

```tsx file=src/States.tsx live=460
import { WorldMap } from '@soroe/maps/react';
import { unitedStates } from '@soroe/maps/united-states';

const customers = [
  { state: 'US-CA', customers: 3900 },
  { state: 'US-TX', customers: 3050 },
  { state: 'US-FL', customers: 2250 },
  { state: 'US-NY', customers: 1960 },
  { state: 'US-WA', customers: 780 },
  { state: 'US-HI', customers: 140 },
  { state: 'US-AK', customers: 70 },
];

export default function States() {
  return (
    <WorldMap
      label="Customers by state"
      map={unitedStates}
      data={customers}
      country="state"
      value="customers"
      valueLabel="Customers"
    />
  );
}
```

- The names are in English, Japanese and Chinese, and for France and Germany in the language of the country too.
- These maps are drawn with the projection `conic`, which keeps the shape of a country as well as its area.
  `projection` changes it.
- What lies far away is in a frame of its own until you give a `focus`: Alaska (at less than a third of the scale) and
  Hawaii, and the five overseas regions of France, each at a scale of its own. Do not compare areas between frames.
- Puerto Rico, Guam and the other territories of the United States, New Caledonia and French Polynesia have country
  codes of their own and are not on these maps. The Isle of Man and the Channel Islands are not part of the United
  Kingdom.
- The Great Lakes are cut out of the states around them. Smaller lakes are not.

## Choosing and zooming

With `onSelect`, the countries are options. A click, <kbd>Enter</kbd> or <kbd>Space</kbd> calls it with the code
and the row of the country. `selected` is the code that is chosen, or several; a chosen country has a thick outline.

With `zoom`, the map gets buttons to zoom in, to zoom out and to show everything again. The wheel zooms while
<kbd>Ctrl</kbd> or <kbd>⌘</kbd> is held, which is also what a pinch on a trackpad does, and a drag moves the map.
This is the same in every projection, except that a drag turns a round map ([the globe](#the-globe)). On a touch screen two fingers zoom and move. One finger scrolls the page while the whole map shows, and moves the
map once it is zoomed in. `maxZoom` says how many times closer it gets (8 when left out).

A country that is too small to see has a dot when it has data: Singapore, Malta, most islands of the Pacific.
`markers="all"` puts a dot on every small country, `markers="none"` on none.

## Without seeing the map

- Under each map, "Data table" opens its rows as a table. `table={false}` takes the link away and keeps the table
  for screen readers.
- <kbd>Tab</kbd> goes to the map once. The arrow keys go to the nearest country in that direction, and a letter goes
  to the next country whose name starts with it. The country in focus has a line along its outline and shows its
  name and number.
- <kbd>+</kbd>, <kbd>-</kbd> and <kbd>0</kbd> zoom on a map with `zoom`.
- <kbd>Esc</kbd> puts the name and the number away while the pointer or the focus stays.
- Color is not the only sign. The legend says the steps or names the kinds, every country says its value, and
  `patterns` adds lines and dots.

## The outlines

The outlines are [Natural Earth](https://www.naturalearthdata.com/) 5.1.1, "Admin 0 – Countries", and for
the parts of one country "Admin 1 – States, Provinces". Natural Earth is in the public domain: no permission and no credit is needed. `map.source` has its name, if you want to say it.

| Import                                          | Made from                | Shapes | Size   | Gzipped |
| ----------------------------------------------- | ------------------------ | ------ | ------ | ------- |
| `light` of `@soroe/maps/light`                  | 1:110m, small ones 1:50m | 242    | 46 KB  | 30 KB   |
| `detailed` of `@soroe/maps/detailed`            | 1:50m                    | 242    | 231 KB | 152 KB  |
| `japan` of `@soroe/maps/japan`                  | 1:10m                    | 47     | 38 KB  | 26 KB   |
| `unitedStates` of `@soroe/maps/united-states`   | 1:10m                    | 51     | 51 KB  | 36 KB   |
| `china` of `@soroe/maps/china`                  | 1:10m                    | 33     | 45 KB  | 31 KB   |
| `unitedKingdom` of `@soroe/maps/united-kingdom` | 1:10m                    | 12     | 17 KB  | 12 KB   |
| `france` of `@soroe/maps/france`                | 1:10m                    | 18     | 18 KB  | 12 KB   |
| `germany` of `@soroe/maps/germany`              | 1:10m                    | 16     | 15 KB  | 11 KB   |

`WorldMap` draws `light` unless you give `map`. An app carries only the other maps that it imports.
To load it only on the page that shows one country, import it there with `import()`.

In Natural Earth's prefectures, eight islands of Kagoshima (Amami Oshima and those around it, Nagashima and
Shishijima) are counted in Okinawa or Kumamoto. `japan` has them in Kagoshima.

The maps of the other countries have fewer corners than Natural Earth, and neighbors still share their borders. The
areas of their shapes were compared with official ones. South Korea is missing because it did not pass: in Natural
Earth, Busan and Gwangju have less than half of their area.

### Where a border is disputed

Soroe takes no position on any border. The outlines are Natural Earth's as they are, and Natural Earth draws
borders by who controls an area in fact (_de facto_), not by what is claimed. Some of what follows from that:

- Crimea is drawn as part of Russia.
- Taiwan, Kosovo, Palestine and Western Sahara are shapes of their own (`TW`, `XK`, `PS`, `EH`). Northern Cyprus
  and Somaliland are too; they have no ISO code and are named `CYN` and `SOL`.
- In Kashmir the lines of control are the borders, and the Siachen Glacier is a shape of its own (`KAS`),
  in both maps.
- Etorofu, Kunashiri, Shikotan and the Habomai islands are not drawn in `light`. In `detailed` the first three
  and three of the Habomai islands are drawn as part of Russia; the other Habomai islands are too small. The next
  section draws them as part of Japan.
- Takeshima (Dokdo) and the Senkaku (Diaoyu) islands are too small for both maps and are not drawn.
- On the map of the prefectures, `japan` leaves out Etorofu, Kunashiri, Shikotan and the Habomai islands, which
  Russia controls and Japan claims. `japanWithNorthernTerritories`, from the same import, draws them as a part of
  Hokkaido, as maps made in Japan do. Both have the Senkaku islands in Okinawa, and neither has Takeshima.
- On the map of China, `china` leaves out Taiwan, which the People's Republic of China claims and does not control.
  `chinaWithTaiwan`, from the same import, has it as `CN-TW`, as maps made there do. In both, Aksai Chin is in China and
  Arunachal Pradesh is not, and the islands of the South China Sea are too small and are not drawn.

If your app needs another view, give it a map of your own. Natural Earth publishes its 1:10m countries from the
point of view of about thirty countries, each as a file of its own.

### The Northern Territories as part of Japan

`withNorthernTerritories` makes a map on which Etorofu, Kunashiri, Shikotan and the Habomai islands are part of Japan, as on
maps made in Japan. It takes `light` or `detailed`, and nothing else on the map changes. Call it once, outside of the
component:

```tsx file=src/JapanWithIslands.tsx live=420
import { detailed } from '@soroe/maps/detailed';
import { withNorthernTerritories, WorldMap } from '@soroe/maps/react';

const map = withNorthernTerritories(detailed);

export default function JapanWithIslands() {
  return <WorldMap label="Japan" map={map} focus="JP" only aspect={4 / 3} />;
}
```

The outlines are Natural Earth's at 1:50m, the same as in `detailed`. In Natural Earth's own point of view of Japan these
islands are part of Japan too. That file also differs in other places, such as Crimea and Western Sahara, which
`withNorthernTerritories` leaves as they are.

### Your own outlines

`map` takes any shapes with a code: countries drawn another way, or the states or provinces of one
country. `mapFromGeoJson` makes the data from the features of a GeoJSON file in longitude and latitude:

```tsx nocheck
import { mapFromGeoJson, WorldMap } from '@soroe/maps/react';

import regions from './regions.json';

const map = mapFromGeoJson(regions.features, {
  source: 'Where the file comes from',
  id: (properties) => String(properties.code),
  name: (properties) => String(properties.name),
});

export function Regions({ rows }) {
  return (
    <WorldMap
      label="Sales by region"
      map={map}
      data={rows}
      country="code"
      value="sales"
      countryLabel="Region"
    />
  );
}
```

A shape whose code is not a country has the name the data gives it, or the one you say in `names`. The data keeps
each corner to two decimals of a degree, about a kilometer, which `precision` changes; `encodeRings` and
`decodeRings` write and read the text of the outlines and keep each corner to the precision of the data.
Simplify a detailed file before you give it: the map draws every corner it gets.

## Styles

The styles come with the map when a bundler builds your app, as for the components of Soroe UI. Two cases need one
line:

- A page that hono/jsx draws on a server without a bundler for CSS puts `<MapStyles />` on the page once, inside
  `UiProvider`. It takes the `nonce` of a strict Content-Security-Policy.
- A page without a build at all links `@soroe/maps/styles.css` after `@soroe/ui/styles.css`.

<!-- props: MapStylesProps -->

## What is not here

Cities, roads, rivers and anything else that a map of streets has; points and lines of your own on the map; states
and provinces of the countries that are not named above (give your own). For a map to find your way on, take a map service.
