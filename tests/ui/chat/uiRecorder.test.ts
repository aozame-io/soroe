/** The part that records, with a stand-in for the microphone. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import type { Recording } from '../../../packages/ui/jsx/index';
import { flush, setupDom, waitFor } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';
import { standIn } from '../../standInMic';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');

const realCreate = URL.createObjectURL.bind(URL);
const realRevoke = URL.revokeObjectURL.bind(URL);
let revoked = mock<(url: string) => void>(() => undefined);
afterEach(() => {
  clear();
  URL.createObjectURL = realCreate;
  URL.revokeObjectURL = realRevoke;
});

type Props = Parameters<typeof ui.Recorder>[0];
type Told = ReturnType<typeof mock<(recording: Recording) => void>>;
async function recorder(props: Partial<Props> = {}): Promise<Told> {
  const onRecord: Told = mock(() => undefined);
  URL.createObjectURL = () => 'blob:recorded';
  revoked = mock(() => undefined);
  URL.revokeObjectURL = revoked;
  draw(ui.Recorder, { label: 'Voice message', onRecord, ...props });
  await flush(60);
  return onRecord;
}
async function press(target: HTMLElement): Promise<void> {
  target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  await flush(60);
}
const main = (): HTMLElement => one('[data-main]');
/** The focus is on the main button: it gets there in an effect, which a busy machine runs late. */
async function focused(): Promise<void> {
  await waitFor(() => document.activeElement === main(), 2000);
  expect(document.activeElement).toBe(main());
}
const said = (): string => one('[role="status"]').textContent;
const names = (): (string | null)[] =>
  all('button').map((button) => button.getAttribute('aria-label') ?? button.textContent);
const bars = (): HTMLElement[] => all('[role="img"] > span');

describe('the bars of a sound', () => {
  test('it is one picture with a name, and each bar is as high as its level', () => {
    draw(ui.Waveform, { label: 'Recorded, 0:12', levels: [0, 0.5, 1], bars: 3 });
    const picture = one('[role="img"]');
    expect([picture.getAttribute('aria-label'), picture.className]).toEqual([
      'Recorded, 0:12',
      'soroe-waveform',
    ]);
    // Silence still shows as a low bar
    expect(bars().map((bar) => bar.style.height)).toEqual(['6%', '50%', '100%']);
  });
  test('more levels than bars are put together', () => {
    draw(ui.Waveform, { label: 'Sound', levels: [0.1, 0.9, 0.2, 0.3], bars: 2 });
    expect(bars().map((bar) => bar.style.height)).toEqual(['90%', '30%']);
  });
  test('the bars up to what was played are marked', () => {
    draw(ui.Waveform, { label: 'Sound', levels: [0.5, 0.5, 0.5, 0.5], bars: 4, progress: 0.5 });
    expect(bars().map((bar) => bar.className)).toEqual([
      'soroe-bar is-played',
      'soroe-bar is-played',
      'soroe-bar',
      'soroe-bar',
    ]);
  });
  test('while it records the newest level is at the end, after empty bars', () => {
    draw(ui.Waveform, { label: 'Recording', levels: [0.5, 1], bars: 4, live: true });
    expect(bars().map((bar) => bar.style.height)).toEqual(['6%', '6%', '50%', '100%']);
    clear();
    draw(ui.Waveform, {
      label: 'Recording',
      levels: [0.1, 0.2, 0.3, 0.4, 0.5],
      bars: 2,
      live: true,
    });
    expect(bars().map((bar) => bar.style.height)).toEqual(['40%', '50%']);
  });
  test('without a count there are 48 bars', () => {
    draw(ui.Waveform, { label: 'Recording', levels: [], live: true });
    expect(bars()).toHaveLength(48);
  });
});

