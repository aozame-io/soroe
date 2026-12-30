import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dir, '../..');
const VENDOR = [
  'vendor/LICENSES.md',
  'vendor/markdown.d.ts',
  'vendor/markdown.js',
  'vendor/postcssImport.d.ts',
  'vendor/postcssImport.js',
  'vendor/marked.d.ts',
  'vendor/preact.d.ts',
  'vendor/preact.js',
  'vendor/spy.d.ts',
  'vendor/spy.js',
  'vendor/testing.d.ts',
  'vendor/testing.js',
  'vendor/acorn.d.ts',
  'vendor/acorn.js',
  'vendor/sucrase.d.ts',
  'vendor/sucrase.js',
  'vendor/valibot.d.ts',
  'vendor/valibot.js',
];

describe('published package', () => {
  test('has no lifecycle scripts (npm 11 warns about unapproved ones, pnpm blocks them)', () => {
    const pkg: unknown = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
    expect(pkg).not.toHaveProperty('scripts');
  });

  test('every peer is optional: npm installs the others by itself', async () => {
    const { default: pkg } = await import('../../package.json');
    const optional = Object.keys(pkg.peerDependenciesMeta);
    expect(Object.keys(pkg.peerDependencies).filter((name) => !optional.includes(name))).toEqual(
      [],
    );
    expect(Object.values(pkg.peerDependenciesMeta).every((meta) => meta.optional)).toBe(true);
  });

  test.each(['@tanstack/react-start', 'msw'])(
    '%s is an optional peer without a range: npm would look up Vite and Vitest for it in every project',
    async (name) => {
      const { default: pkg } = await import('../../package.json');
      expect(pkg.peerDependencies).not.toHaveProperty([name]);
      // pnpm and Bun put it next to Soroe because of this line
      expect(pkg.peerDependenciesMeta).toHaveProperty([name, 'optional'], true);
    },
  );

  test('installs no dependencies: the libraries it runs are bundled into vendor/ (scripts/vendor.ts)', () => {
    const pkg: unknown = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
    expect(pkg).not.toHaveProperty('dependencies');
    // MDX (and its native compiler, satteri) is a separate addon package, installed only by MDX users
    const addon: unknown = JSON.parse(
      readFileSync(join(root, 'packages/addon-mdx/package.json'), 'utf8'),
    );
    expect(addon).toHaveProperty('dependencies', { satteri: '^0.12.0' });
    // axe-core (~700 KB in every catalog build) too: only the a11y addon installs it
    const a11y: unknown = JSON.parse(
      readFileSync(join(root, 'packages/addon-a11y/package.json'), 'utf8'),
    );
    expect(a11y).toHaveProperty('dependencies', { 'axe-core': '^4.2.0' });
  });

  test('ships only the CLI, the sources, the bundled libraries and the notices: no tests, examples or tool configs', () => {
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
        // the parts of Najimu for the screens; of their types, only those that addons read
        !/^vendor\/ui\/(?:[\w-]+\.(?:js|css)|package\.json|index\.d\.ts|fonts\/[\w.-]+|styles\/\w+\.(?:js|css))$/u.test(
          p,
        ) &&
        !VENDOR.includes(p) &&
        // the copy of @vitest/spy that vendor/testing.js and vendor/spy.js share
        !/^vendor\/chunk-[a-z0-9]+\.js$/u.test(p) &&
        !['package.json', 'README.md', 'LICENSE', 'THIRD_PARTY_NOTICES.md'].includes(p),
    );
    expect(outside).toEqual([]);
    expect(VENDOR.filter((p) => !paths.includes(p))).toEqual([]);
    expect(
      paths.filter((p) => /\.(?:test|spec)\.[jt]sx?$|(?:^|\/)(?:__tests__|fixtures)\//u.test(p)),
    ).toEqual([]);
  });
});
