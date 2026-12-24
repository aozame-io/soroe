/** What the stage is given, what it tells and what it can be asked to do. */
import type { MapCredit, MapEngine, MapError, MapErrorKind, MapLabels, MapPicture } from './engine';
import type { PinGroup } from './groups';
import type { GeoPoint, MapBounds, MapSize, MapView, WorldPoint } from './point';

export type StageState = {
  status: 'loading' | 'ready' | 'error';
  error: MapErrorKind | undefined;
  /** Whom the map data itself names. Undefined until that is known. */
  credits: readonly MapCredit[] | undefined;
  /** A part of the map did not arrive. */
  hasGap: boolean;
  /** The pins in sight. */
  groups: readonly PinGroup[];
  view: MapView;
  size: MapSize;
};

export type StageOptions = {
  engine: MapEngine;
  picture: MapPicture;
  center: GeoPoint | undefined;
  zoom: number | undefined;
  minZoom: number;
  maxZoom: number;
  polite: boolean;
  labels: MapLabels;
  onState: (state: StageState) => void;
  /** A move came to its end. */
  onMove: (view: MapView & { bounds: MapBounds }) => void;
  onPress: (point: GeoPoint) => void;
  onError: (error: MapError) => void;
};

export type Stage = {
  /** What the map is about: it shows all of it, until a person moves it or the app says where to look. */
  setPins: (places: readonly WorldPoint[], grouped: boolean) => void;
  setLocation: (location: GeoPoint | undefined) => void;
  setPicture: (picture: MapPicture) => void;
  setLabels: (labels: MapLabels) => void;
  /** Goes there. Without a zoom it stays as near as it is. */
  goTo: (point: GeoPoint, zoom?: number) => void;
  /** Goes near enough to see these pins apart. `false` when no zoom does that. */
  spread: (members: readonly number[]) => boolean;
  zoomBy: (steps: number) => void;
  /** Moves the map until this element, which lies over it, is all in sight. */
  reveal: (element: Element) => void;
  /** As if a person had pressed the middle of the map: for the keyboard. */
  pressMiddle: () => void;
  /** Puts what lies over the map where it belongs. For after a draw. */
  place: () => void;
  /** Where the map is at this very moment. */
  now: () => MapView;
  /** Opens the map again, after a failure. */
  retry: () => void;
  destroy: () => void;
};
