/** The video player of Soroe UI: its buttons, its keys, and what it says when it cannot play. */
import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';
import { tell } from './fakeMedia';
import { asked, browser, faked } from './fakeVideo';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { jsx } = await import('#preact');

const SOURCES = [
  { src: '/talk.webm', type: 'video/webm' },
  { src: '/talk.mp4', type: 'video/mp4' },
];
const key = (value: string, on: Element = one('section')): boolean =>
  on.dispatchEvent(new KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true }));
const press = (name: string): void => named(name).click();
const nowIn = (what: 'fullscreenElement' | 'pictureInPictureElement', value: unknown): void =>
  void Object.defineProperty(document, what, { configurable: true, value });
const settle = async (): Promise<void> => flush(120);

beforeEach(() => {
  asked.fullscreen.mockClear();
  asked.pip.mockClear();
  asked.exit.mockClear();
  asked.leave.mockClear();
  browser.can = true;
});
afterEach(clear);

describe('a video', () => {
  test('is a named region with the file, and buttons that stay', async () => {
    draw(ui.Video, { src: '/talk.mp4', title: 'Harbor talk', poster: '/p.jpg', className: 'mine' });
    const el = faked();
    await settle();
    const root = one('section');
    expect([root.className, root.getAttribute('aria-label'), root.tabIndex]).toEqual([
      'soroe-video mine',
      'Harbor talk',
      -1,
    ]);
    expect([el.getAttribute('src'), el.getAttribute('poster'), el.getAttribute('preload')]).toEqual(
      ['/talk.mp4', '/p.jpg', 'metadata'],
    );
    expect(one('.soroe-stage').style.aspectRatio).toBe('16 / 9');
    expect(
      all('.soroe-buttons > button, .soroe-buttons summary').map(
        (button) => button.getAttribute('aria-label') ?? button.textContent,
      ),
    ).toEqual([
      'Play',
      'Back 10 seconds',
      'Forward 10 seconds',
      'Speed: 1×',
      'Picture in picture',
      'Full screen',
    ]);
  });
  test('several formats are sources, and captions are tracks with a menu', async () => {
    draw(ui.Video, {
      sources: SOURCES,
      title: 'Harbor talk',
      tracks: [
        { src: '/en.vtt', lang: 'en', label: 'English', shown: true },
        { src: '/ja.vtt', lang: 'ja', label: '日本語' },
      ],
    });
    const el = faked({}, [{ mode: 'showing' }, { mode: 'disabled' }]);
    await settle();
    expect(el.getAttribute('src')).toBeNull();
    expect(all('source').map((s) => [s.getAttribute('src'), s.getAttribute('type')])).toEqual([
      ['/talk.webm', 'video/webm'],
      ['/talk.mp4', 'video/mp4'],
    ]);
    expect(all('track').map((t) => [t.getAttribute('srclang'), t.getAttribute('label')])).toEqual([
      ['en', 'English'],
      ['ja', '日本語'],
    ]);
    const checked = (): string[] =>
      all('[role="menu"][aria-label="Captions"] [role="menuitemcheckbox"]').map(
        (item) => `${item.textContent}:${item.getAttribute('aria-checked') ?? ''}`,
      );
    expect(checked()).toEqual(['Off:false', 'English:true', '日本語:false']);
    key('c');
    await settle();
    expect(el.tracks.map((t) => t.mode)).toEqual(['disabled', 'disabled']);
    expect(checked()[0]).toBe('Off:true');
    key('c');
    await settle();
    expect(el.tracks.map((t) => t.mode)).toEqual(['showing', 'disabled']);
    const items = all('[role="menu"][aria-label="Captions"] [role="menuitemcheckbox"]');
    items.at(2)?.click();
    expect(el.tracks.map((t) => t.mode)).toEqual(['disabled', 'showing']);
    items.at(0)?.click();
    expect(el.tracks.map((t) => t.mode)).toEqual(['disabled', 'disabled']);
  });
  test('the buttons and the keys play it, move it and change its sound and speed', async () => {
    const onEnded = mock((): void => {});
    draw(ui.Video, { src: '/talk.mp4', title: 'Harbor talk', onEnded, rates: [1, 2] });
    const el = faked({ currentTime: 50 });
    await settle();
    press('Play');
    expect(el.did.play).toHaveBeenCalledTimes(1);
    tell(el, 'play');
    await settle();
    expect(named('Pause').tagName).toBe('BUTTON');
    press('Back 10 seconds');
    expect(el.currentTime).toBe(40);
    press('Forward 10 seconds');
    key('l');
    key('ArrowRight');
    expect(el.currentTime).toBe(65);
    key('3');
    expect(el.currentTime).toBe(30);
    key('ArrowDown');
    expect(el.volume).toBeCloseTo(0.95);
    key('m');
    expect(el.muted).toBe(true);
    tell(el, 'volumechange');
    await settle();
    key('ArrowUp');
    expect([el.muted, el.volume]).toEqual([false, 1]);
    key('>');
    expect(el.playbackRate).toBe(2);
    tell(el, 'ratechange');
    await settle();
    expect(one('.soroe-buttons summary').textContent).toBe('Speed: 2×');
    all('[role="menu"] [role="menuitemcheckbox"]').at(0)?.click();
    expect(el.playbackRate).toBe(1);
    const level = one('input[aria-label="Volume"]') as HTMLInputElement;
    el.muted = true;
    level.value = '40';
    level.dispatchEvent(new Event('input', { bubbles: true }));
    expect([el.muted, el.volume]).toEqual([false, 0.4]);
    press('Mute');
    expect(el.muted).toBe(true);
    expect(key('x')).toBe(true);
    expect(key('k')).toBe(false);
    expect(key('k', named('Mute'))).toBe(false);
    expect(key(' ', named('Mute'))).toBe(true);
    Object.assign(el, { ended: true });
    tell(el, 'ended');
    await settle();
    expect(onEnded).toHaveBeenCalledTimes(1);
  });
  test('two taps on a side go back or on, in the middle to full screen', async () => {
    draw(ui.Video, { src: '/talk.mp4', title: 'Harbor talk', skipSeconds: 5 });
    const el = faked({ currentTime: 50 });
    await settle();
    el.getBoundingClientRect = (): DOMRect => new DOMRect(100, 0, 300, 200);
    const twice = (clientX: number): boolean =>
      el.dispatchEvent(new MouseEvent('dblclick', { clientX, bubbles: true }));
    twice(150);
    expect(el.currentTime).toBe(45);
    twice(390);
    twice(390);
    expect(el.currentTime).toBe(55);
    twice(250);
    expect(asked.fullscreen).toHaveBeenCalledTimes(1);
    press('Full screen');
    key('f');
    expect(asked.fullscreen).toHaveBeenCalledTimes(3);
    nowIn('fullscreenElement', one('section'));
    tell(document as unknown as Element, 'fullscreenchange');
    await settle();
    expect(one('section').className).toBe('soroe-video is-full');
    expect(one('.soroe-stage').style.aspectRatio).toBe('');
    press('Exit full screen');
    expect(asked.exit).toHaveBeenCalledTimes(1);
    nowIn('fullscreenElement', null);
    tell(document as unknown as Element, 'fullscreenchange');
    await settle();
    press('Picture in picture');
    key('i');
    expect(asked.pip).toHaveBeenCalledTimes(2);
    nowIn('pictureInPictureElement', el);
    press('Picture in picture');
    expect(asked.leave).toHaveBeenCalledTimes(1);
    nowIn('pictureInPictureElement', null);
    tell(el, 'enterpictureinpicture');
    await settle();
    expect(named('Picture in picture').getAttribute('aria-pressed')).toBe('true');
    tell(el, 'leavepictureinpicture');
    await settle();
    expect(named('Picture in picture').getAttribute('aria-pressed')).toBe('false');
  });
  test('has no button for what the browser cannot do, nor for a theater nobody listens to', async () => {
    browser.can = false;
    const onTheaterChange = mock((_wide: boolean): void => {});
    draw(ui.Video, { src: '/talk.mp4', title: 'Harbor talk' });
    faked();
    await settle();
    expect(
      ['Picture in picture', 'Full screen', 'Theater view', 'Captions'].map(
        (name) => all(`[aria-label="${name}"]`).length,
      ),
    ).toEqual([0, 0, 0, 0]);
    key('i');
    key('t');
    key('c');
    clear();
    draw(ui.Video, { src: '/talk.mp4', title: 'Harbor talk', theater: true, onTheaterChange });
    faked();
    await settle();
    expect(named('Theater view').getAttribute('aria-pressed')).toBe('true');
    press('Theater view');
    key('t');
    expect(onTheaterChange.mock.calls).toEqual([[false], [false]]);
  });
  test('nothing happens when the browser refuses full screen or its small window', async () => {
    draw(ui.Video, { src: '/talk.mp4', title: 'Harbor talk' });
    const el = faked();
    await settle();
    // Bun fails the test for a refusal that nobody caught
    const no = mock(async () => {
      await Promise.resolve();
      throw new Error('not now');
    });
    Object.assign(one('section'), { requestFullscreen: no });
    Object.assign(el, { requestPictureInPicture: no });
    Object.assign(document, { exitFullscreen: no, exitPictureInPicture: no });
    const shown = (full: Element | null, small: Element | null): void => {
      nowIn('fullscreenElement', full);
      nowIn('pictureInPictureElement', small);
    };
    key('f');
    key('i');
    shown(one('section'), el);
    key('f');
    key('i');
    await settle();
    shown(null, null);
    expect(no).toHaveBeenCalledTimes(4);
    expect(all('.soroe-failed')).toEqual([]);
  });
  test('says that it is loading while it waits', async () => {
    draw(ui.Video, { src: '/talk.mp4', title: 'Harbor talk' });
    const el = faked({ paused: false, readyState: 2 });
    await settle();
    tell(el, 'waiting');
    await settle();
    const said = (): string | undefined =>
      all('.soroe-stage [role="status"]').at(0)?.textContent ?? undefined;
    expect([one('.soroe-waiting').textContent, said()]).toEqual(['Loading…', 'Loading…']);
    Object.assign(el, { readyState: 4 });
    tell(el, 'playing');
    await settle();
    expect([all('.soroe-waiting').length, said()]).toEqual([0, '']);
  });
  test('names the formats it could not play, offers the file, and tries again', async () => {
    const onError = mock((_kind: string): void => {});
    draw(ui.Video, { sources: SOURCES, title: 'Harbor talk', onError });
    const el = faked({ networkState: 3 });
    await settle();
    all('source').at(-1)?.dispatchEvent(new Event('error'));
    await settle();
    const failed = one('.soroe-failed');
    expect([failed.getAttribute('role'), failed.querySelector('p')?.textContent]).toEqual([
      'status',
      'This browser cannot play this video (WebM, MP4).',
    ]);
    const link = one('.soroe-download');
    expect([link.getAttribute('href'), link.hasAttribute('download'), link.textContent]).toEqual([
      '/talk.webm',
      true,
      'Download',
    ]);
    expect(onError.mock.calls).toEqual([['unsupported']]);
    expect(named('Play').hasAttribute('disabled')).toBe(true);
    [...failed.querySelectorAll('button')].at(0)?.click();
    expect(el.did.load).toHaveBeenCalledTimes(1);
    Object.assign(el, { networkState: 2 });
    tell(el, 'loadstart');
    await settle();
    expect(all('.soroe-failed').length).toBe(0);
  });
  test('a file that does not arrive is said so, or the app shows its own', async () => {
    draw(ui.Video, { src: '/talk.mp4', title: 'Harbor talk' });
    const el = faked({ error: { code: 2 } });
    tell(el, 'error');
    await settle();
    expect(one('.soroe-failed p').textContent).toBe('The video could not be loaded.');
    clear();
    draw(ui.Video, { title: 'Harbor talk', fallback: jsx('em', { children: 'Ask us' }) });
    const none = faked({ error: { code: 4 } });
    tell(none, 'error');
    await settle();
    expect([one('.soroe-failed').textContent, all('.soroe-download').length]).toEqual([
      'Ask us',
      0,
    ]);
  });
});
