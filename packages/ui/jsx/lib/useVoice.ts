/** The microphone and the loudness of a voice as state: for a conversation by voice. */
import { useEffect, useRef, useState } from '#jsx';

import { hasMicrophone, listenTo, micErrorOf, type MicError } from './recording';

/**
 * How loud a sound is now, from 0 to 1: the microphone, or the voice that answers (the stream of a
 * call, or of an `<audio>` through `captureStream()`). Without a stream it is 0.
 */
export function useVoiceLevel(stream: MediaStream | null | undefined): number {
  const [level, setLevel] = useState(0);
  useEffect(() => {
    if (stream === null || stream === undefined) return undefined;
    const unlisten = listenTo(stream, setLevel);
    return () => {
      unlisten();
      setLevel(0);
    };
  }, [stream]);
  return level;
}

export type MicrophoneOptions = {
  /** What is asked of the microphone: `{ echoCancellation: true }`. */
  constraints?: MediaTrackConstraints;
};

export type MicrophoneState = {
  /** `asking`: the browser asks for the microphone. */
  state: 'off' | 'asking' | 'on';
  /** The sound, while it is on: to send it on, and for `useVoiceLevel`. */
  stream: MediaStream | undefined;
  /** Why there is no sound, until the next start. */
  error: MicError | undefined;
  muted: boolean;
  /** Call it from a press: browsers give the microphone only then. */
  start: () => void;
  /** Lets the microphone go. */
  stop: () => void;
  /** Muted, the microphone stays on and sends silence. */
  setMuted: (muted: boolean) => void;
};

type Open = Pick<MicrophoneState, 'error' | 'state' | 'stream'>;
const OFF: Open = { state: 'off', stream: undefined, error: undefined };

/** The microphone, kept open for a conversation. It records nothing and sends nothing. */
export function useMicrophone(options: MicrophoneOptions = {}): MicrophoneState {
  const [open, setOpen] = useState<Open>(OFF);
  const [isMuted, setIsMuted] = useState(false);
  const streamRef = useRef<MediaStream | undefined>(undefined);
  const mutedRef = useRef(false);
  /** Counts the starts, so that an answer of the browser that comes after a stop is dropped. */
  const runRef = useRef(0);

  const release = (): void => {
    runRef.current += 1;
    // Else the browser goes on showing that the microphone is in use
    (streamRef.current?.getTracks() ?? []).forEach((track) => {
      track.stop();
    });
    streamRef.current = undefined;
  };
  // Leaving the page: the microphone is given back
  useEffect(() => release, []);

  const stop = (): void => {
    release();
    setOpen(OFF);
  };
  const start = (): void => {
    if (streamRef.current !== undefined || open.state === 'asking') return;
    if (!hasMicrophone()) {
      setOpen({ ...OFF, error: 'unsupported' });
      return;
    }
    runRef.current += 1;
    const run = runRef.current;
    setOpen({ ...OFF, state: 'asking' });
    void (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: options.constraints ?? true,
        });
        // Stopped, or gone, while the browser asked
        if (run !== runRef.current) {
          stream.getTracks().forEach((track) => {
            track.stop();
          });
          return;
        }
        stream.getTracks().forEach((track) => {
          track.enabled = !mutedRef.current;
          // Unplugged, or taken away in the settings of the browser
          track.addEventListener('ended', () => {
            if (streamRef.current === stream) stop();
          });
        });
        streamRef.current = stream;
        setOpen({ state: 'on', stream, error: undefined });
      } catch (error) {
        if (run === runRef.current) setOpen({ ...OFF, error: micErrorOf(error) });
      }
    })();
  };
  const setMuted = (next: boolean): void => {
    mutedRef.current = next;
    (streamRef.current?.getTracks() ?? []).forEach((track) => {
      track.enabled = !next;
    });
    setIsMuted(next);
  };
  return { ...open, muted: isMuted, start, stop, setMuted };
}
