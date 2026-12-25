/** Recording from the microphone, below what is drawn. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import {
  barsOf,
  canRecord,
  capture,
  clockOf,
  extensionOf,
  levelOf,
  micErrorOf,
  quietly,
  recordingType,
} from '../../../packages/ui/jsx/lib/recording';
import { flush, setupDom } from '../../dom';

setupDom();

describe('the type of a recording', () => {
  test('the first type that the browser can write is asked for', () => {
    expect(recordingType(() => true)).toBe('audio/webm;codecs=opus');
    // An iPhone of some years ago
    expect(recordingType((type) => type === 'audio/mp4')).toBe('audio/mp4');
    expect(recordingType((type) => type.startsWith('audio/ogg'))).toBe('audio/ogg;codecs=opus');
    expect(recordingType(() => false)).toBeUndefined();
  });
  test('the name of the file ends as the type says', () => {
    expect([
      extensionOf('audio/webm;codecs=opus'),
      extensionOf('audio/mp4;codecs=mp4a.40.2'),
      extensionOf('Audio/MP4'),
      extensionOf('audio/x-m4a'),
      extensionOf('audio/aac'),
      extensionOf('audio/ogg; codecs=opus'),
      extensionOf('audio/wav'),
      extensionOf('audio/x-wav'),
      extensionOf('audio/mpeg'),
      extensionOf(''),
    ]).toEqual(['webm', 'm4a', 'm4a', 'm4a', 'm4a', 'ogg', 'wav', 'wav', 'mp3', 'webm']);
  });
});

describe('why the microphone gave nothing', () => {
  const named = (name: string): Error => Object.assign(new Error(name), { name });
  test('each failure of the browser is one of five reasons', () => {
    expect([
      micErrorOf(named('NotAllowedError')),
      micErrorOf(named('SecurityError')),
      micErrorOf(named('NotFoundError')),
      micErrorOf(named('OverconstrainedError')),
      micErrorOf(named('NotReadableError')),
      micErrorOf(named('AbortError')),
      micErrorOf(named('TypeError')),
      micErrorOf('no'),
    ]).toEqual(['denied', 'denied', 'missing', 'missing', 'busy', 'busy', 'failed', 'failed']);
  });
});

describe('levels, bars and the clock', () => {
  test('silence is 0, and the loudest is 1 at most', () => {
    expect(levelOf(new Uint8Array(0))).toBe(0);
    expect(levelOf(new Uint8Array(8).fill(128))).toBe(0);
    expect(levelOf(new Uint8Array([0, 255, 0, 255]))).toBe(1);
    // An eighth of the range to each side is half of the height
    expect(levelOf(new Uint8Array([112, 144, 112, 144]))).toBe(0.5);
  });
  test('more levels than bars are put together, the loudest of each part', () => {
    expect(barsOf([0.1, 0.9, 0.2, 0.3, 0.8, 0.1], 3)).toEqual([0.9, 0.3, 0.8]);
    expect(barsOf([0.1, 0.9, 0.2, 0.3, 0.8], 2)).toEqual([0.9, 0.8]);
  });
  test('as many or fewer levels stay as they are, in a new list', () => {
    const levels = [0.1, 0.2];
    expect(barsOf(levels, 4)).toEqual([0.1, 0.2]);
    expect(barsOf(levels, 2)).not.toBe(levels);
    expect(barsOf([], 4)).toEqual([]);
  });
  test('the clock counts minutes, and hours when there are some', () => {
    expect([
      clockOf(0),
      clockOf(7.9),
      clockOf(75),
      clockOf(600),
      clockOf(3723),
      clockOf(-3),
    ]).toEqual(['0:00', '0:07', '1:15', '10:00', '1:02:03', '0:00']);
  });
  test('a failure that changes nothing is swallowed', async () => {
    await quietly(Promise.reject(new Error('closed')));
    await quietly(Promise.resolve(1));
    expect(true).toBe(true);
  });
});

/** The parts of a browser that record, each writing down what is done to it. */
function browser(more: { type?: string; supported?: string[]; context?: boolean } = {}) {
  const done: string[] = [];
  const track = Object.assign(new EventTarget(), { stop: () => done.push('track stopped') });
  const stream = { getTracks: () => [track] };
  const made: { type: string | undefined }[] = [];
  class Recorder extends EventTarget {
    static isTypeSupported = (type: string): boolean =>
      (more.supported ?? ['audio/webm;codecs=opus']).includes(type);
    state = 'inactive';
    mimeType: string;
    constructor(_: unknown, options: { mimeType?: string }) {
      super();
      made.push({ type: options.mimeType });
      this.mimeType = more.type ?? options.mimeType ?? '';
    }
    start(): void {
      this.state = 'recording';
      done.push('started');
    }
    stop(): void {
      this.state = 'inactive';
      done.push('stopped');
      this.dispatchEvent(Object.assign(new Event('dataavailable'), { data: new Blob(['abc']) }));
      this.dispatchEvent(Object.assign(new Event('dataavailable'), { data: new Blob([]) }));
      this.dispatchEvent(new Event('stop'));
    }
  }
  class Context {
    createAnalyser = () => ({
      fftSize: 0,
      getByteTimeDomainData: (samples: Uint8Array) => samples.fill(144),
    });
    createMediaStreamSource = () => ({ connect: () => done.push('connected') });
    resume = async (): Promise<void> => {
      done.push('resumed');
    };
    close = async (): Promise<void> => {
      done.push('closed');
    };
  }
  const real = {
    devices: Object.getOwnPropertyDescriptor(navigator, 'mediaDevices'),
    Recorder: globalThis.MediaRecorder,
    Context: globalThis.AudioContext,
  };
  const getUserMedia = mock(async () => stream);
  Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia }, configurable: true });
  Object.assign(globalThis, {
    MediaRecorder: Recorder,
    AudioContext: more.context === false ? undefined : Context,
  });
  restore = () => {
    if (real.devices === undefined) Reflect.deleteProperty(navigator, 'mediaDevices');
    else Object.defineProperty(navigator, 'mediaDevices', real.devices);
    Object.assign(globalThis, { MediaRecorder: real.Recorder, AudioContext: real.Context });
  };
  return { done, track, made, getUserMedia };
}
let restore = (): void => undefined;
afterEach(() => {
  restore();
  restore = () => undefined;
});

