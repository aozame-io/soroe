/**
 * What the preview page does where the browser closes storage to it: in an iframe whose `sandbox` lacks
 * `allow-same-origin`, or with all cookies blocked. There, only reading `localStorage` throws, and a
 * component or a library (MSW does, when it is loaded) that never expected it would take the story down.
 */

/**
 * Puts something in the place of what throws, and leaves a page that has its storage as it is.
 *
 * - `localStorage` and `sessionStorage` keep what they are given until the page goes away. The console
 *   says so when the first thing is saved, because it will not be there next time.
 * - `document.cookie` is empty and takes nothing, as a browser answers where cookies are off.
 * - `navigator.serviceWorker` is taken away: code that asks `'serviceWorker' in navigator` first goes
 *   another way then. MSW answers `fetch` and `XMLHttpRequest` inside of the page.
 *
 * This function is written into `iframe.html` as text, to run before every other script of the page:
 * **it can use nothing from outside of itself.**
 */
export function openClosedPage(): void {
  // oxlint-disable-next-line unicorn/consistent-function-scoping -- the text of this function has to hold it
  const isClosed = (read: () => unknown): boolean => {
    try {
      read();
      return false;
    } catch {
      return true;
    }
  };
  // Firefox has it in such a frame, and refuses only what is asked of it
  if (globalThis.origin === 'null' || isClosed(() => navigator.serviceWorker))
    Reflect.deleteProperty(Navigator.prototype, 'serviceWorker');
  if (isClosed(() => document.cookie))
    Object.defineProperty(document, 'cookie', {
      configurable: true,
      enumerable: true,
      get: () => '',
      set: () => undefined,
    });
  if (!isClosed(() => globalThis.localStorage)) return;

  let isTold = false;
  const { prototype } = Storage;
  const save = (storage: object, key: unknown, value: unknown): boolean => {
    if (!isTold)
      console.warn(
        'The browser gives this page no storage (a sandboxed frame, or cookies are blocked): localStorage and sessionStorage are kept only until the page is closed or loaded again.',
      );
    isTold = true;
    return Reflect.defineProperty(storage, String(key), {
      configurable: true,
      enumerable: true,
      writable: true,
      value: String(value),
    });
  };
  // On the prototype, where they are: tests put their spies there
  Object.defineProperties(prototype, {
    length: {
      configurable: true,
      enumerable: true,
      get(this: object) {
        return Object.keys(this).length;
      },
    },
    ...Object.fromEntries(
      Object.entries({
        getItem(this: object, key: unknown): unknown {
          return Reflect.getOwnPropertyDescriptor(this, String(key))?.value ?? null;
        },
        setItem(this: object, key: unknown, value: unknown): void {
          save(this, key, value);
        },
        removeItem(this: object, key: unknown): void {
          Reflect.deleteProperty(this, String(key));
        },
        clear(this: object): void {
          Object.keys(this).forEach((key) => {
            Reflect.deleteProperty(this, key);
          });
        },
        key(this: object, index: number): string | null {
          return Object.keys(this)[index] ?? null;
        },
      }).map(([name, value]) => [
        name,
        { configurable: true, enumerable: true, writable: true, value },
      ]),
    ),
  });
  ['localStorage', 'sessionStorage'].forEach((name) => {
    // `localStorage.theme = 'dark'` is `setItem` too, and a key called `key` does not hide the method
    const value: unknown = new Proxy(Object.create(prototype), {
      get: (kept: object, key, self): unknown =>
        Reflect.get(key in prototype ? prototype : kept, key, self),
      set: (kept: object, key, item) => save(kept, key, item),
    });
    Object.defineProperty(globalThis, name, { configurable: true, enumerable: true, value });
  });
}
