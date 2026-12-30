/**
 * The stylesheet compilers are the project's own, as with Vite: soroe brings none, so a project that
 * has none gets a message saying what to install.
 */
import { isRecord } from '../../shared/guards';

/** The first of the packages `names` that `root` has installed, which `accept` picks the compiler from. */
export async function projectCompiler<T>(
  names: readonly string[],
  root: string,
  accept: (mod: unknown) => T | undefined,
): Promise<T | undefined> {
  // oxlint-disable-next-line no-restricted-syntax -- 先に見つかった 1 つだけを読む
  for (const name of names) {
    let path: string;
    try {
      // oxlint-disable-next-line node/no-sync -- 入っているかを順に見るだけ
      path = Bun.resolveSync(name, root);
    } catch {
      continue;
    }
    // oxlint-disable-next-line no-await-in-loop -- 同上
    const mod: unknown = await import(path);
    const found = accept(mod) ?? accept(isRecord(mod) ? mod['default'] : undefined);
    if (found !== undefined) return found;
  }
  return undefined;
}

export const missingCompiler = (file: string, name: string, pkg: string): Error =>
  new Error(`${file} needs ${name}: install it with "bun add -d ${pkg}"`);
