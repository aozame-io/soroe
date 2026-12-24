/** @jsxRuntime automatic */
/** @jsxImportSource #jsx */
import { useRef } from '#jsx';

import { MapCore } from './mapCore';
import type { StreetMapProps } from './mapTypes';
import type { Stage } from './stageTypes';

/**
 * A map down to streets and buildings, on OpenStreetMap or any other tiles, with pins, bubbles and where
 * the person is. Pins that lie close together become one with their number, and a list has them all for
 * who does not see the map. For countries and regions painted by numbers, use `WorldMap` of `@soroe/maps`.
 */
export function StreetMap(props: StreetMapProps) {
  const stageRef = useRef<Stage | undefined>(undefined);
  return <MapCore {...props} stageRef={stageRef} />;
}
