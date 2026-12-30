/**
 * `next/headers` for the catalog, and `@soroe/soroe/nextjs/headers.mock` (Storybook's
 * `@storybook/nextjs-vite/headers.mock`): writable `headers()` and `cookies()` whose methods are
 * named spies, and a `draftMode` spy. Set them up in `beforeEach` and assert on them in `play`:
 *
 * ```ts
 * beforeEach() {
 *   cookies().set('username', 'Sol');
 *   headers().set('timezone', 'Central European Summer Time');
 * }
 * ```
 *
 * `set` / `delete` calls also show in the Actions panel. Both start empty again before every story (./preview.ts calls `resetHeaders`).
 */
import { fn } from '../../../../story/testing/spy';
import { reported } from '../../shared';

const spied = <T extends (...args: never[]) => unknown>(method: string, impl: T) =>
  fn(impl).mockName(`next/headers::${method}`);

/** Next.js's `HeadersAdapter` with spies on every method, as in Storybook. */
class HeadersAdapterMock extends Headers {
  override append = spied('headers().append', super.append.bind(this));
  override delete = reported(spied('headers().delete', super.delete.bind(this)));
  override get = spied('headers().get', super.get.bind(this));
  override has = spied('headers().has', super.has.bind(this));
  override set = reported(spied('headers().set', super.set.bind(this)));
  override forEach = spied('headers().forEach', super.forEach.bind(this));
  override entries = spied('headers().entries', super.entries.bind(this));
  override keys = spied('headers().keys', super.keys.bind(this));
  override values = spied('headers().values', super.values.bind(this));
}

export type RequestCookie = { name: string; value: string };

/** Like Next.js's `RequestCookies` (`@edge-runtime/cookies`): read from and written to the `cookie` header. */
class RequestCookies {
  readonly #headers: Headers;
  readonly #parsed = new Map<string, RequestCookie>();

  constructor(requestHeaders: Headers) {
    this.#headers = requestHeaders;
    (requestHeaders.get('cookie') ?? '').split(/;\s*/u).forEach((pair) => {
      const at = pair.indexOf('=');
      if (pair === '') return;
      const name = at === -1 ? pair : pair.slice(0, at);
      const value = at === -1 ? 'true' : decodeURIComponent(pair.slice(at + 1));
      this.#parsed.set(name, { name, value });
    });
  }

  get size(): number {
    return this.#parsed.size;
  }

  [Symbol.iterator](): IterableIterator<[string, RequestCookie]> {
    return this.#parsed[Symbol.iterator]();
  }

  get(...args: [name: string] | [RequestCookie]): RequestCookie | undefined {
    const name = typeof args[0] === 'string' ? args[0] : args[0].name;
    return this.#parsed.get(name);
  }

  getAll(...args: [name: string] | [RequestCookie] | []): RequestCookie[] {
    const all = [...this.#parsed.values()];
    if (args.length === 0) return all;
    const name = typeof args[0] === 'string' ? args[0] : args[0].name;
    return all.filter((c) => c.name === name);
  }

  has(name: string): boolean {
    return this.#parsed.has(name);
  }

  // oxlint-disable-next-line typescript/prefer-return-this-type -- this だと cookies() の Promise との交差型が返り、await 忘れに見える
  set(...args: [name: string, value: string] | [RequestCookie]): RequestCookies {
    const [name, value] = args.length === 1 ? [args[0].name, args[0].value] : args;
    this.#parsed.set(name, { name, value });
    this.#write();
    return this;
  }

  delete(names: string | string[]): boolean | boolean[] {
    const result = (Array.isArray(names) ? names : [names]).map((n) => this.#parsed.delete(n));
    this.#write();
    return Array.isArray(names) ? result : (result[0] ?? false);
  }

  // oxlint-disable-next-line typescript/prefer-return-this-type -- this だと cookies() の Promise との交差型が返り、await 忘れに見える
  clear(): RequestCookies {
    this.delete([...this.#parsed.keys()]);
    return this;
  }

  toString(): string {
    return [...this.#parsed.values()]
      .map((c) => `${c.name}=${encodeURIComponent(c.value)}`)
      .join('; ');
  }

  #write(): void {
    this.#headers.set('cookie', this.toString());
  }
}

/** `RequestCookies` with spies on the methods, as in Storybook. */
class RequestCookiesMock extends RequestCookies {
  override get = spied('cookies().get', super.get.bind(this));
  override getAll = spied('cookies().getAll', super.getAll.bind(this));
  override has = spied('cookies().has', super.has.bind(this));
  override set = reported(
    spied(
      'cookies().set',
      (...args: [name: string, value: string] | [RequestCookie]): RequestCookies =>
        super.set(...args),
    ),
  );
  override delete = reported(spied('cookies().delete', super.delete.bind(this)));
}

const store: { headers: HeadersAdapterMock; cookies: RequestCookiesMock | undefined } = {
  headers: new HeadersAdapterMock(),
  cookies: undefined,
};

/**
 * Like Next.js 15's `cookies()` and `headers()`: a Promise of `value` (`await cookies()`) that also
 * has its methods (`cookies().set(...)`, as Storybook's mocks are used). Own properties (the spies)
 * are returned as they are, so `cookies().get` is always the same spy.
 */
function syncAndAsync<T extends object>(value: T): T & Promise<T> {
  const promise = Promise.resolve(value);
  const handler: ProxyHandler<Promise<T>> = {
    get(target, key) {
      const fromPromise = key === 'then' || key === 'catch' || key === 'finally';
      const owner: object = fromPromise ? target : value;
      const prop: unknown = Reflect.get(owner, key, owner);
      if (typeof prop !== 'function' || (!fromPromise && Object.hasOwn(value, key))) return prop;
      return (...args: unknown[]): unknown => Reflect.apply(prop, owner, args);
    },
  };
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Proxy が Promise と value の両方の形を出す
  return new Proxy(promise, handler) as T & Promise<T>;
}

/** The request headers of the story (writable here, read-only in Next.js). */
export function headers(): HeadersAdapterMock & Promise<HeadersAdapterMock> {
  return syncAndAsync(store.headers);
}

export const cookies = spied('cookies()', (): RequestCookiesMock & Promise<RequestCookiesMock> => {
  store.cookies ??= new RequestCookiesMock(store.headers);
  return syncAndAsync(store.cookies);
});

export type DraftMode = { isEnabled: boolean; enable: () => void; disable: () => void };

export const draftMode = fn((): DraftMode => ({
  isEnabled: false,
  enable: () => undefined,
  disable: () => undefined,
})).mockName('draftMode');

/** Empty headers and cookies for the next story. Used internally. */
export function resetHeaders(): void {
  store.headers = new HeadersAdapterMock();
  store.cookies = undefined;
}
