/** A conversation by voice: the shape that moves with the voice, and the screen around it. */
import { afterEach, describe, expect, mock, test } from 'bun:test';

import { flush, setupDom } from '../../dom';
import { all, clear, draw, named, one } from '../../stage';

setupDom();
const ui = await import('../../../packages/ui/jsx/index');
const { en, ja, zhHans } = await import('../../../packages/ui/jsx/lib/words');

const realMatch = globalThis.matchMedia;
afterEach(() => {
  clear();
  globalThis.matchMedia = realMatch;
});

/** A system that was asked for less motion, or not, and can be asked again later. */
function motion(isReduced: boolean): { change: (next: boolean) => void; heard: () => number } {
  const query = Object.assign(new EventTarget(), { matches: isReduced });
  let listening = 0;
  const add = query.addEventListener.bind(query);
  const remove = query.removeEventListener.bind(query);
  query.addEventListener = (...args: Parameters<typeof add>) => {
    listening += 1;
    add(...args);
  };
  query.removeEventListener = (...args: Parameters<typeof remove>) => {
    listening -= 1;
    remove(...args);
  };
  globalThis.matchMedia = (() => query) as unknown as typeof matchMedia;
  return {
    change: (next) => {
      query.matches = next;
      query.dispatchEvent(new Event('change'));
    },
    heard: () => listening,
  };
}
const halo = (): HTMLElement => one('.soroe-halo');
const orb = (props: Parameters<typeof ui.VoiceOrb>[0]): void => draw(ui.VoiceOrb, props);

describe('the shape of a voice', () => {
  test('without a name it is decoration, and its class says the state', () => {
    orb({ state: 'thinking' });
    const shape = one('.soroe-orb');
    expect([
      shape.className,
      shape.getAttribute('aria-hidden'),
      shape.getAttribute('role'),
    ]).toEqual(['soroe-orb is-thinking', 'true', null]);
  });
  test('with a name it is a picture', () => {
    orb({ state: 'speaking', label: 'Soroe is speaking' });
    const shape = named('Soroe is speaking');
    expect([shape.getAttribute('role'), shape.getAttribute('aria-hidden')]).toEqual(['img', null]);
  });
  test('the ring grows with the voice, up to half as large again', async () => {
    const sizes: string[] = [];
    // oxlint-disable-next-line no-restricted-syntax -- 1 つずつ描いて読む
    for (const level of [0, 0.5, 1]) {
      orb({ state: 'listening', level });
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await flush(40);
      sizes.push(halo().style.transform);
      clear();
    }
    expect(sizes).toEqual(['scale(1)', 'scale(1.25)', 'scale(1.5)']);
  });
  test('a level that is no level counts as the nearest end', async () => {
    const sizes: string[] = [];
    // oxlint-disable-next-line no-restricted-syntax -- 1 つずつ描いて読む
    for (const level of [-2, 7, Number.NaN]) {
      orb({ state: 'listening', level });
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await flush(40);
      sizes.push(halo().style.transform);
      clear();
    }
    expect(sizes).toEqual(['scale(1)', 'scale(1.5)', 'scale(1)']);
  });
  test('for those who asked for less motion the ring gets stronger and keeps its size', async () => {
    const system = motion(true);
    orb({ state: 'listening', level: 0.5 });
    await flush(40);
    expect([halo().style.transform, halo().style.opacity]).toEqual(['', '0.65']);
    // The setting can change while the page is open
    system.change(false);
    await flush(40);
    expect([halo().style.transform, halo().style.opacity]).toEqual(['scale(1.25)', '']);
    expect(system.heard()).toBe(1);
    clear();
    await flush(40);
    expect(system.heard()).toBe(0);
  });
});

type Props = Parameters<typeof ui.VoiceCall>[0];
async function call(props: Partial<Props> = {}): Promise<void> {
  const whole: Props = { label: 'Conversation with Soroe', state: 'listening', ...props };
  draw(ui.VoiceCall, whole);
  await flush(40);
}
const status = (): string => one('[role="status"]').textContent;
const buttons = (): string[] => all('button').map((button) => button.textContent);

