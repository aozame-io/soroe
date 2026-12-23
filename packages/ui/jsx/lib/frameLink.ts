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
  /** Stops for good. Calls that wait fail with `closed`, and so does every later one. */
  close: () => void;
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
