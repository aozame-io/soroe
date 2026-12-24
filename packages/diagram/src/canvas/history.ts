/**
 * What undo and redo go through: every state is a value that never changes, so a step is only a
 * reference. Steps with the same `group` become one while nothing else comes between: ten presses of an arrow
 * key, or a color dragged across a picker, are taken back at once.
 */
type Step<T> = { readonly value: T; readonly group: string | undefined };
export type History<T> = {
  readonly past: readonly Step<T>[];
  readonly now: Step<T>;
  readonly future: readonly Step<T>[];
};

const MOST = 200;

export const begin = <T>(value: T): History<T> => ({
  past: [],
  now: { value, group: undefined },
  future: [],
});

export function record<T>(history: History<T>, value: T, group?: string): History<T> {
  if (value === history.now.value) return history;
  const joins = group !== undefined && group === history.now.group && history.past.length > 0;
  return {
    past: joins ? history.past : [...history.past, history.now].slice(-MOST),
    now: { value, group },
    future: [],
  };
}

/** Ends a group: the next change is a step of its own. */
export const settle = <T>(history: History<T>): History<T> =>
  history.now.group === undefined
    ? history
    : { ...history, now: { value: history.now.value, group: undefined } };

export function undo<T>(history: History<T>): History<T> {
  const now = history.past.at(-1);
  if (now === undefined) return history;
  return {
    past: history.past.slice(0, -1),
    now: { value: now.value, group: undefined },
    future: [history.now, ...history.future],
  };
}

export function redo<T>(history: History<T>): History<T> {
  const [now, ...future] = history.future;
  if (now === undefined) return history;
  return {
    past: [...history.past, history.now],
    now: { value: now.value, group: undefined },
    future,
  };
}
