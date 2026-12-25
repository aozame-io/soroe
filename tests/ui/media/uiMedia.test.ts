/** What `useMedia` of Soroe UI reads off an element, and what its controls do to it. */
import { describe, expect, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { audio, ranges } from './fakeMedia';

setupDom();
const { controlsOf, readMedia, NO_MEDIA } = await import('../../../packages/ui/jsx/lib/media');

describe('what is read off an element', () => {
  test('before anything is loaded', () => {
    expect(readMedia(audio())).toEqual(NO_MEDIA);
  });
  test('while it plays', () => {
    const el = audio({
      currentTime: 12,
      duration: 200,
      paused: false,
      readyState: 4,
      volume: 0.5,
      muted: true,
      playbackRate: 1.5,
      buffered: ranges([0, 5], [10, 80]),
    });
    expect(readMedia(el)).toEqual({
      playing: true,
      time: 12,
      duration: 200,
      buffered: 80,
      volume: 0.5,
      muted: true,
      rate: 1.5,
      waiting: false,
      seeking: false,
      ready: true,
      ended: false,
      error: undefined,
    });
  });
  test('it waits when it should play and has no data to go on', () => {
    const el = audio({ paused: false, readyState: 2 });
    expect([readMedia(el).playing, readMedia(el).waiting, readMedia(el).ready]).toEqual([
      true,
      true,
      true,
    ]);
    el.paused = true;
    expect(readMedia(el).waiting).toBe(false);
  });
  test('at the end it plays no more', () => {
    const el = audio({ paused: false, ended: true, readyState: 4 });
    expect([readMedia(el).playing, readMedia(el).ended]).toEqual([false, true]);
  });
  test('the time outside what is loaded has nothing loaded', () => {
    expect(readMedia(audio({ currentTime: 7, buffered: ranges([0, 5], [10, 80]) })).buffered).toBe(
      0,
    );
  });
  test('an error has its kind, and nothing plays', () => {
    const kinds = [1, 2, 3, 4, 9].map(
      (code) => readMedia(audio({ paused: false, error: { code } })).error,
    );
    expect(kinds).toEqual(['aborted', 'network', 'decode', 'unsupported', 'unsupported']);
    expect(readMedia(audio({ paused: false, error: { code: 2 } })).playing).toBe(false);
  });
});

describe('the controls', () => {
  test('play, pause and the one button for both', () => {
    const el = audio();
    const controls = controlsOf(() => el);
    controls.play();
    expect(el.did.play).toHaveBeenCalledTimes(1);
    controls.toggle();
    expect(el.did.pause).toHaveBeenCalledTimes(1);
    controls.toggle();
    expect(el.did.play).toHaveBeenCalledTimes(2);
    controls.pause();
    expect(el.paused).toBe(true);
    el.paused = false;
    el.ended = true;
    controls.toggle();
    expect(el.did.play).toHaveBeenCalledTimes(3);
  });
  test('a start that the browser does not allow is no error', async () => {
    const el = audio();
    el.play = async () => {
      await Promise.resolve();
      throw new DOMException('not allowed', 'NotAllowedError');
    };
    controlsOf(() => el).play();
    await flush();
    expect(readMedia(el).playing).toBe(false);
    expect(readMedia(el).error).toBeUndefined();
  });
  test('seeking stays inside the length', () => {
    const el = audio({ duration: 100, currentTime: 50 });
    const controls = controlsOf(() => el);
    const went = [30, -5, 500, Number.NaN].map((time) => {
      controls.seek(time);
      return el.currentTime;
    });
    expect(went).toEqual([30, 0, 100, 100]);
    controls.seek(50);
    controls.skip(-10);
    expect(el.currentTime).toBe(40);
    controls.skip(100);
    expect(el.currentTime).toBe(100);
  });
  test('with no known end, any time ahead can be asked for', () => {
    const el = audio({ duration: Infinity });
    controlsOf(() => el).seek(5000);
    expect(el.currentTime).toBe(5000);
  });
  test('a volume above 0 ends being muted, 0 does not', () => {
    const el = audio({ muted: true });
    const controls = controlsOf(() => el);
    controls.setVolume(0);
    expect([el.volume, el.muted]).toEqual([0, true]);
    controls.setVolume(2);
    expect([el.volume, el.muted]).toEqual([1, false]);
    controls.setVolume(Number.NaN);
    expect(el.volume).toBe(1);
    controls.setMuted(true);
    expect(el.muted).toBe(true);
  });
  test('any speed above 0 is taken', () => {
    const el = audio();
    const controls = controlsOf(() => el);
    const rates = [1.75, 0, -1, Infinity, 0.25].map((rate) => {
      controls.setRate(rate);
      return el.playbackRate;
    });
    expect(rates).toEqual([1.75, 1.75, 1.75, 1.75, 0.25]);
  });
  test('trying again reads the file, and goes on from where it was', () => {
    const el = audio({ currentTime: 42, error: { code: 2 } });
    controlsOf(() => el).retry();
    expect(el.did.load).toHaveBeenCalledTimes(1);
    expect([el.currentTime, el.error]).toEqual([42, null]);
    expect(el.did.play).toHaveBeenCalledTimes(1);
  });
  test('with no element, nothing happens', () => {
    const controls = controlsOf(() => null);
    [controls.play, controls.pause, controls.toggle, controls.retry].forEach((act) => {
      act();
    });
    controls.seek(1);
    controls.skip(1);
    controls.setVolume(1);
    controls.setMuted(true);
    controls.setRate(2);
    expect(Object.keys(controls)).toHaveLength(9);
  });
});
