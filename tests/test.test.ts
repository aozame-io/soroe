import { afterEach, describe, expect as bunExpect, test } from 'bun:test';

import {
  callLabel,
  describeValue,
  ensureTestApi,
  instantInteraction,
  interaction,
  type Instrument,
  loadedTestApi,
  playExtras,
  setInstrument,
} from '../src/instrument';
import {
  expect,
  fireEvent,
  fn,
  isMockFunction,
  mocked,
  resetMocks,
  screen,
  spyOn,
  userEvent,
  waitFor,
  within,
} from '../src/test';

/** Records what a play function would show in the Interactions panel. */
function recorder(): { labels: string[]; hook: Instrument } {
  const labels: string[] = [];
  return {
    labels,
    hook: {
      run: async (label, f) => {
        labels.push(label);
        return f();
      },
      instant: (label, f) => {
        labels.push(label);
        return f();
      },
    },
  };
}

/** bun test has no DOM: a stand-in that Testing Library rejects. */
function notAnElement(): HTMLElement {
  const stub: object = {};
  return stub as HTMLElement;
}

afterEach(() => setInstrument(undefined));

describe('instrument', () => {
  test('without a hook the function just runs', async () => {
    bunExpect(await interaction('x', () => Promise.resolve(1))).toBe(1);
    bunExpect(instantInteraction('x', () => 2)).toBe(2);
  });

  test('with a hook every call is listed', async () => {
    const r = recorder();
    bunExpect(setInstrument(r.hook)).toBeUndefined();
    await interaction('a', () => Promise.resolve());
    instantInteraction('b', () => undefined);
    bunExpect(r.labels).toEqual(['a', 'b']);
    bunExpect(setInstrument(undefined)).toBe(r.hook);
  });

  test('values are shortened like the Interactions panel shows them', () => {
    const named = fn();
    named.mockName('onClick');
    bunExpect(
      callLabel('f', [
        'x'.repeat(50),
        5,
        null,
        [1],
        { a: 1 },
        /re/u,
        named,
        function plain() {},
        () => {},
      ]),
    ).toBe(`f("${'x'.repeat(40)}…", 5, null, […], {…}, /re/u, onClick, plain, fn)`);
    bunExpect(describeValue(undefined)).toBe('undefined');
  });

  test('web-catalog/test registers itself; no DOM means no canvas / userEvent', async () => {
    bunExpect(loadedTestApi()).toBeDefined();
    const api: unknown = loadedTestApi();
    bunExpect(api).toBe(await ensureTestApi());
    bunExpect(Object.keys(await playExtras(notAnElement()))).toEqual([]);
  });
});

describe('web-catalog/test', () => {
  test('expect lists each matcher, also through not / resolves / rejects', async () => {
    const r = recorder();
    setInstrument(r.hook);
    expect(1).toBe(1);
    expect('a').not.toBe('b');
    await expect(Promise.resolve(2)).resolves.toBe(2);
    await expect(Promise.reject(new Error('no'))).rejects.toThrow('no');
    bunExpect(r.labels).toEqual([
      'expect(1).toBe(1)',
      'expect("a").not.toBe("b")',
      'expect({…}).resolves.toBe(2)',
      'expect({…}).rejects.toThrow("no")',
    ]);
  });

  test('a failing matcher throws, asymmetric matchers and extend work', () => {
    bunExpect(() => expect(1).toBe(2)).toThrow();
    expect({ a: 1, b: 2 }).toEqual(expect.objectContaining({ a: 1 }));
    expect.extend({
      toBeEven: (n: number) => ({ pass: n % 2 === 0, message: () => `${n} is odd` }),
    });
    bunExpect(() => expect([1]).toHaveLength(2)).toThrow();
  });

  test('fn / spyOn / mocked', () => {
    const f = fn((n: number) => n * 2);
    bunExpect(f(2)).toBe(4);
    expect(f).toHaveBeenCalledWith(2);
    bunExpect(isMockFunction(fn())).toBe(true);
    const obj = { hi: (): string => 'hi' };
    const spy = spyOn(obj, 'hi').mockReturnValue('mocked');
    bunExpect(obj.hi()).toBe('mocked');
    mocked(spy).mockRestore();
    bunExpect(obj.hi()).toBe('hi');
  });

  test('resetMocks follows parameters.test and names arg spies', () => {
    const onClick = fn(() => 1);
    onClick();
    resetMocks({ test: { clearMocks: true } }, { onClick, label: 'x' });
    bunExpect(onClick.mock.calls).toHaveLength(0);
    bunExpect(onClick()).toBe(1);
    bunExpect(onClick.getMockName()).toBe('onClick');

    // Vitest's reset goes back to the implementation given to fn(), not to undefined.
    onClick.mockReturnValue(5);
    resetMocks({ test: { mockReset: true } });
    bunExpect(onClick.mock.calls).toHaveLength(0);
    bunExpect(onClick()).toBe(1);

    const obj = { hi: (): string => 'hi' };
    spyOn(obj, 'hi').mockReturnValue('mocked');
    resetMocks({ test: { restoreMocks: false } });
    bunExpect(obj.hi()).toBe('mocked');
    resetMocks({});
    bunExpect(obj.hi()).toBe('hi');
  });

  test('Testing Library and userEvent calls are listed (no DOM here, so they fail)', async () => {
    const r = recorder();
    setInstrument(r.hook);
    const seen: string[] = [];
    const target = notAnElement();
    Object.assign(target, { dispatchEvent: (e: Event) => seen.push(e.type) > 0 });
    bunExpect(fireEvent(target, new Event('ping'))).toBe(true);
    bunExpect(seen).toEqual(['ping']);
    await bunExpect(waitFor(() => undefined)).rejects.toThrow();
    await bunExpect(screen.findByText('x')).rejects.toThrow();
    bunExpect(typeof screen.getByText).toBe('function');
    bunExpect(screen.debug).toBeDefined();
    const canvas = within(notAnElement());
    await bunExpect(canvas.findByRole('button')).rejects.toThrow();
    bunExpect(() => fireEvent.click(notAnElement())).toThrow();
    await bunExpect(userEvent.click(notAnElement())).rejects.toThrow();
    bunExpect(r.labels).toEqual([
      'fireEvent({…}, {…})',
      'waitFor(fn)',
      'findByText("x")',
      'findByRole("button")',
      'fireEvent.click({…})',
      'userEvent.click({…})',
    ]);
  });
});
