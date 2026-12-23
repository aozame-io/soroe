# @soroe/maps

A map of the world in the look of [Soroe UI](https://github.com/aozame-io/soroe/tree/main/packages/ui), for React,
Preact and hono/jsx. Countries are colored by a number, by a kind or one by one; the map shows the whole world, a
part of it or one country, with any meridian in its middle.

This is an early version: names and props can still change. It is not on npm yet.

```sh
bun add @soroe/maps @soroe/ui   # or npm i, pnpm add, yarn add
```

```tsx
import { WorldMap } from '@soroe/maps/react';

const users = [
  { country: 'US', users: 18_400 },
  { country: 'JP', users: 12_900 },
  { country: 'DE', users: 9600 },
];

export function Users() {
  return <WorldMap label="Users by country" data={users} value="users" valueLabel="Users" />;
}
```

| Framework        | Import from          |
| ---------------- | -------------------- |
| React 19         | `@soroe/maps/react`  |
| Preact 11        | `@soroe/maps/preact` |
| hono/jsx, hono 5 | `@soroe/maps/hono`   |

- **No map service.** The outlines come with the package and the map is one SVG. Nothing is loaded from another
  site, and no key is needed.
- **Drawn on a server as it is.** The map is complete in the HTML and follows the width of its place. Hover, the
  keyboard and zooming start with the script of the page.
- **A part, a country, a middle.** `focus` frames a part of the world, one country or several; `only` draws nothing
  else; `center` puts any meridian or country in the middle, and countries across the edge stay whole.
- **The prefectures of Japan.** `japan` of `@soroe/maps/japan` is a map of the 47 prefectures for the same component.
- **States and provinces.** The United States, China, the United Kingdom, France and Germany have a map each too:
  `unitedStates` of `@soroe/maps/united-states`, and so on. An app carries only those it imports.
- **Read without seeing it.** Countries are reached with the keyboard and say their name and number to screen
  readers; the rows are in a table under the map. Color is never the only sign.
- **In the colors of Soroe UI.** The colors are those of `@soroe/charts` (`--soroe-chart-1` to `--soroe-chart-8`), in
  the light and the dark theme. Names of countries come from the browser (`Intl.DisplayNames`), in the language of
  `UiProvider`.

The guide is at <https://aozame-io.github.io/soroe/ui/maps>.

## The outlines

The outlines are made from [Natural Earth](https://www.naturalearthdata.com/) 5.1.1, which is in the public domain.
`@soroe/maps/light` (46 KB, 30 KB gzipped) is what the map draws by default; `@soroe/maps/detailed` (231 KB, 152 KB
gzipped) is for one country or a small part of the world, and an app that does not import it does not carry it.
`@soroe/maps/japan` (38 KB, 26 KB
gzipped) has the prefectures of Japan, and the maps of the other countries are 15 to 51 KB each. `mise run maps:data` in the repository makes them again.

Natural Earth draws borders by who controls an area in fact. Soroe takes no position on any border: the guide says
what follows from that, and `map` takes outlines of your own (`mapFromGeoJson` makes them from GeoJSON).

## What is not here

Cities, roads and rivers, points and lines of your own on the map, and states or provinces of the countries that are not
named above.
