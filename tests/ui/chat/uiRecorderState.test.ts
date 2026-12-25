/** The part that records when the microphone gives nothing, and recording as state. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import type { Capture, Recording } from '../../../packages/ui/jsx/index';
import { flush, setupDom } from '../../dom';
import { range } from '../../range';
import { all, clear, draw, one } from '../../stage';
import { standIn } from '../../standInMic';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');

const realCreate = URL.createObjectURL.bind(URL);
const realRevoke = URL.revokeObjectURL.bind(URL);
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
  URL.revokeObjectURL = mock(() => undefined);
  draw(ui.Recorder, { label: 'Voice message', onRecord, ...props });
  await flush(60);
  return onRecord;
}
async function press(target: HTMLElement): Promise<void> {
  target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  await flush(60);
}
const main = (): HTMLElement => one('[data-main]');
const names = (): (string | null)[] =>
  all('button').map((button) => button.getAttribute('aria-label') ?? button.textContent);

describe('a microphone that gives nothing', () => {
  const refused = (name: string) => (): Promise<Capture> =>
    Promise.reject(Object.assign(new Error(name), { name }));
  test('the reason and what to do next are shown as an alert, and the app is told', async () => {
    const onError = mock<(error: string) => void>(() => undefined);
    await recorder({ capture: refused('NotAllowedError'), onError });
    await press(main());
    expect(one('[role="alert"]').textContent).toBe(
      'The microphone is not allowed. Allow it for this site in the settings of the browser, then try again.',
    );
    expect(onError.mock.calls).toEqual([['denied']]);
    expect(names()).toEqual(['Record']);
  });
  test('each reason has its words', async () => {
    const shown: string[] = [];
    // oxlint-disable-next-line no-restricted-syntax -- 1 つずつ描いて読む
    for (const name of ['NotFoundError', 'NotReadableError', 'Other']) {
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await recorder({ capture: refused(name) });
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await press(main());
      shown.push(one('[role="alert"]').textContent);
      clear();
    }
    expect(shown).toEqual([
      'No microphone was found. Connect one, then try again.',
      'The microphone could not be used. Close other apps that use it, then try again.',
      'The recording could not start. Try again.',
    ]);
  });
  test('the app can give its own words for a reason', async () => {
    await recorder({
      capture: refused('NotAllowedError'),
      errors: { denied: 'Allow the microphone in Settings.' },
    });
    await press(main());
    expect(one('[role="alert"]').textContent).toBe('Allow the microphone in Settings.');
  });
  test('a browser that cannot record says so without asking', async () => {
    await recorder();
    await press(main());
    expect(one('[role="alert"]').textContent).toBe(
      'This browser cannot record here. Open the page over https, in a newer browser.',
    );
  });
  test('the alert goes when the next try works', async () => {
    const mic = standIn();
    let isRefused = true;
    await recorder({
      capture: (options) => (isRefused ? refused('NotAllowedError')() : mic.capture(options)),
    });
    await press(main());
    expect(all('[role="alert"]')).toHaveLength(1);
    isRefused = false;
    await press(main());
    expect(all('[role="alert"]')).toHaveLength(0);
    expect(names()).toEqual(['Stop', 'Cancel']);
  });
});

describe('recording as state, for an app that draws its own', () => {
  type State = ReturnType<typeof ui.useRecorder>;
  function own(options: Parameters<typeof ui.useRecorder>[0]): { now: () => State } {
    let state: State | undefined;
    draw(function Own() {
      state = ui.useRecorder(options);
      return null;
    }, {});
    return {
      now: () => {
        if (state === undefined) throw new Error('not drawn');
        return state;
      },
    };
  }
  test('it goes from idle through asking to recording, and hands the sound over as it starts', async () => {
    const mic = standIn();
    let give: (capture: Capture) => void = () => undefined;
    const onStream = mock<(stream: MediaStream) => void>(() => undefined);
    const { now } = own({
      capture: async (options) => {
        const made = await mic.capture(options);
        return new Promise<Capture>((resolve) => {
          give = () => resolve(made);
        });
      },
      onStream,
    });
    expect([now().state, now().seconds, now().levels, now().error]).toEqual([
      'idle',
      0,
      [],
      undefined,
    ]);
    now().start();
    await flush(40);
    expect(now().state).toBe('asking');
    // A second press while the browser asks does not ask twice
    now().start();
    await flush(40);
    expect(mic.capture).toHaveBeenCalledTimes(1);
    give({} as Capture);
    await flush(40);
    expect(now().state).toBe('recording');
    expect(onStream.mock.calls).toEqual([[mic.stream]]);
    now().start();
    expect(mic.capture).toHaveBeenCalledTimes(1);
  });
  test('it keeps the last 200 levels', async () => {
    const mic = standIn();
    const { now } = own({ capture: mic.capture });
    now().start();
    await flush(40);
    range(0, 205).forEach((at) => {
      mic.asked[0]?.onLevel?.(at / 1000, at / 20);
    });
    await flush(40);
    expect(now().levels).toHaveLength(200);
    expect([now().levels[0], now().levels.at(-1), now().seconds]).toEqual([0.005, 0.204, 10.2]);
  });
  test('cancelled while the browser asks: the microphone is given back when it comes', async () => {
    const mic = standIn();
    let give: () => void = () => undefined;
    const { now } = own({
      capture: async (options) => {
        const made = await mic.capture(options);
        return new Promise<Capture>((resolve) => {
          give = () => resolve(made);
        });
      },
    });
    now().start();
    await flush(40);
    now().cancel();
    give();
    await flush(40);
    expect(mic.ended).toEqual(['cancel']);
    expect(now().state).toBe('idle');
    // A level that still comes is dropped
    mic.asked[0]?.onLevel?.(1, 1);
    await flush(40);
    expect(now().levels).toEqual([]);
  });
  test('a refusal that comes after a cancel is not shown', async () => {
    let refuse: () => void = () => undefined;
    const { now } = own({
      capture: () =>
        new Promise<Capture>((_resolve, reject) => {
          refuse = () => reject(Object.assign(new Error('no'), { name: 'NotAllowedError' }));
        }),
    });
    now().start();
    await flush(40);
    now().cancel();
    refuse();
    await flush(40);
    expect(now().error).toBeUndefined();
  });
  test('stop and cancel with nothing going do nothing', async () => {
    const { now } = own({});
    now().stop();
    now().cancel();
    await flush(40);
    expect(now().state).toBe('idle');
  });
  test('leaving the page while it records gives the microphone back', async () => {
    const mic = standIn();
    const { now } = own({ capture: mic.capture });
    now().start();
    await flush(40);
    clear();
    await flush(40);
    expect(mic.ended).toEqual(['cancel']);
  });
});
