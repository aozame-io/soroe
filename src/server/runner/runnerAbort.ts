/** Stopping a test run (src/server/runner/runner.ts) from outside, with an `AbortSignal`. */

/** (A function: the signal changes while a story is awaited, which narrowing does not know.) */
export const isAborted = (signal: AbortSignal | undefined): boolean => signal?.aborted === true;

/** Rejects as soon as `signal` aborts, without waiting for the story on screen. */
export async function unlessAborted<T>(
  work: Promise<T>,
  signal: AbortSignal | undefined,
): Promise<T> {
  if (signal === undefined) return work;
  const { promise, reject } = Promise.withResolvers<never>();
  const abort = (): void => reject(signal.reason);
  signal.addEventListener('abort', abort, { once: true });
  if (signal.aborted) abort();
  try {
    return await Promise.race([work, promise]);
  } finally {
    signal.removeEventListener('abort', abort);
  }
}
