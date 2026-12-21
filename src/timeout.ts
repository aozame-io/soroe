/** Reject when `task` takes longer than `ms`. */
export async function withTimeout<T>(task: Promise<T>, ms: number, what: string): Promise<T> {
  const timer = Promise.withResolvers<never>();
  const id = setTimeout(() => {
    timer.reject(new Error(`${what} timed out after ${String(ms)} ms`));
  }, ms);
  try {
    return await Promise.race([task, timer.promise]);
  } finally {
    clearTimeout(id);
  }
}
