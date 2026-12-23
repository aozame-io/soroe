/**
 * Soroe ships its sources, and Bun compiles their JSX with the `jsx` settings of the project it
 * runs in: a tsconfig with `"jsx": "react"` would turn them into calls of a `React` or `h` that
 * they do not import. So each file says itself how its JSX is compiled.
 */
import { afterAll, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ROOT = join(import.meta.dir, '../..');
const found = await Promise.all(
  ['src/**/*.tsx', 'packages/ui/jsx/*.tsx'].map((glob) =>
    Array.fromAsync(new Bun.Glob(glob).scan(ROOT)),
  ),
);
const files = found.flat();
const dir = await mkdtemp(join(tmpdir(), 'soroe-own-jsx-'));

afterAll(async () => {
  await rm(dir, { recursive: true, force: true });
});

test.each(files.toSorted())(
  "%s is compiled the same whatever the project's tsconfig says",
  async (file) => {
    await Bun.write(
      join(dir, 'tsconfig.json'),
      JSON.stringify({ compilerOptions: { jsx: 'react', jsxFactory: 'theProjects.h' } }),
    );
    // In node_modules there is no tsconfig of ours beside it
    const installed = join(dir, 'node_modules/@soroe/soroe', file);
    await Bun.write(installed, Bun.file(join(ROOT, file)));
    const build = Bun.spawn([process.execPath, 'build', installed, '--external=*'], {
      cwd: dir,
      stdout: 'pipe',
      stderr: 'pipe',
    });
    const [js, code] = await Promise.all([new Response(build.stdout).text(), build.exited]);
    expect(code).toBe(0);
    expect(js).not.toContain('theProjects.h');
  },
);
