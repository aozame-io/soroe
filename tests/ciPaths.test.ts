/**
 * On pull requests, CI skips the E2E jobs when no file that they exercise has changed
 * (.github/workflows/ci.yml, the `changes` job). The list of what they do not exercise is written
 * by hand, and a wrong line there is silent: the job is skipped, and a skipped job passes. This
 * checks the lines that can be checked.
 */
import { expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

const ROOT = join(import.meta.dir, '..');
const workflow = await Bun.file(join(ROOT, '.github/workflows/ci.yml')).text();

/** The words of the bash array `name=( … )` in the workflow. */
function listOf(name: string, text = workflow): string[] {
  const body = new RegExp(`^\\s*${name}=\\((?<body>[^)]*)\\)`, 'mu').exec(text)?.groups?.['body'];
  return (body ?? '').split(/\s+/u).filter((word) => word !== '');
}

/** What the list takes out of the job: `':!src/skills'` → `src/skills`. */
const takenOut = (list: readonly string[]): string[] =>
  list.flatMap((word) => /^':!(?<path>.+)'$/u.exec(word)?.groups?.['path'] ?? []);

const within = (file: string, paths: readonly string[]): boolean =>
  paths.some((path) => file === path || file.startsWith(`${path}/`));

const transpilers = {
  ts: new Bun.Transpiler({ loader: 'ts' }),
  tsx: new Bun.Transpiler({ loader: 'tsx' }),
};

/** The file of the repository that an import of `from` names, when it is one of ours. */
function imported(from: string, spec: string): string | undefined {
  const base = spec.startsWith('#internal/')
    ? join(ROOT, 'src', spec.slice('#internal/'.length))
    : spec.startsWith('.')
      ? resolve(dirname(join(ROOT, from)), spec)
      : undefined;
  if (base === undefined) return undefined;
  const hit = [base, `${base}.ts`, `${base}.tsx`, join(base, 'index.ts')].find(
    (candidate) => /\.tsx?$/u.test(candidate) && existsSync(candidate),
  );
  return hit === undefined ? undefined : relative(ROOT, hit);
}

/** `a.ts -> b.ts` for every import that reaches into `paths` from a file of src/ outside them. */
async function importsInto(paths: readonly string[]): Promise<string[]> {
  const files = await Array.fromAsync(new Bun.Glob('src/**/*.{ts,tsx}').scan({ cwd: ROOT }));
  const found = await Promise.all(
    files
      .filter((file) => !within(file, paths))
      .map(async (file) => {
        const code = await Bun.file(join(ROOT, file)).text();
        return (
          transpilers[file.endsWith('.tsx') ? 'tsx' : 'ts']
            // (src/cli.ts starts with `#!`, which the scanner does not take)
            .scanImports(code.replace(/^#!/u, '//'))
            .flatMap(({ path }) => imported(file, path) ?? [])
            .filter((target) => within(target, paths))
            .map((target) => `${file} -> ${target}`)
        );
      }),
  );
  return found.flat().toSorted();
}

const e2e = listOf('e2e');
const out = takenOut(e2e);

test('the workflow has the lists, and every path in them is there', () => {
  // A path that was moved or renamed matches nothing, and says nothing
  expect(out.length).toBeGreaterThan(3);
  for (const name of ['common', 'stories', 'e2e']) {
    const paths = listOf(name).map(
      (word) => /^':!(?<path>.+)'$/u.exec(word)?.groups?.['path'] ?? word,
    );
    expect(paths.length).toBeGreaterThan(3);
    expect(paths.filter((path) => !existsSync(join(ROOT, path)))).toEqual([]);
  }
});

test('what the E2E jobs skip is read by nothing that they run', async () => {
  // The dev server, the build and the screens are all run by the E2E. Code that they import is run too
  expect(await importsInto(out)).toEqual([]);
});

test('the renderers of the catalogs that the E2E opens are not skipped', async () => {
  // (read as text: importing a file of e2e/ would put it into the coverage of the unit tests)
  const servers = await Bun.file(join(ROOT, 'e2e/servers.ts')).text();
  // A catalog that a test writes into is a copy (`copyOf`) of the one in e2e/fixtures
  const folders = [
    ...servers.matchAll(/\bcwd: '(?<cwd>[^']+)'(?:,\s*copyOf: '(?<from>[^']+)')?/gu),
  ].map((m) => m.groups?.['from'] ?? m.groups?.['cwd'] ?? '');
  expect(folders.length).toBeGreaterThan(5);
  const used = await Promise.all(
    folders.map(async (dir) => {
      const config = await Bun.file(join(ROOT, dir, 'soroe.config.ts')).text();
      return /\brenderer: '(?<name>[\w-]+)'/u.exec(config)?.groups?.['name'] ?? `none in ${dir}`;
    }),
  );
  const renderers = [...new Set(used)].toSorted();
  expect(renderers).toEqual(['hono', 'preact', 'react', 'vanilla']);
  const files = renderers.map((name) =>
    existsSync(join(ROOT, `src/renderers/${name}.tsx`))
      ? `src/renderers/${name}.tsx`
      : `src/renderers/${name}.ts`,
  );
  expect(files.filter((file) => within(file, out))).toEqual([]);
  expect(files.filter((file) => !existsSync(join(ROOT, file)))).toEqual([]);
});

test('every package that the screens are built from starts the E2E', () => {
  // The manager imports these through `#ui`, `#icons` and the addons' own names
  const packages = ['packages/ui', 'packages/icons', 'packages/addon-a11y', 'packages/addon-mdx'];
  expect(packages.filter((path) => !e2e.includes(path))).toEqual([]);
});

test('the check sees what it is for', async () => {
  const old = `e2e=(src ':!src/tools' ':!src/renderers/preact.tsx')`;
  expect(takenOut(listOf('e2e', old))).toEqual(['src/tools', 'src/renderers/preact.tsx']);
  // The lines this replaced: the comparison of changes and the test widget read src/tools
  expect(await importsInto(['src/tools'])).toContain(
    'src/dev/changeBaseline.ts -> src/project/git.ts',
  );
  expect(within('src/toolsX.ts', ['src/tools'])).toBe(false);
});