describe('the recorder', () => {
  test('at first it is a named group with one button, and nothing is said or asked', async () => {
    const mic = standIn();
    await recorder({ capture: mic.capture, className: 'mine' });
    const group = one('[role="group"]');
    expect([group.getAttribute('aria-label'), group.className]).toEqual([
      'Voice message',
      'soroe-recorder mine',
    ]);
    expect(names()).toEqual(['Record']);
    expect(said()).toBe('');
    expect(all('[role="alert"]')).toHaveLength(0);
    expect(mic.capture).not.toHaveBeenCalled();
  });
  test('the button can have other words', async () => {
    await recorder({ capture: standIn().capture, recordLabel: 'Leave a message' });
    expect(names()).toEqual(['Leave a message']);
  });
  test('pressing it records: a stop button, the level, the time and a way out', async () => {
    const mic = standIn();
    await recorder({ capture: mic.capture });
    await press(main());
    expect(mic.capture).toHaveBeenCalledTimes(1);
    expect(names()).toEqual(['Stop', 'Cancel']);
    expect(said()).toBe('Recording');
    expect(one('[role="img"]').getAttribute('aria-label')).toBe('Recording');
    await mic.level(0.5, 3.2);
    expect(one('.soroe-time').textContent).toBe('0:03');
    expect(bars().at(-1)?.style.height).toBe('50%');
    // The focus went from the button that was pressed to the one in its place
    await focused();
  });
  test('with a limit the time shows it, and it stops by itself there', async () => {
    const mic = standIn(5);
    const onRecord = await recorder({ capture: mic.capture, maxSeconds: 5 });
    await press(main());
    await mic.level(0.5, 4);
    expect(one('.soroe-time').textContent).toBe('0:04 / 0:05');
    expect(mic.ended).toEqual([]);
    await mic.level(0.5, 5);
    await flush(60);
    expect(mic.ended).toEqual(['stop']);
    expect(onRecord).toHaveBeenCalledTimes(1);
  });
  test('stopping hands the recording over, says how long it is, and offers to hear, redo or delete it', async () => {
    const mic = standIn();
    const onRecord = await recorder({ capture: mic.capture });
    await press(main());
    await press(named('Stop'));
    expect(onRecord.mock.calls).toEqual([[mic.recording]]);
    expect(names()).toEqual(['Play', 'Record again', 'Delete the recording']);
    expect(said()).toBe('Recorded, 0:12');
    expect(one('[role="img"]').getAttribute('aria-label')).toBe('Recorded, 0:12');
    expect(one('.soroe-time').textContent).toBe('0:12');
    expect(one('audio').getAttribute('src')).toBe('blob:recorded');
    await focused();
  });
  test('the microphone going away by itself ends it the same way', async () => {
    const mic = standIn();
    const onRecord = await recorder({ capture: mic.capture });
    await press(main());
    mic.asked[0]?.onEnd?.();
    await flush(60);
    expect(onRecord).toHaveBeenCalledTimes(1);
    expect(names()).toContain('Play');
  });
  test('cancelling throws it away: nothing is handed over, and the first button is back', async () => {
    const mic = standIn();
    const onRecord = await recorder({ capture: mic.capture });
    await press(main());
    await press(named('Cancel'));
    expect(mic.ended).toEqual(['cancel']);
    expect(onRecord).not.toHaveBeenCalled();
    expect(names()).toEqual(['Record']);
    expect(said()).toBe('');
    await focused();
  });
  test('the play button plays and pauses, and the bars follow what was played', async () => {
    const mic = standIn(10);
    await recorder({ capture: mic.capture });
    await press(main());
    await press(named('Stop'));
    const audio = one('audio') as HTMLAudioElement;
    let isPaused = true;
    const play = mock(() => {
      isPaused = false;
      return Promise.resolve();
    });
    const pause = mock(() => {
      isPaused = true;
    });
    Object.defineProperty(audio, 'paused', { get: () => isPaused });
    Object.defineProperty(audio, 'currentTime', { value: 5, writable: true });
    Object.assign(audio, { play, pause });
    const tell = async (name: string): Promise<void> => {
      audio.dispatchEvent(new Event(name));
      await flush();
    };
    await press(named('Play'));
    expect(play).toHaveBeenCalledTimes(1);
    await tell('play');
    expect(names()[0]).toBe('Pause');
    await tell('timeupdate');
    // Half of three bars, rounded
    expect(all('.is-played')).toHaveLength(2);
    await press(named('Pause'));
    expect(pause).toHaveBeenCalledTimes(1);
    await tell('pause');
    expect(names()[0]).toBe('Play');
    expect(all('.is-played')).toHaveLength(2);
    await tell('ended');
    expect(all('.is-played')).toHaveLength(0);
  });
  test('deleting tells the app, gives the address back and starts over', async () => {
    const mic = standIn();
    const onDiscard = mock(() => undefined);
    await recorder({ capture: mic.capture, onDiscard });
    await press(main());
    await press(named('Stop'));
    await press(named('Delete the recording'));
    expect(onDiscard).toHaveBeenCalledTimes(1);
    expect(revoked).toHaveBeenCalledWith('blob:recorded');
    expect(names()).toEqual(['Record']);
    expect(said()).toBe('');
    await focused();
  });
  test('recording again throws the old one away and records at once', async () => {
    const mic = standIn();
    const onDiscard = mock(() => undefined);
    await recorder({ capture: mic.capture, onDiscard });
    await press(main());
    await press(named('Stop'));
    await press(named('Record again'));
    expect(onDiscard).toHaveBeenCalledTimes(1);
    expect(mic.capture).toHaveBeenCalledTimes(2);
    expect(names()).toEqual(['Stop', 'Cancel']);
    await focused();
  });
});