describe('recording in a browser', () => {
  test('it can record only where the browser has a microphone and a recorder', () => {
    expect(canRecord()).toBe(false);
    browser();
    expect(canRecord()).toBe(true);
  });
  test('it asks for sound only, records in the best type, and tells the level as it goes', async () => {
    const { done, made, getUserMedia } = browser();
    const onLevel = mock<(level: number, seconds: number) => void>(() => undefined);
    const going = await capture({ onLevel });
    expect(getUserMedia.mock.calls).toEqual([[{ audio: true }]] as never);
    expect(made).toEqual([{ type: 'audio/webm;codecs=opus' }]);
    expect(done).toEqual(['connected', 'resumed', 'started']);
    await flush(130);
    expect(onLevel.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(onLevel.mock.calls[0]?.[0]).toBe(0.5);
    going.cancel();
  });
  test('stopping gives the file, its type, how long it was and the levels, and lets the microphone go', async () => {
    const { done } = browser();
    const going = await capture();
    await flush(130);
    const recording = await going.stop();
    expect([recording.type, recording.extension, recording.blob.type, recording.blob.size]).toEqual(
      ['audio/webm;codecs=opus', 'webm', 'audio/webm;codecs=opus', 3],
    );
    expect(recording.seconds).toBeGreaterThan(0.1);
    expect(recording.levels.length).toBeGreaterThanOrEqual(2);
    expect(done.slice(3)).toEqual(['stopped', 'track stopped', 'closed']);
    // No more levels after it
    const { length } = recording.levels;
    await flush(80);
    expect(recording.levels).toHaveLength(length);
  });
  test('the type is what the recorder says it wrote: an iPhone writes mp4', async () => {
    const { made } = browser({ supported: ['audio/mp4'], type: 'audio/mp4;codecs=mp4a.40.2' });
    const going = await capture();
    const recording = await going.stop();
    expect(made).toEqual([{ type: 'audio/mp4' }]);
    expect([recording.type, recording.extension]).toEqual(['audio/mp4;codecs=mp4a.40.2', 'm4a']);
  });
  test('a browser that knows none of the types takes its own; without one it is called webm', async () => {
    const { made } = browser({ supported: [] });
    const going = await capture();
    const recording = await going.stop();
    expect(made).toEqual([{ type: undefined }]);
    expect([recording.type, recording.extension]).toEqual(['audio/webm', 'webm']);
  });
  test('without a way to measure sound it still records, with levels of 0', async () => {
    const { done } = browser({ context: false });
    const going = await capture();
    await flush(70);
    const recording = await going.stop();
    expect(done).toEqual(['started', 'stopped', 'track stopped']);
    expect(new Set(recording.levels)).toEqual(new Set([0]));
  });
  test('cancelling stops the recorder and lets the microphone go', async () => {
    const { done } = browser();
    const going = await capture();
    going.cancel();
    expect(done.slice(3)).toEqual(['stopped', 'track stopped', 'closed']);
  });
  test('when the microphone goes away it tells, and what was recorded so far can still be had', async () => {
    const { track } = browser();
    const onEnd = mock(() => undefined);
    const going = await capture({ onEnd });
    track.dispatchEvent(new Event('ended'));
    expect(onEnd).toHaveBeenCalledTimes(1);
    const recording = await going.stop();
    expect(recording.blob.size).toBe(3);
    // Its own stop is not told as the microphone going away
    track.dispatchEvent(new Event('ended'));
    expect(onEnd).toHaveBeenCalledTimes(1);
  });
  test('a recorder that the browser has ended already still gives its recording', async () => {
    browser();
    const going = await capture();
    // As the browser does when the track ends
    (going as unknown as { stream: { getTracks: () => unknown[] } }).stream.getTracks();
    going.cancel();
    const recording = await going.stop();
    expect(recording.type).toBe('audio/webm;codecs=opus');
  });
  test('what the browser throws is passed on', async () => {
    const { getUserMedia } = browser();
    getUserMedia.mockImplementation(async () => {
      throw Object.assign(new Error('no'), { name: 'NotAllowedError' });
    });
    let thrown: unknown;
    try {
      await capture();
    } catch (error) {
      thrown = error;
    }
    expect(micErrorOf(thrown)).toBe('denied');
  });
});
