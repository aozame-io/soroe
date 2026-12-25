/** GitHub の REST を読む。gh があれば gh api、無ければ GITHUB_TOKEN か GH_TOKEN で fetch する。 */
import { type Json, list, rec } from './json';

const useGh = Bun.which('gh') !== null;

async function viaGh(path: string): Promise<unknown> {
  const child = Bun.spawn(['gh', 'api', path], { stdout: 'pipe', stderr: 'pipe' });
  const [out, err, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ]);
  if (code !== 0) throw new Error(`gh api ${path}: ${err.trim().slice(0, 200)}`);
  const parsed: unknown = JSON.parse(out);
  return parsed;
}

async function viaFetch(path: string): Promise<unknown> {
  const token = process.env['GITHUB_TOKEN'] ?? process.env['GH_TOKEN'];
  const res = await fetch(`https://api.github.com/${path}`, {
    headers: {
      accept: 'application/vnd.github+json',
      'user-agent': 'soroe-dev-report',
      ...(token === undefined ? {} : { authorization: `Bearer ${token}` }),
    },
  });
  if (!res.ok) throw new Error(`GET ${path}: HTTP ${String(res.status)}`);
  const parsed: unknown = await res.json();
  return parsed;
}

export const api = (path: string): Promise<unknown> => (useGh ? viaGh(path) : viaFetch(path));

/** per_page=100 でページを順に読む。key は、ワークフローの実行のように配列が包まれているとき */
export async function pages(path: string, key?: string, max = 50): Promise<Json[]> {
  const out: Json[] = [];
  // oxlint-disable-next-line no-restricted-syntax -- 次のページがあるかは、前のページを読むまで分からない
  for (let page = 1; page <= max; page += 1) {
    const sep = path.includes('?') ? '&' : '?';
    // oxlint-disable-next-line no-await-in-loop -- 同上
    const got = await api(`${path}${sep}per_page=100&page=${String(page)}`);
    const rows = list(key === undefined ? got : rec(got)[key]);
    out.push(...rows);
    if (rows.length < 100) break;
  }
  return out;
}

/** 同時に limit 個まで。順番は入力と同じ */
export async function pool<T, R>(
  items: readonly T[],
  limit: number,
  work: (item: T) => Promise<R>,
): Promise<R[]> {
  const out: { index: number; value: R }[] = [];
  let next = 0;
  const worker = async (): Promise<void> => {
    // oxlint-disable-next-line no-restricted-syntax -- 1 本の働き手は、1 つずつ順に片づける
    while (next < items.length) {
      const index = next;
      next += 1;
      const item = items[index];
      // oxlint-disable-next-line no-await-in-loop -- 同上
      if (item !== undefined) out.push({ index, value: await work(item) });
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out.toSorted((a, b) => a.index - b.index).map(({ value }) => value);
}
