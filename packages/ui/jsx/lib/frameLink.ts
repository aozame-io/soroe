/** The page around an iframe: its end of the link to the page inside. How the two meet is in frameCalls.ts. */
import {
  callsOver,
  FrameError,
  frameHeight,
  isRecord,
  MARK,
  promised,
  VERSION,
  type FrameCalls,
  type FrameMethods,
  type FrameRemote,
} from './frameCalls';
import { codeOf, INJECT, putStyle, runIn, type FrameInjection } from './frameInject';
import { documentIn } from './frameParts';

/**
 * The origin the page in an iframe will have, from its attributes. `null` (the word) for a sandbox
 * without `allow-same-origin`, where the browser gives the page an origin of its own that has no name.
 */
export function frameOrigin(frame: HTMLIFrameElement): string {
  const sandbox = frame.getAttribute('sandbox');
  if (sandbox !== null && !sandbox.split(/\s+/u).includes('allow-same-origin')) return 'null';
  const src = frame.getAttribute('src');
  // `srcdoc` and an empty frame are pages of the page around them
  if (frame.hasAttribute('srcdoc') || src === null || src === '' || src.startsWith('about:'))
    return location.origin;
  try {
    return new URL(src, location.href).origin;
  } catch {
    return 'null';
  }
}

export type FrameLinkOptions<Own extends FrameMethods = FrameMethods> = FrameCalls<Own> & {
  /**
   * The origin of the page inside: `https://widgets.example`. Left out, it is the origin of the
   * iframe's `src` (for a sandbox without `allow-same-origin`, the origin without a name). Give it when
   * the address forwards to another origin. `*` takes any page that gets into the frame: never for
   * something secret.
   */
  origin?: string;
};

/** What the component around the iframe wants to hear. */
export type FrameLinkEvents = {
  /** The page inside has grown or shrunk: its height in pixels. */
  onHeight?: (height: number) => void;
  /** A page inside has connected: the first one, and each one after a reload. */
  onConnect?: () => void;
};

/** The page around: its end of the link to the page in an iframe. */
export type FrameLink<Theirs extends FrameMethods = FrameMethods> = {
  /** The functions of the page inside. A call made before it has connected waits for it. */
  readonly remote: FrameRemote<Theirs>;
  /** Done when the first page inside has connected. Fails only with `close`. */
  readonly ready: Promise<void>;
  /**
   * Which iframe to listen to, or none (`null`: calls that were sent fail with `closed`, later ones wait
   * for the next iframe). The `Frame` component does it for its `link`.
   */
  attach: (frame: HTMLIFrameElement | null, events?: FrameLinkEvents) => void;
  /**
   * Runs a function in the page inside and gives what it returns: `await link.run((id: string) => document.getElementById(id)?.textContent, 'total')`.
   * The function goes as its source: it sees only its arguments (JSON), and `document` is the page
   * inside. It works for a page the app can read, and for a page that takes scripts
   * (`connectParent({ takes: ['scripts'] })`); any other page fails the call with `unknown`.
   */
  run: <Args extends readonly unknown[], Result>(
    run: (...args: Args) => Result,
    ...args: Args
  ) => Promise<Awaited<Result>>;
  /**
   * What the page inside is to have: CSS, the theme, scripts. Put in now, and again into each page
   * that comes into the frame. The `Frame` component does it for its `css`, `theme` and `scripts`.
   */
  inject: (wanted: FrameInjection) => void;
  /** Stops for good. Calls that wait fail with `closed`, and so does every later one. */
  close: () => void;
};

/**
 * The page in an iframe, where the page around may read it and it is the page that was asked for: an
 * iframe has an empty page of the app's origin until its own has come.
 */
function readable(frame: HTMLIFrameElement): Document | undefined {
  const page = documentIn(frame);
  if (page === undefined || page.readyState === 'loading') return undefined;
  const src = frame.getAttribute('src') ?? '';
  const isEmpty = src === '' || src.startsWith('about:');
  return page.URL === 'about:blank' && !isEmpty && !frame.hasAttribute('srcdoc') ? undefined : page;
}

/** A failed call is not the app's to handle where it only said what a page is to have. */
const quietly = async (call: Promise<unknown> | undefined): Promise<void> => {
  try {
    await call;
  } catch {
    // The page does not take it, or has gone
  }
};

const helloOf = (data: unknown): string | undefined =>
  isRecord(data) && data[MARK] === 'hello' && typeof data['session'] === 'string'
    ? data['session']
    : undefined;

/**
 * The link of the page around, before it knows its iframe: for `<Frame link={link}>`, or `attach` by
 * hand. In a component, `useFrameLink` makes it. The options may be a function that gives the newest ones.
 */
