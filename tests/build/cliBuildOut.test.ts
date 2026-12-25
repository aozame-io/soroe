/** `soroe build`: where the output goes and the folders it refuses to empty; the exit code of `index`. */
import { afterAll, afterEach, beforeAll, describe, expect, spyOn, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { cli } from '../../src/cli';

let dir: string;
const out: string[] = [];

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), 'soroe-cli-out-'));
  await Bun.write(
    join(dir, 'src/Hello.stories.ts'),
    `export default { title: 'Hello' };\nexport const World = { render: () => '<p>hi</p>' };\n`,
  );
  (['log', 'warn', 'error'] as const).forEach((method) => {
    spyOn(console, method).mockImplementation((...a: unknown[]) => {
      out.push(a.map(String).join(' '));
    });
  });
});
afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});
afterEach(() => {
  process.exitCode = 0;
});

describe('build: the output folder', () => {
  test('--output-dir is the same as --out (the name Storybook gives it)', async () => {
    const outDir = join(dir, 'out-long');
    await cli(['build', '--cwd', dir, '--renderer', 'vanilla', '--output-dir', outDir]);
    expect(process.exitCode ?? 0).toBe(0);
    expect(await Bun.file(join(outDir, 'index.json')).exists()).toBe(true);
  });

  test('build refuses an output folder that holds the project, its stories or a static folder', async () => {
    const project = await mkdtemp(join(tmpdir(), 'soroe-outdir-'));
    try {
      const story = join(project, 'app/src/Keep.stories.ts');
      await Bun.write(
        story,
        `export default { title: 'Keep' };\nexport const A = { render: () => '' };\n`,
      );
      await Bun.write(join(project, 'app/public/logo.txt'), 'logo');
      await Bun.write(join(project, 'app/notes.txt'), 'mine');
      const root = join(project, 'app');
      // oxlint-disable-next-line no-restricted-syntax -- 同じ出力と終了コードを順に見る
      for (const [target, what] of [
        ['.', 'and it holds the project'],
        ['..', 'and it holds the project'],
        ['src', 'holds src/Keep.stories.ts, and a build deletes its output folder first'],
        ['public', 'holds public, and a build deletes its output folder first'],
      ] as const) {
        out.length = 0;
        process.exitCode = 0;
        // oxlint-disable-next-line no-await-in-loop -- 同上
        await cli(['build', '--cwd', root, '--renderer', 'vanilla', '-o', target]);
        expect(process.exitCode).toBe(1);
        expect(out.join('\n')).toContain(what);
      }
      expect(await Bun.file(story).exists()).toBe(true);
      expect(await Bun.file(join(root, 'public/logo.txt')).text()).toBe('logo');
      expect(await Bun.file(join(root, 'notes.txt')).text()).toBe('mine');
      // a folder inside the project that holds none of them is fine, and --check writes nothing
      process.exitCode = 0;
      await cli(['build', '--cwd', root, '--renderer', 'vanilla', '-o', 'dist/catalog']);
      await cli(['build', '--cwd', root, '--renderer', 'vanilla', '-o', '.', '--check']);
      expect(process.exitCode).toBe(0);
      expect(await Bun.file(join(root, 'dist/catalog/index.json')).exists()).toBe(true);
    } finally {
      process.exitCode = 0;
      await rm(project, { recursive: true, force: true });
    }
  });
});

test('index exits 1 when a file could not be indexed (its stories are missing from the output)', async () => {
  const broken = await mkdtemp(join(tmpdir(), 'soroe-index-exit-'));
  try {
    await Bun.write(
      join(broken, 'src/Ok.stories.ts'),
      `export default { title: 'Ok' };\nexport const A = {};\n`,
    );
    await Bun.write(join(broken, 'src/Bad.stories.ts'), 'export default {');
    out.length = 0;
    await cli(['index', '--cwd', broken, '--renderer', 'vanilla']);
    expect(process.exitCode).toBe(1);
    expect(out.join('\n')).toContain('Bad.stories.ts');
    expect(out.join('\n')).toContain('"ok--a"');
    await rm(join(broken, 'src/Bad.stories.ts'));
    process.exitCode = 0;
    await cli(['index', '--cwd', broken, '--renderer', 'vanilla']);
    expect(process.exitCode).toBe(0);
  } finally {
    await rm(broken, { recursive: true, force: true });
  }
});
