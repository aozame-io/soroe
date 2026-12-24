import { useEffect, useRef, useState } from '#jsx';

import type { MapLabels, MapPicture } from './engine';
import { maplibreEngine } from './maplibre';
import type { StreetMapProps } from './mapTypes';
import { worldOf } from './point';
import { createStage } from './stage';
import type { Stage, StageState } from './stageTypes';
import { isDarkAt, useDark } from './useDark';
import type { MapWords } from './words';

const START: StageState = {
  status: 'loading',
  error: undefined,
  credits: undefined,
  hasGap: false,
  groups: [],
  view: { center: { latitude: 0, longitude: 0 }, zoom: 0 },
  size: { width: 0, height: 0 },
};

const pictureOf = ({ map, darkMap }: StageProps, isDark: boolean): MapPicture =>
  isDark ? (darkMap ?? map) : map;

const labelsOf = ({ map, wheel, wheelMac, touch }: MapWords): MapLabels => ({
  map,
  wheel,
  wheelMac,
  touch,
});

/** An element of the map, as each framework hands it over. */
type Box = { current: HTMLDivElement | null };
type StageProps = Omit<StreetMapProps, 'label'>;
type Used = { state: StageState; hostRef: Box; overRef: Box; picture: MapPicture };

/** The stage of a map that is on the page, given what the app passes to the map now. `props.pins` are places. */
export function useStage(
  props: StageProps,
  words: MapWords,
  stageRef: { current: Stage | undefined },
): Used {
  const { engine, worker, minZoom = 0, maxZoom = 19, polite = false, group = true } = props;
  const { center, zoom, location, pins } = props;
  const [state, setState] = useState<StageState>(START);
  const hostRef = useRef<HTMLDivElement>(null);
  const overRef = useRef<HTMLDivElement>(null);
  const isDark = useDark(hostRef);
  const picture = pictureOf(props, isDark);
  // What the stage calls later is what the app passes now
  const latestRef = useRef({ props, words });
  useEffect(() => {
    latestRef.current = { props, words };
  });

  // The words over a polite map are given to the engine once
  const said = polite ? `${words.wheel}\n${words.touch}` : '';
  useEffect(() => {
    const [host, over] = [hostRef.current, overRef.current];
    if (host === null || over === null) return undefined;
    const now = latestRef.current;
    const stage = createStage(host, over, {
      engine: engine ?? maplibreEngine({ worker }),
      picture: pictureOf(now.props, isDarkAt(host)),
      center: now.props.center,
      zoom: now.props.zoom,
      minZoom,
      maxZoom,
      polite,
      labels: labelsOf(now.words),
      onState: setState,
      onMove: (view) => latestRef.current.props.onMove?.(view),
      onPress: (point) => latestRef.current.props.onPress?.(point),
      onError: (error) => latestRef.current.props.onError?.(error),
    });
    stageRef.current = stage;
    return () => {
      stage.destroy();
      stageRef.current = undefined;
    };
  }, [engine, worker, minZoom, maxZoom, polite, said, stageRef]);

  // Also for a stage that was made anew: it knows of nothing yet
  const { status } = state;
  useEffect(() => {
    stageRef.current?.setPins((pins ?? []).map(worldOf), group);
  }, [pins, group, engine, worker, minZoom, maxZoom, polite, said, stageRef]);
  const [latitude, longitude] = [location?.latitude, location?.longitude];
  useEffect(() => {
    stageRef.current?.setLocation(
      latitude === undefined || longitude === undefined ? undefined : { latitude, longitude },
    );
  }, [latitude, longitude, engine, worker, minZoom, maxZoom, polite, said, stageRef]);

  const [north, east] = [center?.latitude, center?.longitude];
  const wantedRef = useRef('');
  useEffect(() => {
    const wanted = `${north} ${east} ${zoom}`;
    const isFirst = wantedRef.current === '';
    if (wantedRef.current === wanted) return;
    wantedRef.current = wanted;
    const stage = stageRef.current;
    if (isFirst || stage === undefined) return;
    if (north !== undefined && east !== undefined)
      stage.goTo({ latitude: north, longitude: east }, zoom);
    else if (zoom !== undefined) stage.goTo(stage.now().center, zoom);
  }, [north, east, zoom, stageRef]);

  useEffect(() => {
    stageRef.current?.setPicture(picture);
  }, [picture, stageRef]);
  const { map, wheel, wheelMac, touch } = words;
  useEffect(() => {
    stageRef.current?.setLabels({ map, wheel, wheelMac, touch });
  }, [map, wheel, wheelMac, touch, status, stageRef]);
  // What was drawn stands where the map was then
  useEffect(() => {
    stageRef.current?.place();
  });
  return { state, hostRef, overRef, picture };
}
