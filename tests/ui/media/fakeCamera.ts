/** A camera for the tests: happy-dom has none, and plays no video. Call `setupDom()` first, then this in `beforeEach`. */
import { mock } from 'bun:test';

import { waitFor } from '../../dom';
import { all } from '../../stage';

type Settings = { facingMode?: string; deviceId?: string };

export type FakeCamera = {
  /** What was asked for, in order. */
  asked: MediaStreamConstraints[];
  /** What the browser says instead of giving a camera. */
  refusal: string | undefined;
  /** While true, the person has not answered yet. `answer()` says yes. */
  isAsking: boolean;
  answer: () => void;
  /** What the camera that opens says of itself: one for each time, the last one stays. */
  settings: Settings[];
  devices: string[];
  hasLight: boolean;
  /** How the light was set. */
  lights: unknown[];
  /** How many cameras are on. */
  open: () => number;
  /** The camera is unplugged. */
  unplug: () => void;
  /** The picture does not start to move. */
  doesNotPlay: boolean;
  size: { width: number; height: number };
  restore: () => void;
};

const VIDEO = ['play', 'videoWidth', 'videoHeight'] as const;

export function fakeCamera(): FakeCamera {
  const tracks = new Set<EventTarget>();
  const waiting: (() => void)[] = [];
  const stream = (): MediaStream => {
    const settings = fake.settings.length > 1 ? fake.settings.shift() : fake.settings[0];
    const track = Object.assign(new EventTarget(), {
      stop: () => tracks.delete(track),
      getSettings: () => settings ?? {},
      getCapabilities: () => (fake.hasLight ? { torch: true } : {}),
      applyConstraints: mock(async (what: unknown) => {
        fake.lights.push(what);
      }),
    });
    tracks.add(track);
    return Object.assign(new MediaStream(), {
      getTracks: () => [track],
      getVideoTracks: () => [track],
    });
  };
  const fake: FakeCamera = {
    asked: [],
    refusal: undefined,
    isAsking: false,
    answer: () => {
      fake.isAsking = false;
      waiting.splice(0).forEach((tell) => {
        tell();
      });
    },
    settings: [{}],
    devices: ['one'],
    hasLight: false,
    lights: [],
    open: () => tracks.size,
    unplug: () => {
      tracks.forEach((track) => {
        track.dispatchEvent(new Event('ended'));
      });
    },
    doesNotPlay: false,
    size: { width: 640, height: 480 },
    restore: () => {
      Reflect.deleteProperty(navigator, 'mediaDevices');
      VIDEO.forEach((name) => {
        Reflect.deleteProperty(HTMLVideoElement.prototype, name);
      });
    },
  };
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: {
      getUserMedia: async (what: MediaStreamConstraints) => {
        fake.asked.push(what);
        if (fake.isAsking) {
          await new Promise<void>((resolve) => {
            waiting.push(resolve);
          });
        }
        if (fake.refusal !== undefined) throw new DOMException('No', fake.refusal);
        return stream();
      },
      enumerateDevices: async () => [
        { kind: 'audioinput', deviceId: 'mic' },
        ...fake.devices.map((deviceId) => ({ kind: 'videoinput', deviceId })),
      ],
    },
  });
  const define = (name: string, what: PropertyDescriptor): void => {
    Object.defineProperty(HTMLVideoElement.prototype, name, { configurable: true, ...what });
  };
  define('play', {
    value: async () => {
      if (fake.doesNotPlay) throw new Error('It does not play');
    },
  });
  define('videoWidth', { get: () => fake.size.width });
  define('videoHeight', { get: () => fake.size.height });
  return fake;
}

/** Waits until it is there, and gives it. */
export async function until<T>(look: () => T | undefined): Promise<T> {
  await waitFor(() => look() !== undefined);
  const found = look();
  if (found === undefined) throw new Error('It was there, and is gone');
  return found;
}

/** The drawn button with this text. */
export const button = (text: string): HTMLElement | undefined =>
  all('button').find((el) => el.textContent === text);

/** Presses it as a person does, once it is there: it gets the focus. */
export async function press(text: string): Promise<void> {
  const el = await until(() => button(text));
  el.focus();
  el.click();
}

/** The reason that shows, once there is one. */
export const alert = (): Promise<string> => until(() => all('[role="alert"]')[0]?.textContent);
