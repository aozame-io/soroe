/** The page around an iframe and the page inside it, calling each other. Both ends run in this one window. */
import { describe, expect, mock, test } from 'bun:test';

import { flush, ORIGIN, setupDom } from '../../dom';
import { code, failure, frameLike, kept, pair } from './frameEnds';

setupDom();
const { connectFrame, connectParent, FrameError, isFrameError } =
  await import('../../../packages/ui/jsx/lib/frameChannel');
const { frameOrigin } = await import('../../../packages/ui/jsx/lib/frameLink');
const { frameHeight, MAX_FRAME_HEIGHT } = await import('../../../packages/ui/jsx/lib/frameCalls');

type Inside = { double: (n: number) => number; slow: () => Promise<string>; boom: () => never };
type Around = { greet: (name: string) => string };

describe('the origin a frame will have', () => {
  test('is that of its address, of this page for HTML and an empty frame, and has no name in a sandbox', () => {
    const at = (attributes: Record<string, string>): string =>
      frameOrigin(frameLike(null, attributes));
    expect(at({ src: 'https://inside.example:8443/a/b?c' })).toBe('https://inside.example:8443');
    expect(at({ src: '/same' })).toBe(ORIGIN);
    expect(at({ srcdoc: '<p>Hi</p>' })).toBe(ORIGIN);
    expect(at({})).toBe(ORIGIN);
    expect(at({ src: 'about:blank' })).toBe(ORIGIN);
    expect(at({ src: 'https://inside.example/', sandbox: 'allow-scripts' })).toBe('null');
    expect(at({ src: 'https://inside.example/', sandbox: '' })).toBe('null');
    expect(
      at({ src: 'https://inside.example/', sandbox: 'allow-scripts  allow-same-origin' }),
    ).toBe('https://inside.example');
    expect(at({ src: 'http://[' })).toBe('null');
  });
});

describe('the height a page may ask for', () => {
  test('is a whole number of pixels, never more than the limit, and nothing for what is no height', () => {
    expect(frameHeight(120.2)).toBe(121);
    expect(frameHeight(0)).toBe(0);
    expect(frameHeight(1e9)).toBe(MAX_FRAME_HEIGHT);
    expect([frameHeight(-1), frameHeight(Number.NaN), frameHeight(Infinity)]).toEqual([
      undefined,
      undefined,
      undefined,
    ]);
    expect([frameHeight('120'), frameHeight(null), frameHeight(undefined)]).toEqual([
      undefined,
      undefined,
      undefined,
    ]);
  });
});

describe('the two ends together', () => {
  test('each calls the functions of the other and gets the results', async () => {
    const { frame } = pair();
    const link = kept(
      connectFrame<Inside, Around>(frame, { methods: { greet: (name) => `Hello, ${name}` } }),
    );
    const inside = kept(
      connectParent<Around, Inside>({
        origin: ORIGIN,
        height: false,
        methods: {
          double: (n) => n * 2,
          slow: async () => {
            await Bun.sleep(5);
            return 'late';
          },
          boom: () => {
            throw new Error('it broke');
          },
        },
      }),
    );
    await Promise.all([link.ready, inside.ready]);
    expect(await link.remote.double(21)).toBe(42);
    expect(await link.remote.slow()).toBe('late');
    expect(await inside.remote.greet('you')).toBe('Hello, you');
  });
  test('a function that throws gives its words, not its stack', async () => {
    const { frame } = pair();
    const link = kept(connectFrame<Inside>(frame));
    kept(
      connectParent({
        origin: ORIGIN,
        height: false,
        methods: {
          boom: () => {
            throw new Error('it broke');
          },
        },
      }),
    );
    const error = await failure(link.remote.boom());
    expect(error).toBeInstanceOf(FrameError);
    expect([error?.code, error?.message]).toEqual(['failed', 'it broke']);
    expect([isFrameError(error), isFrameError(new Error('it broke')), isFrameError('x')]).toEqual([
      true,
      false,
      false,
    ]);
  });
  test('only the listed functions can be called, by their own names', async () => {
    const { frame } = pair();
    type Names = 'real' | 'missing' | 'constructor' | 'hasOwnProperty';
    const link = kept(connectFrame<Record<Names, () => unknown>>(frame));
    kept(connectParent({ origin: ORIGIN, height: false, methods: { real: () => 1 } }));
    expect(await link.remote.real()).toBe(1);
    expect(await code(link.remote.missing())).toBe('unknown');
    expect(await code(link.remote.constructor())).toBe('unknown');
    expect(await code(link.remote.hasOwnProperty())).toBe('unknown');
  });
  test('what `accepts` refuses is not run', async () => {
    const { frame } = pair();
    const save = mock((text: string) => text.length);
    const link = kept(connectFrame<{ save: (text: unknown) => number }>(frame));
    kept(
      connectParent({
        origin: ORIGIN,
        height: false,
        methods: { save },
        accepts: (name, args) => name === 'save' && typeof args[0] === 'string',
      }),
    );
    expect(await link.remote.save('abc')).toBe(3);
    expect(await code(link.remote.save({ length: 1e9 }))).toBe('refused');
    expect(save).toHaveBeenCalledTimes(1);
  });
  test('a result that cannot be sent fails the call instead of leaving it open', async () => {
    const { frame } = pair();
    const link = kept(connectFrame<{ fn: () => unknown }>(frame));
    kept(connectParent({ origin: ORIGIN, height: false, methods: { fn: () => () => 1 } }));
    expect(await code(link.remote.fn())).toBe('failed');
  });
  test('a call made before the page inside is there waits for it', async () => {
    const { frame } = pair();
    const link = kept(connectFrame<Inside>(frame));
    const answer = link.remote.double(4);
    await flush(10);
    kept(
      connectParent({ origin: ORIGIN, height: false, methods: { double: (n: number) => n * 2 } }),
    );
    expect(await answer).toBe(8);
  });
  test('a call that gets no answer in time fails with `timeout`', async () => {
    const { frame } = pair();
    const link = kept(connectFrame<Inside>(frame, { timeout: 20 }));
    expect(await code(link.remote.double(1))).toBe('timeout');
    const never = mock(async () => {
      await Bun.sleep(200);
    });
    kept(connectParent({ origin: ORIGIN, height: false, methods: { slow: never } }));
    await link.ready;
    expect(await code(link.remote.slow())).toBe('timeout');
  });
  test('the page inside tells its height, and the page around hears a clean number', async () => {
    const { frame } = pair();
    const onHeight = mock<(height: number) => void>(() => undefined);
    const onConnect = mock<() => void>(() => undefined);
    const link = kept(connectFrame(frame, { onHeight, onConnect }));
    [document.documentElement, document.body].forEach((el) => {
      Object.defineProperty(el, 'getBoundingClientRect', {
        value: () => ({ height: 321.4, top: 0, bottom: 321.4 }),
        configurable: true,
      });
    });
    kept(connectParent({ origin: ORIGIN }));
    await link.ready;
    await flush(60);
    expect(onConnect).toHaveBeenCalledTimes(1);
    expect(onHeight.mock.calls[0]).toEqual([322]);
  });
  test('the remote is not taken for a promise', async () => {
    const { frame } = pair();
    const link = kept(connectFrame(frame));
    expect((link.remote as unknown as { then: unknown }).then).toBeUndefined();
    expect(await Promise.resolve(link.remote)).toBe(link.remote);
  });
});
