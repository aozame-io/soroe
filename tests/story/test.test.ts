import { afterAll, afterEach, beforeAll, describe, expect as bunExpect, test } from 'bun:test';

import { GlobalRegistrator } from '@happy-dom/global-registrator';

import { action } from '../../src/compile/frameworks/shared';
import { automock } from '../../src/story/mocking/runtime';
import { fn as legacyFn, mocked as legacyMocked } from '../../src/story/testing/fn';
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
} from '../../src/story/testing/instrument';
import {
  clearAllMocks,
  expect,
  fireEvent,
  fn,
  isMockFunction,
  mocked,
  resetAllMocks,
  resetMocks,
  restoreAllMocks,
  screen,
  spyOn,
  userEvent,
  waitFor,
  within,
} from '../../src/test';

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
    await instantInteraction('b', () => undefined);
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

  test('@soroe/soroe/test registers itself; no DOM means no canvas / userEvent', async () => {
    bunExpect(loadedTestApi()).toBeDefined();
    const api: unknown = loadedTestApi();
    bunExpect(api).toBe(await ensureTestApi());
    bunExpect(typeof document).toBe('undefined');
    const noElement: object = {};
    bunExpect(Object.keys(await playExtras(noElement as HTMLElement))).toEqual([]);
  });
});

describe('@soroe/soroe/test', () => {
  test('expect lists each matcher, also through not / resolves / rejects', async () => {
    const r = recorder();
    setInstrument(r.hook);
    await expect(1).toBe(1);
    await expect('a').not.toBe('b');
    await expect(Promise.resolve(2)).resolves.toBe(2);
    await expect(Promise.reject(new Error('no'))).rejects.toThrow('no');
    bunExpect(r.labels).toEqual([
      'expect(1).toBe(1)',
      'expect("a").not.toBe("b")',
      'expect({…}).resolves.toBe(2)',
      'expect({…}).rejects.toThrow("no")',
    ]);
  });

  test('getState / setState keep the assertion count, as in Vitest', async () => {
    expect.setState({ assertionCalls: 0 });
    await expect(1).toBe(1);
    bunExpect(expect.getState().assertionCalls).toBe(1);
  });

  test('a failing matcher throws, asymmetric matchers and extend work', async () => {
    bunExpect(() => expect(1).toBe(2)).toThrow();
    await expect({ a: 1, b: 2 }).toEqual(expect.objectContaining({ a: 1 }));
    expect.extend({
      toBeEven: (n: number) => ({ pass: n % 2 === 0, message: () => `${n} is odd` }),
    });
    bunExpect(() => expect([1]).toHaveLength(2)).toThrow();
  });

  test('fn / spyOn / mocked', async () => {
    const f = fn((n: number) => n * 2);
    bunExpect(f(2)).toBe(4);
    await expect(f).toHaveBeenCalledWith(2);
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
});

describe('spies are the same everywhere and reset between stories (as storybook/test)', () => {
  test('fn() calls of the last story are gone by default (restoreMocks)', async () => {
    // meta args { onSubmit: fn() }: story A submits, story B asserts not.toHaveBeenCalled()
    const onSubmit = fn();
    resetMocks({}, { onSubmit });
    onSubmit('a');
    await expect(onSubmit).toHaveBeenCalledOnce();
    resetMocks({}, { onSubmit });
    await expect(onSubmit).not.toHaveBeenCalled();
    bunExpect(onSubmit.getMockName()).toBe('onSubmit');
  });

  test('fn of soroe, framework mocks and automocks are Vitest spies', async () => {
    const legacy = legacyFn((n: number) => n + 1);
    legacy(1);
    await expect(legacy).toHaveBeenCalledWith(1);
    bunExpect(legacy.getMockName()).toBe('vi.fn()');

    const push = action<[href: string]>('router.push');
    push('/next');
    await expect(push).toHaveBeenCalledWith('/next');

    const mod = automock({ getUser: (): string => 'real' }, false, 'session');
    const { getUser } = mod;
    if (!isMockFunction(getUser)) throw new Error('not mocked');
    getUser();
    await expect(getUser).toHaveBeenCalled();
    await expect(mocked(legacyMocked(getUser))).toHaveBeenCalledOnce();

    resetMocks({});
    await expect(legacy).not.toHaveBeenCalled();
    await expect(push).not.toHaveBeenCalled();
    bunExpect(push.getMockName()).toBe('router.push');
  });

  test('clearAllMocks / resetAllMocks / restoreAllMocks go through every spy and keep names', () => {
    const named = fn(function greet(): string {
      return 'hi';
    });
    bunExpect(named.getMockName()).toBe('greet');
    named.mockReturnValue('mocked');
    named();
    clearAllMocks();
    bunExpect(named.mock.calls).toHaveLength(0);
    bunExpect(named()).toBe('mocked');
    resetAllMocks();
    bunExpect(named()).toBe('hi');
    bunExpect(named.getMockName()).toBe('greet');
    named.mockReturnValue('again');
    restoreAllMocks();
    bunExpect(named()).toBe('hi');
    bunExpect(named.getMockName()).toBe('greet');
  });
});

describe('@soroe/soroe/test in a DOM (happy-dom)', () => {
  beforeAll(() => GlobalRegistrator.register());
  afterAll(async () => GlobalRegistrator.unregister());

  test('Testing Library, fireEvent and userEvent are listed and work', async () => {
    const r = recorder();
    setInstrument(r.hook);
    document.body.innerHTML = '<label>Name <input id="name"></label><button>Go</button>';
    const clicks = fn();
    const button = document.querySelector('button');
    if (button === null) throw new Error('no button');
    button.addEventListener('click', () => {
      clicks();
    });
    const extras = await playExtras(document.body);
    const { canvas } = extras;
    await extras.userEvent.type(canvas.getByLabelText('Name'), 'hi');
    await expect(canvas.getByLabelText('Name')).toHaveValue('hi');
    await fireEvent.click(button);
    await fireEvent(button, new MouseEvent('click', { bubbles: true }));
    await userEvent.click(await within(document.body).findByRole('button'));
    // container: the default is read from a global window that other test files swap.
    await waitFor(
      async () => {
        await expect(clicks).toHaveBeenCalledTimes(3);
      },
      { container: document.body },
    );
    // screen is bound to whatever document existed when it was imported (differs per test order).
    bunExpect(typeof screen.findByText).toBe('function');
    bunExpect(r.labels).toEqual([
      'userEvent.type(<input#name>, "hi")',
      'expect(<input#name>).toHaveValue("hi")',
      'fireEvent.click(<button>)',
      'fireEvent(<button>, {…})',
      'findByRole("button")',
      'userEvent.click(<button>)',
      'waitFor(fn, {…})',
      'expect(vi.fn()).toHaveBeenCalledTimes(3)',
    ]);
    bunExpect(screen.debug).toBeDefined();
  });
});
