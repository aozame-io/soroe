/**
 * What docgen remembers of packages while the process runs (they don't change under it): the files
 * read, where imports resolved, the props of declarations. Each module adds its own tables.
 */
export const packageMemos: { clear: () => void }[] = [];

/** Forgets all of it, as a new process has (for tests that change packages between builds). */
export function forgetPackages(): void {
  packageMemos.forEach((memo) => {
    memo.clear();
  });
}
