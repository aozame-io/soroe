/** The line and the volume of a player in Soroe UI, and how its times are written and said. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { all, clear, draw, named } from '../../stage';

setupDom();
const { jsx } = await import('#preact');
const ui = await import('../../../packages/ui/jsx/index');
const { formatTime, spokenTime, NO_TIME } = await import('../../../packages/ui/jsx/lib/mediaTime');

afterEach(clear);

describe('a time', () => {
  test('is written as a player writes it', () => {
    expect([0, 5, 65, 600, 3599, 3600, 3725, 36_000].map((s) => formatTime(s))).toEqual([
      '0:00',
      '0:05',
      '1:05',
      '10:00',
      '59:59',
      '1:00:00',
      '1:02:05',
      '10:00:00',
    ]);
  });
  test('is as wide as the length it is a part of', () => {
    expect([formatTime(65, 3725), formatTime(65, 200), formatTime(65, Infinity)]).toEqual([
      '0:01:05',
      '1:05',
      '1:05',
    ]);
  });
  test('below zero is what is left, and parts of a second are not shown', () => {
    expect([formatTime(-30), formatTime(-135.2), formatTime(-0.4), formatTime(59.99)]).toEqual([
      '-0:30',
      '-2:15',
      '0:00',
      '0:59',
    ]);
  });
  test('that is not known has a sign of its own', () => {
    expect([formatTime(Number.NaN), formatTime(Infinity)]).toEqual([NO_TIME, NO_TIME]);
  });
  test('is said in words, in the language asked for', () => {
    expect(spokenTime(65, 'en')).toBe('1 minute, 5 seconds');
    expect(spokenTime(3600, 'en')).toBe('1 hour');
    expect(spokenTime(0, 'en')).toBe('0 seconds');
    expect(spokenTime(65, 'ja')).toBe('1 分 5 秒');
    expect(spokenTime(Number.NaN, 'en')).toBe(NO_TIME);
  });
  test('is said in digits where the browser has no words for it, or not for that language', () => {
    const intl = Intl as { DurationFormat?: unknown };
    const own = intl.DurationFormat;
    intl.DurationFormat = undefined;
    expect(spokenTime(65, 'en')).toBe('1:05');
    intl.DurationFormat = own;
    expect(spokenTime(65, 'not a locale')).toBe('1:05');
  });
});

describe('the line of a player', () => {
  const line = (): HTMLInputElement => named('Seek') as HTMLInputElement;
  const times = (): string[] => all('.soroe-time').map((el) => el.textContent);
  const drag = (value: string, type: 'input' | 'change'): void => {
    line().value = value;
    line().dispatchEvent(new Event(type, { bubbles: true }));
  };
  const press = (key: string): boolean =>
    line().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

  test('shows where it is and how long it is, and says both in words', () => {
    draw(ui.MediaSeek, { time: 65, duration: 200, onTimeChange: () => undefined });
    expect(times()).toEqual(['1:05', '3:20']);
    expect([line().min, line().max, line().value]).toEqual(['0', '200', '65']);
    expect(line().getAttribute('aria-valuetext')).toBe(
      '1 minute, 5 seconds of 3 minutes, 20 seconds',
    );
    expect(all('.soroe-time').every((el) => el.getAttribute('aria-hidden') === 'true')).toBe(true);
  });
  test('counts down what is left, or shows no times', () => {
    draw(ui.MediaSeek, {
      time: 65,
      duration: 200,
      times: 'remaining' as const,
      onTimeChange: () => undefined,
    });
    expect(times()).toEqual(['1:05', '-2:15']);
    draw(ui.MediaSeek, {
      time: 65,
      duration: 200,
      times: 'none' as const,
      onTimeChange: () => undefined,
    });
    expect(times()).toEqual([]);
  });
  test('an hour or more is written with its hours on both sides', () => {
    draw(ui.MediaSeek, { time: 65, duration: 3725, onTimeChange: () => undefined });
    expect(times()).toEqual(['0:01:05', '1:02:05']);
  });
  test('cannot be moved until the length is known, or when it is off', () => {
    [0, Number.NaN, Infinity].forEach((duration) => {
      draw(ui.MediaSeek, { time: 3, duration, onTimeChange: () => undefined });
      expect([line().disabled, line().hasAttribute('aria-valuetext'), ...times()]).toEqual([
        true,
        false,
        '-:--',
        '-:--',
      ]);
    });
    draw(ui.MediaSeek, { time: 3, duration: 9, disabled: true, onTimeChange: () => undefined });
    expect(line().disabled).toBe(true);
  });
  test('has the name the app gives it', () => {
    draw(ui.MediaSeek, { time: 0, duration: 9, label: 'Position', onTimeChange: () => undefined });
    expect(named('Position').localName).toBe('input');
  });
  test('draws how far it is loaded, only ahead of where it is', () => {
    draw(ui.MediaSeek, { time: 50, duration: 200, buffered: 120, onTimeChange: () => undefined });
    const [loaded] = all('.soroe-loaded');
    expect([loaded?.getAttribute('x'), loaded?.getAttribute('width')]).toEqual(['25', '35']);
    draw(ui.MediaSeek, { time: 50, duration: 200, buffered: 20, onTimeChange: () => undefined });
    expect(all('.soroe-loaded')).toEqual([]);
  });
  test('while it is dragged only the time moves, and the app hears where it is let go', async () => {
    const onTimeChange = mock<(time: number) => void>();
    draw(ui.MediaSeek, { time: 65, duration: 200, onTimeChange });
    await flush(60);
    drag('100', 'input');
    await flush(60);
    expect(times()).toEqual(['1:40', '3:20']);
    expect(onTimeChange).not.toHaveBeenCalled();
    // The sound goes on meanwhile, and does not take the line back
    draw(ui.MediaSeek, { time: 66, duration: 200, onTimeChange });
    await flush(60);
    expect(times()[0]).toBe('1:40');
    drag('120', 'change');
    await flush(60);
    expect(onTimeChange.mock.calls).toEqual([[120]]);
    expect(times()[0]).toBe('2:00');
    draw(ui.MediaSeek, { time: 121, duration: 200, onTimeChange });
    await flush(60);
    expect(times()[0]).toBe('2:01');
  });
  test('the app that is told is the one of the last draw', async () => {
    const [first, last] = [mock<(time: number) => void>(), mock<(time: number) => void>()];
    draw(ui.MediaSeek, { time: 0, duration: 200, onTimeChange: first });
    draw(ui.MediaSeek, { time: 0, duration: 200, onTimeChange: last });
    await flush(60);
    drag('10', 'change');
    expect([first.mock.calls, last.mock.calls]).toEqual([[], [[10]]]);
  });
  test('an arrow key moves it by its step, inside the length', () => {
    const onTimeChange = mock<(time: number) => void>();
    draw(ui.MediaSeek, { time: 8, duration: 200, onTimeChange });
    expect(['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown'].map(press)).toEqual([
      false,
      false,
      false,
      false,
    ]);
    expect(onTimeChange.mock.calls).toEqual([[13], [13], [3], [3]]);
    draw(ui.MediaSeek, { time: 8, duration: 200, step: 10, onTimeChange });
    press('ArrowLeft');
    expect(onTimeChange.mock.calls.at(-1)).toEqual([0]);
    draw(ui.MediaSeek, { time: 198, duration: 200, onTimeChange });
    press('ArrowRight');
    expect(onTimeChange.mock.calls.at(-1)).toEqual([200]);
  });
  test('other keys are left to the browser', () => {
    const onTimeChange = mock<(time: number) => void>();
    draw(ui.MediaSeek, { time: 8, duration: 200, onTimeChange });
    expect(['Home', 'End', 'a', 'Tab'].map(press)).toEqual([true, true, true, true]);
    expect(onTimeChange).not.toHaveBeenCalled();
  });
  test('where text runs from the right, the left arrow goes on', () => {
    const onTimeChange = mock<(time: number) => void>();
    draw(ui.MediaSeek, { time: 8, duration: 200, onTimeChange, style: { direction: 'rtl' } });
    press('ArrowLeft');
    press('ArrowRight');
    expect(onTimeChange.mock.calls).toEqual([[13], [3]]);
  });
});

describe('the volume of a player', () => {
  const line = (): HTMLInputElement => named('Volume') as HTMLInputElement;
  test('is a line from 0 to 100 that tells a volume from 0 to 1', () => {
    const onVolumeChange = mock<(volume: number) => void>();
    draw(ui.MediaVolume, { volume: 0.6, onVolumeChange });
    expect([line().value, line().getAttribute('aria-valuetext')]).toEqual(['60', '60%']);
    expect(all('button')).toEqual([]);
    line().value = '25';
    line().dispatchEvent(new Event('input', { bubbles: true }));
    expect(onVolumeChange.mock.calls).toEqual([[0.25]]);
  });
  test('muted, it is at 0 and its button is pressed', () => {
    const onMutedChange = mock<(muted: boolean) => void>();
    const props = { volume: 0.6, onVolumeChange: () => undefined, onMutedChange };
    draw(ui.MediaVolume, { ...props, muted: true });
    expect([line().value, named('Mute').getAttribute('aria-pressed')]).toEqual(['0', 'true']);
    named('Mute').click();
    draw(ui.MediaVolume, props);
    expect([line().value, named('Mute').getAttribute('aria-pressed')]).toEqual(['60', 'false']);
    named('Mute').click();
    expect(onMutedChange.mock.calls).toEqual([[false], [true]]);
  });
  test('a volume outside 0 to 1 is drawn at the nearest end', () => {
    draw(ui.MediaVolume, { volume: 3, onVolumeChange: () => undefined });
    expect(line().value).toBe('100');
    draw(ui.MediaVolume, { volume: -1, onVolumeChange: () => undefined });
    expect(line().value).toBe('0');
  });
  test('off, neither the line nor the button can be used', () => {
    draw(ui.MediaVolume, {
      volume: 0.5,
      disabled: true,
      onVolumeChange: () => undefined,
      onMutedChange: () => undefined,
    });
    expect([line().disabled, (named('Mute') as HTMLButtonElement).disabled]).toEqual([true, true]);
  });
  test('the words are those of the language', () => {
    draw(ui.UiProvider, {
      locale: 'ja',
      words: { ja: ui.ja },
      children: jsx(ui.MediaVolume, {
        volume: 0.5,
        onVolumeChange: () => undefined,
        onMutedChange: () => undefined,
      }),
    });
    expect([named('音量').localName, named('ミュート').localName]).toEqual(['input', 'button']);
  });
});
