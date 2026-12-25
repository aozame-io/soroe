/** Looks for codes in a video, a few times a second, for as long as it is on. */
import { useEffect, useRef } from '#jsx';

import { quietly } from './recording';
import {
  codeWatch,
  detectorFor,
  inSight,
  type CodeDetector,
  type ReadOptions,
  type ScannedCode,
} from './scan';

/** Between two looks, in milliseconds. */
const PAUSE = 120;
/** So many looks in a row that fail mean that the reader does not work, and not that a picture was bad. */
const TRIES = 5;

type Reading = {
  video: HTMLVideoElement | null;
  isOn: boolean;
  options: ReadOptions;
  onCode: (code: ScannedCode) => void;
  /** The reader did not load, or does not work. */
  onBroken: () => void;
};

export function useCodeReading(reading: Reading): void {
  const { isOn } = reading;
  const readingRef = useRef(reading);
  useEffect(() => {
    readingRef.current = reading;
  });
  /** hono/jsx may run an effect twice and forget the end of the first: only the last one goes on. */
  const runRef = useRef(0);
  useEffect(() => {
    if (!isOn) return undefined;
    runRef.current += 1;
    const mine = runRef.current;
    const isGone = (): boolean => mine !== runRef.current;
    const newOf = codeWatch();
    const look = async (detector: CodeDetector, video: HTMLVideoElement): Promise<void> => {
      const found = await detector.detect(video);
      if (isGone()) return;
      const seen = inSight(
        found,
        { width: video.videoWidth, height: video.videoHeight },
        { width: video.clientWidth, height: video.clientHeight },
      );
      const code = newOf(seen, performance.now());
      if (code !== undefined) {
        readingRef.current.onCode({ text: code.rawValue, kind: code.format });
      }
    };
    const run = async (): Promise<void> => {
      let failed = 0;
      try {
        const detector = await detectorFor(readingRef.current.options);
        // oxlint-disable no-await-in-loop -- 1 枚ずつ、前のを読み終えてから次を見る
        // oxlint-disable-next-line no-restricted-syntax -- 1 枚ずつ、前のを読み終えてから次を見る
        while (!isGone()) {
          const { video } = readingRef.current;
          try {
            if (video !== null && video.videoWidth > 0) await look(detector, video);
            failed = 0;
          } catch (error) {
            failed += 1;
            if (failed >= TRIES) throw error;
          }
          await new Promise((resolve) => {
            setTimeout(resolve, PAUSE);
          });
        }
        // oxlint-enable no-await-in-loop
      } catch {
        if (!isGone()) readingRef.current.onBroken();
      }
    };
    void quietly(run());
    return () => {
      runRef.current += 1;
    };
  }, [isOn]);
}
