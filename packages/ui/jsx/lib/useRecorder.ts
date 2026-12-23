/** Recording from the microphone as state: for `Recorder`, and for an app that draws its own. */
import { useEffect, useRef, useState } from '#jsx';

import {
  canRecord,
  capture as captureMic,
  micErrorOf,
  type Capture,
  type CaptureOptions,
  type MicError,
  type Recording,
} from './recording';

/** How many levels are kept for drawing while it records: 10 seconds. */
const SHOWN = 200;

export type RecorderOptions = {
  /** Told what was recorded when it is stopped. Upload the `blob`, or keep it. */
  onRecord?: (recording: Recording) => void;
  /** It stops by itself after so many seconds. */
  maxSeconds?: number;
  /** Told the sound as it comes in, when it starts: to send it on while it is recorded. */
  onStream?: (stream: MediaStream) => void;
  /** Another way to record, in place of the microphone of the browser. */
  capture?: (options: CaptureOptions) => Promise<Capture>;
};

export type RecorderState = {
  /** `asking`: the browser asks for the microphone. */
  state: 'idle' | 'asking' | 'recording';
  /** How long it has been recording. */
  seconds: number;
  /** How loud the last seconds were, each from 0 to 1, the newest last. */
  levels: readonly number[];
  /** Why there is no recording, until the next start. */
  error: MicError | undefined;
  /** Call it from a press: browsers give the microphone only then. */
  start: () => void;
  /** Ends it. `onRecord` is told what was recorded. */
  stop: () => void;
  /** Ends it and throws away what was recorded. */
  cancel: () => void;
};

type Live = Pick<RecorderState, 'error' | 'levels' | 'seconds' | 'state'>;
const IDLE: Live = { state: 'idle', seconds: 0, levels: [], error: undefined };

/** The microphone as state and three calls. Nothing is sent anywhere. */
export function useRecorder(options: RecorderOptions = {}): RecorderState {
  const [live, setLive] = useState<Live>(IDLE);
  const captureRef = useRef<Capture | undefined>(undefined);
  /** Counts the starts, so that an answer of the browser that comes after a cancel is dropped. */
  const runRef = useRef(0);
  // The calls stay; they read what is drawn last
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  });
  // Leaving the page while it records: the microphone is given back
  useEffect(
    () => () => {
      runRef.current += 1;
      captureRef.current?.cancel();
    },
    [],
  );

  const stop = (): void => {
    const { current } = captureRef;
    if (current === undefined) return;
    captureRef.current = undefined;
    setLive(IDLE);
    void (async () => {
      const recording = await current.stop();
      optionsRef.current.onRecord?.(recording);
    })();
  };
  const cancel = (): void => {
    runRef.current += 1;
    captureRef.current?.cancel();
    captureRef.current = undefined;
    setLive(IDLE);
  };
  const start = (): void => {
    if (captureRef.current !== undefined || live.state === 'asking') return;
    const { capture = captureMic, onStream } = optionsRef.current;
    if (capture === captureMic && !canRecord()) {
      setLive({ ...IDLE, error: 'unsupported' });
      return;
    }
    runRef.current += 1;
    const run = runRef.current;
    setLive({ ...IDLE, state: 'asking' });
    const onLevel = (level: number, seconds: number): void => {
      if (run !== runRef.current) return;
      setLive((was) => ({
        state: 'recording',
        seconds,
        levels: [...was.levels.slice(1 - SHOWN), level],
        error: undefined,
      }));
      const max = optionsRef.current.maxSeconds;
      if (max !== undefined && seconds >= max) stop();
    };
    void (async () => {
      try {
        const current = await capture({ onLevel, onEnd: stop });
        // Cancelled, or gone, while the browser asked
        if (run !== runRef.current) {
          current.cancel();
          return;
        }
        captureRef.current = current;
        setLive({ ...IDLE, state: 'recording' });
        onStream?.(current.stream);
      } catch (error) {
        if (run === runRef.current) setLive({ ...IDLE, error: micErrorOf(error) });
      }
    })();
  };
  return { ...live, start, stop, cancel };
}
