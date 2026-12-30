/** Which file an import that is not relative stands for: a package's declarations, or a path alias. */
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { packageEntries, type Exports } from '../bundler/packageJson';
import { observe } from './observed';
import { packageMemos } from './packageMemos';

/** Specifiers that are a path alias by convention (`$lib/types`, `@/types`, `~/types`, `#types`). */
const ALIAS = /^(?:\$|@\/|~|#)/u;

/** The project file a tsconfig `paths` alias or a package import (`#types`) stands for. */
export function aliased(spec: string, fromDir: string): string | undefined {
  if (!ALIAS.test(spec)) return undefined;
  const found = aliasedNow(spec, fromDir);
  observe('alias', `${fromDir}\0${spec}`, found ?? null);
  return found;
}

/** `aliased`, with no note taken. */
export function aliasedNow(spec: string, fromDir: string): string | undefined {
  try {
    // oxlint-disable-next-line node/no-sync -- 型の import を 1 つずつ解決するだけ
    const path = Bun.resolveSync(spec, fromDir);
    return path.includes('/node_modules/') ? undefined : path;
  } catch {
    return undefined;
  }
}

/** The declaration file of `exp` (an `exports` entry): its `types`, else its conditions'. */
function typesOf(exp: Exports | undefined): string | undefined {
  if (typeof exp === 'string') return /\.d\.[cm]?ts$/u.test(exp) ? exp : undefined;
  if (exp === null || exp === undefined || Array.isArray(exp)) return undefined;
  return ['types', 'import', 'default', 'require']
    .map((key) => typesOf(exp[key]))
    .find((found) => found !== undefined);
}

const entries = new Map<string, string | undefined>();

packageMemos.push(entries);

/** The declaration file `spec` (a package import) resolves to from `fromDir`. */
export function typesEntry(spec: string, fromDir: string): string | undefined {
  const key = `${fromDir}\0${spec}`;
  if (!entries.has(key)) entries.set(key, typesEntryNow(spec, fromDir));
  const found = entries.get(key);
  observe('types', key, found ?? null);
  return found;
}

/** `typesEntry` as the files say now, with no note taken and nothing kept. */
export function typesEntryNow(spec: string, fromDir: string): string | undefined {
  let found: string | undefined;
  try {
    // oxlint-disable-next-line node/no-sync -- ストーリーの import を 1 つずつ解決するだけ
    const resolved = Bun.resolveSync(spec, fromDir);
    const base = resolved.replace(/\.[cm]?[jt]sx?$/u, '');
    // oxlint-disable-next-line node/no-sync -- 型定義の候補を 3 つ見るだけ（結果はキャッシュ）
    found = ['.d.mts', '.d.ts', '.d.cts'].map((e) => base + e).find((p) => existsSync(p));
    // oxlint-disable-next-line no-restricted-syntax -- climbs from folder to folder up to the package that is asked for
    for (let dir = dirname(resolved); found === undefined && dir.includes('node_modules');) {
      const { name, exports: exp, ...own } = packageEntries(dir);
      if (name !== undefined && (spec === name || spec.startsWith(`${name}/`))) {
        const sub = `.${spec.slice(name.length)}`;
        const main =
          typeof exp === 'object' && exp !== null && !Array.isArray(exp) ? exp[sub] : undefined;
        const types =
          typesOf(main ?? (sub === '.' && typeof exp === 'string' ? exp : undefined)) ??
          (sub === '.' ? (own.types ?? own.typings) : undefined);
        found = types === undefined ? undefined : join(dir, types);
        break;
      }
      const up = dirname(dir);
      if (up === dir) break;
      dir = up;
    }
  } catch {
    found = undefined;
  }
  return found;
}