describe('the screen of a conversation by voice', () => {
  test('it is a named group, and the state is said as a status', async () => {
    await call({ className: 'mine' });
    const group = one('[role="group"]');
    expect([group.getAttribute('aria-label'), group.className]).toEqual([
      'Conversation with Soroe',
      'soroe-call mine',
    ]);
    expect(status()).toBe('Listening');
    // The shape is decoration here: the text says the state
    expect(one('.soroe-orb').getAttribute('aria-hidden')).toBe('true');
  });
  test('each state has its words, and idle has none', async () => {
    const said: string[] = [];
    // oxlint-disable-next-line no-restricted-syntax -- 1 つずつ描いて読む
    for (const state of ['idle', 'connecting', 'listening', 'thinking', 'speaking'] as const) {
      // oxlint-disable-next-line no-await-in-loop -- 同上
      await call({ state });
      said.push(status());
      clear();
    }
    expect(said).toEqual(['', 'Connecting', 'Listening', 'Thinking', 'Speaking']);
  });
  test('the app can give other words for the state', async () => {
    await call({ state: 'speaking', stateLabel: 'Soroe is speaking' });
    expect(status()).toBe('Soroe is speaking');
  });
  test('without calls there are no buttons', async () => {
    await call();
    expect(buttons()).toEqual([]);
  });
  test('idle shows only the button that starts', async () => {
    const onStart = mock(() => undefined);
    await call({ state: 'idle', onStart, onEnd: () => undefined, onMuteChange: () => undefined });
    expect(buttons()).toEqual(['Start talking']);
    all('button')[0]?.click();
    expect(onStart).toHaveBeenCalledTimes(1);
  });
  test('while it goes on there are mute, what the app adds, and end', async () => {
    const onEnd = mock(() => undefined);
    await call({ onStart: () => undefined, onEnd, onMuteChange: () => undefined, actions: 'more' });
    expect(buttons()).toEqual(['Mute', 'End']);
    expect(one('.soroe-buttons').textContent).toBe('MutemoreEnd');
    all('button')[1]?.click();
    expect(onEnd).toHaveBeenCalledTimes(1);
  });
  test('the buttons can have other words', async () => {
    await call({ state: 'idle', onStart: () => undefined, startLabel: 'Call Soroe' });
    expect(buttons()).toEqual(['Call Soroe']);
    clear();
    await call({ onEnd: () => undefined, endLabel: 'Hang up' });
    expect(buttons()).toEqual(['Hang up']);
  });
  test('mute is a button that stays pressed, and asks the app to change it', async () => {
    const onMuteChange = mock<(muted: boolean) => void>(() => undefined);
    await call({ onMuteChange });
    const mute = all('button')[0];
    expect(mute?.getAttribute('aria-pressed')).toBe('false');
    mute?.click();
    expect(onMuteChange.mock.calls).toEqual([[true]]);
    clear();
    await call({ onMuteChange, muted: true });
    expect(all('button')[0]?.getAttribute('aria-pressed')).toBe('true');
    all('button')[0]?.click();
    expect(onMuteChange.mock.calls).toEqual([[true], [false]]);
  });
  test('muted while listening it says so, and the ring stays still', async () => {
    await call({ muted: true, level: 1, stateLabel: 'Go ahead' });
    expect(status()).toBe('Muted');
    expect(halo().style.transform).toBe('scale(1)');
    clear();
    // The answer is still heard while the microphone is muted
    await call({ muted: true, level: 1, state: 'speaking' });
    expect(status()).toBe('Speaking');
    expect(halo().style.transform).toBe('scale(1.5)');
  });
  test('what is being said shows as text, and is not read out by itself', async () => {
    await call({ caption: 'Tomorrow is sunny.' });
    const caption = one('.soroe-caption');
    expect(caption.textContent).toBe('Tomorrow is sunny.');
    expect(caption.closest('[role="status"], [aria-live]')).toBeNull();
    clear();
    await call();
    expect(all('.soroe-caption')).toHaveLength(0);
  });
  test('what went wrong is an alert', async () => {
    await call({ state: 'idle', error: 'The microphone is not allowed.' });
    expect(one('[role="alert"]').textContent).toBe('The microphone is not allowed.');
    clear();
    await call();
    expect(all('[role="alert"]')).toHaveLength(0);
  });
  test('what was said so far goes below the buttons', async () => {
    await call({ onEnd: () => undefined, children: 'so far' });
    expect(one('[role="group"]').lastChild?.textContent).toBe('so far');
  });
});

test('a conversation by voice has its words in each language', () => {
  const said = (words: typeof en): string[] => [
    words.voiceStart,
    words.voiceEnd,
    words.voiceConnecting,
    words.voiceListening,
    words.voiceThinking,
    words.voiceSpeaking,
    words.voiceMuted,
    words.muteMic,
  ];
  expect(said(en)).toEqual([
    'Start talking',
    'End',
    'Connecting',
    'Listening',
    'Thinking',
    'Speaking',
    'Muted',
    'Mute',
  ]);
  expect(said(ja)).toEqual([
    '話し始める',
    '終了',
    '接続しています',
    '聞いています',
    '考えています',
    '話しています',
    'ミュート中',
    'ミュート',
  ]);
  expect(new Set(said(zhHans)).size).toBe(8);
});
