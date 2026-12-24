/**
 * Runs JavaScript that is text, away from the app.
 *
 * The code runs in a worker or in a page of its own, and either is inside an `<iframe>` with a sandbox
 * and a Content-Security-Policy. So it has no origin (no cookies, no storage, no way to the app's
 * page), and the policy says where requests may go. The worker is what makes an endless loop
 * harmless: it has a thread of its own, and can be ended at any time.
 */
import { isRecord } from './frameCalls';
import type { Order } from './sandboxHost';
import { flagsOf, hostHtml, type CodeAllow } from './sandboxPolicy';

export type CodeLevel = 'log' | 'info' | 'debug' | 'warn' | 'error';

/** One line of the console. `line` is the line of the code, for an error that nobody caught. */
export type CodeLine = { level: CodeLevel; text: string; line?: number };

export type CodeError = { name: string; message: string; line?: number };

/**
 * How a run went:
 * - `done`: it came to its end
 * - `failed`: it threw, or is no JavaScript (`error`)
 * - `timeout`: it did not come to its end in time and was ended
 * - `stopped`: `stop()` ended it, or it sent far too much
 * - `blocked`: the page does not let it run (its Content-Security-Policy)
 */
export type CodeStatus = 'done' | 'failed' | 'timeout' | 'stopped' | 'blocked';

export type CodeResult = {
  status: CodeStatus;
  /** What the code gave, as text for people. Undefined when it gave nothing. */
  text?: string;
  /**
   * What the code gave, as a copy (`structuredClone`). Undefined for what cannot be copied, such as a
   * function. The code decides what this is: check it before use.
   */
  value?: unknown;
  error?: CodeError;
  /** How long it took, in milliseconds. */
  ms: number;
};

export type RunCodeOptions = {
  /** Variables for the code, by name. They are copied (`structuredClone`): no functions, no elements. */
  values?: Readonly<Record<string, unknown>> | undefined;
  /**
   * The HTML of the page the code runs in, `''` for an empty one. Without it the code runs in a
   * worker: there is no `document`, and an endless loop can always be ended.
   */
  html?: string | undefined;
  /** What the code may do. Nothing of it, unless said. */
  allow?: CodeAllow | undefined;
  /** After this many milliseconds it is ended. `0` never ends it. */
  timeout?: number | undefined;
  /** The console takes this many lines in one run. The rest is dropped. */
  maxLines?: number | undefined;
  /** Called for each line of the console. */
  onLine?: (line: CodeLine) => void;
  /** `console.clear()` was called. */
  onClear?: () => void;
  /** The console is full (`maxLines`): no more lines come. */
  onFull?: () => void;
  /** Where the page of `html` is put. Else at the end of the document. */
  into?: Element | undefined;
  /** What is in the page of `html`, for screen readers. */
  title?: string | undefined;
};

export type CodeRun = {
  /** Done when the code has come to its end, or has been ended. Never fails. */
  readonly result: Promise<CodeResult>;
  /**
   * Done when nothing runs any more, with how that came. Timers and the page go on after `result`: in a
   * worker until `timeout`, in a page until `stop()`, or until the page answers no more (`timeout`).
   */
  readonly ended: Promise<CodeStatus>;
  readonly frame: HTMLIFrameElement;
  stop: () => void;
};

const TIMEOUT = 5000;
export const MAX_LINES = 1000;
/** The outer page is written out already: when it is loaded and says nothing, it may not run. */
const HELLO_WAIT = 2000;
const ASK_EVERY = 1000;
const LEVELS = new Set<unknown>(['log', 'info', 'debug', 'warn', 'error']);

const isLevel = (level: unknown): level is CodeLevel => LEVELS.has(level);
const textIn = (value: unknown): string => (typeof value === 'string' ? value : '');
const lineIn = (value: unknown): { line?: number } =>
  typeof value === 'number' && value > 0 ? { line: value } : {};

