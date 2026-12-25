/** Reads a project's .env files for the public variables a framework inlines into client code. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const FILES = ['.env', '.env.development', '.env.local', '.env.development.local'];

/** Parses `KEY=value` lines (quotes, `export ` and comments); later files win. */
export function parseEnv(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  text.split(/\r?\n/u).forEach((line) => {
    const m = /^\s*(?:export\s+)?([A-Za-z_][\w.]*)\s*=\s*(.*)?$/u.exec(line);
    if (m === null) return;
    const [, key = '', raw = ''] = m;
    const quoted = /^(['"`])(.*)\1$/u.exec(raw.trim());
    out[key] = quoted === null ? raw.replace(/\s+#.*$/u, '').trim() : (quoted[2] ?? '');
  });
  return out;
}

function read(path: string): string {
  try {
    // oxlint-disable-next-line node/no-sync -- プリセットは設定ファイルの中で `...nextjs()` と同期で展開するため
    return readFileSync(path, 'utf8');
  } catch {
    return '';
  }
}

/** The variables of the .env files, for development. */
export function fileEnv(root: string): Record<string, string> {
  const fromFiles: Record<string, string> = {};
  FILES.forEach((f) => {
    Object.assign(fromFiles, parseEnv(read(join(root, f))));
  });
  return fromFiles;
}

/** Every variable of the .env files, then of the process environment. */
export const projectEnv = (root: string): Record<string, string | undefined> => ({
  ...fileEnv(root),
  ...process.env,
});

/**
 * `define` entries for every variable starting with `prefix` (from .env files, then the
 * process environment), keyed by `name(key)` and JSON-encoded like a bundler expects.
 */
export function publicEnv(
  root: string,
  prefix: string,
  name: (key: string) => string,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(projectEnv(root))
      .filter(
        (entry): entry is [string, string] => entry[0].startsWith(prefix) && entry[1] !== undefined,
      )
      .map(([k, v]) => [name(k), JSON.stringify(v)]),
  );
}
