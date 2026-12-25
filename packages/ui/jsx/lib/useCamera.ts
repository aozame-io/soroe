/** The camera as state and a few calls: for `PhotoCamera` and `CodeScanner`, and for an app that draws its own. */
import { useEffect, useRef, useState } from '#jsx';

import {
  cameraErrorOf,
  closeCamera,
  factsOf,
  openCamera,
  photoOf,
  setCameraLight,
  showIn,
  type CameraAsk,
  type CameraError,
  type CameraFacts,
  type CameraSide,
  type Photo,
  type PhotoOptions,
} from './camera';

export type CameraOptions = {
  /** The camera to begin with: `back`. */
  side?: CameraSide | undefined;
  /** The size of the picture to ask for, in pixels: 1,920 by 1,080. The browser gives the nearest it has. */
  width?: number | undefined;
  height?: number | undefined;
  /** Told why there is no camera. */
  onError?: ((error: CameraError) => void) | undefined;
  /** Another place the picture comes from, in place of the camera: for a test, or for an app in a shell of its own. */
  source?: ((ask: CameraAsk) => Promise<MediaStream>) | undefined;
};

export type CameraState = {
  /** The `ref` of the video that shows the picture: `<video ref={attach} playsInline muted>`. Keep it on the page while the camera starts. */
  attach: (video: HTMLVideoElement | null) => void;
  /** The video it was given. */
  video: HTMLVideoElement | null;
  /** `asking`: the browser asks the person, or the camera starts. */
  state: 'off' | 'asking' | 'on';
  /** Why there is none, until the next start. */
  error: CameraError | undefined;
  /** The camera that is on. */
  side: CameraSide;
  /** The size of the picture, in pixels, once it is on. It changes when a phone is turned. */
  size: { width: number; height: number } | undefined;
  /** Whether there is another camera to go to. */
  canFlip: boolean;
  /** Whether the light is on. Undefined when the camera has none, as on most computers and on front cameras. */
  light: boolean | undefined;
  /** Turns it on. Call it from a press, so that the person knows why the browser asks. */
  start: () => void;
  stop: () => void;
  /** Goes to the other camera: from the back to the front, or to the next one of a computer. */
  flip: () => void;
  setLight: (isOn: boolean) => void;
  /** What it sees now, as a file. Undefined while it is off. */
  take: (options?: PhotoOptions) => Promise<Photo | undefined>;
};

type Live = Pick<CameraState, 'error' | 'light' | 'side' | 'size' | 'state'> & {
  stream: MediaStream | undefined;
  other: CameraFacts['other'];
};

const OFF = {
  state: 'off',
  error: undefined,
  size: undefined,
  light: undefined,
  stream: undefined,
  other: undefined,
} as const;

/** The camera of the device. It asks for nothing until `start` is called, and is let go of with the component. */
export function useCamera(options: CameraOptions = {}): CameraState {
  const [live, setLive] = useState<Live>({ ...OFF, side: options.side ?? 'back' });
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | undefined>(undefined);
  /** Counts the starts and stops, so that an answer of the browser that comes after a stop is dropped. */
  const runRef = useRef(0);
  /** From the start on, also before it is drawn: two starts at once ask the person only once. */
  const isOpenRef = useRef(false);
  // The calls read what is drawn last
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  });

  const letGo = (): void => {
    runRef.current += 1;
    isOpenRef.current = false;
    closeCamera(streamRef.current);
    streamRef.current = undefined;
  };
  const fail = (error: CameraError): void => {
    letGo();
    setLive((was) => ({ ...was, ...OFF, error }));
    optionsRef.current.onError?.(error);
  };
  useEffect(() => letGo, []);

  // The picture goes into the video. The camera is on once it moves there
  const { stream } = live;
  useEffect(() => {
    if (stream === undefined || video === null) return undefined;
    const run = runRef.current;
    // Taken out of the video before it played: `play` fails then, though the camera is fine
    let isOut = false;
    const measure = (): void => {
      const { videoWidth: width, videoHeight: height } = video;
      if (width > 0 && height > 0) setLive((was) => ({ ...was, size: { width, height } }));
    };
    const play = async (): Promise<void> => {
      try {
        await video.play();
        if (isOut || run !== runRef.current) return;
        measure();
        setLive((was) => ({ ...was, state: 'on' }));
      } catch {
        if (!isOut && run === runRef.current) fail('failed');
      }
    };
    video.addEventListener('loadedmetadata', measure);
    video.addEventListener('resize', measure);
    showIn(video, stream);
    void play();
    return () => {
      isOut = true;
      video.removeEventListener('loadedmetadata', measure);
      video.removeEventListener('resize', measure);
      showIn(video, null);
    };
  }, [stream, video]);

  const open = async (ask: Pick<CameraAsk, 'deviceId' | 'side'>): Promise<void> => {
    // The camera that is on goes first: a phone opens only one at a time
    letGo();
    isOpenRef.current = true;
    const run = runRef.current;
    setLive({ ...OFF, state: 'asking', side: ask.side });
    const { source = openCamera, width = 1920, height = 1080 } = optionsRef.current;
    try {
      const next = await source({ ...ask, width, height });
      // Stopped, or gone, while the browser asked
      if (run !== runRef.current) {
        closeCamera(next);
        return;
      }
      streamRef.current = next;
      // Unplugged, or taken back in the settings of the browser
      next.getVideoTracks()[0]?.addEventListener('ended', () => {
        if (run === runRef.current) fail('busy');
      });
      const { side, other, hasLight } = await factsOf(next, ask.side);
      if (run !== runRef.current) return;
      const light = hasLight ? false : undefined;
      setLive((was) => ({ ...was, stream: next, side, other, light }));
    } catch (error) {
      if (run === runRef.current) fail(cameraErrorOf(error));
    }
  };

  return {
    attach: setVideo,
    video,
    state: live.state,
    error: live.error,
    side: live.side,
    size: live.size,
    canFlip: live.other !== undefined,
    light: live.light,
    start: () => {
      if (!isOpenRef.current) void open({ side: live.side });
    },
    stop: () => {
      letGo();
      setLive((was) => ({ ...was, ...OFF }));
    },
    flip: () => {
      if (live.state === 'on' && live.other !== undefined) void open(live.other);
    },
    setLight: (isOn) => {
      if (stream === undefined || live.light === undefined) return;
      const run = runRef.current;
      void (async () => {
        const isDone = await setCameraLight(stream, isOn);
        if (isDone && run === runRef.current) setLive((was) => ({ ...was, light: isOn }));
      })();
    },
    take: (photo) =>
      live.state === 'on' && video !== null ? photoOf(video, photo) : Promise.resolve(undefined),
  };
}