/** Messages come from code that nobody knows: only what looks right is taken. */
function errorIn(data: unknown): CodeError {
  const { name, message, line } = isRecord(data) ? data : {};
  return { name: textIn(name), message: textIn(message), ...lineIn(line) };
}

/**
 * Runs JavaScript in a sandbox, in a browser. `await` works at the top, `return` gives a value back,
 * and so does a single expression such as `1 + 1`.
 */
export function runCode(code: string, options: RunCodeOptions = {}): CodeRun {
  const { html, allow = {}, timeout = TIMEOUT, maxLines = MAX_LINES, title = 'Code' } = options;
  const isPage = html !== undefined;
  // Copied now: what cannot be copied is the caller's mistake, and what changes later does not count
  const order: Order = { code, values: structuredClone({ ...options.values }), maxLines, html };
  const result = Promise.withResolvers<CodeResult>();
  const ended = Promise.withResolvers<CodeStatus>();
  const frame = document.createElement('iframe');
  frame.title = title;
  frame.referrerPolicy = 'no-referrer';
  frame.setAttribute('sandbox', flagsOf(allow));
  frame.hidden = !isPage;
  frame.srcdoc = hostHtml(allow, isPage, title);

  const began = performance.now();
  let status: CodeStatus | undefined;
  let isOver = false;
  let isGreeted = false;
  let missed = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let asking: ReturnType<typeof setInterval> | undefined;
  const settle = (outcome: CodeResult): void => {
    if (status !== undefined) return;
    ({ status } = outcome);
    result.resolve(outcome);
  };
  /** Takes the frame away, and with it whatever still runs. */
  const end = (why: CodeStatus): void => {
    if (isOver) return;
    isOver = true;
    clearTimeout(timer);
    clearInterval(asking);
    removeEventListener('message', onMessage);
    frame.remove();
    settle({ status: why, ms: performance.now() - began });
    ended.resolve(why);
  };
  const post = (data: unknown): void => frame.contentWindow?.postMessage(data, '*');
  /** A page goes on after its code. It is asked now and then whether it still answers. */
  const watch = (): void => {
    clearTimeout(timer);
    if (timeout <= 0) return;
    // Counted, not timed: a device that slept has missed nothing
    asking = setInterval(() => {
      missed += 1;
      if (missed * ASK_EVERY > timeout + ASK_EVERY) end('timeout');
      else post('ask');
    }, ASK_EVERY);
  };
  const onSettled = (outcome: CodeResult): void => {
    if (status !== undefined) return;
    settle(outcome);
    if (isPage) watch();
  };
  const onMessage = ({ source, data }: MessageEvent<unknown>): void => {
    if (source === null || source !== frame.contentWindow || !isRecord(data)) return;
    const { kind, level, text, value, ms } = data;
    const took = { ms: typeof ms === 'number' ? ms : 0 };
    if (kind === 'hello' && !isGreeted) {
      isGreeted = true;
      clearTimeout(timer);
      if (timeout > 0)
        timer = setTimeout(() => end(status === undefined ? 'timeout' : 'done'), timeout);
      post(order);
    } else if (kind === 'line' && isLevel(level))
      options.onLine?.({ level, text: textIn(text), ...lineIn(data['line']) });
    else if (kind === 'clear') options.onClear?.();
    else if (kind === 'full') options.onFull?.();
    else if (kind === 'done')
      onSettled({ status: 'done', value, ...took, ...(typeof text === 'string' ? { text } : {}) });
    else if (kind === 'failed')
      onSettled({ status: 'failed', error: errorIn(data['error']), ...took });
    else if (kind === 'alive') missed = 0;
    else if (kind === 'blocked') end('blocked');
    else if (kind === 'flood') end('stopped');
  };
  addEventListener('message', onMessage);
  frame.addEventListener('load', () => {
    if (!isGreeted && !isOver) timer = setTimeout(() => end('blocked'), HELLO_WAIT);
  });
  (options.into ?? document.body).append(frame);
  return {
    result: result.promise,
    ended: ended.promise,
    frame,
    stop: () => end('stopped'),
  };
}
