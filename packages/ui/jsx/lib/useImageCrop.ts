/**
 * A picture that is being cut: where it sits behind the frame, how to change that, and the new file.
 * It draws nothing. `ImageCrop` shows it and takes the fingers and the keys.
 */
import { useEffect, useMemo, useRef, useState } from '#jsx';

import { changed, fit, mirrored, moved, reshaped, tiltOf, WHOLE, type Crop } from './cropMath';
import {
  readPicture,
  writeCrop,
  type CropSource,
  type PictureError,
  type PictureFile,
} from './cropPicture';
import type { ImageCropControls, ImageCropHandle, ImageCropOptions } from './imageCropTypes';
import type { ImageDecode } from './imageDecode';

const MAX_ZOOM = 5;
/** 16 megapixels at most: what a phone's browser still gives a canvas. */
const LIMIT = 4096;
/** Changes of one kind that come closer than this are one step to take back. */
const ONE_STEP = 600;
const STEPS = 50;
/** How far the small turn goes, to either side. */
const MOST_TILT = 45;

/** The tilt is kept beside the rotation: 45 degrees may be 45 from upright, or 45 back from a quarter turn. */
type Placed = { crop: Crop; ratio: number; tilt: number };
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
  const { ratio: givenRatio = 1, maxZoom = MAX_ZOOM, limit = LIMIT, start, decode } = options;
  const [loaded, setLoaded] = useState<Loaded>({ status: 'empty' });
  const [placed, setPlaced] = useState<Placed>({
    crop: WHOLE,
    ratio: givenRatio,
    tilt: 0,
  });
  const [steps, setSteps] = useState<readonly Step[]>([]);
  const [tries, setTries] = useState(0);
  // What the controls work on: they are made once, and a finger tells faster than anything draws
  const nowRef = useRef({ loaded, placed, steps, maxZoom, start, decode });
  nowRef.current = { ...nowRef.current, loaded, maxZoom, start, decode };

  useEffect(() => {
    let isLatest = true;
    const begin = (next: Loaded, crop: Crop, ratio: number): void => {
      const first = { crop, ratio, tilt: tiltOf(crop.rotation) };
      nowRef.current = { ...nowRef.current, loaded: next, placed: first, steps: [] };
      setLoaded(next);
      setPlaced(first);
      setSteps([]);
    };
    /** The decoder the app gives now. Nobody waits any more for a picture that was replaced. */
    const convert: ImageDecode = (address) => {
      const { decode: decoder } = nowRef.current;
      return isLatest && decoder !== undefined
        ? decoder(address)
        : Promise.reject(new Error('no decoder'));
    };
    const read = async (picture: PictureFile): Promise<void> => {
      try {
        const source = await readPicture(picture, limit, convert);
        if (!isLatest) return;
        // The app may have given the frame another shape while the picture was on its way
        const { start: from, maxZoom: most, placed: where } = nowRef.current;
        const first = fit({ ...WHOLE, ...from }, source, where.ratio, most);
        begin({ status: 'ready', source }, first, where.ratio);
      } catch (error) {
        if (!isLatest) return;
        // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- readPicture rejects with nothing else
        const failed: Loaded = { status: 'failed', error: error as PictureError };
        begin(failed, WHOLE, nowRef.current.placed.ratio);
      }
    };
    if (file === null || file === undefined) {
      begin({ status: 'empty' }, WHOLE, givenRatio);
    } else {
      begin({ status: 'loading' }, WHOLE, givenRatio);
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
    type To = (crop: Crop, source: CropSource, ratio: number, tilt: number) => Crop;
    /** What the tilt is after a change, where that is known better than from the new rotation. */
    type Tilt = (tilt: number) => number;
    /** The moves of a finger, of a wheel or of a slider: many of them are one step. */
    const slide = (to: To, tiltAfter?: Tilt, kind = 'slide'): void =>
      place(kind, ({ crop, ratio, tilt }, source) => {
        const next = to(crop, source, ratio, tilt);
        const isAsTurned = next.rotation === crop.rotation;
        return {
          crop: next,
          ratio,
          tilt: tiltAfter?.(tilt) ?? (isAsTurned ? tilt : tiltOf(next.rotation)),
        };
      });
    let presses = 0;
    /** The press of a button: each is a step. */
    const press = (to: To, tiltAfter?: Tilt): void => {
      presses += 1;
      slide(to, tiltAfter, `press ${String(presses)}`);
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
        press(
          (crop, s, ratio) => changed(crop, s, ratio, { turn: 90 * quarters }, most()),
          (tilt) => tilt,
        ),
      tiltTo: (degrees) => {
        const wanted = Math.min(Math.max(degrees, -MOST_TILT), MOST_TILT);
        slide(
          (crop, s, ratio, tilt) => changed(crop, s, ratio, { turn: wanted - tilt }, most()),
          () => wanted,
        );
      },
      flip: () =>
        press(
          (crop) => mirrored(crop),
          (tilt) => 0 - tilt,
        ),
      setRatio: (ratio) => {
        const now = nowRef.current;
        if (now.loaded.status === 'ready') {
          place(`ratio ${String(ratio)}`, ({ crop, ratio: from, tilt }, source) => ({
            crop: reshaped(crop, source, from, ratio, most()),
            ratio,
            tilt,
          }));
        } else if (now.placed.ratio !== ratio) {
          // Kept for the picture that is on its way
          const placedNow = { ...now.placed, ratio };
          nowRef.current = { ...now, placed: placedNow };
          setPlaced(placedNow);
        }
      },
      set: (crop) => press((_, s, ratio) => fit(crop, s, ratio, most())),
      undo: () => {
        const now = nowRef.current;
        const last = now.steps.at(-1);
        if (last === undefined) return;
        const back = { crop: last.crop, ratio: last.ratio, tilt: last.tilt };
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
      tilt: placed.tilt,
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
