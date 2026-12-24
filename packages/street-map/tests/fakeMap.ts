/** An engine that paints nothing: it keeps the view it is given, and what the map asked of it. */
import type { MapEngine, MapLabels, MapOpenOptions, MapPicture } from '../src/engine';
import type { MapView } from '../src/point';

export type FakeMap = {
  engine: MapEngine;
  /** The options of each map that was opened. */
  opened: MapOpenOptions[];
  moves: { view: MapView; smooth: boolean }[];
  pictures: MapPicture[];
  labels: MapLabels[];
  closed: number;
  /** Where the map is now. */
  view: MapView;
  /** Those of the map that is open now. */
  now: () => MapOpenOptions;
  /** As a person drags it. */
  drag: (view: MapView) => void;
};

export function fakeMap(options: { fails?: unknown; held?: boolean } = {}): FakeMap {
  const fake: FakeMap = {
    engine: {
      open(container, open) {
        fake.opened.push(open);
        const canvas = document.createElement('canvas');
        canvas.tabIndex = 0;
        container.append(canvas);
        fake.view = open.view;
        const go = (view: MapView, byHand: boolean): void => {
          fake.view = view;
          open.onView(view, byHand);
          open.onRest();
        };
        fake.drag = (view) => go(view, true);
        const map = {
          move(view: MapView, { smooth }: { smooth: boolean }) {
            fake.moves.push({ view, smooth });
            go(view, false);
          },
          setPicture: (picture: MapPicture) => {
            fake.pictures.push(picture);
          },
          setLabels: (labels: MapLabels) => {
            fake.labels.push(labels);
          },
          close: () => undefined,
        };
        const start = async (): Promise<typeof map> => {
          await Promise.resolve();
          if (options.held === true) await Promise.withResolvers<undefined>().promise;
          // oxlint-disable-next-line typescript/only-throw-error -- an engine throws what it likes: the map has to take it
          if (options.fails !== undefined) throw options.fails;
          return map;
        };
        return {
          promise: start(),
          cancel() {
            fake.closed += 1;
          },
        };
      },
    },
    opened: [],
    moves: [],
    pictures: [],
    labels: [],
    closed: 0,
    view: { center: { latitude: 0, longitude: 0 }, zoom: 0 },
    now() {
      const last = fake.opened.at(-1);
      if (last === undefined) throw new Error('no map was opened');
      return last;
    },
    drag: () => undefined,
  };
  return fake;
}
