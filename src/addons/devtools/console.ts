/** Reports what the story writes to the console, and errors nothing caught, to the Console panel. */
import { formatMessage, textOf } from '../../client/consoleText';
import { type ConsoleMessage, LEVELS, MAX_MESSAGES } from './shared';

/** Messages are sent together, at most this often (ms). */
const INTERVAL = 50;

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
  LEVELS.forEach((level) => {
    const original = console[level].bind(console);
    console[level] = (...args: unknown[]) => {
      original(...args);
      add(level, formatMessage(args));
    };
  });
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
