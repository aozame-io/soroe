/** What the map is given. */
import type { ReactNode } from '#jsx';

import type { MapEngine, MapError, MapPicture } from './engine';
import type { GeoPoint, MapBounds, MapView } from './point';
import type { MapOwnWords } from './words';

/** A pin: a place with a name. */
export type MapPin = GeoPoint & {
  id: string;
  /** The name of the place: that of its pin, and what the list and the bubble say. */
  title: string;
  /** A few more words, under the name in the bubble. */
  text?: string;
  /** Any color of CSS, such as `var(--soroe-danger)`. Left out, the accent. Say in `title` or `text` too what it stands for. */
  color?: string;
};

/** Where a person is, as the browser or the app knows it. */
export type MapLocation = GeoPoint & {
  /** It is right to so many meters: drawn as a circle. */
  accuracy?: number;
};

export type StreetMapProps = {
  /** What the map is about, in a few words: its name for screen readers. */
  label: string;
  /**
   * What the map is drawn from: tiles that are pictures (`{ tiles }`) or a style (`{ style }`). Nothing is loaded
   * from anywhere the app does not name.
   */
  map: MapPicture;
  /** The same for the dark theme. Left out, the map stays as it is. */
  darkMap?: MapPicture;
  /** The pins. */
  pins?: readonly MapPin[];
  /** The middle of the map. When it changes, the map goes there. Left out, the map shows all the pins. */
  center?: GeoPoint | undefined;
  /** How near the map is: 0 is the whole world, 16 a few streets. When it changes, the map goes there. */
  zoom?: number | undefined;
  /** The furthest the map goes out: 0. */
  minZoom?: number;
  /** The nearest the map goes in: 19. */
  maxZoom?: number;
  /** `false` keeps pins that lie close together apart, up to 500 in sight. */
  group?: boolean;
  /** Where the person is. When it changes, the map goes there. */
  location?: MapLocation | undefined;
  /** The `id` of the pin whose bubble is open; `null` for none. Left out, the map keeps it. */
  selected?: string | null;
  /** A pin was chosen, on the map or in the list; `null` when its bubble was closed. */
  onSelect?: (pin: MapPin | null) => void;
  /** What the bubble of a pin says under its name. Left out, its `text`. */
  details?: (pin: MapPin) => ReactNode;
  /** `false` takes away the button with the list of the pins; `'open'` shows the list from the start. */
  list?: boolean | 'open';
  /** Buttons of the app on the map, such as one that asks the browser where the person is. */
  actions?: ReactNode;
  /** The wheel and one finger move the page and not the map: Ctrl or ⌘ with the wheel, or two fingers, move the map. */
  polite?: boolean;
  /** The map came to rest, after a person or the app moved it: its middle, its zoom and its edges. */
  onMove?: (view: MapView & { bounds: MapBounds }) => void;
  /** The map was pressed there, beside the pins; or Enter was, which means its middle. */
  onPress?: (point: GeoPoint) => void;
  /** There is no map. `error.kind` says why: `webgl`, `engine` or `map`. */
  onError?: (error: MapError) => void;
  /** The address of a copy of MapLibre's `maplibre-gl-worker.mjs`. A map with a `style` needs it. */
  worker?: string;
  /** What paints the map. Left out, MapLibre (`maplibre-gl`, which the app installs). */
  engine?: MapEngine;
  /** A locale for the words and the distances, such as `ja`. Left out, that of `UiProvider`, then of the page. */
  locale?: string;
  /** Words of your own in place of ours: `{ here: 'Your van' }`. */
  words?: MapOwnWords;
  /** For its place on the page, such as the height. */
  className?: string | undefined;
};

/** What is used of an event, which each framework types in its own way. */
export type KeyEvent = { key: string; target: unknown; preventDefault: () => void };
