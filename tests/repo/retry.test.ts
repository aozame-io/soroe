import { expect, test } from 'bun:test';
/** scripts/retry.ts: 時間切れのとき、コマンドが起こしたものを全部止めてから次に進む。 */
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const script = resolve(import.meta.dir, '../../scripts/retry.ts');

const run = async (...args: string[]): Promise<{ code: number; err: string }> => {
  const proc = Bun.spawn(['bun', script, ...args], { stdout: 'ignore', stderr: 'pipe' });
  const err = await new Response(proc.stderr).text();
  return { code: await proc.exited, err };
};

const isAlive = (pid: number): boolean => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

test('should pass a command that ends well, and say how each failed attempt ended', async () => {
  expect(await run('5', '2', 'bun', '-e', '')).toEqual({ code: 0, err: '' });
  const failed = await run('5', '2', 'bun', '-e', 'process.exit(3)');
  expect(failed.code).toBe(1);
  expect(failed.err).toContain('attempt 1 of 2 failed (exit code 3)');
  expect(failed.err).toContain('attempt 2 of 2 failed (exit code 3)');
});

// Windows には、止める相手を探す ps が無い
test.skipIf(process.platform === 'win32')(
  'should end what the command started in a group of its own before the next attempt',
  async () => {
    const dir = await mkdtemp(join(tmpdir(), 'soroe-retry-'));
    const pids = join(dir, 'pids');
    // As apt-get under sudo: started by the command, and out of the reach of its process group
    const command = join(dir, 'command.ts');
    await writeFile(
      command,
      `import { spawn } from 'node:child_process';
import { appendFileSync } from 'node:fs';
const child = spawn('sleep', ['300'], { detached: true, stdio: 'ignore' });
appendFileSync(${JSON.stringify(pids)}, String(child.pid) + '\\n');
setTimeout(() => {}, 300_000);
`,
    );
    try {
      const { code, err } = await run('1', '2', 'bun', command);
      expect(code).toBe(1);
      expect(err).toContain('attempt 2 of 2 failed (no end after 1 s)');
      const written = await readFile(pids, 'utf8');
      const started = written.trim().split('\n').map(Number);
      expect(started).toHaveLength(2);
      expect(started.filter(isAlive)).toEqual([]);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  },
  // 2 回の時間切れと、止まるのを待つぶん
  30_000,
);
