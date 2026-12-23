/** The page inside an iframe: its end of the link to the page around it. How the two meet is in frameCalls.ts. */
import {
  callsOver,
  FrameError,
  isRecord,
  MARK,
  promised,
  VERSION,
  type FrameCalls,
  type FrameMethods,
  type FrameRemote,
} from './frameCalls';
import { takenMethods, type FrameTakes } from './frameInject';
import { watchHeight } from './frameMeasure';

export type ParentLinkOptions<Own extends FrameMethods = FrameMethods> = FrameCalls<Own> & {
  /**
   * Which pages may hold this one in an iframe and call it: `https://app.example`, or a list. It has to
   * be written: `*` lets any page that frames this one call its functions.
   */
  origin: string | readonly string[];
  /** Tells the page around how tall this page is, now and when it changes, for `<Frame fit>`. */
  height?: boolean;
  /**
   * What the page around may put into this page: `css` (its CSS), `theme` (the colors and sizes of its
   * theme, as `--soroe-*` properties), `scripts` (functions it runs here). Nothing, unless listed.
   * `scripts` hands this page over to the pages in `origin`: they can then do here whatever this
   * page can.
   */
  takes?: readonly FrameTakes[];
};

/** The page inside: its end of the link to the page around it. */
export type ParentLink<Theirs extends FrameMethods = FrameMethods> = {
  /** The functions of the page around. A call made before it has answered waits for it. */
  readonly remote: FrameRemote<Theirs>;
  /**
   * Done when the page around has answered. Fails with `timeout` when it does not (it is not in a
   * frame, the page around does not listen, or its origin is not allowed), and with `close`.
   */
  readonly ready: Promise<void>;
  close: () => void;
};

/**
 * Called in the page inside an iframe: connects it to the page around it.
 *
 * ```ts
 * const parent = connectParent<AppMethods>({
 *   origin: 'https://app.example',
 *   methods: { setTheme: (theme: 'light' | 'dark') => { document.documentElement.dataset.theme = theme; } },
 * });
 * await parent.remote.save(draft);
 * ```
 */
export function connectParent<
  Theirs extends FrameMethods = FrameMethods,
  Own extends FrameMethods = FrameMethods,
>(options: ParentLinkOptions<Own>): ParentLink<Theirs> {
  const { origin, height = true, timeout = 10_000 } = options;
  const allowed = typeof origin === 'string' ? [origin] : origin;
  const ready = promised();
  // The page around can tell a page that was loaded again from one that repeats itself
  const session = crypto.randomUUID();
  const taken = takenMethods(options.takes ?? []);
  const calls = callsOver(
    () => ({ ...options, methods: { ...options.methods, ...taken } }),
    () => undefined,
  );
  let again: ReturnType<typeof setTimeout> | undefined;
  let unwatch: (() => void) | undefined;
  let isConnected = false;
  const around = parent as Window | null;
  const hello = (wait: number): void => {
    // Nothing secret in it, and the page around may be any of several: the answer is what gets checked
    around?.postMessage({ [MARK]: 'hello', version: VERSION, session }, '*');
    again = setTimeout(hello, wait, Math.min(wait * 2, 1000));
  };
  const stop = (): void => {
    clearTimeout(again);
    clearTimeout(giveUp);
    removeEventListener('message', onMessage);
  };
  const onMessage = (event: MessageEvent<unknown>): void => {
    const { data, ports, source } = event;
    const [port] = ports;
    if (source !== around || port === undefined) return;
    if (!isRecord(data) || data[MARK] !== 'welcome' || data['session'] !== session) return;
    if (!allowed.includes('*') && !allowed.includes(event.origin)) return;
    stop();
    isConnected = true;
    calls.use(port);
    if (height) unwatch = watchHeight(document, (measured) => calls.tell({ height: measured }));
    ready.resolve();
  };
  const giveUp =
    timeout > 0
      ? setTimeout(() => {
          stop();
          ready.reject(new FrameError('timeout', 'the page around did not answer'));
        }, timeout)
      : undefined;
  if (around === null || around === globalThis.window) {
    clearTimeout(giveUp);
    ready.reject(new FrameError('closed', 'this page is not in a frame'));
  } else {
    addEventListener('message', onMessage);
    hello(50);
  }
  return {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the app says what the page around has
    remote: calls.remote as FrameRemote<Theirs>,
    ready: ready.promise,
    close() {
      stop();
      unwatch?.();
      calls.end();
      if (!isConnected) ready.reject(new FrameError('closed', 'the link was closed'));
    },
  };
}
