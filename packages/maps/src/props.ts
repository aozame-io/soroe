/** What a map is given. */
import type { MapData } from './geo/data';
import type { MapProjection } from './geo/project';
import type { MapCategory, MapColor, MapFormat, MapRow } from './paint';
import type { MapFocus, MapPlace } from './view';

export type WorldMapProps = {
  /** What the map shows, in a few words: its name for screen readers, and the caption of its table. */
  label: string;
  /** One row for each country you know something about: its code, and what you know, under keys of your choice. */
  data?: readonly MapRow[];
  /** The key of the code of a row: `iso` for `{ iso: 'JP', users: 12 }`. Left out, `country`. */
  country?: string;
  /** The key of a number. The countries are shaded by it, in steps: the more, the stronger. */
  value?: string;
  /** The key of a kind (`plan` for `{ country: 'JP', plan: 'pro' }`). Each kind has a color of its own. */
  category?: string;
  /** The key of a color said for that country alone: a chart color by its number, or any CSS color. */
  color?: string;
  /** The kinds, with their names and colors, in the order of the legend. Left out, the kinds of `data` as they come. */
  categories?: readonly MapCategory[];
  /** How many steps the shading has, or where they begin and end (`[0, 10, 100, 1000]`). Left out, 5. */
  steps?: number | readonly number[];
  /** The color of the shading. Left out, the first chart color. */
  tone?: MapColor;
  /** How numbers are written: options of `Intl.NumberFormat` such as `{ style: 'percent' }`, or a function. */
  format?: MapFormat;
  /** Lines and dots over the colors of the kinds, so that they are told apart without color. */
  patterns?: boolean;
  /** `false` takes away the legend. */
  legend?: boolean;
  /** `false` takes away the link that opens the rows as a table. Screen readers get the table either way. */
  table?: boolean;
  /** The words of the link to the table. Left out: "Data table", in English, Japanese or Chinese. */
  tableLabel?: string;
  /** The heading of the first column of the table. Left out: "Country", or what the shapes of `map` are ("Prefecture"). */
  countryLabel?: string;
  /** What the numbers are, such as `Users`: the heading of their column. */
  valueLabel?: string;
  /** What the kinds are, such as `Plan`: the heading of their column. */
  categoryLabel?: string;
  /** Names of your own, by code. Left out, a country has the name `Intl.DisplayNames` gives it in the language of the page. */
  names?: Readonly<Record<string, string>>;
  /** The code of the chosen country, or of several. */
  selected?: string | readonly string[];
  /** A country is clicked, or Enter is pressed on it. With this, the countries are options to choose from. */
  onSelect?: (id: string, row: MapRow | undefined) => void;
  /** What is in the frame: a part of the world (`europe`), a country (`JP`), several (`['FR', 'DE']`), or a frame in degrees (`{ west, south, east, north }`). Left out, the whole map. */
  focus?: MapFocus;
  /** With `main`, a country in focus is framed by its largest piece and what is near it, without far islands and territories. */
  fit?: 'all' | 'main';
  /** Draws only what is in focus: the countries named, or the countries of that part of the world. */
  only?: boolean;
  /** What is in the middle of the map: a longitude (`150`), the code of a country (`JP`), or a place (`[139.7, 35.7]`: longitude, latitude). A flat map takes the meridian and is cut open on the other side of the globe; a round one has the place itself in its middle. Left out: the middle of `focus`, or Greenwich. */
  center?: number | string | MapPlace;
  /** How the globe is laid flat: as a sheet (`equal-earth`, `mollweide`, `winkel-tripel`, `equirectangular`, `mercator`, `conic` for one country) or round (`orthographic`, the globe from outside; `azimuthal-equidistant`, distances from the middle). Left out, that of `map`, or `equal-earth`, which keeps the areas. */
  projection?: MapProjection;
  /** The width of the map divided by its height. Left out, that of what is in the frame, at least 1. */
  aspect?: number;
  /** The outlines. Left out, the light map of the world; `detailed` of `@soroe/maps/detailed`, the parts of one country (`japan` of `@soroe/maps/japan`), or your own. */
  map?: MapData;
  /** A dot on each country that is too small to see: on those with data, on `all`, or on `none`. */
  markers?: 'data' | 'all' | 'none';
  /** Buttons, the wheel with Ctrl or ⌘, a drag and two fingers zoom and move the map. */
  zoom?: boolean;
  /** On a round map, a drag with the mouse or a finger turns the globe, and a click turns it to that place. Left out, it does so with `zoom`. */
  turn?: boolean;
  /** How many times closer the map can get. Left out, 8. */
  maxZoom?: number;
  /** A locale for the names and numbers, such as `de-DE`. Left out, that of `UiProvider`, then of the page. */
  locale?: string;
  /** For its place on the page, such as the width. */
  className?: string | undefined;
};
