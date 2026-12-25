/** The microphone and the loudness of a voice as state. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { clear, draw } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');

/** The parts of a browser that give a microphone and measure sound, writing down what is done. */
function browser(more: { samples?: number } = {}) {
  const done: string[] = [];
  const streams: { tracks: (EventTarget & { enabled: boolean; stop: () => void })[] }[] = [];
  const asked: unknown[] = [];
  const getUserMedia = mock((constraints: unknown) => {
    asked.push(constraints);
    const track = Object.assign(new EventTarget(), {
      enabled: true,
      stop: () => done.push('track stopped'),
    });
    const stream = { tracks: [track], getTracks: () => [track] };
    streams.push(stream);
    return Promise.resolve(stream);
  });
  class Context {
    createAnalyser = () => ({
      fftSize: 0,
      getByteTimeDomainData: (samples: Uint8Array) => samples.fill(more.samples ?? 144),
    });
    createMediaStreamSource = () => ({ connect: () => done.push('connected') });
    resume = (): Promise<void> => Promise.resolve();
    close = (): Promise<void> => {
      done.push('closed');
      return Promise.resolve();
    };
  }
  const real = {
    devices: Object.getOwnPropertyDescriptor(navigator, 'mediaDevices'),
    Context: globalThis.AudioContext,
  };
  Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia }, configurable: true });
  Object.assign(globalThis, { AudioContext: Context });
  restore = () => {
    if (real.devices === undefined) Reflect.deleteProperty(navigator, 'mediaDevices');
    else Object.defineProperty(navigator, 'mediaDevices', real.devices);
    Object.assign(globalThis, { AudioContext: real.Context });
  };
  return { done, streams, asked, getUserMedia };
}
let restore = (): void => undefined;
afterEach(() => {
  clear();
  restore();
  restore = () => undefined;
});

type Mic = ReturnType<typeof ui.useMicrophone>;
type MicOptions = NonNullable<Parameters<typeof ui.useMicrophone>[0]>;
let level = 0;
function Level({ stream }: { stream: MediaStream | null | undefined }) {
  level = ui.useVoiceLevel(stream);
  return null;
}
let mic: Mic | undefined;
function Microphone(options: MicOptions & { key?: string }) {
  mic = ui.useMicrophone(options);
  return null;
}
const now = (): Mic => {
  if (mic === undefined) throw new Error('not drawn');
  return mic;
};
async function open(options: MicOptions = {}): Promise<void> {
  draw(Microphone, options);
  await flush(40);
  now().start();
  await flush(40);
}

describe('how loud a voice is', () => {
  test('without a stream it is 0, and nothing is measured', async () => {
    const { done } = browser();
    draw(Level, { stream: undefined });
    await flush(120);
    expect(level).toBe(0);
    draw(Level, { stream: null });
    await flush(60);
    expect(done).toEqual([]);
  });
  test('with a stream it follows the sound, and stops measuring when the stream goes', async () => {
    const { done } = browser();
    draw(Level, { stream: {} as MediaStream });
    await flush(130);
    expect(level).toBe(0.5);
    expect(done).toEqual(['connected']);
    draw(Level, { stream: undefined });
    await flush(60);
    expect(done).toEqual(['connected', 'closed']);
    expect(level).toBe(0);
  });
  test('leaving the page stops measuring', async () => {
    const { done } = browser();
    draw(Level, { stream: {} as MediaStream });
    await flush(60);
    clear();
    await flush(40);
    expect(done).toEqual(['connected', 'closed']);
  });
});

