/**
 * The launcher (bin/cli.js) starts Bun with the real CLI and waits for it. A signal sent to the
 * launcher alone (`kill`, a process manager, a test runner stopping its web server) has to reach
 * the server, or it keeps running and holds its port.
 */
import { expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const launcher = resolve(import.meta.dir, '../../bin/cli.js');

async function answers(url: string): Promise<boolean> {
  try {
    const res = await fetch(url);
    return res.ok;
  } catch {
    return false;
  }
}

async function until(check: () => Promise<boolean>, ms: number): Promise<boolean> {
  const end = Date.now() + ms;
  // oxlint-disable-next-line no-restricted-syntax -- 順に待って見る
  while (Date.now() < end) {
    // oxlint-disable-next-line no-await-in-loop -- 同上
    if (await check()) return true;
    // oxlint-disable-next-line no-await-in-loop -- 同上
    await Bun.sleep(50);
  }
  return false;
}

test.skipIf(process.platform === 'win32').each(['SIGINT', 'SIGTERM'] as const)(
  '%s sent to the launcher alone stops the server it started',
  async (signal) => {
    const dir = await mkdtemp(join(tmpdir(), 'soroe-launcher-'));
    await Bun.write(join(dir, 'catalog-static/index.html'), '<!doctype html><title>x</title>');
    const port = 20_000 + Math.floor(Math.random() * 20_000);
    const proc = Bun.spawn(
      [process.execPath, launcher, 'preview', '--cwd', dir, '-p', String(port), '--ci'],
      { env: { ...process.env, SOROE_BUN: process.execPath }, stdout: 'ignore', stderr: 'ignore' },
    );
    try {
      const url = `http://localhost:${String(port)}/index.html`;
      expect(await until(() => answers(url), 15_000)).toBe(true);
      proc.kill(signal);
      expect(await until(async () => !(await answers(url)), 5000)).toBe(true);
      await proc.exited;
    } finally {
      proc.kill('SIGKILL');
      await rm(dir, { recursive: true, force: true });
    }
  },
  30_000,
);
