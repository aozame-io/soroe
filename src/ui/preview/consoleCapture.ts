/**
 * What a story writes to the console as a warning or an error while it is tested. It does not fail
 * the story, but is often the only sign of a mistake (a missing `key`, a prop React does not know).
 */
import { formatMessage } from '../common/consoleText';

export type ConsoleOutput = { level: 'warning' | 'error'; text: string };

/** Different messages kept of one story, and the characters of each (the runner shortens stacks). */
const MAX_OUTPUTS = 20;
const MAX_LENGTH = 10_000;

/** Watches the console from the first call on; returns what comes until the next call. */
export function createConsoleCapture(): () => ConsoleOutput[] {
  let current: ConsoleOutput[] | undefined;
  const add = (level: ConsoleOutput['level'], args: unknown[]): void => {
    if (current === undefined || current.length >= MAX_OUTPUTS) return;
    const text = formatMessage(args).slice(0, MAX_LENGTH);
    if (!current.some((o) => o.level === level && o.text === text)) current.push({ level, text });
  };
  return () => {
    // Put in once and left there: a story that spies on the console restores what it found
    if (current === undefined) {
      // An assertion's stack starts in the test library: with Chrome's 10 the story's line can be cut off
      Error.stackTraceLimit = 50;
      (
        [
          ['warn', 'warning'],
          ['error', 'error'],
        ] as const
      ).forEach(([method, level]) => {
        const original = console[method].bind(console);
        console[method] = (...args: unknown[]) => {
          original(...args);
          add(level, args);
        };
      });
    }
    current = [];
    return current;
  };
}