export function frameLink<
  Theirs extends FrameMethods = FrameMethods,
  Own extends FrameMethods = FrameMethods,
>(given: FrameLinkOptions<Own> | (() => FrameLinkOptions<Own>) = {}): FrameLink<Theirs> {
  const options = typeof given === 'function' ? given : () => given;
  const ready = promised();
  let frame: HTMLIFrameElement | null = null;
  let events: FrameLinkEvents = {};
  let session: string | undefined;
  let wanted: FrameInjection = {};
  /** What each page has run: a page runs each script once. */
  let ranIn: unknown;
  let ran = new Set<string>();
  const ask = (name: string, text: string): Promise<unknown> | undefined =>
    calls.remote[name]?.(text);
  /** The scripts the page that is there now has not run yet. */
  const toRun = (page: unknown): string[] => {
    if (ranIn !== page) ran = new Set();
    ranIn = page;
    const codes = (wanted.scripts ?? []).map(({ code }) => code).filter((code) => !ran.has(code));
    codes.forEach((code) => {
      ran.add(code);
    });
    return codes;
  };
  const inject = (): void => {
    if (frame === null) return;
    const page = readable(frame);
    const { css, theme } = wanted;
    const view = page?.defaultView;
    if (page !== undefined) {
      putStyle(page, 'theme', theme);
      putStyle(page, 'css', css);
      if (view !== null && view !== undefined)
        toRun(page).forEach((code) => {
          runIn(view, code);
        });
      return;
    }
    // A page that cannot be read is asked, once it has said hello. What it does not take, it refuses
    if (session === undefined) return;
    if (theme !== undefined) void quietly(ask(INJECT.theme, theme));
    if (css !== undefined) void quietly(ask(INJECT.css, css));
    toRun(session).forEach((code) => {
      void quietly(ask(INJECT.run, code));
    });
  };
  const calls = callsOver(options, (data) => {
    const height = frameHeight(data['height']);
    if (height !== undefined) events.onHeight?.(height);
  });
  const onMessage = (event: MessageEvent<unknown>): void => {
    const inside = frame?.contentWindow;
    // Only the window of this iframe: any window can post to this page
    if (frame === null || inside === null || inside === undefined || event.source !== inside)
      return;
    const hello = helloOf(event.data);
    const expected = options().origin ?? frameOrigin(frame);
    // The page inside repeats its hello until it is answered: one channel for each page
    if (hello === undefined || hello === session) return;
    if (expected !== '*' && event.origin !== expected) return;
    session = hello;
    const { port1, port2 } = new MessageChannel();
    calls.use(port1);
    // A page without a named origin can only be addressed as "whoever is there": the hello came from
    // this iframe's window a moment ago
    inside.postMessage(
      { [MARK]: 'welcome', version: VERSION, session: hello },
      event.origin === 'null' ? '*' : event.origin,
      [port2],
    );
    ready.resolve();
    inject();
    events.onConnect?.();
  };
  let isListening = false;
  return {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the app says what the page inside has, the Proxy has every name
    remote: calls.remote as FrameRemote<Theirs>,
    ready: ready.promise,
    attach(next, nextEvents = {}) {
      events = nextEvents;
      if (next !== frame) {
        frame = next;
        session = undefined;
        calls.use(undefined);
      }
      if ((next !== null) === isListening) return;
      isListening = next !== null;
      if (isListening) addEventListener('message', onMessage);
      else removeEventListener('message', onMessage);
    },
    async run(run, ...args) {
      const code = codeOf(run, args);
      const view = frame === null ? undefined : readable(frame)?.defaultView;
      let result: unknown;
      if (view === null || view === undefined) result = await ask(INJECT.run, code);
      else
        try {
          result = await runIn(view, code);
        } catch (error) {
          throw new FrameError('failed', error instanceof Error ? error.message : String(error));
        }
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the function says what it returns
      return result as never;
    },
    inject(next) {
      wanted = next;
      inject();
    },
    close() {
      removeEventListener('message', onMessage);
      isListening = false;
      frame = null;
      calls.end();
      ready.reject(new FrameError('closed', 'the link was closed'));
    },
  };
}

/** The link to the page in an iframe that is already on the page. Without the `Frame` component. */
export function connectFrame<
  Theirs extends FrameMethods = FrameMethods,
  Own extends FrameMethods = FrameMethods,
>(
  frame: HTMLIFrameElement,
  options: FrameLinkOptions<Own> & FrameLinkEvents = {},
): FrameLink<Theirs> {
  const link = frameLink<Theirs, Own>(options);
  const { onHeight, onConnect } = options;
  link.attach(frame, {
    ...(onHeight === undefined ? {} : { onHeight }),
    ...(onConnect === undefined ? {} : { onConnect }),
  });
  return link;
}
