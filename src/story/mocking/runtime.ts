/**
 * Browser side of module mocking: builds the automocked exports and resets them before each story.
 * Imported by the generated wrapper modules (see `modules.ts`) and by the preview controller.
 */
import { fn, type Mock } from '../testing/spy';

const REGISTRY = Symbol.for('soroe.moduleMocks');

function registry(): Set<Mock> {
  const existing: unknown = Reflect.get(globalThis, REGISTRY);
  if (existing instanceof Set) {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- この Set に入れるのは下の automock だけ（中身は必ず Mock）
    return existing as Set<Mock>;
  }
  const created = new Set<Mock>();
  Reflect.set(globalThis, REGISTRY, created);
  return created;
}

function isClass(value: object): boolean {
  return /^class[\s{]/u.test(Function.prototype.toString.call(value));
}

/**
 * Replaces every exported function of `original` with a spy. With `spy: true` the spy calls the
 * real function (record + pass through); otherwise it returns `undefined` until a story sets
 * `mockReturnValue` / `mockImplementation`. Classes and values are kept as they are.
 */
export function automock(
  original: Record<string, unknown>,
  spy: boolean,
  label: string,
): Record<string, unknown> {
  const mocks = registry();
  return Object.fromEntries(
    Object.entries(original).map(([name, value]) => {
      if (typeof value !== 'function' || isClass(value)) return [name, value];
      const impl = (...args: unknown[]): unknown => Reflect.apply(value, undefined, args);
      const mock = fn(spy ? impl : undefined);
      mock.mockName(`${label}.${name}`);
      mocks.add(mock);
      return [name, mock];
    }),
  );
}

/** Back to the state right after `automock`: calls forgotten, story-specific implementations dropped. */
export function resetModuleMocks(): void {
  registry().forEach((mock) => {
    // Since Vitest 4 `mockReset()` forgets the name, which the Actions panel and errors show
    const name = mock.getMockName();
    mock.mockReset();
    mock.mockName(name);
  });
}
