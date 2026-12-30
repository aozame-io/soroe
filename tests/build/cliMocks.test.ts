/** `soroe dev` with module mocks: it runs itself again with a generated bunfig. */
import { afterAll, expect, spyOn, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { cli } from '../../src/cli';
import { MOCKS_ENV } from '../../src/compile/mocking/modules';

const project = await mkdtemp(join(tmpdir(), 'soroe-mocks-'));
afterAll(() => rm(project, { recursive: true, force: true }));

class ExitedError extends Error {
  override name = 'ExitedError';
}

test('dev re-runs itself with a generated bunfig when the project has module mocks', async () => {
  await Bun.write(join(project, 'src/lib.ts'), 'export const id = () => 1;\n');
  await Bun.write(join(project, 'bunfig.toml'), '[test]\nroot = "."\n');
  await Bun.write(
    join(project, 'soroe.config.ts'),
    "export default { mocks: ['./src/lib.ts'] };\n",
  );
  const calls: { cmd: string[]; cwd: string; env: Record<string, string | undefined> }[] = [];
  const killed: string[] = [];
  const spawn = spyOn(Bun, 'spawn').mockImplementation(((
    cmd: string[],
    opts: { cwd: string; env: Record<string, string | undefined> },
  ) => {
    calls.push({ cmd, cwd: opts.cwd, env: opts.env });
    return {
      kill: (signal: string) => {
        killed.push(signal);
      },
      exited: Promise.resolve(7),
    };
  }) as unknown as typeof Bun.spawn);
  // The parent exits with the child's code; stop there instead of ending the test process.
  const exit = spyOn(process, 'exit').mockImplementation(() => {
    throw new ExitedError();
  });
  const before = { int: process.listeners('SIGINT'), term: process.listeners('SIGTERM') };
  try {
    // cli() reports the thrown error instead of rejecting.
    const quiet = spyOn(console, 'error').mockImplementation(() => undefined);
    await cli(['dev', '--cwd', project]);
    quiet.mockRestore();
    process.exitCode = 0;
    expect(exit).toHaveBeenCalledWith(7);
    const [first] = calls;
    if (first === undefined) throw new Error('dev did not re-run itself');
    expect(first.cwd).toBe(project);
    expect(first.cmd.slice(-2)).toEqual(['--cwd', project]);
    expect(first.env[MOCKS_ENV]).toContain('lib.ts');
    const config = first.cmd.find((a) => a.startsWith('--config='));
    const bunfig = await Bun.file(String(config?.slice('--config='.length))).text();
    expect(bunfig).toContain('servePlugin');
    expect(bunfig).toContain('root = "."');
    const added = [
      ...process.listeners('SIGINT').filter((l) => !before.int.includes(l)),
      ...process.listeners('SIGTERM').filter((l) => !before.term.includes(l)),
    ];
    added.forEach((l) => {
      (l as () => void)();
    });
    expect(killed).toEqual(['SIGINT', 'SIGTERM']);
    added.forEach((l) => {
      process.off('SIGINT', l);
      process.off('SIGTERM', l);
    });
  } finally {
    spawn.mockRestore();
    exit.mockRestore();
  }
});
