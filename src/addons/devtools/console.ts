import { serializable } from '../../client/serialize';
/** Reports what the story writes to the console, and errors nothing caught, to the Console panel. */
import { isRecord } from '../../guards';
import { type ConsoleMessage, LEVELS, MAX_MESSAGES } from './shared';

/** Messages are sent together, at most this often (ms). */
const INTERVAL = 50;
/** Objects longer than this are written over several lines. */
const LINE_LENGTH = 80;

function textOf(value: unknown): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || value === undefined) return String(value);
  if (value instanceof Error) {
    const title = `${value.name}: ${value.message}`;
    const { stack = '' } = value;
    return stack.includes(value.message) ? stack : `${title}\n${stack}`.trim();
  }
  if (value instanceof Map || value instanceof Set)
    return `${value.constructor.name} ${textOf([...value])}`;
  const plain = serializable(value);
  if (isRecord(plain) && typeof plain['__fn'] === 'string') return `ƒ ${plain['__fn']}`;
  if (typeof plain === 'string') return plain;
  const line = JSON.stringify(plain);
  return line.length > LINE_LENGTH ? JSON.stringify(plain, null, 2) : line;
}

const DIRECTIVE = /%(?<type>[sdifoOc%])/gu;

/** The arguments of a console call as one text, with `%s`, `%d`, `%c`, … filled in. */
export function formatMessage(args: readonly unknown[]): string {
  const [first, ...rest] = args;
  if (typeof first !== 'string') return args.map((a) => textOf(a)).join(' ');
  const text = first.replaceAll(DIRECTIVE, (whole, type: string) => {
    if (type === '%') return '%';
    if (rest.length === 0) return whole;
    const value = rest.shift();
    if (type === 'c') return ''; // CSS for the text
    if (type === 'd' || type === 'i') return String(Math.trunc(Number(value)));
    return type === 'f' ? String(Number(value)) : textOf(value);
  });
  return [text, ...rest.map((a) => textOf(a))].join(' ');
}

export type ConsoleWatch = {
  /** Drops what was not sent yet (another story is about to be shown). */
  clear: () => void;
};

export function watchConsole(send: (messages: ConsoleMessage[]) => void): ConsoleWatch {
  let queue: ConsoleMessage[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  const add = (level: ConsoleMessage['level'], text: string): void => {
    queue.push({ level, text });
    if (queue.length > MAX_MESSAGES) queue.shift();
    timer ??= setTimeout(() => {
      timer = undefined;
      const messages = queue;
      queue = [];
      if (messages.length > 0) send(messages);
    }, INTERVAL);
  };
  for (const level of LEVELS) {
    const original = console[level].bind(console);
    console[level] = (...args: unknown[]) => {
      original(...args);
      add(level, formatMessage(args));
    };
  }
  globalThis.addEventListener('error', (event) => {
    // Without an error it is a failed image or a script of another origin
    if (!('message' in event)) return;
    const error: unknown = 'error' in event ? event.error : undefined;
    add('error', `Uncaught ${textOf(error ?? event.message)}`);
  });
  globalThis.addEventListener('unhandledrejection', (event) => {
    add('error', `Uncaught (in promise) ${textOf('reason' in event ? event.reason : undefined)}`);
  });
  return {
    clear: () => {
      queue = [];
    },
  };
}
