/**
 * A picture that is being cut: where it sits behind the frame, how to change that, and the new file.
 * It draws nothing. `ImageCrop` shows it and takes the fingers and the keys.
 */
import { useEffect, useMemo, useRef, useState } from '#jsx';

import {
  changed,
  fit,
  mirrored,
  moved,
  reshaped,
  tiltOf,
  WHOLE,
  type Crop,
  type Point,
} from './cropMath';
import {
  readPicture,
  writeCrop,
  type CropOutput,
  type CropSource,
  type PictureError,
  type PictureFile,
} from './cropPicture';

export type ImageCropOptions = {
  /** Width by height of the frame: `1`, `16 / 9`. */
  ratio?: number;
  /** How near it can come: `5` shows a part a fifth as wide as at the start. */
  maxZoom?: number;
  /** A larger picture is made smaller before anything else, to this many pixels on its longer side. */
  limit?: number;
  /** Where it starts. Left out, as much of the picture as fits, from its middle. */
  start?: Partial<Crop>;
};

export type ImageCropState = {
  /** `empty` without a picture, then `loading` until it is `ready` or has `failed`. */
  status: 'empty' | 'loading' | 'ready' | 'failed';
  error: PictureError | undefined;
  crop: Crop;
  /** Width by height of the frame, as it is now. */
  ratio: number;
  maxZoom: number;
  /** The size of the picture that is cut from, in pixels, after it was made smaller. */
  width: number;
  height: number;
  /** There is a step to take back. */
  canUndo: boolean;
  /** It is not as it started. */
  changed: boolean;
  /** The picture is at an address, which may answer another time. A file that `failed` stays as it is. */
  canRetry: boolean;
};

export type ImageCropControls = {
  /** The picture follows by this much of the width of the frame: `moveBy(0.1, 0)` shows more of its left. */
  moveBy: (x: number, y: number) => void;
  /** Times as large, around a point of the frame (from its middle, in widths of the frame). */
  zoomBy: (times: number, at?: Point) => void;
  zoomTo: (zoom: number) => void;
  /** Degrees more, clockwise, around a point of the frame. */
  turnBy: (degrees: number, at?: Point) => void;
  /** A quarter turn: `1` clockwise, `-1` the other way. */
  turn: (quarters: 1 | -1) => void;
  /** The small turn that sets a horizon straight, from -45 to 45, on top of the quarter turns. */
  tiltTo: (degrees: number) => void;
  flip: () => void;
  setRatio: (ratio: number) => void;
  set: (crop: Crop) => void;
  /** A step back. Moves that follow each other closely count as one. */
  undo: () => void;
  /** As it started. This can be taken back too. */
  reset: () => void;
  /** Reads the picture again after it `failed`. */
  retry: () => void;
  /** The new file. Rejects while there is no picture. */
  toBlob: (output?: CropOutput) => Promise<Blob>;
};

export type ImageCropHandle = {
  state: ImageCropState;
  controls: ImageCropControls;
  /** For `ImageCrop`: what it draws from. */
  source: CropSource | undefined;
};

const MAX_ZOOM = 5;
/** 16 megapixels at most: what a phone's browser still gives a canvas. */
const LIMIT = 4096;
/** Changes of one kind that come closer than this are one step to take back. */
const ONE_STEP = 600;
const STEPS = 50;

type Placed = { crop: Crop; ratio: number };
type Loaded =
  | { status: 'empty' | 'loading' }
  | { status: 'ready'; source: CropSource }
  | { status: 'failed'; error: PictureError };
type Step = Placed & { kind: string; at: number };

const same = (a: Crop, b: Crop): boolean =>
  a.x === b.x && a.y === b.y && a.zoom === b.zoom && a.rotation === b.rotation && a.flip === b.flip;

/**
 * Reads a file, or a picture at an address, and keeps where the frame is on it. The file is read in
 * the browser and goes nowhere: the app gets the part that was cut with `controls.toBlob()`.
 */
