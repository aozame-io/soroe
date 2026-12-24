/** Undo and redo: every state of the drawing before and after the one on screen. */
export type History<T> = {
  readonly past: readonly (readonly T[])[];
  readonly now: readonly T[];
  readonly future: readonly (readonly T[])[];
};

export const emptyHistory = <T>(): History<T> => ({ past: [], now: [], future: [] });

/** A change ends what could be redone. */
export const change = <T>({ past, now }: History<T>, next: readonly T[]): History<T> => ({
  past: [...past, now],
  now: next,
  future: [],
});

export function undo<T>(history: History<T>): History<T> {
  const before = history.past.at(-1);
  if (before === undefined) return history;
  return {
    past: history.past.slice(0, -1),
    now: before,
    future: [history.now, ...history.future],
  };
}

export function redo<T>(history: History<T>): History<T> {
  const [after, ...future] = history.future;
  if (after === undefined) return history;
  return { past: [...history.past, history.now], now: after, future };
}
