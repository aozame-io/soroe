/** Which play functions and interactions are running right now, over all runs. */

/**
 * Interactions that have started and not ended, also those of cancelled runs: an interaction
 * cannot be stopped half way (the keys of a `userEvent.type` keep coming).
 */
const going = new Set<Promise<unknown>>();
let runs = 0;
export const runStarted = (): void => void (runs += 1);
export const runEnded = (): void => void (runs -= 1);
/** How long a render waits for the interactions of a cancelled run. */
const SETTLE_MS = 500;

/** A play function runs, or an interaction of a cancelled one still does. */
export const playRunning = (): boolean => runs > 0 || going.size > 0;

/** Waits for `work` without taking its error: whoever started it has it. */
export async function ended(work: Promise<unknown>): Promise<void> {
  try {
    await work;
  } catch {
    // not ours
  }
}

async function forget(work: Promise<unknown>): Promise<void> {
  await ended(work);
  going.delete(work);
}

export function track<T>(work: Promise<T>): Promise<T> {
  going.add(work);
  void forget(work);
  return work;
}

/**
 * The interactions of cancelled runs have ended, or took too long. Awaited before the story is
 * drawn again, so that they do not go on in it.
 */
export async function interactionsSettled(): Promise<void> {
  if (going.size === 0) return;
  const { promise, resolve } = Promise.withResolvers<undefined>();
  const timer = setTimeout(resolve, SETTLE_MS, undefined);
  await Promise.race([Promise.allSettled(going), promise]);
  clearTimeout(timer);
}
