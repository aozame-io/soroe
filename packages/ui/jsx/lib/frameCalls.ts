/**
 * The page around an iframe and the page inside it, calling each other's functions. Without a
 * framework: the page inside may be anything (`@soroe/ui/frame`).
 *
 * How they meet: the page inside says hello to its parent until it is answered. The page around checks
 * that the hello comes from the window of its iframe and from the origin it expects, and answers with one
 * end of a `MessageChannel`. The page inside checks that the answer comes from its parent and from an
 * origin it allows. From then on they talk over the channel, which no other window can reach or listen
 * to. A page that is loaded again says hello again and gets a new channel.
 */

export const MARK = 'soroe-frame';
export const VERSION = 1;
/** A frame taller than this is a mistake or an attack on the page around it. */
export const MAX_FRAME_HEIGHT = 20_000;

// oxlint-disable-next-line typescript/no-explicit-any -- a function with any parameters; `never[]` would refuse optional ones
type AnyFunction = (...args: any[]) => unknown;
/** The functions one side lets the other call. Arguments and results must survive `structuredClone`. */
export type FrameMethods = Record<string, AnyFunction>;

/** The other side's functions as they are called from here: each answers later. */
export type FrameRemote<Methods> = {
  readonly [Name in keyof Methods]: Methods[Name] extends (...args: infer Args) => infer Result
    ? (...args: Args) => Promise<Awaited<Result>>
    : never;
};

/**
 * - `timeout`: no answer in time (also: nobody on the other side)
 * - `closed`: the link was closed, or the page inside was loaded again before it answered
 * - `unknown`: the other side has no such function
 * - `refused`: the other side's `accepts` said no to the arguments
 * - `failed`: the function threw, or its result cannot be sent
 */
export type FrameErrorCode = 'timeout' | 'closed' | 'unknown' | 'refused' | 'failed';

/** Why a call to the other side did not give a result. */
export class FrameError extends Error {
  readonly code: FrameErrorCode;
  constructor(code: FrameErrorCode, message: string) {
    super(message);
    this.name = 'FrameError';
    this.code = code;
  }
}

/**
 * Whether a call failed in the link itself: `catch (error) { if (isFrameError(error) && error.code === 'timeout') … }`.
 * Also true for the error of another copy of this code, which `instanceof` would miss.
 */
export const isFrameError = (error: unknown): error is FrameError =>
  error instanceof Error && error.name === 'FrameError' && 'code' in error;

export type FrameCalls<Own extends FrameMethods> = {
  /** What the other side may call. Only these, by their own names. */
  methods?: Own;
  /**
   * Looks at a call before it is run: types are gone at run time, and the other side may send anything.
   * `false` refuses it. This is the place for a schema: `(name, args) => schemas[name].safeParse(args).success`.
   */
  accepts?: (method: string, args: readonly unknown[]) => boolean;
  /** How long a call waits for its answer, in milliseconds. `0` waits for ever. */
  timeout?: number;
};

type Waiting = {
  resolve: (value: unknown) => void;
  reject: (error: FrameError) => void;
  timer: ReturnType<typeof setTimeout> | undefined;
  /** Not yet sent: there was nobody to send it to. */
  message: CallMessage | undefined;
};
type CallMessage = { id: number; call: string; args: unknown[] };
type AnswerMessage =
  | { id: number; ok: true; value: unknown }
  | { id: number; ok: false; code: FrameErrorCode; message: string };

export const isRecord = (data: unknown): data is Record<string, unknown> =>
  typeof data === 'object' && data !== null;
const isCall = (data: unknown): data is CallMessage =>
  isRecord(data) &&
  typeof data['id'] === 'number' &&
  typeof data['call'] === 'string' &&
  Array.isArray(data['args']);
const isAnswer = (data: unknown): data is AnswerMessage =>
  isRecord(data) && typeof data['id'] === 'number' && typeof data['ok'] === 'boolean';
const CODES = new Set<unknown>(['timeout', 'closed', 'unknown', 'refused', 'failed']);
const isCode = (code: unknown): code is FrameErrorCode => CODES.has(code);
const words = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/** The height a frame may get from what the page inside says: a whole number of pixels, or nothing. */
export function frameHeight(height: unknown): number | undefined {
  if (typeof height !== 'number' || !Number.isFinite(height) || height < 0) return undefined;
  return Math.min(Math.ceil(height), MAX_FRAME_HEIGHT);
}

export type Calls = {
  remote: FrameRemote<FrameMethods>;
  /** The channel to talk over from now on, or none. Calls that wait for an answer over the old one fail. */
  use: (port: MessagePort | undefined) => void;
  /** Something that is not a call: the other side takes it without answering. */
  tell: (data: Record<string, unknown>) => void;
  /** Everything that waits fails, and nothing more is sent. */
  end: () => void;
};

