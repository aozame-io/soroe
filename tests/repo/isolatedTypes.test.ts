/**
 * Type-checks a small project that uses soroe from outside this repository (its own
 * tsconfig, `soroe` from node_modules), so that the repository's own settings and paths
 * don't hide errors users would see. Third-party code written for Storybook must fit our types,
 * e.g. msw-storybook-addon's `mswLoader()` (typed with Storybook's `StoryContext`) in `loaders`.
 */
import { afterAll, describe, expect, test } from 'bun:test';
import { mkdir, mkdtemp, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const repo = join(import.meta.dir, '../..');
const dir = await mkdtemp(join(tmpdir(), 'soroe-types-'));

afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

async function project(files: Record<string, string>): Promise<void> {
  const modules = join(dir, 'node_modules');
  await mkdir(modules, { recursive: true });
  const all = await readdir(join(repo, 'node_modules'));
  // @soroe/* はスコープのディレクトリごと張ると、この後の @soroe/soroe がリポジトリの node_modules に書かれるので、中身を 1 つずつ張る
  const names = all.filter((n) => !n.startsWith('.') && n !== '@soroe');
  await Promise.all(
    names.map((name) =>
      symlink(join(repo, 'node_modules', name), join(modules, name)).catch(() => undefined),
    ),
  );
  await mkdir(join(modules, '@soroe'), { recursive: true });
  const scoped = await readdir(join(repo, 'node_modules/@soroe')).catch(() => []);
  await Promise.all(
    scoped.map((name) =>
      symlink(join(repo, 'node_modules/@soroe', name), join(modules, '@soroe', name)).catch(
        () => undefined,
      ),
    ),
  );
  await symlink(repo, join(modules, '@soroe/soroe')).catch(() => undefined);
  const tsconfig = {
    compilerOptions: {
      strict: true,
      module: 'preserve',
      moduleResolution: 'bundler',
      target: 'esnext',
      lib: ['esnext', 'dom'],
      jsx: 'react-jsx',
      noEmit: true,
      skipLibCheck: true,
      types: ['bun'],
    },
    include: ['.soroe/**/*.ts', '*.ts'],
    exclude: ['node_modules'],
  };
  await writeFile(join(dir, 'tsconfig.json'), JSON.stringify(tsconfig));
  await Promise.all(
    Object.entries(files).map(async ([file, text]) => {
      await mkdir(join(dir, file, '..'), { recursive: true });
      await writeFile(join(dir, file), text);
    }),
  );
}

function check(): { ok: boolean; out: string } {
  const res = Bun.spawnSync([process.execPath, 'check', '--no-script', '-p', dir], {
    stdout: 'pipe',
    stderr: 'pipe',
  });
  return { ok: res.exitCode === 0, out: `${res.stdout.toString()}${res.stderr.toString()}` };
}

describe('types in a project of its own', () => {
  test('Storybook-typed loaders and hooks (msw-storybook-addon) fit Preview and Meta', async () => {
    await project({
      '.soroe/preview.ts': `
import type { Preview } from '@soroe/soroe';
import { mswLoader } from 'msw-storybook-addon/csf3';
import type { AfterEach, BeforeEach } from 'storybook/internal/types';

declare const sbBefore: BeforeEach;
declare const sbAfter: AfterEach;

const preview: Preview = {
  loaders: [mswLoader(), async ({ args }) => ({ n: Object.keys(args).length })],
  beforeEach: [sbBefore, ({ parameters }) => { void parameters; }],
  afterEach: sbAfter,
};
export default preview;
`,
    });
    const { ok, out } = check();
    expect(out).not.toContain('<error');
    expect(ok).toBe(true);
  }, 60_000);

  test('the bundled msw addon types `msw` in hooks, and mswLoader fits Preview', async () => {
    await project({
      '.soroe/preview.ts': `
import type { Preview } from '@soroe/soroe';
import { mswLoader } from '@soroe/soroe/addons/msw/csf3';
import { http, HttpResponse } from 'msw';

const preview: Preview = {
  loaders: [mswLoader()],
  beforeEach: ({ msw }) => { msw.use(http.get('/a', () => HttpResponse.json({}))); },
};
export default preview;
`,
    });
    const { ok, out } = check();
    expect(out).not.toContain('<error');
    expect(ok).toBe(true);
  }, 60_000);

  test('the check does catch errors (it is not vacuous)', async () => {
    await project({
      'bad.ts': `import type { Preview } from '@soroe/soroe';\nexport const p: Preview = { loaders: [1] };\n`,
    });
    const { ok } = check();
    expect(ok).toBe(false);
    await rm(join(dir, 'bad.ts'));
  }, 60_000);
});
