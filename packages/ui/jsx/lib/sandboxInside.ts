import type { Order } from './sandboxHost';

export type InsideSetup = {
  /** The code runs in a page, and not in a worker. */
  isPage: boolean;
  /** The code may send requests to every address. */
  isOpen: boolean;
};

/**
 * Runs the code, in a worker or in a page, and tells what it writes, what it gives and what it throws.
 *
 * It goes into the sandbox of `runCode` as its source text, so it may use nothing from around it: no
 * imports, no names of this file. What the code can reach is not trusted, also here: whatever is
 * needed later is taken before the code runs.
 */
export function codeInside(
  { isPage, isOpen }: InsideSetup,
  textOf: (value: unknown, isQuoted: boolean) => string,
): void {
  const FILE = 'code.js';
  const MOST = 10_000;
  const around = isPage ? parent : undefined;
  // Bound now: the code may put its own function in the place of this one
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- a window takes a target, a worker does not
  const send = (around ?? globalThis).postMessage.bind(around ?? globalThis) as (
    data: unknown,
    target?: string,
  ) => void;
  const tell = (data: unknown): void => (isPage ? send(data, '*') : send(data));
  const clock = performance.now.bind(performance);

  if (isPage) {
    document.currentScript?.remove();
    // No Content-Security-Policy holds back WebRTC, so a list of origins would not hold either. No
    // other window is in reach to take it from, and none can run scripts (`pageHead`)
    if (!isOpen)
      Object.getOwnPropertyNames(globalThis).forEach((name) => {
        if (name.includes('RTC'))
          Object.defineProperty(globalThis, name, { value: undefined, configurable: true });
      });
  }

  // oxlint-disable-next-line unicorn/consistent-function-scoping -- nothing outside of codeInside goes along
  const lineIn = (error: Error): number | undefined => {
    const { stack = '' } = error;
    const found = /code\.js:(\d+)/u.exec(stack)?.[1];
    if (found !== undefined) return Number(found);
    // Safari leaves the place out of the stack (`name@`), and has the line on the error
    const line: unknown = /^[^\n@]*@(?:\n|$)/u.test(stack) ? Reflect.get(error, 'line') : undefined;
    return typeof line === 'number' ? line : undefined;
  };
  /** How many lines the browser puts before the code. */
  let before = 0;
  const errorOf = (thrown: unknown): { name: string; message: string; line?: number } => {
    try {
      if (!(thrown instanceof Error)) return { name: '', message: textOf(thrown, true) };
      const line = lineIn(thrown);
      return {
        name: thrown.name,
        message: thrown.message.slice(0, MOST),
        ...(line !== undefined && line > before ? { line: line - before } : {}),
      };
    } catch {
      return { name: '', message: '[unreadable]' };
    }
  };

  let left = 0;
  const write = (level: string, text: string, line?: number): void => {
    left -= 1;
    if (left >= 0) tell({ kind: 'line', level, text: text.slice(0, MOST), line });
    else if (left === -1) tell({ kind: 'full' });
  };
  const writer =
    (level: string) =>
    (...given: unknown[]): void =>
      write(level, given.map((value) => textOf(value, false)).join(' '));
  const counts = new Map<string, number>();
  const times = new Map<string, number>();
  const timeText = (name: string): string => {
    const from = times.get(name);
    return `${name}: ${from === undefined ? 'not started' : `${(clock() - from).toFixed(1)} ms`}`;
  };
  Object.assign(console, {
    log: writer('log'),
    info: writer('info'),
    debug: writer('debug'),
    warn: writer('warn'),
    error: writer('error'),
    trace: writer('log'),
    dir: (value: unknown) => writer('log')(value),
    table: (value: unknown) => writer('log')(value),
    group: writer('log'),
    groupCollapsed: writer('log'),
    clear: () => {
      left -= 1;
      if (left >= 0) tell({ kind: 'clear' });
    },
    assert: (holds: unknown, ...given: unknown[]) => {
      // oxlint-disable-next-line typescript/strict-boolean-expressions -- as a console asks: whatever counts as true
      if (!holds) writer('error')('Assertion failed', ...given);
    },
    count: (name: unknown = 'default') => {
      const count = (counts.get(String(name)) ?? 0) + 1;
      counts.set(String(name), count);
      write('log', `${String(name)}: ${String(count)}`);
    },
    time: (name: unknown = 'default') => times.set(String(name), clock()),
    timeLog: (name: unknown = 'default') => write('log', timeText(String(name))),
    timeEnd: (name: unknown = 'default') => {
      write('log', timeText(String(name)));
      times.delete(String(name));
    },
  });

  // What is thrown later, from a timer or an event, or by a promise that nobody waits for
  const onLate = (thrown: unknown): void => {
    const { name, message, line } = errorOf(thrown);
    write('error', name === '' ? message : `${name}: ${message}`, line);
  };
  addEventListener('error', (event: ErrorEvent) => {
    // A picture or a script that did not load comes here too, without an error
    if (event.error !== undefined && event.error !== null) onLate(event.error);
    else if (event.message !== '') write('error', event.message);
    event.preventDefault();
  });
  addEventListener('unhandledrejection', (event: PromiseRejectionEvent) => {
    onLate(event.reason);
    event.preventDefault();
  });

  // Safari says only `Script error.` of what is thrown in these, so it is caught here
  ['setTimeout', 'setInterval', 'queueMicrotask', 'requestAnimationFrame'].forEach((name) => {
    const real: unknown = Reflect.get(globalThis, name);
    if (typeof real !== 'function') return;
    const caught = (call: unknown, ...rest: unknown[]): unknown => {
      if (typeof call !== 'function') return Reflect.apply(real, globalThis, [call, ...rest]);
      const safe = (...given: unknown[]): void => {
        try {
          Reflect.apply(call, globalThis, given);
        } catch (error) {
          onLate(error);
        }
      };
      return Reflect.apply(real, globalThis, [safe, ...rest]);
    };
    Object.assign(globalThis, { [name]: caught });
  });

  const run = async ({ code, values, maxLines }: Order): Promise<void> => {
    left = maxLines;
    type Run = (...given: unknown[]) => Promise<unknown>;
    const mark = `\n//# sourceURL=${FILE}`;
    let make: (...text: string[]) => Run;
    try {
      // oxlint-disable-next-line no-new-func, typescript/no-implied-eval, typescript/no-unsafe-type-assertion -- to run text is what this is for
      make = (new Function('return (async function () {}).constructor') as () => typeof make)();
      void make(
        'tell',
        `tell(new Error())${mark}`,
      )((made: Error) => {
        before = (lineIn(made) ?? 1) - 1;
      });
    } catch {
      // The app's Content-Security-Policy also holds in here, and allows no `unsafe-eval`
      tell({ kind: 'blocked' });
      return;
    }
    const names = Object.keys(values);
    /** `1 + 1` gives 2. What is no single expression gives what it returns. */
    const compile = (): Run => {
      try {
        return make(...names, `return (${code.replace(/;\s*$/u, '')}\n)${mark}`);
      } catch {
        return make(...names, `${code}${mark}`);
      }
    };
    const from = clock();
    const settle = (rest: object): void => tell({ ...rest, ms: clock() - from });
    let value: unknown;
    try {
      value = await compile()(...names.map((name) => values[name]));
    } catch (error) {
      settle({ kind: 'failed', error: errorOf(error) });
      return;
    }
    const text = value === undefined ? undefined : textOf(value, true);
    try {
      settle({ kind: 'done', text, value });
    } catch {
      // A function or an element cannot leave: only its text does
      settle({ kind: 'done', text });
    }
  };

  let isStarted = false;
  addEventListener('message', (event: MessageEvent<unknown>) => {
    if (isPage && event.source !== around) return;
    if (event.data === 'ask') tell({ kind: 'alive' });
    else if (!isStarted) {
      isStarted = true;
      // In here the code finds the message no more: it is for this listener
      event.stopImmediatePropagation();
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- only the outer page sends here
      void run(event.data as Order);
    }
  });
  if (isPage && document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', () => tell({ kind: 'here' }), { once: true });
  else tell({ kind: 'here' });
}