/** Over a channel, which has one other end: there is no origin to name. */
const post = (to: MessagePort, answer: AnswerMessage): void => {
  // oxlint-disable-next-line unicorn/require-post-message-target-origin -- a MessagePort takes none
  to.postMessage(answer);
};

/** Calls and answers over a channel that may come later and may be replaced. */
export function callsOver(
  options: () => FrameCalls<FrameMethods>,
  onTold: (data: Record<string, unknown>) => void,
): Calls {
  const waiting = new Map<number, Waiting>();
  let port: MessagePort | undefined;
  let lastId = 0;
  let isEnded = false;

  const settle = (id: number): Waiting | undefined => {
    const call = waiting.get(id);
    waiting.delete(id);
    clearTimeout(call?.timer);
    return call;
  };
  const run = async (to: MessagePort, { id, call, args }: CallMessage): Promise<void> => {
    const fail = (code: FrameErrorCode, message: string): void =>
      post(to, { id, ok: false, code, message });
    const { methods = {}, accepts } = options();
    // Only what the app listed, by its own name: not `constructor` or `toString`
    const method = Object.hasOwn(methods, call) ? methods[call] : undefined;
    if (typeof method !== 'function') {
      fail('unknown', `no function "${call}"`);
      return;
    }
    if (accepts !== undefined && !accepts(call, args)) {
      fail('refused', `"${call}" was refused`);
      return;
    }
    try {
      const value = await method(...args);
      // Throws for what cannot be copied to another page, such as a function
      post(to, { id, ok: true, value });
    } catch (error) {
      // Only the words: a stack would tell the other page about this one's code
      fail('failed', words(error));
    }
  };
  const answer = (data: AnswerMessage): void => {
    const call = settle(data.id);
    if (call === undefined) return;
    if (data.ok) call.resolve(data.value);
    else call.reject(new FrameError(isCode(data.code) ? data.code : 'failed', data.message));
  };
  const listen = (from: MessagePort): void => {
    from.addEventListener('message', ({ data }: MessageEvent<unknown>) => {
      // A channel that was replaced has nothing more to say
      if (from !== port) return;
      if (isCall(data)) void run(from, data);
      else if (isAnswer(data)) answer(data);
      else if (isRecord(data)) onTold(data);
    });
    from.start();
  };
  const send = (call: Waiting): void => {
    if (port === undefined || call.message === undefined) return;
    const { message } = call;
    call.message = undefined;
    try {
      port.postMessage(message);
    } catch (error) {
      settle(message.id)?.reject(new FrameError('failed', words(error)));
    }
  };
  const failAll = (which: (call: Waiting) => boolean, message: string): void => {
    waiting.forEach((call, id) => {
      if (which(call)) settle(id)?.reject(new FrameError('closed', message));
    });
  };
  const call = (name: string, args: unknown[]): Promise<unknown> =>
    new Promise((resolve, reject) => {
      if (isEnded) {
        reject(new FrameError('closed', 'the link is closed'));
        return;
      }
      const { timeout = 10_000 } = options();
      lastId += 1;
      const id = lastId;
      const timer =
        timeout > 0
          ? setTimeout(() => {
              settle(id)?.reject(
                new FrameError('timeout', `no answer to "${name}" in ${String(timeout)} ms`),
              );
            }, timeout)
          : undefined;
      const entry: Waiting = { resolve, reject, timer, message: { id, call: name, args } };
      waiting.set(id, entry);
      send(entry);
    });
  return {
    remote: new Proxy<FrameRemote<FrameMethods>>(
      {},
      {
        // `then` must stay empty: an `await` of the remote would call it
        get: (_, name) =>
          typeof name === 'string' && name !== 'then'
            ? (...args: unknown[]) => call(name, args)
            : undefined,
      },
    ),
    use(next) {
      if (isEnded) {
        next?.close();
        return;
      }
      port?.close();
      port = next;
      // Their answers would have come over the old channel
      failAll((entry) => entry.message === undefined, 'the page inside was loaded again');
      if (next === undefined) return;
      listen(next);
      waiting.forEach((entry) => {
        send(entry);
      });
    },
    tell(data) {
      port?.postMessage(data);
    },
    end() {
      isEnded = true;
      port?.close();
      port = undefined;
      failAll(() => true, 'the link was closed');
    },
  };
}

/** A promise with its two ends, which never complains that nobody waits for it. */
export function promised(): {
  promise: Promise<void>;
  resolve: () => void;
  reject: (error: FrameError) => void;
} {
  const { promise, resolve, reject } = Promise.withResolvers<undefined>();
  // oxlint-disable-next-line promise/prefer-await-to-then -- nothing to wait for: only so that a link nobody waits for is not an unhandled rejection
  promise.catch(() => undefined);
  return { promise, resolve: () => resolve(undefined), reject };
}
