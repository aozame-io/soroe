/** Whom the server of a built catalog (`soroe preview`) answers. The rules: src/shared/request/hosts.ts. */
import { expect, test } from 'bun:test';
import { rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { serveDir, serverUrl } from '../../src/server/build/serveStatic';

test('serveDir answers only its own names, and lets only their pages read the JSON', async () => {
  const root = join(tmpdir(), `soroe-serve-hosts-${process.pid}`);
  await Bun.write(join(root, 'index.json'), '{}');
  const listen = { port: 0, hostname: '127.0.0.1' };
  const local = serveDir(root, listen);
  const named = serveDir(root, { ...listen, hosts: { allowed: ['ui.example.com'] } });
  const ask = (server: typeof local, headers: Record<string, string>): Promise<Response> =>
    fetch(`${serverUrl(server)}index.json`, { headers });
  const reader = async (server: typeof local, origin: string): Promise<string | null> => {
    const res = await ask(server, { origin });
    expect(res.status).toBe(200);
    return res.headers.get('access-control-allow-origin');
  };
  try {
    // DNS rebinding: a website's own name pointed at this machine
    const answers = await Promise.all([
      ask(local, { host: 'evil.example' }),
      ask(local, { host: 'ui.example.com' }),
      ask(named, { host: 'ui.example.com' }),
    ]);
    expect(answers.map((res) => res.status)).toEqual([403, 403, 200]);
    // another catalog on this machine composes this one; a website does not
    expect(await reader(local, 'http://localhost:6006')).toBe('http://localhost:6006');
    expect(await reader(local, 'https://evil.example')).toBeNull();
    expect(await reader(named, 'https://ui.example.com')).toBe('https://ui.example.com');
  } finally {
    await Promise.all([local.stop(true), named.stop(true)]);
    await rm(root, { recursive: true, force: true });
  }
});
