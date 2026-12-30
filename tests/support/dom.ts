/**
 * A browser-like global environment (happy-dom) for testing the client code (manager UI, preview
 * runtime, renderers) with `bun test`. Only the test files that call `setupDom()` get it, and it is
 * removed again after the file, so the server-side tests keep Bun's own `fetch`, `Response` etc.
 *
 * Modules that touch `document` when they are imported (the manager's `ui.ts`, `state.ts`, `main.ts`)
 * must be imported with `await import()` inside a test or `beforeAll`, after `setupDom()` has run.
 */
import { afterAll, beforeAll } from 'bun:test';

import { GlobalRegistrator } from '@happy-dom/global-registrator';

/** happy-dom's browser settings (`register()` takes them; happy-dom itself comes with the registrator). */
type BrowserSettings = NonNullable<
  NonNullable<Parameters<typeof GlobalRegistrator.register>[0]>['settings']
>;

export const ORIGIN = 'http://localhost:6006';

export function setupDom(body = '', settings: BrowserSettings = {}): void {
  beforeAll(() => {
    GlobalRegistrator.register({
      url: `${ORIGIN}/`,
      width: 1024,
      height: 768,
      // iframes never load a page here; the tests stand in for the other window themselves.
      settings: { navigator: { userAgent: 'happy-dom' }, ...settings },
    });
    // happy-dom loads no fonts
    Object.defineProperty(document, 'fonts', { value: new EventTarget(), configurable: true });
    document.body.innerHTML = body;
  });
  afterAll(async () => {
    // Preact starts no new round of effects while one is waiting. An effect of the last test that
    // went with the window would keep the effects of every later file from running
    await flush(60);
    await GlobalRegistrator.unregister();
  });
}

/** Waits for queued microtasks, timers and animation frames (happy-dom runs rAF on a timer). */
export async function flush(ms = 20): Promise<void> {
  // What was asked for just before is drawn first, and the wait counts from there: on a slow
  // machine drawing takes longer than the wait, and its effects would come after it
  await Bun.sleep(0);
  await Bun.sleep(ms);
  // On a slow machine many timers are due at once, and those that they start come after this one:
  // the effects of Preact are the second of two
  await Bun.sleep(1);
  await Bun.sleep(1);
}

/** The URL a `fetch` stand-in was called with. */
export function urlOf(input: string | URL | Request): string {
  if (typeof input === 'string') return input;
  return input instanceof URL ? input.href : input.url;
}

/** A `fetch` that answers every request with `body` as JSON. */
export function jsonFetch(body: unknown): typeof fetch {
  const fn = async (): Promise<Response> => Response.json(body);
  return Object.assign(fn, { preconnect: () => undefined });
}

/** A stand-in for another window (the iframe's or the parent's) that records what is posted to it. */
export function fakeWindow(): { win: Window; posted: unknown[]; reloads: number } {
  const out = { posted: [] as unknown[], reloads: 0, win: undefined as unknown as Window };
  out.win = {
    postMessage: (msg: unknown) => {
      out.posted.push(msg);
    },
    location: {
      reload: () => {
        out.reloads += 1;
      },
    },
  } as unknown as Window;
  return out;
}

/** Delivers a channel message to this window as if `source` had posted it. */
export function deliver(data: Record<string, unknown>, source: unknown = null): void {
  const ev = new MessageEvent('message', {
    data: { soroe: true, ...data },
    origin: ORIGIN,
    source: source as MessageEventSource | null,
  });
  globalThis.dispatchEvent(ev);
}

/** Polls until `ready()` holds (for work whose duration depends on lazy imports), at most `ms`. */
export async function waitFor(ready: () => boolean, ms = 5000): Promise<void> {
  const end = performance.now() + ms;
  // oxlint-disable-next-line no-restricted-syntax -- ポーリングなので順番に待つ
  while (!ready()) {
    if (performance.now() > end) throw new Error('waitFor: timed out');
    // oxlint-disable-next-line no-await-in-loop -- 同上
    await Bun.sleep(10);
  }
}

/** A toolbar button that opens a list of values (`toolSelect`), by its label. */
export function toolSelectOf(label: string, root: ParentNode = document): HTMLButtonElement {
  const found = [...root.querySelectorAll('button')].find((b) => b.dataset['tool'] === label);
  if (found === undefined) throw new Error(`no tool select ${label}`);
  return found;
}

/** Opens the list of `button` and returns its options. */
export function openList(button: HTMLElement): HTMLElement[] {
  document.body.append(...(button.isConnected ? [] : [button]));
  button.click();
  return [
    ...document.querySelectorAll<HTMLElement>('.soroe-toolSelect-select-list [role="option"]'),
  ];
}

/** Opens the list of `button` and chooses `value`. */
export function pick(button: HTMLElement, value: string): void {
  const option = openList(button).find((o) => o.dataset['value'] === value);
  if (option === undefined) throw new Error(`no option ${value}`);
  option.click();
}

/** A pointer event on an element, at a place of the page. `btn` is the mouse button. */
export const pointer = (el: HTMLElement, kind: string, x: number, y: number, btn = 0): void => {
  el.dispatchEvent(
    new PointerEvent(kind, {
      pointerId: 1,
      clientX: x,
      clientY: y,
      button: btn,
      bubbles: true,
      cancelable: true,
    }),
  );
};