export function useImageCrop(
  file: PictureFile | null | undefined,
  options: ImageCropOptions = {},
): ImageCropHandle {
  const { ratio: givenRatio = 1, maxZoom = MAX_ZOOM, limit = LIMIT, start } = options;
  const [loaded, setLoaded] = useState<Loaded>({ status: 'empty' });
  const [placed, setPlaced] = useState<Placed>({ crop: WHOLE, ratio: givenRatio });
  const [steps, setSteps] = useState<readonly Step[]>([]);
  const [tries, setTries] = useState(0);
  // What the controls work on: they are made once, and a finger tells faster than anything draws
  const nowRef = useRef({ loaded, placed, steps, maxZoom, start });
  nowRef.current = { ...nowRef.current, loaded, maxZoom, start };

  useEffect(() => {
    let isLatest = true;
    const begin = (next: Loaded, crop: Crop): void => {
      const first = { crop, ratio: givenRatio };
      nowRef.current = { ...nowRef.current, loaded: next, placed: first, steps: [] };
      setLoaded(next);
      setPlaced(first);
      setSteps([]);
    };
    const read = async (picture: PictureFile): Promise<void> => {
      try {
        const source = await readPicture(picture, limit);
        const first = fit({ ...WHOLE, ...nowRef.current.start }, source, givenRatio, maxZoom);
        if (isLatest) begin({ status: 'ready', source }, first);
      } catch (error) {
        // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- readPicture rejects with nothing else
        if (isLatest) begin({ status: 'failed', error: error as PictureError }, WHOLE);
      }
    };
    if (file === null || file === undefined) {
      begin({ status: 'empty' }, WHOLE);
    } else {
      begin({ status: 'loading' }, WHOLE);
      void read(file);
    }
    return () => {
      isLatest = false;
    };
    // Only another picture or another try reads again: the frame's shape is changed with `setRatio`
    // oxlint-disable-next-line react/exhaustive-deps
  }, [file, limit, tries]);

  const controls = useMemo<ImageCropControls>(() => {
    /** Puts the picture somewhere else, and keeps where it was, to go back to. */
    const place = (kind: string, to: (now: Placed, source: CropSource) => Placed): void => {
      const now = nowRef.current;
      if (now.loaded.status !== 'ready') return;
      const next = to(now.placed, now.loaded.source);
      if (same(next.crop, now.placed.crop) && next.ratio === now.placed.ratio) return;
      const last = now.steps.at(-1);
      const at = Date.now();
      const isSameStep = last?.kind === kind && at - last.at < ONE_STEP;
      const kept = isSameStep
        ? [...now.steps.slice(0, -1), { ...last, at }]
        : [...now.steps, { ...now.placed, kind, at }].slice(-STEPS);
      nowRef.current = { ...now, placed: next, steps: kept };
      setPlaced(next);
      setSteps(kept);
    };
    type To = (crop: Crop, source: CropSource, ratio: number) => Crop;
    /** The moves of a finger, of a wheel or of a slider: many of them are one step. */
    const slide = (to: To, kind = 'slide'): void =>
      place(kind, ({ crop, ratio }, source) => ({ crop: to(crop, source, ratio), ratio }));
    let presses = 0;
    /** The press of a button: each is a step. */
    const press = (to: To): void => {
      presses += 1;
      slide(to, `press ${String(presses)}`);
    };
    const most = (): number => nowRef.current.maxZoom;
    return {
      moveBy: (x, y) => slide((crop, s, ratio) => moved(crop, s, ratio, { x, y }, most())),
      zoomBy: (times, at) =>
        slide((crop, s, ratio) =>
          changed(crop, s, ratio, at === undefined ? { zoom: times } : { zoom: times, at }, most()),
        ),
      zoomTo: (zoom) =>
        slide((crop, s, ratio) => changed(crop, s, ratio, { zoom: zoom / crop.zoom }, most())),
      turnBy: (degrees, at) =>
        slide((crop, s, ratio) =>
          changed(
            crop,
            s,
            ratio,
            at === undefined ? { turn: degrees } : { turn: degrees, at },
            most(),
          ),
        ),
      turn: (quarters) =>
        press((crop, s, ratio) => changed(crop, s, ratio, { turn: 90 * quarters }, most())),
      tiltTo: (degrees) =>
        slide((crop, s, ratio) =>
          changed(crop, s, ratio, { turn: degrees - tiltOf(crop.rotation) }, most()),
        ),
      flip: () => press((crop) => mirrored(crop)),
      setRatio: (ratio) =>
        place(`ratio ${String(ratio)}`, (now, source) => ({
          crop: reshaped(now.crop, source, now.ratio, ratio, most()),
          ratio,
        })),
      set: (crop) => press((_, s, ratio) => fit(crop, s, ratio, most())),
      undo: () => {
        const now = nowRef.current;
        const last = now.steps.at(-1);
        if (last === undefined) return;
        const back = { crop: last.crop, ratio: last.ratio };
        const kept = now.steps.slice(0, -1);
        nowRef.current = { ...now, placed: back, steps: kept };
        setPlaced(back);
        setSteps(kept);
      },
      reset: () =>
        press((_, s, ratio) => fit({ ...WHOLE, ...nowRef.current.start }, s, ratio, most())),
      retry: () => setTries((count) => count + 1),
      toBlob: (output) => {
        const { loaded: now, placed: where } = nowRef.current;
        return now.status === 'ready'
          ? writeCrop(now.source, where.crop, where.ratio, output)
          : Promise.reject(new Error('There is no picture to cut.'));
      },
    };
  }, []);

  // The app gives the frame another shape
  useEffect(() => controls.setRatio(givenRatio), [controls, givenRatio]);

  const source = loaded.status === 'ready' ? loaded.source : undefined;
  const first =
    source === undefined ? WHOLE : fit({ ...WHOLE, ...start }, source, placed.ratio, maxZoom);
  return {
    state: {
      status: loaded.status,
      error: loaded.status === 'failed' ? loaded.error : undefined,
      crop: placed.crop,
      ratio: placed.ratio,
      maxZoom,
      width: source?.width ?? 0,
      height: source?.height ?? 0,
      canUndo: steps.length > 0,
      changed: !same(placed.crop, first),
      canRetry: typeof file === 'string',
    },
    controls,
    source,
  };
}
