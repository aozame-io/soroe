import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dir, '..');

describe('published package', () => {
  test('has no lifecycle scripts (npm 11 warns about unapproved ones, pnpm blocks them)', () => {
    const pkg: unknown = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
    expect(pkg).not.toHaveProperty('scripts');
  });

  test('ships only the CLI, the sources and the notices: no tests, examples or tool configs', () => {
    const res = spawnSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], {
      cwd: root,
      encoding: 'utf8',
    });
    expect(res.status).toBe(0);
    const parsed: unknown = JSON.parse(res.stdout);
    const files = Array.isArray(parsed)
      ? (parsed[0] as { files?: unknown } | undefined)?.files
      : undefined;
    const paths = (Array.isArray(files) ? files : []).map((f: { path: string }) => f.path);
    expect(paths.length).toBeGreaterThan(100);
    const outside = paths.filter(
      (p) =>
        !/^(?:bin|src)\//u.test(p) &&
        !['package.json', 'README.md', 'LICENSE', 'THIRD_PARTY_NOTICES.md'].includes(p),
    );
    expect(outside).toEqual([]);
    expect(
      paths.filter((p) => /\.(?:test|spec)\.[jt]sx?$|(?:^|\/)(?:__tests__|fixtures)\//u.test(p)),
    ).toEqual([]);
  });
});
