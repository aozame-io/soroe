/** A video the browser cannot play itself, with a library from the app. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { all, clear, draw, one } from '../../stage';
import { tell } from './fakeMedia';
import { faked } from './fakeVideo';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');

afterEach(clear);

const STREAMS = [
  { src: '/talk.mpd', type: 'application/dash+xml' },
  { src: '/talk.m3u8', type: 'application/vnd.apple.mpegurl' },
];
const settle = async (): Promise<void> => flush(120);
const gaveUp = (): boolean => all('source').at(-1)?.dispatchEvent(new Event('error')) ?? false;

describe('a video with a library of the app', () => {
  test('is not handed over while the browser plays a file', async () => {
    const attach = mock(() => () => {});
    draw(ui.Video, { sources: STREAMS, title: 'Harbor talk', attach });
    faked({ networkState: 2 });
    gaveUp();
    await settle();
    expect(attach).not.toHaveBeenCalled();
  });
  test('gets the files in their order once the browser gave up, and the first taken plays', async () => {
    const stop = mock(() => {});
    const attach = mock((_video: HTMLVideoElement, file: { src: string }) =>
      file.src.endsWith('.m3u8') ? stop : undefined,
    );
    const onError = mock(() => {});
    draw(ui.Video, { sources: STREAMS, title: 'Harbor talk', attach, onError });
    const el = faked({ networkState: 3 });
    gaveUp();
    await settle();
    expect(attach.mock.calls.map(([video, file]) => [video === one('video'), file.src])).toEqual([
      [true, '/talk.mpd'],
      [true, '/talk.m3u8'],
    ]);
    expect(all('.soroe-failed')).toEqual([]);
    expect(onError).not.toHaveBeenCalled();
    // The library is asked once, not for each later event
    gaveUp();
    await settle();
    expect(attach).toHaveBeenCalledTimes(2);
    Object.assign(el, { networkState: 2 });
    tell(el, 'loadstart');
    await settle();
    expect(all('.soroe-failed')).toEqual([]);
    expect(stop).not.toHaveBeenCalled();
    clear();
    await settle();
    expect(stop).toHaveBeenCalledTimes(1);
  });
  test('gets the one file of `src` too, and nobody hears of the failure it took over', async () => {
    const stop = mock(() => {});
    const attach = mock(() => stop);
    const onError = mock((_kind: string): void => {});
    draw(ui.Video, { src: '/talk.m3u8', title: 'Harbor talk', attach, onError });
    const el = faked({ networkState: 3, error: { code: 4 } });
    tell(el, 'error');
    await settle();
    expect(attach.mock.calls).toEqual([[el, { src: '/talk.m3u8' }]] as never);
    expect(all('.soroe-failed')).toEqual([]);
    expect(onError).not.toHaveBeenCalled();
    // The library gives the video its own address, and that one fails for good
    Object.assign(el, { networkState: 2, error: null });
    tell(el, 'loadstart');
    await settle();
    Object.assign(el, { networkState: 3, error: { code: 4 } });
    tell(el, 'error');
    await settle();
    expect(attach).toHaveBeenCalledTimes(1);
    expect(onError.mock.calls).toEqual([['unsupported']]);
    // Trying again starts the library anew: the address it had given is of no use any more
    all('.soroe-failed button').at(0)?.click();
    await settle();
    expect(stop).toHaveBeenCalledTimes(1);
    expect(attach).toHaveBeenCalledTimes(2);
    expect([el.did.load.mock.calls.length, el.did.play.mock.calls.length]).toEqual([0, 0]);
    tell(el, 'canplay');
    tell(el, 'canplay');
    expect(el.did.play).toHaveBeenCalledTimes(1);
    expect(all('.soroe-failed')).toEqual([]);
  });
  test('a file that broke off is not handed over', async () => {
    const attach = mock(() => () => {});
    draw(ui.Video, { src: '/talk.webm', title: 'Harbor talk', attach });
    tell(faked({ networkState: 1, error: { code: 3 } }), 'error');
    await settle();
    expect(attach).not.toHaveBeenCalled();
    expect(all('.soroe-failed')).toHaveLength(1);
  });
  test('the app says what only its library knows, and takes it back when the user tries again', async () => {
    const stop = mock(() => {});
    const attach = mock(() => stop);
    const onRetry = mock(() => {});
    const onError = mock((_kind: string): void => {});
    const given = { sources: STREAMS, title: 'Harbor talk', attach, onRetry, onError };
    draw(ui.Video, { ...given, error: 'The stream has ended.' });
    faked({ networkState: 3 });
    gaveUp();
    await settle();
    expect(one('.soroe-failed p').textContent).toBe('The stream has ended.');
    expect(onError).not.toHaveBeenCalled();
    all('.soroe-failed button').at(0)?.click();
    expect([onRetry, stop, attach].map((called) => called.mock.calls.length)).toEqual([1, 1, 2]);
  });
  test('a library that knows none of the files leaves the message', async () => {
    const attach = mock(() => undefined);
    draw(ui.Video, { sources: STREAMS, title: 'Harbor talk', attach });
    faked({ networkState: 3 });
    gaveUp();
    await settle();
    expect(attach).toHaveBeenCalledTimes(2);
    expect(one('.soroe-failed p').textContent).toBe(
      'This browser cannot play this video (DASH, HLS).',
    );
  });
});