describe('the microphone, kept open for a conversation', () => {
  test('it is off at first and asks nothing', async () => {
    const { getUserMedia } = browser();
    draw(Microphone, {});
    await flush(40);
    expect([now().state, now().stream, now().error, now().muted]).toEqual([
      'off',
      undefined,
      undefined,
      false,
    ]);
    expect(getUserMedia).not.toHaveBeenCalled();
  });
  test('started, it asks for sound only and gives the stream', async () => {
    const { streams, asked } = browser();
    await open();
    expect(asked).toEqual([{ audio: true }]);
    expect(now().state).toBe('on');
    expect(now().stream).toBe(streams[0] as unknown as MediaStream);
    // A second start does not ask again
    now().start();
    await flush(40);
    expect(asked).toHaveLength(1);
  });
  test('what is asked of the microphone can be given', async () => {
    const { asked } = browser();
    await open({ constraints: { echoCancellation: true } });
    expect(asked).toEqual([{ audio: { echoCancellation: true } }]);
  });
  test('while the browser asks it says so, and does not ask twice', async () => {
    const { getUserMedia, streams } = browser();
    let give = (): void => undefined;
    const made = getUserMedia.getMockImplementation();
    getUserMedia.mockImplementation(async (constraints: unknown) => {
      const stream = await made?.(constraints);
      await new Promise<void>((resolve) => {
        give = resolve;
      });
      if (stream === undefined) throw new Error('no stream');
      return stream;
    });
    await open();
    expect(now().state).toBe('asking');
    now().start();
    await flush(40);
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    give();
    await flush(40);
    expect(now().state).toBe('on');
    expect(streams).toHaveLength(1);
  });
  test('muted, the microphone stays open and its sound is switched off', async () => {
    const { streams, done } = browser();
    await open();
    now().setMuted(true);
    await flush(40);
    expect([now().muted, streams[0]?.tracks[0]?.enabled, now().state]).toEqual([true, false, 'on']);
    now().setMuted(false);
    await flush(40);
    expect([now().muted, streams[0]?.tracks[0]?.enabled]).toEqual([false, true]);
    expect(done).toEqual([]);
  });
  test('muted before it starts, it starts muted', async () => {
    const { streams } = browser();
    draw(Microphone, {});
    await flush(40);
    now().setMuted(true);
    now().start();
    await flush(40);
    expect(streams[0]?.tracks[0]?.enabled).toBe(false);
  });
  test('stopped, the microphone is let go', async () => {
    const { done } = browser();
    await open();
    now().stop();
    await flush(40);
    expect(done).toEqual(['track stopped']);
    expect([now().state, now().stream]).toEqual(['off', undefined]);
  });
  test('stopped while the browser asks: the microphone is let go when it comes', async () => {
    const { getUserMedia, done } = browser();
    let give = (): void => undefined;
    const made = getUserMedia.getMockImplementation();
    getUserMedia.mockImplementation(async (constraints: unknown) => {
      const stream = await made?.(constraints);
      await new Promise<void>((resolve) => {
        give = resolve;
      });
      if (stream === undefined) throw new Error('no stream');
      return stream;
    });
    await open();
    now().stop();
    give();
    await flush(40);
    expect(done).toEqual(['track stopped']);
    expect(now().state).toBe('off');
  });
  test('a microphone that goes away by itself turns it off', async () => {
    const { streams } = browser();
    await open();
    streams[0]?.tracks[0]?.dispatchEvent(new Event('ended'));
    await flush(40);
    expect([now().state, now().stream]).toEqual(['off', undefined]);
  });
  test('the track of an older start that ends later changes nothing', async () => {
    const { streams } = browser();
    await open();
    now().stop();
    now().start();
    await flush(40);
    streams[0]?.tracks[0]?.dispatchEvent(new Event('ended'));
    await flush(40);
    expect(now().state).toBe('on');
    expect(now().stream).toBe(streams[1] as unknown as MediaStream);
  });
  test('a refusal is told as its reason, and the next start asks again', async () => {
    const { getUserMedia } = browser();
    const made = getUserMedia.getMockImplementation();
    getUserMedia.mockImplementationOnce(() =>
      Promise.reject(Object.assign(new Error('no'), { name: 'NotAllowedError' })),
    );
    await open();
    expect([now().state, now().error]).toEqual(['off', 'denied']);
    if (made !== undefined) getUserMedia.mockImplementation(made);
    now().start();
    await flush(40);
    expect([now().state, now().error]).toEqual(['on', undefined]);
  });
  test('a refusal that comes after a stop is not shown', async () => {
    const { getUserMedia } = browser();
    let refuse = (): void => undefined;
    getUserMedia.mockImplementation(
      () =>
        new Promise((_resolve, reject) => {
          refuse = () => reject(Object.assign(new Error('no'), { name: 'NotAllowedError' }));
        }),
    );
    await open();
    now().stop();
    refuse();
    await flush(40);
    expect(now().error).toBeUndefined();
  });
  test('a page that gets no microphone says so without asking', async () => {
    await open();
    expect([now().state, now().error]).toEqual(['off', 'unsupported']);
  });
  test('leaving the page lets the microphone go', async () => {
    const { done } = browser();
    await open();
    clear();
    await flush(40);
    expect(done).toEqual(['track stopped']);
  });
});
