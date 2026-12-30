/** package.json の files に書いたものが、公開の前にあるかを見る */
import { access } from 'node:fs/promises';
import { join } from 'node:path';

/** ファイルでもディレクトリでも、あれば true */
async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

/** files に書いた 1 つに当たるファイルがあるか。まとめて書いたもの（*.ts）は、1 つでも当たればよい */
async function matches(dir: string, path: string): Promise<boolean> {
  if (!/[*?{[]/u.test(path)) return exists(join(dir, path));
  const { done } = await new Bun.Glob(path).scan({ cwd: dir, dot: true }).next();
  return done !== true;
}

/** files のうち、当たるファイルが無いもの。外すもの（!）は、無くてよいので見ない */
export async function missingFiles(dir: string, files: readonly string[]): Promise<string[]> {
  const wanted = files.filter((path) => !path.startsWith('!'));
  const found = await Promise.all(wanted.map((path) => matches(dir, path)));
  return wanted.filter((_, i) => found[i] !== true);
}
