/** Recording from the microphone, without anything to see: what `useRecorder` and `Recorder` stand on. */

/** Why there is no recording. Each has its own words, with what to do next. */
export type MicError = 'denied' | 'missing' | 'busy' | 'unsupported' | 'failed';

/** What was recorded. Nothing is sent anywhere: the app uploads the `blob` where it wants. */
export type Recording = {
  blob: Blob;
  /** The type the browser wrote, which differs: `audio/webm;codecs=opus`, `audio/mp4` on an iPhone. */
  type: string;
  /** For the name of a file: `webm`, `m4a`, `ogg`. */
  extension: string;
  /** In seconds, as measured here: the file of some browsers does not say how long it is. */
  seconds: number;
  /** How loud it was over time, each from 0 to 1: for a `Waveform`. */
  levels: number[];
};

/** The types to ask for, the best first. Safari on an iPhone writes only the second on older versions. */
const TYPES = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/webm'];

/** The first type that the browser can write, or none: the browser then takes its own. */
export function recordingType(isSupported: (type: string) => boolean): string | undefined {
  return TYPES.find((type) => isSupported(type));
}

/** `audio/mp4;codecs=mp4a.40.2` is an `m4a` file. */
export function extensionOf(type: string): string {
  const [before = ''] = type.toLowerCase().split(';');
  const kind = before.trim();
  if (kind === 'audio/mp4' || kind === 'audio/x-m4a' || kind === 'audio/aac') return 'm4a';
  if (kind === 'audio/ogg') return 'ogg';
  if (kind === 'audio/wav' || kind === 'audio/x-wav') return 'wav';
  if (kind === 'audio/mpeg') return 'mp3';
  return 'webm';
}

/** What a failed `getUserMedia` means for the person. */
export function micErrorOf(error: unknown): MicError {
  const name = error instanceof Error ? error.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'denied';
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'missing';
  if (name === 'NotReadableError' || name === 'AbortError') return 'busy';
  return 'failed';
}

/** Whether this browser, on this page, gives a microphone at all. A page without https does not. */
export const hasMicrophone = (): boolean =>
  typeof navigator !== 'undefined' &&
  // oxlint-disable-next-line typescript/no-unnecessary-condition -- https でないページには mediaDevices が無い
  typeof navigator.mediaDevices?.getUserMedia === 'function';

/** Whether this browser, on this page, can record at all. */
export const canRecord = (): boolean => hasMicrophone() && typeof MediaRecorder === 'function';

/** How loud a piece of sound is, from 0 to 1. The samples are bytes around 128, as an analyser gives them. */
export function levelOf(samples: Uint8Array): number {
  if (samples.length === 0) return 0;
  let sum = 0;
  // oxlint-disable-next-line no-restricted-syntax -- runs for every sample, many times a second
  for (const sample of samples) sum += ((sample - 128) / 128) ** 2;
  // A voice at a normal distance has a mean of about a quarter of the full range
  return Math.min(1, Math.sqrt(sum / samples.length) * 4);
}

/** `count` bars for the whole of `levels`: each the loudest of its part. With fewer levels, as many bars. */
export function barsOf(levels: readonly number[], count: number): number[] {
  if (levels.length <= count) return [...levels];
  return Array.from({ length: count }, (_, bar) => {
    const from = Math.floor((bar * levels.length) / count);
    const to = Math.max(from + 1, Math.floor(((bar + 1) * levels.length) / count));
    return Math.max(...levels.slice(from, to));
  });
}

const two = (n: number): string => String(n).padStart(2, '0');

/** `75` is `1:15`, and an hour and more `1:02:03`. */
export function clockOf(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  const [h, m, s] = [Math.floor(whole / 3600), Math.floor(whole / 60) % 60, whole % 60];
  return h > 0 ? `${String(h)}:${two(m)}:${two(s)}` : `${String(m)}:${two(s)}`;
}

/** How often the level is read, in milliseconds. */
const LEVEL_EVERY = 50;

export type Capture = {
  /** The sound as it comes in, for an app that sends it on while it is recorded. */
  stream: MediaStream;
  /** Ends it, and gives what was recorded. */
  stop: () => Promise<Recording>;
  /** Ends it, and throws away what was recorded. */
  cancel: () => void;
};

export type CaptureOptions = {
  /** Told how loud it is, 20 times a second, and how long it has been going, in seconds. */
  onLevel?: (level: number, seconds: number) => void;
  /** Told when the browser ends it: the microphone is unplugged, the phone takes it for a call. */
  onEnd?: () => void;
};

/** A promise whose failure changes nothing: a context that is closed already, a sound that may not play. */
export async function quietly(promise: Promise<unknown>): Promise<void> {
  try {
    await promise;
  } catch {
    // Nothing to do about it
  }
}

/**
 * Tells how loud a sound is, twenty times a second, until what it returns is called. An analyser
 * reads it on a timer: a hidden tab draws no frames. Without a way to measure, it tells 0.
 */
export function listenTo(stream: MediaStream, onLevel: (level: number) => void): () => void {
  const context = typeof AudioContext === 'function' ? new AudioContext() : undefined;
  const analyser = context?.createAnalyser();
  if (context !== undefined && analyser !== undefined) {
    analyser.fftSize = 512;
    context.createMediaStreamSource(stream).connect(analyser);
    // Safari starts it asleep when it was made after a wait
    void quietly(context.resume());
  }
  const samples = new Uint8Array(analyser?.fftSize ?? 0);
  const timer = setInterval(() => {
    analyser?.getByteTimeDomainData(samples);
    onLevel(levelOf(samples));
  }, LEVEL_EVERY);
  return () => {
    clearInterval(timer);
    if (context !== undefined) void quietly(context.close());
  };
}

/**
 * Asks for the microphone and records. To be called from a press: browsers give the microphone, and
 * let sound be measured, only then. It throws what `getUserMedia` throws: see `micErrorOf`.
 */
export async function capture(options: CaptureOptions = {}): Promise<Capture> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const type = recordingType((asked) => MediaRecorder.isTypeSupported(asked));
  const recorder = new MediaRecorder(stream, type === undefined ? {} : { mimeType: type });
  const chunks: Blob[] = [];
  const levels: number[] = [];
  recorder.addEventListener('dataavailable', (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  });
  const started = Date.now();
  const seconds = (): number => (Date.now() - started) / 1000;

  const unlisten = listenTo(stream, (level) => {
    levels.push(level);
    options.onLevel?.(level, seconds());
  });

  let isOver = false;
  const release = (): void => {
    isOver = true;
    // Else the browser goes on showing that the microphone is in use
    stream.getTracks().forEach((track) => {
      track.stop();
    });
    unlisten();
  };
  const onEnded = (): void => {
    if (!isOver) options.onEnd?.();
  };
  stream.getTracks().forEach((track) => {
    track.addEventListener('ended', onEnded);
  });
  recorder.start();

  return {
    stream,
    stop: () =>
      new Promise<Recording>((resolve) => {
        const length = seconds();
        const finish = (): void => {
          // What the recorder says it wrote, which is not always what was asked for
          const written = recorder.mimeType === '' ? (type ?? 'audio/webm') : recorder.mimeType;
          resolve({
            blob: new Blob(chunks, { type: written }),
            type: written,
            extension: extensionOf(written),
            seconds: length,
            levels,
          });
        };
        // The browser has ended it already when the microphone went away
        if (recorder.state === 'inactive') finish();
        else {
          recorder.addEventListener('stop', finish, { once: true });
          recorder.stop();
        }
        release();
      }),
    cancel: () => {
      if (recorder.state !== 'inactive') recorder.stop();
      release();
    },
  };
}
